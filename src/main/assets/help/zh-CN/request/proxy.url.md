## 代理地址

---

代理服务器的 URL。支持 HTTP、HTTPS、SOCKS4 和 SOCKS5 协议。

URL 格式为：`protocol://[username:[password]]@hostname:port`。例如：

- `http://proxy.xyz:8080`
- `socks5://user:password@socksproxy.xyz:1080`

<div class="d-inline-flex align-items-center border border-3 border-top-0 border-end-0 border-bottom-0 border-info px-2 py-1 mb-4">
  <span class="material-icons text-info me-2 fs-5">info</span>
  内置浏览器的会话会持久化保存（即登录状态等数据会保留）。当你设置代理 URL 后，会话会按代理 URL 的主机名（hostname）分别保存。换句话说，如果你切换到一个新的代理 URL（此前从未在 patreon-dl-gui 中使用过），内置浏览器会开启一个全新的会话。
</div>

<div class="d-inline-flex align-items-center border border-3 border-top-0 border-end-0 border-bottom-0 border-warning px-2 py-1 mb-4">
  <span class="material-icons text-warning me-2 fs-5">warning</span>
  下载流媒体格式视频所必需的 FFmpeg 仅支持 HTTP 代理。对于其他类型的代理，视频流会改为直连下载（即不走代理）。
</div>
