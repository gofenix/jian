<div align="center">
  <img src="assets/jian.svg" alt="间 · Jian" width="136">
  <h1>间 · Jian</h1>
  <p><em>Just Ink And Nuance</em></p>
  <p><b>在 Obsidian 里，写作时留出的空白，阅读时依然看得见</b></p>
  <p><a href="README.md">English</a> | 中文 · <a href="#安装">安装</a> · <a href="https://github.com/gofenix/jian/issues/new">反馈与建议</a></p>
  <p><a href="https://github.com/gofenix/jian/releases/latest"><b>从 GitHub Releases 下载 Jian</b></a></p>
</div>

在实时预览里，两句话之间按两次回车，空一行。按五次回车，空四行。启用间后，切到阅读视图，留出的空白依然在。把同一篇笔记左右分栏打开，一边增删空行，另一边的阅读视图也会跟着更新。

间为标题、列表、引用、表格、代码块和图片提供浅色与深色排版，正文字号跟随 Obsidian。插件只在本地运行，保留原始 Markdown 和现有按键行为。

<img src="assets/split.png" width="1040" alt="左侧的提案正文在段落间留出空白，右侧的附录展示表格、代码和示意图。">

*两篇中文示例笔记。左侧用实时预览编辑提案正文，右侧用阅读视图查看单独的附录。*

<details>
<summary>查看深色模式下的附录</summary>

<img src="assets/dark.png" width="1040" alt="深色阅读视图中的附录，包含表格、JavaScript 示例和示意图。">

</details>

## 安装

需要 Obsidian 1.8.7 或更高版本。

1. 从 [GitHub Releases](https://github.com/gofenix/jian/releases/latest) 下载 `jian-0.1.0.zip`。
2. 解压到笔记库的 `.obsidian/plugins/` 目录。压缩包已包含 `jian/` 文件夹。也可以单独下载 `manifest.json`、`main.js` 和 `styles.css`，放入 `.obsidian/plugins/jian/`。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 **Jian**。

在「设置 → Jian」中选择正文宽度。标准为 820 px，宽版为 1080 px，也可以选全宽。窗口较窄时，正文会自动适应可用空间。

## 适用范围

间会保留能定位到原文的顶层内容块之间的空行。嵌套内容和嵌入笔记沿用 Obsidian 的间距。单次回车的显示效果遵循「严格换行」设置。其他调整间距的主题或插件也可能影响显示效果。

## 开发

三个插件文件可以直接在 Obsidian 中运行。使用 Node.js 20 或更高版本，执行 `node --test` 验证间距和插件生命周期。

## 许可协议

[MIT](LICENSE)
