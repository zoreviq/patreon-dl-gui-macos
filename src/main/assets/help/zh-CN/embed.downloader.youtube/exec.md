## YouTube 下载命令

---

用于下载嵌入 YouTube 视频的命令。

花括号包裹的字段会在运行时替换为实际值。可用字段：

| 字段 | 说明 |
| -------------------- | --------------------------------------------------------------- |
| `post.id` | 包含该嵌入视频的帖子 ID。 |
| `embed.provider` | 平台名称，即“YouTube”。 |
| `embed.provider.url` | 平台网站链接。 |
| `embed.url` | 平台提供的视频页面链接。 |
| `embed.subject` | 视频标题。 |
| `embed.html` | Patreon 页面上嵌入视频播放器的 HTML 代码。 |
| `dest.dir` | 视频应保存的目标目录。 |

例如，如果你打算使用 [yt-dlp](https://github.com/yt-dlp) 下载 YouTube 视频，可以填写以下命令：

```
yt-dlp -o "{dest.dir}/%(title)s.%(ext)s" "{embed.url}"
```

这会让 `yt-dlp` 下载 `embed.url` 处的视频并保存到 `dest.dir`，文件名按 `%(title)s.%(ext)s` 格式生成。

（参考：https://github.com/yt-dlp/yt-dlp?tab=readme-ov-file#output-template）

##### 关于外部下载器的说明

外部下载器不受“最大重试次数”（位于“网络与代理” → “请求参数”选项卡）和“重复文件处理”（位于“输出与命名”选项卡）设置的影响。这是因为 `patreon-dl` 无法控制外部下载过程，也无法获知其下载结果（包括文件保存位置和文件名）。

此外，启用“试运行（Dry run）”时不会执行外部下载器。因为在试运行模式下 `patreon-dl` 不会创建目录，外部下载器尝试写入不存在的目录时可能会报错。

尽管程序会尽量对命令参数进行转义处理，但仍需注意使用外部程序执行含任意值参数（如嵌入属性）的潜在风险。请始终使用引号包裹字符串参数。
