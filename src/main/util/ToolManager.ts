import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import type { ReadableStream as WebReadableStream } from "stream/web";
import { APP_DATA_PATH } from "../../common/Constants";
import { getLanguage } from "../../common/config/LanguageSettings";
import { translate } from "../../common/i18n";
import type { AppLanguage } from "../../common/i18n/types";

const execFileAsync = promisify(execFile);

export type ToolName = "ffmpeg" | "yt-dlp" | "deno";

export interface ToolStatus {
  name: ToolName;
  installed: boolean;
  path: string | null;
  source: "managed" | "system" | null;
  version: string | null;
}

export interface ToolDownloadProgress {
  name: ToolName;
  stage: "downloading" | "extracting" | "verifying" | "done" | "error";
  percent: number | null;
  message?: string;
}

export const TOOL_NAMES: readonly ToolName[] = ["ffmpeg", "yt-dlp", "deno"];

export const MANAGED_BIN_DIR = path.join(APP_DATA_PATH, "bin");

function getMacOSCandidateDirs(): string[] {
  const dirs = [
    MANAGED_BIN_DIR,
    "/opt/homebrew/bin",
    "/usr/local/bin",
    path.join(os.homedir(), ".deno", "bin")
  ];
  return Array.from(new Set(dirs));
}

export function augmentMacOSPath() {
  if (process.platform !== "darwin") {
    return;
  }
  const existing = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
  const extra = getMacOSCandidateDirs();
  const merged = Array.from(new Set([...extra, ...existing]));
  process.env.PATH = merged.join(path.delimiter);
}

function isExecutableFile(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      return false;
    }
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function detectTool(
  name: ToolName
): { path: string; source: "managed" | "system" } | null {
  const exeName = process.platform === "win32" ? `${name}.exe` : name;

  const managedPath = path.join(MANAGED_BIN_DIR, exeName);
  if (isExecutableFile(managedPath)) {
    return { path: managedPath, source: "managed" };
  }

  const searchDirs =
    process.platform === "darwin" ?
      [
        "/opt/homebrew/bin",
        "/usr/local/bin",
        ...(name === "deno" ? [path.join(os.homedir(), ".deno", "bin")] : []),
        ...(process.env.PATH || "").split(path.delimiter).filter(Boolean)
      ]
    : (process.env.PATH || "").split(path.delimiter).filter(Boolean);

  const uniqueDirs = Array.from(new Set(searchDirs));
  for (const dir of uniqueDirs) {
    const candidate = path.join(dir, exeName);
    if (isExecutableFile(candidate)) {
      return { path: candidate, source: "system" };
    }
  }

  return null;
}

async function getToolVersion(
  name: ToolName,
  executablePath: string
): Promise<string | null> {
  const args = name === "ffmpeg" ? ["-version"] : ["--version"];
  try {
    const { stdout } = await execFileAsync(executablePath, args, {
      timeout: 5000
    });
    const firstLine = stdout.split(/\r?\n/)[0]?.trim();
    return firstLine || null;
  } catch {
    return null;
  }
}

export async function getToolStatus(name: ToolName): Promise<ToolStatus> {
  const detected = detectTool(name);
  if (!detected) {
    return {
      name,
      installed: false,
      path: null,
      source: null,
      version: null
    };
  }
  const version = await getToolVersion(name, detected.path);
  return {
    name,
    installed: true,
    path: detected.path,
    source: detected.source,
    version
  };
}

export async function getToolStatuses(): Promise<ToolStatus[]> {
  return Promise.all(TOOL_NAMES.map((name) => getToolStatus(name)));
}

function getDownloadSpec(name: ToolName): { urls: string[]; isZip: boolean } {
  const isArm64 = process.arch === "arm64";
  switch (name) {
    case "yt-dlp":
      return {
        urls: [
          process.platform === "darwin" ?
            "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos"
          : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
        ],
        isZip: false
      };
    case "deno": {
      const target = isArm64 ? "aarch64-apple-darwin" : "x86_64-apple-darwin";
      return {
        urls: [
          `https://github.com/denoland/deno/releases/latest/download/deno-${target}.zip`
        ],
        isZip: true
      };
    }
    case "ffmpeg": {
      const arch = isArm64 ? "arm64" : "amd64";
      return {
        urls: [
          `https://ffmpeg.martin-riedl.de/redirect/latest/macos/${arch}/release/ffmpeg.zip`,
          `https://ffmpeg.martin-riedl.de/redirect/latest/macos/${arch}/snapshot/ffmpeg.zip`
        ],
        isZip: true
      };
    }
  }
}

