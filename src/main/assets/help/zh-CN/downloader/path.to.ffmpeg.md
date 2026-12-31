## FFmpeg 路径

---

[FFmpeg](https://ffmpeg.org) 可执行文件的路径。

下载以下内容时必须使用 FFmpeg：

- 仅以流媒体格式提供的视频；以及
- 使用内置下载器下载的嵌入 YouTube 视频。

<div class="d-inline-flex align-items-center border border-3 border-top-0 border-end-0 border-bottom-0 border-info px-2 py-1 mb-4">
  <span class="material-icons text-info me-1 fs-5">info</span>
  并非所有视频下载都需要 FFmpeg，但仍建议在系统中安装它。
</div>

如果留空，程序将在需要时直接调用 `ffmpeg`，因此请确保它位于系统 `PATH` 中。
