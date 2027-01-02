const { Plugin, PluginSettingTab, Setting, MarkdownView, debounce, getLanguage } = require("obsidian");

const widths = ["standard", "wide", "full"];
const heading = /^ {0,3}#{1,6}(?:\s|$)/;
const MIN_COL = 56;
const EDGE = 4;
const FIT_MAX = 480;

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

function clampCol(width) {
  return Math.max(MIN_COL, Math.round(Number(width) || 0));
}

function visibleText(node) {
  if (!node) return "";
  if (node.nodeType === 3) return node.nodeValue || "";
  if (node.nodeType != null && node.nodeType !== 1) return "";
  if (node.matches?.(".table-col-drag-handle,.table-row-drag-handle")) return "";
  if (node.hidden || node.style?.display === "none" || node.style?.visibility === "hidden") return "";
  if (node.childNodes) return Array.from(node.childNodes, visibleText).join("");
  return String(node.textContent || "");
}

function cellSig(cell) {
  return visibleText(cell).replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
}

function tableSig(table) {
  const row = table.tHead?.rows?.[0] || table.rows?.[0];
  if (!row) return "";
  return Array.from(row.cells, cellSig).join("\x1f");
}

function tableVisible(table) {
  return markdownTable(table) && (!table.getClientRects || table.getClientRects().length);
}

function matchTable(saved, info) {
  if (!Array.isArray(saved) || !info) return null;
  const usable = item => item && Array.isArray(item.widths);
  // Same header text is common; nth+sig is the stable identity after inserts.
  return saved.find(item => usable(item) && item.sig === info.sig && item.nth === info.nth)
    || (info.line >= 0 && saved.find(item => usable(item) && item.sig === info.sig && item.line === info.line))
    || null;
}

function snapshotCols(table) {
  const row = table.rows?.[0];
  if (!row) return [];
  return Array.from(row.cells, cell => clampCol(cell.getBoundingClientRect().width));
}

function setCellWidth(cell, width) {
  if (!cell) return;
  cell.style.width = cell.style.minWidth = cell.style.maxWidth = width + "px";
}

function applyColWidths(table, widths) {
  const first = table.rows?.[0];
  if (!first || !widths.length) return;
  const n = Math.min(first.cells.length, widths.length);
  let sum = 0;
  table.classList.add("qi-ink-cols");
  table.style.tableLayout = "fixed";
  for (let i = 0; i < n; i++) {
    const width = clampCol(widths[i]);
    sum += width;
    setCellWidth(first.cells[i], width);
  }
  table.style.width = sum + "px";
}

function setColWidth(table, index, width, widths) {
  widths[index] = clampCol(width);
  setCellWidth(table.rows[0].cells[index], widths[index]);
  table.style.width = widths.reduce((sum, item) => sum + item, 0) + "px";
}

function clearColWidths(table) {
  const first = table?.rows?.[0];
  if (!first) return;
  table.classList.remove("qi-ink-cols");
  table.style.tableLayout = "";
  table.style.width = "";
  for (const cell of first.cells) cell.style.width = cell.style.minWidth = cell.style.maxWidth = "";
}

function tableClip(table) {
  return table.closest(".table-wrapper,.el-table,.cm-table-widget") || table.parentElement || table;
}

function clipRect(table) {
  const nodes = [table, tableClip(table), table.closest(".markdown-preview-view,.cm-scroller")].filter(Boolean);
  return nodes.map(node => node.getBoundingClientRect()).reduce((clip, box) => ({
    top: Math.max(clip.top, box.top),
    bottom: Math.min(clip.bottom, box.bottom),
    left: Math.max(clip.left, box.left),
    right: Math.min(clip.right, box.right)
  }));
}

function edgeCellAt(cell, x) {
  if (!cell) return null;
  if (Math.abs(x - cell.getBoundingClientRect().right) <= EDGE) return cell;
  const prev = cell.previousElementSibling;
  if (prev && Math.abs(x - prev.getBoundingClientRect().right) <= EDGE) return prev;
  return null;
}

function touchesTable(node) {
  if (!node) return false;
  if (node.nodeType === 1) return node.matches?.("table,.cm-table-widget,.el-table") || !!node.querySelector?.("table");
  return !!node.parentElement?.closest?.("table,.cm-table-widget,.el-table");
}

