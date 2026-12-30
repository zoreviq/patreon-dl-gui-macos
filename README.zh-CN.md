# patreon-dl-gui for macOS

[English](./README.md) | **简体中文**

这是一个基于 [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui)（[patreon-dl](https://github.com/patrickkfkan/patreon-dl) 的 Electron 图形界面）制作的**非官方 macOS 适配版本**，提供开箱即用的 **Apple Silicon（M 系列芯片 / `arm64`）** `.dmg` / `.zip` 安装包（Intel Mac 用户可自行从源码构建）。

> **免责声明**：本项目是基于 `patrickkfkan/patreon-dl-gui`（MIT 协议）制作的非官方社区适配版本。如遇 macOS 打包、汉化或适配问题，请在 [zoreviq/patreon-dl-gui-macos](https://github.com/zoreviq/patreon-dl-gui-macos/issues) 反馈，请勿直接打扰原项目作者。
>
> 本软件仅能下载你自己的 Patreon 账号有权访问的内容（公开帖子，或你已订阅/购买的创作者内容）。受 DRM 保护的视频默认会自动跳过，即使强制下载也无法正常播放。

---

## 下载与安装

1. 前往 [Releases](https://github.com/zoreviq/patreon-dl-gui-macos/releases) 页面，下载 **Apple Silicon（M 系列芯片 / `arm64`）** 安装包：
   - `patreon-dl-gui-*-arm64.dmg`（推荐）或 `*-arm64-*.zip`
   - *（预编译安装包仅提供 Apple Silicon `arm64` 版本；Intel Mac 用户可参考下方[从源码构建](#从源码构建)自行打包。）*
2. 打开 `.dmg`，将 **patreon-dl-gui** 拖入 **应用程序（Applications）** 文件夹。

### macOS 首次打开提示（Gatekeeper 说明）

由于社区构建版本未使用付费 Apple Developer 账号公证，首次打开时 macOS 可能会提示“无法验证开发者”或“已损坏”：

1. 先将 **patreon-dl-gui.app** 拖入 **应用程序（Applications）**。
2. 尝试双击打开一次；若被拦截，打开 **系统设置 → 隐私与安全性**，向下滚动点击 **仍要打开（Open Anyway）**。
3. 或者在确认安装包来自本仓库后，在终端执行一次：
   ```bash
   xattr -cr /Applications/patreon-dl-gui.app
   ```

---

## 快速上手指南

1. **登录账号**：打开软件，在右侧内置浏览器中登录你的 Patreon 账号。
2. **访问目标页面**：打开创作者主页（如 `/cw/<creator>` 或 `/<creator>/posts`）、单篇帖子、合集或商店页面，左侧会自动填入 **下载目标** 与 **Cookie**。
3. **设置目录与命名**：
   - 在 `下载设置` 中选择 **保存目录**。
   - 在 **`输出与命名 → 文件夹与命名`** 中自定义创作者目录、帖子/商品目录和媒体文件名模板。
4. **按日期筛选与停止条件（可选）**：
   - 打开 **`包含内容 → 帖子 → 发布时间`**（或 **`商品 → 发布时间`**），选择「晚于」「早于」或「时间范围」。
   - 当使用「晚于」抓取近期新帖时，可在 `下载设置 → 停止条件` 中选择 **「发布日期超出指定范围时停止」** 以提前结束翻页。*（使用「早于」抓旧帖时请勿开启此停止条件。）*
5. **安装视频依赖工具（可选，仅需一次）**：
   - 打开 **`运行 → 外部工具管理`**，自动探测或一键安装 **FFmpeg**（下载大多数 Patreon 站内视频需要）、**yt-dlp**（下载 Vimeo / SproutVideo 嵌入视频需要）和 **Deno**（内置 YouTube 下载器推荐沙箱）。
6. **开始下载**：点击工具栏的 **播放** 按钮（或按 `F5`）。
7. **离线浏览**：打开 **`运行 → 打开离线浏览控制台（浏览已下载内容）`**，添加下载目录并点击 **启动**，点击表格中生成的本地链接即可在浏览器中离线回看。

> **配合命令行使用（可选）**：如果你习惯在终端、脚本或定时任务中运行下载，可以把本软件当作可视化配置生成器——在界面中自动捕获目标与 Cookie 并选好筛选和命名规则，通过 **`文件 → 保存`** / **`另存为`** 导出 `.conf` 文件（或点击 **`预览`** 直接复制配置内容），即可直接交给官方 [patreon-dl](https://github.com/patrickkfkan/patreon-dl) CLI 运行：
> ```bash
> npx patreon-dl -c /path/to/your-config.conf
> ```

---

## 功能特性与 macOS 改进

- **内置浏览器登录与自动捕获**：直接在软件窗口内登录 Patreon，浏览到创作者主页、单篇帖子、合集或商店页面时自动识别下载目标和 Cookie，无需手动复制 Cookie 或敲命令行。
- **修复自动捕获目标失败问题**：针对 Patreon 的 Next.js 流式页面改版补齐了 URL 兜底解析与 `did-finish-load` 监听，支持 `/cw/<creator>`、`/c/<creator>`、`/<creator>`、`/posts/<slug-id>`、`/collection/<id>`、`/user?u=<id>`、商店页面以及自定义域名。
- **中英双语界面（English / 简体中文）**：首次启动自动跟随 macOS 系统语言，也可随时通过顶部菜单 **`Language / 语言`** 或工具栏右上角 **`中文 / EN`** 按钮一键实时切换（覆盖菜单、工具栏、全部配置页、弹窗、系统原生提示框以及离线浏览控制台）。
- **分帖建文件夹与三层自定义命名**：默认按「创作者 → 帖子/商品 → 媒体类型」自动整理目录，提供可视化命名模板（创作者目录、帖子/商品目录、媒体文件名）和重复文件处理策略（跳过、覆盖、另存副本、仅较新时另存副本）。
- **精细筛选与停止条件**：支持按订阅等级（Tier）、媒体类型、文件名通配符和发布时间范围（`包含内容 → 帖子/商品 → 发布时间`）筛选，并支持状态缓存与停止条件（如遇到已下载内容或超出日期范围时自动停止）。
- **内置外部工具管理器**：通过顶部菜单 **`运行 → 外部工具管理`** 自动探测 Homebrew / 系统 `PATH` 中的工具，或按需一键下载官方 macOS 版 **FFmpeg**（Patreon 站内视频）、**yt-dlp**（Vimeo / SproutVideo 嵌入视频）和 **Deno**（内置 YouTube 下载器可选安全沙箱）。这样既保持 `.dmg` 安装包精简，也避免在安装包内直接捆绑 GPL 版 FFmpeg。
- **离线浏览控制台**：直接从菜单栏打开 **`运行 → 打开离线浏览控制台（浏览已下载内容）`**，添加下载目录后即可在浏览器里按创作者、合集、标签和搜索离线回看，无需命令行。
- **原生 macOS 体验**：补全 `应用`、`编辑`（支持 `Cmd+C/V/X/A`）、`窗口` 和 `Cmd+Q` 菜单，提供多分辨率 Retina `.icns` 图标，并通过 GitHub Actions 自动构建 Apple Silicon（`arm64`）安装包。

---

## 从源码构建

### 环境要求

- macOS（Apple Silicon 或 Intel）
- [Node.js](https://nodejs.org/) v22.12.0 及以上
- Xcode Command Line Tools（`xcode-select --install`）

### 构建步骤

```bash
git clone https://github.com/zoreviq/patreon-dl-gui-macos.git
cd patreon-dl-gui-macos
npm install

# 开发模式运行
npm run start

# 打包 macOS .app、.zip 和 .dmg（产物位于 out/make/）
npm run make
```

推送 `v*` 标签后，GitHub Actions 会自动构建 Apple Silicon（`arm64`）安装包并发布 Release（详见 [`.github/workflows/macos-release.yml`](./.github/workflows/macos-release.yml)）。

---

## 开源协议与第三方致谢

本仓库的**源代码**采用 **MIT 协议**。由于预编译的 `.dmg` / `.zip` 安装包打包了 `patreon-dl` 及其 `NOTICE` 中列出的 GPLv3 / GPLv2 第三方依赖，**预编译二进制安装包**的整体分发同时受对应开源协议条款约束。

请参阅随附的全部许可与声明文件：

- **[`LICENSE`](./LICENSE)**：MIT 协议 — 完整保留 `Copyright (c) 2025 Patrick Kan`（上游 `patrickkfkan/patreon-dl-gui`）及 `Copyright (c) 2026 zoreviq & Contributors`（macOS 适配部分）。
- **[`NOTICE`](./NOTICE)**：汇总的第三方组件声明文件。
- **[`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md)**：上游仓库、内置依赖、Electron/Chromium、应用图标及按需下载外部工具的完整许可清单。
- **[`licenses/patreon-dl-LICENSE`](./licenses/patreon-dl-LICENSE)** 与 **[`licenses/patreon-dl-NOTICE`](./licenses/patreon-dl-NOTICE)**：直接复制自 `patrickkfkan/patreon-dl` 的原始许可与声明文件。
- **[`licenses/GPL-3.0.txt`](./licenses/GPL-3.0.txt)** 与 **[`licenses/GPL-2.0.txt`](./licenses/GPL-2.0.txt)**：`NOTICE` 中所涉第三方组件对应的 GNU GPLv3 / GPLv2 许可证全文。

### 重要第三方组件说明

根据 `patreon-dl` 的 `NOTICE` 文件，其核心库包含以下第三方组件：

- **LightGallery** — GNU General Public License v3.0 (GPLv3)
- **Fast-Copy** — GNU General Public License v3.0 (GPLv3)
- **argv-split** — GNU General Public License v2.0 (GPLv2)
- **Bottleneck** — BSD 2-Clause License

通过 **外部工具管理器** 按需下载的外部工具**未捆绑**在 `.dmg` 安装包内：

- **FFmpeg** — 来自 `ffmpeg.martin-riedl.de` 的 macOS 静态构建（GPL/LGPL，视构建配置而定）
- **yt-dlp** — Unlicense
- **Deno** — MIT 协议

特别感谢 **Patrick Kan** 开发了 [patrickkfkan/patreon-dl](https://github.com/patrickkfkan/patreon-dl) 与 [patrickkfkan/patreon-dl-gui](https://github.com/patrickkfkan/patreon-dl-gui)。
