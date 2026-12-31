# AGENTS.md

`zoreviq/patreon-dl-gui-macos` 的维护者与 AI 协作指南。

## 仓库概览

- **当前仓库（`origin`）**：`zoreviq/patreon-dl-gui-macos` —— 非官方 macOS 适配版本（默认分支：`main`）。
- **上游仓库（`upstream`）**：`patrickkfkan/patreon-dl-gui`（跟踪 `upstream/master`；核心下载引擎为 `patreon-dl`）。
- **预编译安装包范围**：仅发布 **Apple Silicon（`arm64`）** 的 `.dmg` / `.zip` 安装包；Intel Mac（`x64`）用户可参考文档本地执行 `npm run make` 从源码构建。

## 核心架构与 macOS 适配要点

- **构建与打包**：Electron 38 + Vite + Electron Forge（[`forge.config.mts`](./forge.config.mts)）。`postPackage` 钩子会校验根目录 `node_modules` 与 [`misc/runtime-deps/package.json`](./misc/runtime-deps/package.json) 的版本一致性，复制 `package.json` 与 [`misc/runtime-deps/package-lock.json`](./misc/runtime-deps/package-lock.json) 至 `<App>.app/Contents/Resources`，执行确定性 `npm ci --omit=dev`，针对打包后的 Electron ABI 与架构重新编译 `better-sqlite3`，完成后删除临时 `package-lock.json`。`patreon-dl-embed` 通过 `@yao-pkg/pkg` 以 `node22` 目标编译；`vite.preload.config.ts` 输出 CommonJS（`.cjs`）preload 以支持全视图 `sandbox: true`。
- **外部工具管理器**：`src/main/util/ToolManager.ts` + `src/main/ui/modals/ExternalToolsModal.tsx`。`augmentMacOSPath()` 将候选目录追加到系统 `PATH` 末尾（避免劫持系统命令；`detectTool()` 仍优先查找 `APP_DATA_PATH/bin`）。按需下载 `ffmpeg`（带 `release` → `snapshot` 自动回退）、`yt-dlp` 与 `deno` 至应用数据目录（`APP_DATA_PATH/bin`），全程强制逐跳 HTTPS（`redirect: "manual"`、上限 300 MB）、官方 **SHA-256** 校验（`yt-dlp` `SHA2-256SUMS`、`deno` `.sha256sum`、`ffmpeg` `.sha256`）、`zipinfo -s` 符号链接与 Zip Slip 校验，以及赋权前 Mach-O / `#!` 可执行头检查。支持一键批量安装全部缺失工具、通过 `externalToolStatusesChanged` 实时同步工具栏橙点提示，以及下载前缺失 `FFmpeg` / `Deno` 弹窗引导。**不要**把 GPL 版 FFmpeg 打包进 `.dmg`。
- **浏览器自动捕获目标**：`src/main/PatreonPageAnalyzer.ts` + `src/main/views/browser/WebBrowserView.ts`。针对 Patreon 新版页面补充了 URL 兜底解析与 `did-finish-load` 监听（支持 `/cw/`、`/c/`、`/posts/`、`/collection/`、`/shop`、`/user?u=` 及自定义域名）。
- **中英双语界面与帮助文档（EN / 简体中文）**：`src/common/i18n/`、`src/common/config/LanguageSettings.ts`、`src/common/ui/contexts/LanguageProvider.tsx`、`src/main/assets/help/zh-CN/`、`src/main/config/UISettings.ts`。覆盖菜单栏、工具栏、全部配置页、内置配置项帮助文档、弹窗、原生 Electron 对话框与离线浏览控制台；`showHelpIcons` 默认 `true` 并持久化至 `APP_DATA_PATH/UISettings.json`。
- **原生 macOS 交互与工具栏**：`src/common/ui/components/ToolbarButton.tsx` 使用 `react-tooltip` 提供带快捷键徽标的即时暗色悬浮提示（`WebBrowserToolbar.tsx` 需传 `useNativeTooltip` 以防被原生 `WebBrowserView` 遮挡）；快捷键适配 macOS（`Cmd+Return` 开始下载、`Cmd+W` 关闭当前标签、`Cmd+Shift+W` 关闭窗口、`Cmd+Q` 退出）；`src/main/ui/App.tsx` 钳制分栏宽度（默认 `560px`、编辑区最小 `520px`、浏览器区最小 `420px`、窗口最小 `960×620`）；`DownloaderModal.tsx` 结束后支持一键在 Finder 中打开输出目录。
- **离线浏览控制台**：`src/server-console/ServerConsoleProcess.ts`。以独立子进程（`--server-console`）启动，避免与主窗口的 `ipcMain` 通道冲突。`ServerConsoleApp.tsx` 在工具栏下方常驻双语提示条（`server.lanNotice`），提醒运行中的服务免密暴露于局域网且勿挂载来源不明的归档目录。
- **安全规范**：
  - **渲染进程沙箱与 IPC 隔离**：`EditorView`、`ModalView`、`ServerConsoleWindow` 均开启 `sandbox: true`、`contextIsolation: true`、`nodeIntegration: false`（配合 `.cjs` preload），绑定 `will-navigate` 与 `setWindowOpenHandler` 拒绝非预期跳转与弹窗；`RendererAPI.ts` 强制校验 IPC 通道白名单，`ProcessBase.ts` 校验 `event.sender`、主 Frame 及打包环境 `file://` 来源。
  - **内置浏览器与会话清理（`WebBrowserView.ts` / `MainWindow.ts`）**：官方域名判断统一通过 `URL` 解析校验 `patreon.com` / `*.patreon.com`（禁用 `startsWith(PATREON_URL)` 前缀匹配）；同时拦截 `will-navigate` 与 `will-redirect` 中的非 HTTP(S) 协议；子窗口（`window.open`）必须继承当前代理 `partition` 并在 `did-create-window` 中补绑导航与嵌套弹窗拦截；`clearSessionData()` 同步清理活跃视图、`defaultSession` 及 `Partitions/` 下全部历史代理分区；打包生产环境忽略 `--ignore-certificate-errors` 启动参数。
  - **外部链接、帮助文档与日志脱敏**：外部链接统一经 `src/common/util/ExternalURL.ts` 校验 `http:` / `https:`；帮助文件读取校验目录边界（`src/main/util/Help.ts`），`HelpModal.tsx` 通过 `allowedElements` 白名单限制 `rehypeRaw` 允许渲染的 HTML 标签；不可信字符串渲染前必须转义（`WebBrowserView.ts`、`DownloaderConsoleLogger.ts`），下载确认预览（`DownloadEvents.ts`）需对 `cookie` 与 `--video-password` 脱敏。
  - **外部工具下载与解压安全（`ToolManager.ts`）**：`redirect: "manual"` 逐跳强制 HTTPS（最多 10 次重定向、上限 300 MB），流式计算并强制比对官方 SHA-256 摘要，解压前通过 `zipinfo -s` 拒绝符号链接条目、`zipinfo -1` 拒绝路径穿越，赋权执行前校验 Mach-O / `#!` 魔数，`APP_DATA_PATH/bin` 权限设为 `0o700`。
  - **嵌入视频辅助器与参数转义（`src/resources/EmbedlyDownloader.js`、`Downloader.ts`）**：对 `playerURL` 与 `embedURL`（含失败回退）统一校验 `http:` / `https:` 与预期平台域名白名单（`vimeo.com`、`sproutvideo.com` 及其子域），传给 `yt-dlp` 的 URL 前强制加 `"--"`；`Downloader.ts` 使用匹配 `argv-split` 语义的 `quoteForArgvSplit` 转义参数并转发 `embed.downloader.others`。
  - **配置文件加载、序列化与凭据权限（`FileLoader.ts`、`FileConfig.ts`、`YouTubeConfigurator.ts`）**：限制 `.conf` 体积上限 1 MB，调用 `parser.get(..., true)` 禁用 `configparser` 递归插值防 DoS；加载非信任 `.conf`（仅 `DefaultConfig.ts` 传 `{ trusted: true }`）时无条件强制 `no.prompt = false`，检测自定义可执行路径、`exec` 或 `helper.ytdlp.args` 时置顶命令警告，检测自定义代理或关闭 TLS 校验时置顶代理警告且不自动对浏览器启用代理；INI 序列化剥离换行与节名控制字符；配置文件与 `YouTubeCredentials.json` 权限收紧为 `0o600`（`APP_DATA_PATH` 为 `0o700`）。
  - **本地渲染页 CSP 与打开目录加固**：`editor/index.html`、`modal/index.html`、`server-console/index.html` CSP 收紧为 `'self'` 并显式声明 `object-src 'none'; base-uri 'none'; form-action 'none';`；`SupportEvents.ts` 的 `openDirectory` 同时通过 `lstatSync` 与 `realpathSync` 拒绝末级及父级符号链接，并在 macOS 上拦截 `.app` / `.pkg` / `.mpkg` / `.workflow` / `.action` / `.prefpane` / `.saver` / `.qlgenerator` / `.download` / `.appdownload` / `.bundle` / `.xpc` / `.osax` 等包类型及 `.app` 内部路径。

