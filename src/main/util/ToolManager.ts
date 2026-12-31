import crypto from "crypto";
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
const MAX_TOOL_DOWNLOAD_BYTES = 300 * 1024 * 1024;
const MACHO_MAGICS = new Set([0xfeedfacf, 0xcffaedfe, 0xcafebabe, 0xbebafeca]);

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
  const merged = Array.from(new Set([...existing, ...extra]));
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

async function fetchHttpsManualRedirects(
  initialUrl: string,
  lang: AppLanguage,
  maxRedirects = 10
): Promise<{ response: Response; visitedUrls: string[] }> {
  let currentUrl = initialUrl;
  const visitedUrls = [initialUrl];
  for (let redirects = 0; redirects <= maxRedirects; redirects++) {
    if (!currentUrl.startsWith("https://")) {
      throw new Error(
        redirects === 0 ?
          translate(lang, "tools.errNonHttpsUrl", { url: currentUrl })
        : translate(lang, "tools.errNonHttpsRedirect", { url: currentUrl })
      );
    }
    const res = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(30000)
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get("location");
      if (!location) {
        return { response: res, visitedUrls };
      }
      if (redirects === maxRedirects) {
        throw new Error(
          translate(lang, "tools.errTooManyRedirects", { url: initialUrl })
        );
      }
      const nextUrl = new URL(location, currentUrl).toString();
      if (!nextUrl.startsWith("https://")) {
        throw new Error(
          translate(lang, "tools.errNonHttpsRedirect", { url: nextUrl })
        );
      }
      visitedUrls.push(nextUrl);
      currentUrl = nextUrl;
      continue;
    }
    return { response: res, visitedUrls };
  }
  throw new Error(
    translate(lang, "tools.errTooManyRedirects", { url: initialUrl })
  );
}