function fitCap(table) {
  const pane = table.parentElement?.clientWidth || table.closest?.(".cm-table-widget,.el-table,.table-wrapper")?.clientWidth;
  return Math.min(FIT_MAX, Math.max(240, pane || FIT_MAX));
}

function measureCol(doc, table, index) {
  let max = MIN_COL;
  if (!doc.body?.appendChild || !doc.createElement) return max;
  const probe = doc.createElement("div");
  probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;width:auto;max-width:none;min-width:0;";
  try {
    doc.body.appendChild(probe);
    for (const row of table.rows) {
      const cell = row.cells[index];
      if (!cell) continue;
      // Live Preview may keep a second, hidden copy of the header.
      const wrap = [...(cell.querySelectorAll?.(".table-cell-wrapper") || [])].find(el => el.style?.display !== "none");
      const style = doc.defaultView?.getComputedStyle?.(cell);
      probe.style.font = style?.font || "";
      probe.style.padding = style?.padding || "";
      probe.style.boxSizing = style ? "border-box" : "";
      probe.textContent = cellSig(wrap || cell);
      max = Math.max(max, probe.getBoundingClientRect().width);
    }
  } finally {
    probe.remove();
  }
  return clampCol(Math.min(max, fitCap(table)));
}

function markdownTable(table) {
  if (!table?.closest) return false;
  if (table.closest(".markdown-embed,pre,code,.callout,blockquote")) return false;
  return !!table.closest(".cm-table-widget, .markdown-preview-view, .el-table");
}