## 构建与校验命令

```bash
# 类型检查与 Lint
npx tsc --noEmit
npm run lint

# 开发模式运行
npm run start

# 打包 macOS .app、.zip 与 .dmg（产物位于 out/make/）
npm run make
```

## 发版与 CI 工作流

- **工作流文件**：[`.github/workflows/macos-release.yml`](./.github/workflows/macos-release.yml)（`macos-15`，`arm64`）。所有第三方 GitHub Actions 均固定为 40 位 Commit SHA；顶层权限收敛为 `contents: read`（仅 `release` Job 授予 `contents: write`）；产物打包阶段会同步生成 `SHA256SUMS.txt` 并随 `.dmg` / `.zip` 发布到 Release。
- **自动发版**：推送 `v*` 标签（如 `v2.10.0-macos.2`）会自动触发构建并创建/更新对应 GitHub Release。
- **手动触发**：通过 `workflow_dispatch` 可选传入 `release_tag`，在不删改标签的情况下重新构建并挂载产物到指定 Release。
- **发版渠道规范（禁止本地构建发布）**：所有 GitHub Release 产物必须统一通过 GitHub Actions（`macos-release.yml`）构建和发布，**禁止**在本机打包后手动上传到 GitHub Release。如遇 `macos-15` 托管 runner 排队超时自动取消，应通过重新触发 CI（重跑工作流或 `workflow_dispatch` 传入 `release_tag`）完成发布。
- **版本号规则**：仅修改文档或 CI 配置不需要打新 Release 标签；只有应用代码或打包产物变更时才新建标签（`v<上游版本>-macos.<序号>`）。

