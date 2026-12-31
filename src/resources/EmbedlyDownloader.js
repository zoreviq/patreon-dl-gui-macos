const parseArgs = require("yargs-parser");
const spawn = require("@patrickkfkan/cross-spawn");
const path = require("path");

function isAllowedHttpURL(value) {
  if (!value || typeof value !== "string") {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * EmbedlyDownloader uses yt-dlp to download content embedded through Embedly:
 * - It obtains the video URL from 'embed.html' or 'embed.url' commandline args.
 *   The former ("player URL") is always preferable since it is what's actually played within
 *   the Patreon post, and furthermore 'embed.url' sometimes returns "Page not found" (see
 *   issue: https://github.com/patrickkfkan/patreon-dl/issues/65) or a password-protected page.
 * - The URL is passed to yt-dlp.
 * - yt-dlp downloads the video from URL and saves it to 'dest.dir'. The filename is determined by the specified
 *   format '%(title)s.%(ext)s' (see: https://github.com/yt-dlp/yt-dlp?tab=readme-ov-file#output-template).
 * - Fallback to embed URL if player URL fails to download.
 */

class EmbedlyDownloader {
  /**
   *
   * @param {*} provider Name of the provider.
   * @param {*} srcHostname Hostname of the embedded source URL.
   * @param {string[]} allowedHostnames Additional allowed hostnames (including subdomains) for embedURL fallback.
   */
  constructor(provider, srcHostname, allowedHostnames = []) {
    this.provider = provider;
    this.srcHostname = srcHostname;
    this.allowedHostnames = Array.from(
      new Set(
        [srcHostname, ...allowedHostnames]
          .filter(Boolean)
          .map((h) => h.toLowerCase())
      )
    );
  }

  isAllowedProviderURL(value) {
    if (!isAllowedHttpURL(value)) {
      return false;
    }
    if (this.allowedHostnames.length === 0) {
      return true;
    }
    try {
      const hostname = new URL(value).hostname.toLowerCase();
      return this.allowedHostnames.some(
        (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
      );
    } catch {
      return false;
    }
  }

  getPlayerURL(html) {
    if (!html) {
      return null;
    }

    const regex = /src="(\/\/cdn\.embedly\.com\/widgets.+?)"/g;
    const match = regex.exec(html);
    if (match && match[1]) {
      const embedlyURL = match[1];
      console.log("Found Embedly URL from embed HTML:", embedlyURL);
      let embedlySrc;
      try {
        const urlObj = new URL(`https:${embedlyURL}`);
        embedlySrc = urlObj.searchParams.get("src");
      } catch (error) {
        console.error("Error parsing Embedly URL:", error);
      }
      try {
        if (!isAllowedHttpURL(embedlySrc)) {
          console.warn(
            `Blocked Embedly src with disallowed protocol or invalid URL: "${embedlySrc}"`
          );
          return null;
        }
        const embedlySrcObj = new URL(embedlySrc);
        if (!this.srcHostname) {
          console.log(
            `Got Embedly src "${embedlySrc}" - assume it is ${this.provider} player URL since no hostname was specified`
          );
        } else if (embedlySrcObj.hostname === this.srcHostname) {
          console.log(
            `Got ${this.provider} player URL from Embedly src: ${embedlySrc}`
          );
        } else {
          console.warn(
            `Embedly src "${embedlySrc}" does not correspond to ${this.provider} player URL - ignoring`
          );
          return null;
        }
        return embedlySrc;
      } catch (error) {
        console.error(`Error parsing Embedly src "${embedlySrc}":`, error);
      }
    }

    return null;
  }

  getCommandString(cmd, args) {
    const quotedArgs = args.map((arg) =>
      arg.includes(" ") ? `"${arg}"` : arg
    );
    return [cmd, ...quotedArgs].join(" ");
  }

  async download(url, o, videoPassword, ytdlpPath, ytdlpArgs) {
    if (!this.isAllowedProviderURL(url)) {
      throw Error(`Refusing disallowed ${this.provider} video URL "${url}"`);
    }
    let proc;
    const ytdlp = ytdlpPath || "yt-dlp";
    const parsedYtdlpArgs = parseArgs(ytdlpArgs);
    try {
      return await new Promise((resolve, reject) => {
        let settled = false;
        const args = [];
        if (!parsedYtdlpArgs["o"] && !parsedYtdlpArgs["output"]) {
          args.push("-o", o);
        }
        if (!parsedYtdlpArgs["referrer"]) {
          args.push("--add-header", "Referer: https://patreon.com/");
        }
        args.push(...ytdlpArgs);
        const printArgs = [...args];
        if (videoPassword && !parsedYtdlpArgs["video-password"]) {
          args.push("--video-password", videoPassword);
          printArgs.push("--video-password", "******");
        }
        args.push("--", url);
        printArgs.push("--", url);

        console.log(`Command: ${this.getCommandString(ytdlp, printArgs)}`);
        proc = spawn(ytdlp, args);

        proc.stdout?.on("data", (data) => {
          console.log(data.toString());
        });

        proc.stderr?.on("data", (data_1) => {
          console.error(data_1.toString());
        });

        proc.on("error", (err) => {
          if (settled) {
            return;
          }
          settled = true;
          reject(err);
        });

        proc.on("exit", (code) => {
          if (settled) {
            return;
          }
          settled = true;
          resolve(code);
        });
      });
    } finally {
      if (proc) {
        proc.removeAllListeners();
        proc.stdout?.removeAllListeners();
        proc.stderr?.removeAllListeners();
      }
    }
  }

  async start() {
    const args = parseArgs(process.argv.slice(2), {
      string: ["o", "embed-html", "embed-url", "video-password", "yt-dlp"]
    });
    const {
      o: _o,
      "embed-html": _embedHTML,
      "embed-url": _embedURL,
      "video-password": _videoPassword,
      "yt-dlp": _ytdlpPath
    } = args;
    const o = typeof _o === "string" && _o.trim() ? path.resolve(_o.trim()) : null;
    const embedHTML = typeof _embedHTML === "string" ? _embedHTML.trim() : null;
    const embedURL = typeof _embedURL === "string" ? _embedURL.trim() : null;
    const videoPassword =
      typeof _videoPassword === "string" ? _videoPassword : null;
    const ytdlpPath =
      typeof _ytdlpPath === "string" && _ytdlpPath.trim() ?
        path.resolve(_ytdlpPath.trim())
      : null;
    const ytdlpArgs = args["_"];

    if (!o) {
      throw Error("No output file specified");
    }

    if (!embedHTML && !embedURL) {
      throw Error("No embed HTML or URL provided");
    }

    const playerURL = this.getPlayerURL(embedHTML);
    const validEmbedURL =
      embedURL && this.isAllowedProviderURL(embedURL) ? embedURL : null;
    if (embedURL && !validEmbedURL) {
      console.warn(
        `Blocked embed URL "${embedURL}" not matching allowed ${this.provider} domains`
      );
    }
    const _url = playerURL || validEmbedURL;

    if (!_url || !this.isAllowedProviderURL(_url)) {
      throw Error(`Failed to obtain a valid ${this.provider} HTTP(S) video URL`);
    }

    console.log(`Going to download video from "${_url}"`);
    let code = await this.download(
      _url,
      o,
      videoPassword,
      ytdlpPath,
      ytdlpArgs
    );
    if (code !== 0 && _url !== validEmbedURL && validEmbedURL) {
      console.log(`Download failed - retrying with embed URL "${validEmbedURL}"`);
      return await this.download(
        validEmbedURL,
        o,
        videoPassword,
        ytdlpPath,
        ytdlpArgs
      );
    }

    return code;
  }
}

module.exports = EmbedlyDownloader;
