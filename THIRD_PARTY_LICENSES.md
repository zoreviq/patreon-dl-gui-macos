# Third-Party Licenses

This application is an **unofficial macOS adaptation** based on [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui).

## 1. Upstream GUI Application

- **Project**: [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui)
- **Author**: Patrick Kan
- **License**: MIT License (declared in upstream `package.json` and `README.md`; preserved in [`LICENSE`](./LICENSE))

## 2. Core Downloader Library

- **Project**: [patrickkfkan/patreon-dl](https://github.com/patrickkfkan/patreon-dl)
- **Author**: Patrick Kan
- **License**: MIT License (full text copied to [`licenses/patreon-dl-LICENSE`](./licenses/patreon-dl-LICENSE))
- **Notice**: Full upstream third-party attribution copied to [`licenses/patreon-dl-NOTICE`](./licenses/patreon-dl-NOTICE) and summarized in root [`NOTICE`](./NOTICE)

Per `patreon-dl`'s `NOTICE` file, the following third-party components are included:

- **LightGallery** (https://www.lightgalleryjs.com/) — Copyright © 2016–2025, GNU General Public License v3.0 (GPLv3)
- **Fast-Copy** (https://github.com/planttheidea/fast-copy) — GNU General Public License v3.0 (GPLv3)
- **argv-split** (https://github.com/75lb/argv-split) — GNU General Public License v2.0 (GPLv2)
- **Bottleneck** (https://github.com/SGrondin/bottleneck) — BSD 2-Clause License

All other npm dependencies retain their respective licenses inside `node_modules`.

## 3. Optional External Tools (Downloaded on Demand by User)

To keep the `.dmg` installer compact and avoid redistributing GPL binaries inside the bundle, the following external tools are **not bundled** in the macOS installer. Users may install them via Homebrew or download them on demand from their official sources through the in-app **External Tools Manager**:

- **FFmpeg** (https://ffmpeg.org/) — Static macOS release/snapshot builds from https://ffmpeg.martin-riedl.de/ (GPL/LGPL depending on build configuration)
- **yt-dlp** (https://github.com/yt-dlp/yt-dlp) — Unlicense
- **Deno** (https://deno.com/) — MIT License

## 4. Electron & Chromium

This desktop application is packaged with [Electron](https://www.electronjs.org/) (MIT License) and embeds Chromium (BSD-style and various open-source licenses). Their full license notices are shipped inside the packaged Electron framework (`LICENSE` and `LICENSES.chromium.html`).

## 5. App Icon

- See [`assets/attributions.txt`](./assets/attributions.txt) (`electron.ico - icons-icons.com`).