module.exports = class Qi extends Plugin {
  async onload() {
    const saved = await this.loadData();
    this.width = widths.includes(saved?.width) ? saved.width : "standard";
    this.tables = saved?.tables && typeof saved.tables === "object" && !Array.isArray(saved.tables) ? saved.tables : {};
    this.addSettingTab(new QiSettings(this.app, this));
    const contexts = new WeakMap();
    const process = sectionProcessor(contexts);
    this.tableCtx = new WeakMap();
    this.registerMarkdownPostProcessor((el, ctx) => {
      process(el, ctx);
      this.notePreviewTable(el, ctx);
    });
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
    const scanTables = debounce(() => this.scanOpenTables(), 40, true);
    this.scanTablesSoon = scanTables;
    this.register(() => { refreshSplit.cancel(); scanTables.cancel(); });
    this.registerEvent(workspace.on("editor-change", (_, info) => {
      if (!info.file) return;
      edits.set(info.file, {});
      refreshSplit();
      if (this.tables[info.file.path]?.length) scanTables();
    }));
    this.registerEvent(workspace.on("layout-change", () => { refresh(); this.bindDocs(); this.watchViews(); scanTables(); }));
    this.registerEvent(workspace.on("file-open", scanTables));
    this.registerEvent(workspace.on("active-leaf-change", scanTables));
    this.registerEvent(workspace.on("window-open", (_, win) => {
      this.applyWidth(win.document);
      this.bindDoc(win.document);
    }));
    if (this.app.vault?.on) {
      this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.renameTables(file, oldPath)));
      this.registerEvent(this.app.vault.on("delete", file => this.deleteTables(file)));
    }
    this.hover = null;
    this.drag = null;
    this.boundDocs = new WeakSet();
    this.tableWatch = new Map();
    this.applyWidth();
    this.bindDocs();
    this.watchViews();
    scanTables();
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

  persist() {
    return this.saveData({ width: this.width, tables: this.tables });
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

  notePreviewTable(el, ctx) {
    const table = el.matches?.("table") ? el : el.querySelector?.("table");
    if (!table || !markdownTable(table)) return;
    const info = ctx.getSectionInfo(el);
    if (!info) return;
    this.tableCtx.set(table, { ctx, el, line: info.lineStart, path: ctx.sourcePath });
    this.applySaved(table);
  }

  renameTables(file, oldPath) {
    if (!file?.path || !oldPath || oldPath === file.path) return;
    const next = {};
    let changed = false;
    for (const [path, value] of Object.entries(this.tables)) {
      if (path === oldPath) {
        next[file.path] = value;
        changed = true;
      } else if (path.startsWith(oldPath + "/")) {
        next[file.path + path.slice(oldPath.length)] = value;
        changed = true;
      } else next[path] = value;
    }
    if (!changed) return;
    this.tables = next;
    this.persist();
  }

  deleteTables(file) {
    if (!file?.path) return;
    let changed = false;
    for (const path of Object.keys(this.tables)) {
      if (path === file.path || path.startsWith(file.path + "/")) {
        delete this.tables[path];
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bindDocs() {
    for (const doc of this.docs()) this.bindDoc(doc);
  }

  bindDoc(doc) {
    if (!doc?.addEventListener || this.boundDocs.has(doc) || doc.body?.classList?.contains?.("is-mobile")) return;
    this.boundDocs.add(doc);
    const move = ev => this.onTablePointer(ev);
    const down = ev => this.onTableDown(ev);
    const up = ev => this.onTableUp(ev);
    const dbl = ev => this.onTableDblClick(ev);
    const key = ev => { if (ev.key === "Escape") this.cancelDrag(); };
    const hide = () => { if (!this.drag?.moved) this.hideLine(doc); };
    const blur = () => { this.cancelDrag(); this.hideLine(doc); };
    doc.addEventListener("mousemove", move, true);
    doc.addEventListener("mousedown", down, true);
    doc.addEventListener("mouseup", up, true);
    doc.addEventListener("dblclick", dbl, true);
    doc.addEventListener("keydown", key, true);
    doc.addEventListener("scroll", hide, true);
    doc.defaultView?.addEventListener("blur", blur);
    this.register(() => {
      doc.removeEventListener("mousemove", move, true);
      doc.removeEventListener("mousedown", down, true);
      doc.removeEventListener("mouseup", up, true);
      doc.removeEventListener("dblclick", dbl, true);
      doc.removeEventListener("keydown", key, true);
      doc.removeEventListener("scroll", hide, true);
      doc.defaultView?.removeEventListener("blur", blur);
      this.hideLine(doc);
    });
  }

  desktopDoc(doc) {
    return doc && !doc.body?.classList?.contains?.("is-mobile");
  }

  viewFor(node) {
    if (!node) return null;
    for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
      if (view?.containerEl?.contains?.(node)) return view;
    }
    return null;
  }

  identify(table, collectHeaders = false) {
    const view = this.viewFor(table);
    const file = view?.file;
    if (!file?.path) return null;
    const preview = this.tableCtx.get(table);
    let line = preview?.line;
    if (!Number.isInteger(line) && view.editor?.cm && view.getMode?.() !== "preview") {
      try {
        const widget = table.closest(".cm-table-widget") || table;
        const pos = view.editor.cm.posAtDOM(widget);
        line = view.editor.offsetToPos(pos).line;
      } catch {}
    }
    const sections = this.app.metadataCache?.getFileCache?.(file)?.sections?.filter(section => section.type === "table") || [];
    const section = Number.isInteger(line)
      ? sections.find(item => line >= item.position.start.line && line <= item.position.end.line) || sections.find(item => item.position.start.line === line)
      : null;
    if (section) line = section.position.start.line;
    const sig = tableSig(table);
    const siblings = [...(view.containerEl.querySelectorAll?.("table") || [])].filter(tableVisible);
    // Only infer a header change when the view accounts for every cached table.
    const visibleSigs = collectHeaders && section && siblings.length === sections.length ? new Set() : null;
    const nth = siblings.filter(item => {
      const header = tableSig(item);
      visibleSigs?.add(header);
      return header === sig;
    }).indexOf(table);
    return {
      path: file.path, line: Number.isInteger(line) ? line : -1, sig,
      nth: Math.max(0, nth), cols: table.rows[0]?.cells.length || 0,
      visibleSigs: nth < 0 ? null : visibleSigs
    };
  }

  watchViews() {
    if (typeof MutationObserver !== "function") return;
    const seen = new Set();
    for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
      if (!(view instanceof MarkdownView) || !view.containerEl) continue;
      seen.add(view);
      if (this.tableWatch.has(view)) continue;
      const obs = new MutationObserver(records => {
        if (!this.tables[view.file?.path]?.length) return;
        if (records.some(record => touchesTable(record.target) || [...record.addedNodes, ...record.removedNodes].some(touchesTable))) {
          this.scanTablesSoon();
        }
      });
      obs.observe(view.containerEl, { childList: true, subtree: true });
      this.tableWatch.set(view, obs);
    }
    for (const [view, obs] of this.tableWatch) {
      if (seen.has(view)) continue;
      obs.disconnect();
      this.tableWatch.delete(view);
    }
  }

  scanOpenTables() {
    for (const { view } of this.app.workspace.getLeavesOfType("markdown")) {
      if (!(view instanceof MarkdownView) || !view.containerEl?.querySelectorAll) continue;
      if (!this.tables[view.file?.path]?.length) continue;
      for (const table of view.containerEl.querySelectorAll("table")) {
        if (!table.getClientRects || table.getClientRects().length) this.applySaved(table);
      }
    }
  }

  applySaved(table) {
    if (this.drag?.table === table) return;
    if (!table?.rows?.[0] || !markdownTable(table)) return;
    const info = this.identify(table);
    if (!info) return;
    const saved = matchTable(this.tables[info.path], info);
    if (!saved) return;
    const widths = snapshotCols(table);
    for (let i = 0; i < Math.min(widths.length, saved.widths.length); i++) widths[i] = clampCol(saved.widths[i]);
    applyColWidths(table, widths);
  }

  remember(table, widths) {
    const info = this.identify(table, true);
    if (!info) return;
    const list = Array.isArray(this.tables[info.path]) ? this.tables[info.path].slice() : [];
    const entry = { line: info.line, sig: info.sig, nth: info.nth, widths: widths.map(clampCol) };
    const match = matchTable(list, info);
    let at = match ? list.indexOf(match) : -1;
    if (at < 0 && info.line >= 0 && info.visibleSigs) {
      at = list.findIndex(item => item?.line === info.line && !info.visibleSigs.has(item.sig));
    }
    if (at >= 0) list[at] = entry;
    else list.push(entry);
    this.tables[info.path] = list;
    this.persist();
    this.watchViews();
  }

  lineEl(doc) {
    let line = doc.querySelector?.(".qi-ink-col-line");
    if (line) return line;
    if (!doc.body?.appendChild || !doc.createElement) return null;
    line = doc.createElement("div");
    line.className = "qi-ink-col-line";
    doc.body.appendChild(line);
    return line;
  }

  hideLine(doc) {
    const line = doc?.querySelector?.(".qi-ink-col-line");
    if (line) line.hidden = true;
    this.hover = this.drag ? this.hover : null;
  }

  showLine(doc, cell) {
    const table = cell.closest("table");
    const line = this.lineEl(doc);
    if (!table || !line) return;
    const edge = cell.getBoundingClientRect();
    const clip = clipRect(table);
    const top = clip.top;
    const bottom = clip.bottom;
    if (bottom - top < 2 || edge.right < clip.left || edge.right > clip.right) {
      this.hideLine(doc);
      return;
    }
    line.hidden = false;
    line.style.left = edge.right + "px";
    line.style.top = top + "px";
    line.style.height = (bottom - top) + "px";
    this.hover = { cell, table, index: cell.cellIndex, doc };
  }

  edgeCell(ev) {
    const doc = ev.view?.document || ev.target?.ownerDocument || document;
    const line = doc.querySelector?.(".qi-ink-col-line");
    if (line && !line.hidden && (ev.target === line || line.contains?.(ev.target))) return this.hover?.cell || this.drag?.cell;
    if (ev.target?.closest?.(".table-col-drag-handle,.table-row-drag-handle")) return null;
    const hit = ev.target?.closest?.("th,td");
    if (!markdownTable(hit?.closest("table"))) return null;
    return edgeCellAt(hit, ev.clientX);
  }

  scheduleDrag(x) {
    const drag = this.drag;
    if (!drag) return;
    drag.x = x;
    if (drag.raf) return;
    const raf = drag.doc.defaultView?.requestAnimationFrame?.bind(drag.doc.defaultView) || (fn => fn());
    drag.raf = raf(() => {
      if (this.drag !== drag) return;
      drag.raf = 0;
      this.dragTo(drag.x);
    });
  }

  onTablePointer(ev) {
    if (this.drag) {
      if (!this.drag.moved && Math.abs(ev.clientX - this.drag.startX) < 2) return;
      if (!this.drag.moved) this.beginDrag();
      this.scheduleDrag(ev.clientX);
      return;
    }
    const doc = ev.target?.ownerDocument || document;
    if (!this.desktopDoc(doc) || ev.buttons) {
      if (!this.drag) this.hideLine(doc);
      return;
    }
    const cell = this.edgeCell(ev);
    if (cell) this.showLine(doc, cell);
    else this.hideLine(doc);
  }

  onTableDown(ev) {
    if (ev.button) return;
    const cell = this.edgeCell(ev);
    if (!cell) return;
    const table = cell.closest("table");
    ev.preventDefault();
    ev.stopPropagation();
    const widths = snapshotCols(table);
    this.drag = {
      table, cell, index: cell.cellIndex, startX: ev.clientX, moved: false, raf: 0,
      wasLocked: table.classList.contains("qi-ink-cols"),
      start: widths.slice(), widths: widths.slice(), doc: cell.ownerDocument
    };
    this.showLine(cell.ownerDocument, cell);
  }

  beginDrag() {
    const drag = this.drag;
    if (!drag || drag.moved) return;
    drag.moved = true;
    if (!drag.wasLocked) applyColWidths(drag.table, drag.widths);
    drag.doc.body.classList.add("qi-ink-col-dragging");
  }

  dragTo(x) {
    const drag = this.drag;
    if (!drag) return;
    if (!drag.moved) this.beginDrag();
    setColWidth(drag.table, drag.index, drag.start[drag.index] + (x - drag.startX), drag.widths);
    this.showLine(drag.doc, drag.cell);
  }

  onTableUp(ev) {
    if (!this.drag) return;
    const drag = this.drag;
    if (drag.raf) {
      drag.doc.defaultView?.cancelAnimationFrame?.(drag.raf);
      drag.raf = 0;
    }
    const x = Number.isFinite(ev?.clientX) ? ev.clientX : drag.x;
    if (Number.isFinite(x) && (drag.moved || Math.abs(x - drag.startX) >= 2)) this.dragTo(x);
    this.drag = null;
    drag.doc.body.classList.remove("qi-ink-col-dragging");
    if (!drag.moved) return;
    this.remember(drag.table, drag.widths);
    this.showLine(drag.doc, drag.cell);
  }

  cancelDrag() {
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    if (drag.raf) drag.doc.defaultView?.cancelAnimationFrame?.(drag.raf);
    if (drag.moved) {
      if (drag.wasLocked) applyColWidths(drag.table, drag.start);
      else clearColWidths(drag.table);
    }
    drag.doc.body.classList.remove("qi-ink-col-dragging");
    this.hideLine(drag.doc);
  }

  onTableDblClick(ev) {
    const cell = this.edgeCell(ev);
    if (!cell) return;
    ev.preventDefault();
    ev.stopPropagation();
    const table = cell.closest("table");
    const widths = snapshotCols(table);
    widths[cell.cellIndex] = measureCol(cell.ownerDocument, table, cell.cellIndex);
    applyColWidths(table, widths);
    this.remember(table, widths);
    this.showLine(cell.ownerDocument, cell);
  }

  onunload() {
    this.cancelDrag();
    for (const obs of this.tableWatch?.values() || []) obs.disconnect();
    this.tableWatch?.clear();
    for (const doc of this.docs()) {
      doc.body.classList.remove("qi-ink-enabled", "qi-ink-wide", "qi-ink-full", "qi-ink-col-dragging");
      for (const el of doc.querySelectorAll(".qi-ink-spaced")) {
        el.style.removeProperty("--qi-ink-gap");
        el.classList.remove("qi-ink-spaced");
      }
      for (const table of doc.querySelectorAll("table.qi-ink-cols")) clearColWidths(table);
      for (const line of doc.querySelectorAll(".qi-ink-col-line")) line.remove?.();
    }
  }
};

Object.assign(module.exports, { clampCol, matchTable, tableSig, MIN_COL });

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
        await this.plugin.persist();
      });
    });
  }
}
