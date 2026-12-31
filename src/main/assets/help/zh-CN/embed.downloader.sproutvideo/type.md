## 嵌入 SproutVideo 下载器

---

选择下载嵌入 SproutVideo 视频的方式：

##### 使用内置辅助脚本（需 yt-dlp）

`patreon-dl` 提供了用于下载嵌入 SproutVideo 内容的辅助脚本。选择此选项时，你还必须安装 [yt-dlp](https://github.com/yt-dlp/yt-dlp)。辅助脚本会解析 Patreon 帖子中的嵌入 HTML 内容，并调用 `yt-dlp` 执行实际下载（使用从嵌入 HTML 中提取的信息）。

##### 运行外部命令

提供用于下载嵌入 SproutVideo 内容的完整命令。可在命令中使用占位符，由 `patreon-dl` 在运行时注入实际值（详见“外部命令”字段的帮助说明）。
