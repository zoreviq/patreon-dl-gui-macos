## 启用状态缓存

---

开启后，`patreon-dl` 会创建一个用于记录已下载项目的文件。在后续下载中，状态缓存可用于快速判断之前已下载的项目是否发生变化，若未变化则直接跳过。

<div class="d-inline-flex align-items-center border border-3 border-top-0 border-end-0 border-bottom-0 border-warning px-2 py-1 mb-4">
  <span class="material-icons text-warning me-2 fs-5">warning</span>
  如果你手动修改或删除了已下载的文件，状态缓存并不会察觉这些变化！
</div>
