<div align="center">
  <img src="assets/jian.svg" alt="Jian" width="136">
  <h1>Jian</h1>
  <p><em>Just Ink And Nuance</em></p>
  <p><b>Keep the space you leave between paragraphs in Obsidian</b></p>
  <p>English | <a href="README.zh-CN.md">中文</a> · <a href="#install">Install</a> · <a href="https://github.com/gofenix/jian/issues/new">Feedback</a></p>
  <p><a href="https://github.com/gofenix/jian/releases/latest"><b>Download Jian from GitHub Releases</b></a></p>
</div>

Press Enter twice between two sentences in Live Preview and you get one blank line. Press it five times and you get four. Jian keeps those blank lines visible when you switch to Reading view, even if you edit the same note in a second pane.

Jian styles headings, lists, quotes, tables, code blocks and images in light and dark mode. It follows your text size and runs locally without changing your Markdown or keyboard shortcuts.

<img src="assets/split.png" width="1040" alt="A proposal with a gap between paragraphs on the left and a separate appendix with a table, code and diagram on the right.">

*Two Chinese sample notes in Obsidian. The proposal is open in Live Preview on the left and its appendix in Reading view on the right.*

<details>
<summary>See the appendix in dark mode</summary>

<img src="assets/dark.png" width="1040" alt="The appendix in Reading view with a table, JavaScript sample and diagram in dark mode.">

</details>

## Install

Requires Obsidian 1.8.7 or later.

1. Download `jian-0.1.0.zip` from [GitHub Releases](https://github.com/gofenix/jian/releases/latest).
2. Extract it into your vault’s `.obsidian/plugins/` folder. The archive includes the `jian/` folder. You can also download `manifest.json`, `main.js` and `styles.css` individually and place them in `.obsidian/plugins/jian/`.
3. Reload Obsidian and enable **Jian** in **Settings → Community plugins**.

In **Settings → Jian**, choose a text width of **Standard** (820 px), **Wide** (1080 px) or **Full width**. The text fits the pane when less space is available.

## Scope

Jian preserves blank lines between top-level blocks that Obsidian can match to the source. Nested content and embedded notes keep Obsidian’s spacing. A single Enter follows your **Strict line breaks** setting. Other themes or plugins that adjust spacing can affect the result.

## Development

The three plugin files run directly in Obsidian. With Node.js 20 or later, run `node --test` to check spacing and plugin lifecycle behavior.

## License

[MIT](LICENSE)