async function fetchWithFallback(
  urls: string[]
): Promise<{ response: Response; visitedUrls: string[] }> {
  const lang = getLanguage();
  let lastError: Error | null = null;
  for (const url of urls) {
    try {
      const { response, visitedUrls } = await fetchHttpsManualRedirects(
        url,
        lang
      );
      if (response.ok && response.body) {
        return { response, visitedUrls };
      }
      lastError = new Error(
        translate(lang, "tools.errHttpStatus", { status: response.status, url })
      );
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }
  throw lastError || new Error(translate(lang, "tools.errNoDownloadUrl"));
}

function resolveChecksumSpec(
  name: ToolName,
  visitedUrls: string[]
): { checksumUrl: string; assetName: string } | null {
  switch (name) {
    case "yt-dlp": {
      for (const u of visitedUrls) {
        const m =
          /^(https:\/\/github\.com\/yt-dlp\/yt-dlp\/releases\/download\/[^/]+\/)([^/?#]+)$/.exec(
            u
          );
        if (m) {
          return { checksumUrl: `${m[1]}SHA2-256SUMS`, assetName: m[2] };
        }
      }
      const fallbackAsset = path.posix.basename(
        new URL(visitedUrls[0]).pathname
      );
      return {
        checksumUrl:
          "https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS",
        assetName: fallbackAsset
      };
    }
    case "deno": {
      for (const u of visitedUrls) {
        const m =
          /^(https:\/\/github\.com\/denoland\/deno\/releases\/download\/[^/]+\/(deno-[^/?#]+\.zip))$/.exec(
            u
          );
        if (m) {
          return { checksumUrl: `${m[1]}.sha256sum`, assetName: m[2] };
        }
      }
      const fallbackAsset = path.posix.basename(
        new URL(visitedUrls[0]).pathname
      );
      return {
        checksumUrl: `${visitedUrls[0]}.sha256sum`,
        assetName: fallbackAsset
      };
    }
    case "ffmpeg": {
      for (let i = visitedUrls.length - 1; i >= 0; i--) {
        const m =
          /^(https:\/\/ffmpeg\.martin-riedl\.de\/download\/[^?#]+\/ffmpeg\.zip)$/.exec(
            visitedUrls[i]
          );
        if (m) {
          return { checksumUrl: `${m[1]}.sha256`, assetName: "ffmpeg.zip" };
        }
      }
      return null;
    }
  }
}

export function parseSha256Checksum(
  text: string,
  assetName: string
): string | null {
  // eslint-disable-next-line no-control-regex
  const clean = text.replace(/\x1b\[[0-9;]*m/g, "");
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    const m = /^([a-fA-F0-9]{64})\s+\*?(\S+)$/.exec(line);
    if (m && path.posix.basename(m[2]) === assetName) {
      return m[1].toLowerCase();
    }
  }
  if (lines.length === 1 && /^[a-fA-F0-9]{64}$/.test(lines[0])) {
    return lines[0].toLowerCase();
  }
  return null;
}

async function fetchExpectedSha256(
  name: ToolName,
  visitedUrls: string[],
  lang: AppLanguage
): Promise<string> {
  const spec = resolveChecksumSpec(name, visitedUrls);
  if (!spec) {
    throw new Error(translate(lang, "tools.errChecksumFetch", { name }));
  }
  const { response } = await fetchHttpsManualRedirects(spec.checksumUrl, lang);
  if (!response.ok) {
    throw new Error(translate(lang, "tools.errChecksumFetch", { name }));
  }
  const text = await response.text();
  if (text.length > 256 * 1024) {
    throw new Error(translate(lang, "tools.errChecksumFetch", { name }));
  }
  const expected = parseSha256Checksum(text, spec.assetName);
  if (!expected) {
    throw new Error(translate(lang, "tools.errChecksumFetch", { name }));
  }
  return expected;
}

function validateMacOSExecutableHeader(
  name: ToolName,
  filePath: string,
  lang: AppLanguage
): void {
  const header = Buffer.alloc(4);
  const fd = fs.openSync(filePath, "r");
  let bytesRead = 0;
  try {
    bytesRead = fs.readSync(fd, header, 0, 4, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (bytesRead < 4) {
    throw new Error(translate(lang, "tools.errInvalidBinary", { name }));
  }
  const magic = header.readUInt32BE(0);
  const isMachO = MACHO_MAGICS.has(magic);
  const isShebang = header[0] === 0x23 && header[1] === 0x21;
  if (isMachO || (name === "yt-dlp" && isShebang)) {
    return;
  }
  throw new Error(translate(lang, "tools.errInvalidBinary", { name }));
}

async function validateZipArchive(
  zipPath: string,
  extractDir: string,
  lang: AppLanguage
): Promise<void> {
  const { stdout: detailOut } = await execFileAsync(
    "/usr/bin/zipinfo",
    ["-s", zipPath],
    { timeout: 30000 }
  );
  const detailLines = detailOut.split(/\r?\n/);
  for (const line of detailLines) {
    if (/^\s*l[rwxstST-]{9}\s/.test(line)) {
      throw new Error(translate(lang, "tools.errArchiveUnsafe"));
    }
  }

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

  fs.mkdirSync(MANAGED_BIN_DIR, { recursive: true, mode: 0o700 });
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

    const { response, visitedUrls } = await fetchWithFallback(spec.urls);
    const totalBytes = Number(response.headers.get("content-length") || 0);
    if (totalBytes > MAX_TOOL_DOWNLOAD_BYTES) {
      throw new Error(translate(lang, "tools.errDownloadTooLarge"));
    }
    const downloadFile = path.join(
      tempDir,
      spec.isZip ? `${name}.zip` : name
    );

    const sha256 = crypto.createHash("sha256");
    let receivedBytes = 0;
    let lastReportedPercent = -1;
    const nodeStream = Readable.fromWeb(response.body as WebReadableStream);
    nodeStream.on("data", (chunk: Buffer) => {
      receivedBytes += chunk.length;
      if (receivedBytes > MAX_TOOL_DOWNLOAD_BYTES) {
        nodeStream.destroy(
          new Error(translate(lang, "tools.errDownloadTooLarge"))
        );
        return;
      }
      sha256.update(chunk);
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

    onProgress?.({
      name,
      stage: "verifying",
      percent: null,
      message: translate(lang, "tools.progressVerifying", { name })
    });
    const expectedSha256 = await fetchExpectedSha256(name, visitedUrls, lang);
    const actualSha256 = sha256.digest("hex").toLowerCase();
    if (actualSha256 !== expectedSha256) {
      throw new Error(translate(lang, "tools.errChecksumMismatch", { name }));
    }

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

    validateMacOSExecutableHeader(name, sourceBinary, lang);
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
