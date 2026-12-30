<div align="center">
  <img src="assets/jian.svg" width="112" alt="Jian">
  <h1>间 · Jian</h1>
  <p>Just Ink And Nuance</p>
</div>

Jian keeps the space you leave between paragraphs when you switch from Live Preview to Reading view in Obsidian. Press Enter five times between two sentences and you’ll see four blank lines in both views.

The plugin styles headings, lists, quotes, tables, code blocks and images in light and dark mode. It follows your text size and lets you set a maximum line width. Jian runs locally. It leaves your Markdown and keyboard shortcuts untouched.

## Manual installation

1. In your vault, create `.obsidian/plugins/jian/`.
2. Copy `manifest.json`, `main.js` and `styles.css` into the folder.
3. Reload Obsidian and enable **Jian** in **Settings → Community plugins**.
4. In **Settings → Jian**, choose **Standard** (820 px), **Wide** (1080 px) or **Full width**. Narrow panes fit the available space.

Blank-line spacing applies between top-level blocks with known source positions. Nested content and embedded notes keep Obsidian’s own spacing. Single line breaks follow the app’s **Strict line breaks** setting. Other themes or plugins that change spacing can affect the result.

## 中文

间让你在编辑时留出的空白，在阅读时依然可见。比如，在两句话之间连续按五次回车，切到阅读视图后，仍能看到四行空白。

标题、列表、引用、表格、代码块与图片的排版适配浅色和深色模式，正文字号跟随 Obsidian。插件在本地运行，保留原始 Markdown 和现有按键行为。

### 手动安装

1. 在笔记库中创建 `.obsidian/plugins/jian/` 文件夹。
2. 把 `manifest.json`、`main.js` 和 `styles.css` 复制进去。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 Jian。
4. 在「设置 → Jian」选择正文宽度。标准为 820 px，宽版为 1080 px，也可以选全宽。窄窗口会自动适应可用空间。

空行保留适用于能够定位到原文的顶层内容块。嵌套内容和嵌入笔记沿用 Obsidian 的间距。单次换行遵循「严格换行」设置。其他调整排版的主题或插件也会影响显示效果。

## Development

The three installation files run directly in Obsidian. Run `node --test` with Node.js 20 or later to check spacing and plugin lifecycle behavior.

[MIT License](LICENSE)
