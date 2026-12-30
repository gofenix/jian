const { Plugin, PluginSettingTab, Setting, MarkdownView, debounce, getLanguage } = require("obsidian");

const widths = ["standard", "wide", "full"];
const heading = /^ {0,3}#{1,6}(?:\s|$)/;

// Obsidian may include leading blank lines in the current section.
function gapBefore(lines, start) {
  if (!Number.isInteger(start) || start < 0 || start >= lines.length) return null;
  while (start < lines.length && !lines[start].trim()) start++;
  if (start === lines.length) return null;
  let prev = start - 1;
  while (prev >= 0 && !lines[prev].trim()) prev--;
  const count = start - prev - 1;
  if (!count) return "0px";
  // Match the two Live Preview edge rules, with the next heading winning ties.
  const before = heading.test(lines[start]);
  const after = prev >= 0 && heading.test(lines[prev]) && (!before || count > 1);
  const edge = (before ? 24 : 0) + (after ? 20 : 0);
  const normal = (count - Number(before) - Number(after)) * 1.75;
  if (!edge) return normal + "em";
  return normal ? `calc(${edge}px + ${normal}em)` : edge + "px";
}

function sectionProcessor(contexts) {
  // Cache just the last source, never the rendered elements or the entire vault.
  let text, lines;
  return (el, ctx) => {
    if (!el.firstElementChild?.matches("p,h1,h2,h3,h4,h5,h6,ol,ul,blockquote,pre,table,hr,.callout,.table-wrapper")) return;
    if (el.closest(".markdown-embed,pre,code,.callout,blockquote,li")) return;
    const info = ctx.getSectionInfo(el);
    if (!info || typeof info.text !== "string") return;
    if (info.text !== text) {
      text = info.text;
      lines = text.split("\n");
    }
    const gap = gapBefore(lines, info.lineStart);
    if (gap === null) return;
    contexts.set(el, ctx);
    if (el.style.getPropertyValue("--qi-ink-gap") === gap) return;
    el.style.setProperty("--qi-ink-gap", gap);
    el.classList.add("qi-ink-spaced");
  };
}

module.exports = class Qi extends Plugin {
  async onload() {
    const saved = await this.loadData();
    this.width = widths.includes(saved?.width) ? saved.width : "standard";
    this.addSettingTab(new QiSettings(this.app, this));
    const contexts = new WeakMap();
    const process = sectionProcessor(contexts);
    this.registerMarkdownPostProcessor(process);
    const workspace = this.app.workspace;
    // Whitespace-only edits can reuse the same rendered blocks. Recheck
    // their current source positions once when returning to Reading view.
    const edits = new WeakMap();
    const seen = new WeakMap();
    const refresh = () => {
      for (const { view } of workspace.getLeavesOfType("markdown")) {
        if (!(view instanceof MarkdownView) || view.getMode() !== "preview") continue;
        const edit = edits.get(view.file);
        if (!edit || seen.get(view) === edit) continue;
        seen.set(view, edit);
        for (const el of view.containerEl.querySelectorAll(".qi-ink-spaced")) {
          const ctx = contexts.get(el);
          if (ctx) process(el, ctx);
        }
      }
    };
    const refreshSplit = debounce(refresh, 200, true);
    this.register(() => refreshSplit.cancel());
    this.registerEvent(workspace.on("editor-change", (_, info) => {
      if (!info.file) return;
      edits.set(info.file, {});
      refreshSplit();
    }));
    this.registerEvent(workspace.on("layout-change", refresh));
    this.registerEvent(workspace.on("window-open", (_, win) => this.applyWidth(win.document)));
    this.applyWidth();
    // At startup Obsidian renders notes after plugin registration. Only
    // reprocess existing previews when the plugin is enabled mid-session.
    if (workspace.layoutReady) {
      for (const leaf of workspace.getLeavesOfType("markdown")) {
        const view = leaf.view;
        if (view instanceof MarkdownView && view.getMode() === "preview") {
          view.previewMode.rerender(true);
        }
      }
    }
  }

  docs() {
    const docs = new Set([document]);
    this.app.workspace.iterateAllLeaves(leaf => docs.add(leaf.view.containerEl.ownerDocument));
    return docs;
  }

  applyWidth(doc) {
    for (const { body } of doc ? [doc] : this.docs()) {
      body.classList.add("qi-ink-enabled");
      body.classList.toggle("qi-ink-wide", this.width === "wide");
      body.classList.toggle("qi-ink-full", this.width === "full");
    }
  }

  onunload() {
    for (const doc of this.docs()) {
      doc.body.classList.remove("qi-ink-enabled", "qi-ink-wide", "qi-ink-full");
      for (const el of doc.querySelectorAll(".qi-ink-spaced")) {
        el.style.removeProperty("--qi-ink-gap");
        el.classList.remove("qi-ink-spaced");
      }
    }
  }
};

class QiSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const zh = getLanguage().startsWith("zh");
    const labels = zh ? ["标准 · 820 px", "宽版 · 1080 px", "全宽"] : ["Standard · 820 px", "Wide · 1080 px", "Full width"];
    this.containerEl.empty();
    const row = new Setting(this.containerEl).setName(zh ? "正文宽度" : "Text width");
    row.settingEl.classList.add("qi-ink-width-setting");
    const bird = row.settingEl.createSvg("svg", { attr: {
      viewBox: "0 0 128 128", width: "32", height: "32", "aria-hidden": "true",
      "stroke-linecap": "round", "stroke-linejoin": "round"
    }});
    bird.createSvg("path", { attr: { fill: "var(--text-normal)", d: "M9 91Q6 89 10 86L35 66C43 58 41 31 67 28C84 26 95 37 96 49L111 55Q114 57 111 59L96 63C92 85 76 95 54 94L34 91L14 97Q9 99 9 91Z" }});
    bird.createSvg("path", { attr: { fill: "none", stroke: "var(--background-primary)", "stroke-width": "6", d: "M77 46v10" }});
    bird.createSvg("path", { attr: { fill: "none", stroke: "var(--background-primary)", "stroke-width": "5", d: "M43 72Q59 80 70 65" }});
    bird.createSvg("path", { attr: { fill: "none", stroke: "var(--text-normal)", "stroke-width": "6", d: "M36 104H108" }});
    bird.createSvg("path", { attr: { fill: "#00a497", transform: "translate(103 22)", d: "M0 -11Q2 -2 11 0Q2 2 0 11Q-2 2 -11 0Q-2 -2 0 -11Z" }});
    row.settingEl.prepend(bird);
    row.addDropdown(dropdown => {
      widths.forEach((width, index) => dropdown.addOption(width, labels[index]));
      dropdown.setValue(this.plugin.width).onChange(async width => {
        this.plugin.width = width;
        this.plugin.applyWidth();
        await this.plugin.saveData({ width });
      });
    });
  }
}
