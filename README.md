<div align="center">
  <img src="assets/qi.svg" alt="Qi" width="96">
  <h1>Qi</h1>
  <p><b>An Obsidian plugin for consistent typography across views</b></p>
  <p><a href="https://community.obsidian.md/plugins/qi"><b>Install Qi from Obsidian Community Plugins</b></a></p>
  <p>English · <a href="README.zh-CN.md">中文</a> · <a href="#install">Install</a> · <a href="https://github.com/gofenix/jian/releases">Releases</a> · <a href="https://github.com/gofenix/jian/issues/new">Feedback</a></p>
</div>

Sometimes a scene ends with a few empty lines. In Obsidian, those lines usually collapse into a single paragraph break when you switch to Reading view. **Qi keeps the pause you put there.**

<img src="assets/hero.en.png" width="1040" alt="Both panes of The Last Ferry show the same four blank lines before the heading “Twenty years later”.">

*Live Preview on the left, Reading view on the right. One note, open twice.*

Leave four blank lines before the next scene and all four stay visible. Delete two in the editor and the reading pane follows. There’s no special syntax to learn and no HTML to clean up later.

## A layout that fits the note

Qi aligns headings, lists, quotes, tables, and code blocks across both views. It follows your font size and switches between light and dark with Obsidian.

<img src="assets/dark.en.png" width="1040" alt="A ferry timetable in dark mode with a three-column table and boarding instructions.">

Choose a width in **Settings → Qi**. **Standard** (820 px) works well for prose. **Wide** (1080 px) gives tables more room. **Full width** uses the whole pane. All three shrink to fit a split view.

## Resize a table column

On desktop, hover over the right edge of a column in Live Preview or Reading view. Drag the blue line to resize that column, or double-click it to fit the contents. The other columns keep their widths. If the table outgrows the pane, scroll sideways.

Qi remembers the widths for each table in each note. It saves them in the plugin’s data without changing your Markdown.

## Install

Requires Obsidian 1.8.7 or later.

### Community plugins (recommended)

In **Settings → Community plugins → Browse**, search for **Qi** or open [Qi in the community store](https://community.obsidian.md/plugins/qi). Select **Install**, then **Enable**.

<details>
<summary>Manual install</summary>

1. Download [qi-0.1.5.zip](https://github.com/gofenix/jian/releases/download/0.1.5/qi-0.1.5.zip).
2. Unzip it and make sure `main.js`, `manifest.json` and `styles.css` sit directly in your vault’s `.obsidian/plugins/qi/` folder.
3. Reload Obsidian and enable **Qi** in **Settings → Community plugins**.

</details>

<details>
<summary>Upgrading from Jian, Jian Typography or Yubai</summary>

Check the old folder’s `manifest.json` before changing anything. The author must be `gofenix`, and both the ID and version must match one of these releases.

| Version | Plugin ID | Folder in `.obsidian/plugins/` |
| --- | --- | --- |
| 0.1.0 | `jian` | `jian/` |
| 0.1.1 | `jian-typography` | `jian-typography/` |
| 0.1.2 | `yubai` | `yubai/` |

1. Disable only the matching plugin. Leave other authors’ plugins untouched. If `qi/` already exists, stop to check its contents before proceeding.
2. Rename the matching folder to `qi/`. Copy only `manifest.json`, `main.js` and `styles.css` from the new ZIP into that folder. Keep `data.json` to preserve your width setting.
3. Reload Obsidian and enable **Qi** in **Settings → Community plugins**.

</details>

## Notes

- Qi runs locally without network requests or edits to your Markdown. Disable it to restore your previous layout.
- Blank lines are preserved between top-level blocks with known source positions. Single line breaks follow **Strict line breaks**.
- Themes and other plugins that adjust spacing can affect the result.

---

Qi (栖) means to perch. The little bird rests on a line of text. The initials stand for *Quiet Ink*.

[MIT](LICENSE) · Development with Node.js 20+ and `node --test` · Also by gofenix — [Miao](https://github.com/gofenix/miao), an AI writing plugin for Obsidian.