## 同步上游更新

```bash
git fetch upstream
git merge upstream/master
```

合并上游代码后：
1. 检查并解决 macOS 适配相关冲突（`ToolManager.ts`、`PatreonPageAnalyzer.ts`、`AppMenu.ts`、`src/common/i18n/`、`forge.config.mts`）。
2. 如上游新增界面文案或原生弹窗，同步补齐 `src/common/i18n/en.ts` 与 `src/common/i18n/zh-CN.ts`。
3. 重新运行 `npx tsc --noEmit` 与 `npm run lint`，再打包并冒烟测试。

## 文档与开源协议核对清单

- 保持 `README.md` 与 `README.zh-CN.md` 严格 1:1 镜像，且仅面向终端用户（维护者/CI 细节统一放在本文件）。
- 保留全部许可与声明文件（并确保 `forge.config.mts` 的 `extraResource` 继续包含它们）：
  - `LICENSE`（MIT；保留 `Copyright (c) 2025 Patrick Kan` 与 macOS 适配版权声明）
  - `NOTICE`、`THIRD_PARTY_LICENSES.md`
  - `licenses/patreon-dl-LICENSE`、`licenses/patreon-dl-NOTICE`
  - `licenses/GPL-3.0.txt`、`licenses/GPL-2.0.txt`
- 每次升级 `patreon-dl` 或 `undici` 时，重新核对上游 `patreon-dl` 的 `LICENSE` 与 `NOTICE`，并同步更新 `misc/runtime-deps/package.json` 及运行 `npm install --prefix misc/runtime-deps --package-lock-only --omit=dev` 重新生成 `misc/runtime-deps/package-lock.json`。
