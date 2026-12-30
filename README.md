<div align="center">
  <img src="assets/jian.svg" alt="Jian" width="96">
  <h1>Jian</h1>
  <p><b>An Obsidian plugin for consistent typography across views</b></p>
  <p>English · <a href="README.zh-CN.md">中文</a> · <a href="#install">Install</a> · <a href="https://github.com/gofenix/jian/releases">Releases</a> · <a href="https://github.com/gofenix/jian/issues/new">Feedback</a></p>
</div>

Sometimes a scene ends with a few empty lines. In Obsidian, those lines usually collapse into a single paragraph break when you switch to Reading view. **Jian keeps the pause you put there.**

<img src="assets/hero.en.png" width="1040" alt="Both panes of The Last Ferry show the same four blank lines before the heading “Twenty years later”.">

*Live Preview on the left, Reading view on the right. One note, open twice.*

Leave four blank lines before the next scene and all four stay visible. Delete two in the editor and the reading pane follows. There’s no special syntax to learn and no HTML to clean up later.

## A layout that fits the note

Jian aligns headings, lists, quotes, tables, and code blocks across both views. It follows your font size and switches between light and dark with Obsidian.

<img src="assets/dark.en.png" width="1040" alt="A ferry timetable in dark mode with a three-column table and boarding instructions.">

Choose a width in **Settings → Jian Typography**. **Standard** (820 px) works well for prose. **Wide** (1080 px) gives tables more room. **Full width** uses the whole pane. All three shrink to fit a split view.

## Install

Requires Obsidian 1.8.7 or later.

1. Download [jian-typography-0.1.1.zip](https://github.com/gofenix/jian/releases/download/0.1.1/jian-typography-0.1.1.zip).
2. Extract it into your vault’s `.obsidian/plugins/` folder. The plugin files should be in `.obsidian/plugins/jian-typography/`.
3. Reload Obsidian and enable **Jian Typography** in **Settings → Community plugins**.

<details>
<summary>Upgrade from gofenix/jian 0.1.0</summary>

Check `.obsidian/plugins/jian/manifest.json` first. Only disable and migrate the plugin if the author is `gofenix` and the version is `0.1.0`. Follow the [folder migration steps](https://github.com/gofenix/jian/releases/tag/0.1.1) to keep your settings. Leave other plugins untouched.

</details>

## Notes

- Jian runs locally without network requests or edits to your Markdown. Disable it to restore your previous layout.
- Blank lines are preserved between top-level blocks with known source positions. Single line breaks follow **Strict line breaks**.
- Themes and other plugins that adjust spacing can affect the result.

---

Jian (间) means the space between things. *Just Ink And Nuance.*

[MIT](LICENSE) · Development with Node.js 20+ and `node --test` · Also by gofenix — [Miao](https://github.com/gofenix/miao), an AI writing plugin for Obsidian.
