# patreon-dl-gui for macOS

**English** | [简体中文](./README.zh-CN.md)

An **unofficial macOS adaptation** of [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui) (an Electron GUI for [patreon-dl](https://github.com/patrickkfkan/patreon-dl)), packaged as ready-to-use `.dmg` / `.zip` installers for **Apple Silicon** (M-series / `arm64`) Macs (Intel Mac users can build from source).

> **Disclaimer**: This is an unofficial community adaptation of `patrickkfkan/patreon-dl-gui` (MIT License). Please report macOS packaging, localization, or adaptation issues to [zoreviq/patreon-dl-gui-macos](https://github.com/zoreviq/patreon-dl-gui-macos/issues) instead of the upstream repository.
>
> This app only downloads content your own Patreon account is authorized to access (public posts or creators you have an active subscription/purchase for). DRM-protected videos are skipped by default and cannot be played back even if force-downloaded.

---

## Download & Installation

1. Go to [Releases](https://github.com/zoreviq/patreon-dl-gui-macos/releases) and download the **Apple Silicon** (M-series / `arm64`) installer:
   - `patreon-dl-gui-*-arm64.dmg` (recommended) or `*-arm64-*.zip`
   - *(Prebuilt installers target Apple Silicon `arm64` only; Intel Mac users can build locally via [Building from Source](#building-from-source).)*
   - Optional integrity check: verify your download against `SHA256SUMS.txt` attached to the release (`shasum -a 256 -c SHA256SUMS.txt --ignore-missing`).
2. Open the `.dmg` and drag **patreon-dl-gui** into **Applications**.

### First Launch on macOS (Gatekeeper Notice)

Because these community builds are not notarized with a paid Apple Developer account, macOS may show *"cannot be opened because the developer cannot be verified"* or *"is damaged"* on first launch:

1. Try opening **patreon-dl-gui** once. If blocked, go to **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**.
2. Alternatively, after confirming you downloaded the build from this repository, run in Terminal:
   ```bash
   xattr -cr /Applications/patreon-dl-gui.app
   ```

---

## Quick Start Guide

1. **Log in**: Open the app and sign in to your Patreon account in the right-hand built-in browser.
2. **Navigate to a target**: Visit a creator's posts page (e.g., `/cw/<creator>` or `/<creator>/posts`), a single post, a collection, or a shop page. The left panel automatically fills **Target** and **Cookie**.
3. **Configure output & naming**:
   - Choose **Destination** under **Download**.
   - Customize creator folder, post folder, and media filename templates under **Output → File naming**.
4. **Filter by date & stop condition (optional)**:
   - Open **Include → Posts → Published** (or **Products → Published**) and pick **After**, **Before**, or **Between**.
   - Under **Download → Stop condition**, choose **Publish date of item out of specified range** when using **After** to stop crawling older posts early. *(Do not enable that stop condition when using **Before**.)*
5. **Install video tools (optional, one-time)**:
   - Click the **External Tools** icon in the toolbar (shows an orange dot when tools are missing) or open **Run → Manage External Tools...** to auto-detect or install **FFmpeg** (required for most Patreon videos), **yt-dlp** (for Vimeo / SproutVideo embeds), and **Deno** (optional sandbox for built-in YouTube downloads), including one-click **Install all missing**. If **FFmpeg** or **Deno** is missing when starting a download, the app prompts you to open External Tools.
6. **Start downloading**: Click the green **Play** button in the toolbar (or press `Cmd+Enter` on macOS / `F5` on other platforms). Once finished, click **Show in Finder** to open the output folder directly.
7. **Browse offline**: Click the **Offline Browser Console** icon in the toolbar or open **Run → Open Server Console (Browse Downloads)**, add your download directory, click **Start**, and open the local URL shown in the table to browse downloaded content in your browser (accessible to devices on your local network; avoid starting on untrusted public Wi-Fi).

> **Using with the CLI (Optional)**: If you prefer running downloads from the terminal, scripts, or scheduled jobs, you can use this app as a visual config generator—configure your target, cookie, filters, and naming rules in the GUI, export a `.conf` file via **File → Save** / **Save As** (or click **Preview** to copy the config), and pass it directly to the official [patreon-dl](https://github.com/patrickkfkan/patreon-dl) CLI:
> ```bash
> npx patreon-dl -c /path/to/your-config.conf
> ```

---

## Building from Source

### Prerequisites

- macOS (Apple Silicon or Intel)
- [Node.js](https://nodejs.org/) v22.12.0 or higher
- Xcode Command Line Tools (`xcode-select --install`)

### Build Steps

```bash
git clone https://github.com/zoreviq/patreon-dl-gui-macos.git
cd patreon-dl-gui-macos
npm install

# Run in development mode
npm run start

# Build macOS .app, .zip, and .dmg (output in out/make/)
npm run make
```

---

## Features & macOS Improvements

- **Built-in Browser Login & Auto-Capture**: Log in to Patreon inside the app window. Navigating to a creator page (`/cw/`, `/c/`, etc.), single post, collection, shop page, or custom domain automatically captures both the target URL and cookies (updated for Patreon's latest page layout)—no manual cookie copying or terminal commands required.
- **Bilingual UI (English / 简体中文)**: Automatically follows your macOS system language on first launch. Switch instantly anytime via **Language / 语言** in the top menu bar or the **中文 / EN** button in the toolbar (covers menus, toolbars, all configuration tabs, built-in help documentation, modals, native macOS dialogs, and the Server Console). Inline **`?` help icons** are enabled by default and remember your preference (toggle anytime via **Help → Show Help Icons**).
- **Per-Post Folders & 3-Level Custom Naming**: Organizes downloads by creator → post/product → media type by default, with visual templates (**Campaign directory**, **Content directory**, **Media file**) and duplicate-handling policies (**Skip**, **Overwrite**, **Save as copy**, **Save as copy if newer**).
- **Flexible Filtering & Stop Conditions**: Filter by subscription tier, media type, filename globs, and publish date range (**Include → Posts/Products → Published**), plus status caching and stop conditions (e.g., stop automatically when encountering previously downloaded posts or out-of-range dates).
- **In-App External Tools Manager**: Open from the toolbar **External Tools** icon (orange dot when missing) or **Run → Manage External Tools...** to auto-detect Homebrew / system `PATH` binaries or download official macOS builds of **FFmpeg** (Patreon videos), **yt-dlp** (Vimeo / SproutVideo embeds), and **Deno** (optional YouTube sandbox) on demand (verified with official SHA-256 checksums)—including **Install all missing** and pre-download prompts when **FFmpeg** or **Deno** is missing. Keeps the installer compact while downloading tools only when needed.
- **Offline Browsing Server Console**: Launch from the toolbar icon or **Run → Open Server Console (Browse Downloads)** to browse downloaded posts, collections, tags, and search results in your web browser (on your Mac or other devices on your home LAN)—no CLI needed. After a download completes, click **Show in Finder** to open the output folder in one step.
- **Native macOS Experience**: Includes proper **App**, **Edit** (`Cmd+C/V/X/A`), and **Window** menus, macOS shortcuts (`Cmd+Enter` to start download, `Cmd+W` to close tab, `Cmd+Shift+W` to close window, `Cmd+Q` to quit), an icon-only toolbar with instant shortcut tooltips, clamped split-pane resizing, and a multi-resolution Retina `.icns` icon.

---

## License & Third-Party Attributions

This repository's **source code** is licensed under the **MIT License**. Because the prebuilt `.dmg` / `.zip` installers include third-party dependencies listed under GPLv3 and GPLv2 in `NOTICE` (via `patreon-dl`), **prebuilt binary distributions** are distributed subject to those corresponding open-source license terms alongside the MIT License.

Please review all included license and attribution files:

- [`LICENSE`](./LICENSE): MIT License — preserves `Copyright (c) 2025 Patrick Kan` (upstream `patrickkfkan/patreon-dl-gui`) and `Copyright (c) 2026 zoreviq & Contributors` (macOS adaptation).
- [`NOTICE`](./NOTICE): Consolidated third-party attribution notice.
- [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md): Full breakdown of upstream repositories, bundled dependencies, Electron/Chromium, icon attribution, and on-demand external tools.
- [`licenses/patreon-dl-LICENSE`](./licenses/patreon-dl-LICENSE) & [`licenses/patreon-dl-NOTICE`](./licenses/patreon-dl-NOTICE): Exact license and notice files copied from `patrickkfkan/patreon-dl`.
- [`licenses/GPL-3.0.txt`](./licenses/GPL-3.0.txt) & [`licenses/GPL-2.0.txt`](./licenses/GPL-2.0.txt): Full texts of the GNU General Public License v3.0 and v2.0 for the third-party components referenced in `NOTICE`.

### Important Third-Party Notes

Per `patreon-dl`'s `NOTICE` file, the following third-party components are included in the core library:

- **LightGallery** — GNU General Public License v3.0 (GPLv3)
- **Fast-Copy** — GNU General Public License v3.0 (GPLv3)
- **argv-split** — GNU General Public License v2.0 (GPLv2)
- **Bottleneck** — BSD 2-Clause License

Optional external tools downloaded on demand via the **External Tools Manager** are **not bundled** inside the `.dmg` installer:

- **FFmpeg** — static macOS builds from `ffmpeg.martin-riedl.de` (GPL/LGPL depending on build configuration)
- **yt-dlp** — Unlicense
- **Deno** — MIT License

Special thanks to **Patrick Kan** for creating [patrickkfkan/patreon-dl](https://github.com/patrickkfkan/patreon-dl) and [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui).