async function fetchWithFallback(urls: string[]): Promise<Response> {
  const lang = getLanguage();
  let lastError: Error | null = null;
  for (const url of urls) {
    try {
      if (!url.startsWith("https://")) {
        throw new Error(translate(lang, "tools.errNonHttpsUrl", { url }));
      }
      const res = await fetch(url, { redirect: "follow" });
      if (res.url && !res.url.startsWith("https://")) {
        throw new Error(
          translate(lang, "tools.errNonHttpsRedirect", { url: res.url })
        );
      }
      if (res.ok && res.body) {
        return res;
      }
      lastError = new Error(
        translate(lang, "tools.errHttpStatus", { status: res.status, url })
      );
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }
  throw lastError || new Error(translate(lang, "tools.errNoDownloadUrl"));
}

async function validateZipArchive(
  zipPath: string,
  extractDir: string,
  lang: AppLanguage
): Promise<void> {
  const { stdout } = await execFileAsync("/usr/bin/zipinfo", ["-1", zipPath], {
    timeout: 30000
  });
  const entries = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const entry of entries) {
    if (entry.includes("\0") || entry.startsWith("/") || entry.startsWith("\\")) {
      throw new Error(translate(lang, "tools.errArchiveUnsafe"));
    }
    const resolved = path.resolve(extractDir, entry);
    if (resolved !== extractDir && !resolved.startsWith(extractDir + path.sep)) {
      throw new Error(translate(lang, "tools.errArchiveUnsafe"));
    }
  }
}

function findFileRecursive(dir: string, filename: string): string | null {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isFile() && entry.name === filename) {
      return fullPath;
    }
    if (entry.isDirectory()) {
      const found = findFileRecursive(fullPath, filename);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

export async function downloadTool(
  name: ToolName,
  onProgress?: (progress: ToolDownloadProgress) => void
): Promise<ToolStatus> {
  const lang = getLanguage();
  if (process.platform !== "darwin") {
    throw new Error(translate(lang, "tools.errMacOnly"));
  }

  fs.mkdirSync(MANAGED_BIN_DIR, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `patreon-dl-${name}-`));
  const destPath = path.join(MANAGED_BIN_DIR, name);
  const spec = getDownloadSpec(name);

  try {
    onProgress?.({
      name,
      stage: "downloading",
      percent: 0,
      message: translate(lang, "tools.progressDownloading", { name })
    });

    const response = await fetchWithFallback(spec.urls);
    const totalBytes = Number(response.headers.get("content-length") || 0);
    const downloadFile = path.join(
      tempDir,
      spec.isZip ? `${name}.zip` : name
    );

    let receivedBytes = 0;
    let lastReportedPercent = -1;
    const nodeStream = Readable.fromWeb(response.body as WebReadableStream);
    nodeStream.on("data", (chunk: Buffer) => {
      receivedBytes += chunk.length;
      if (totalBytes > 0) {
        const percent = Math.min(
          100,
          Math.floor((receivedBytes / totalBytes) * 100)
        );
        if (percent !== lastReportedPercent) {
          lastReportedPercent = percent;
          onProgress?.({
            name,
            stage: "downloading",
            percent,
            message: translate(lang, "tools.progressDownloadingPercent", {
              name,
              percent
            })
          });
        }
      }
    });

    await pipeline(nodeStream, fs.createWriteStream(downloadFile));

    let sourceBinary = downloadFile;
    if (spec.isZip) {
      onProgress?.({
        name,
        stage: "extracting",
        percent: null,
        message: translate(lang, "tools.progressExtracting", { name })
      });
      const extractDir = path.join(tempDir, "extract");
      fs.mkdirSync(extractDir, { recursive: true });
      await validateZipArchive(downloadFile, extractDir, lang);
      await execFileAsync("/usr/bin/unzip", ["-o", downloadFile, "-d", extractDir], {
        timeout: 60000
      });
      const extracted = findFileRecursive(extractDir, name);
      if (!extracted) {
        throw new Error(translate(lang, "tools.errArchiveMissing", { name }));
      }
      const stat = fs.lstatSync(extracted);
      const realExtractDir = fs.realpathSync(extractDir);
      const realExtracted = fs.realpathSync(extracted);
      if (
        !stat.isFile() ||
        stat.isSymbolicLink() ||
        !realExtracted.startsWith(realExtractDir + path.sep)
      ) {
        throw new Error(translate(lang, "tools.errArchiveUnsafe"));
      }
      sourceBinary = extracted;
    }

    const stagedDest = path.join(MANAGED_BIN_DIR, `.${name}.tmp-${process.pid}`);
    fs.copyFileSync(sourceBinary, stagedDest);
    fs.chmodSync(stagedDest, 0o755);
    fs.renameSync(stagedDest, destPath);

    onProgress?.({
      name,
      stage: "verifying",
      percent: null,
      message: translate(lang, "tools.progressVerifying", { name })
    });
    const version = await getToolVersion(name, destPath);
    if (!version) {
      fs.rmSync(destPath, { force: true });
      throw new Error(translate(lang, "tools.errVerifyFailed", { name }));
    }

    augmentMacOSPath();

    const status: ToolStatus = {
      name,
      installed: true,
      path: destPath,
      source: "managed",
      version
    };
    onProgress?.({
      name,
      stage: "done",
      percent: 100,
      message: translate(lang, "tools.progressDone", { name })
    });
    return status;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    onProgress?.({
      name,
      stage: "error",
      percent: null,
      message
    });
    throw error;
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

export async function removeManagedTool(name: ToolName): Promise<ToolStatus> {
  const exeName = process.platform === "win32" ? `${name}.exe` : name;
  const managedPath = path.join(MANAGED_BIN_DIR, exeName);
  if (fs.existsSync(managedPath)) {
    fs.rmSync(managedPath, { force: true });
  }
  return getToolStatus(name);
}
