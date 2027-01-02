const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

class View {
  getMode() { return "preview"; }
  previewMode = { rerender: () => { this.rendered = true; } };
}
const source = readFileSync(require.resolve("../main"), "utf8");

async function fixture({ saved, ready = true } = {}) {
  const classes = new Set();
  const doc = {
    body: { classList: {
      add: cls => classes.add(cls),
      remove: (...args) => args.forEach(cls => classes.delete(cls)),
      toggle: (cls, on) => on ? classes.add(cls) : classes.delete(cls)
    }},
    querySelectorAll: () => []
  };
  const events = {};
  const pending = [];
  const cleanups = [];
  const on = (name, fn) => {
    const list = events[name + "All"] ||= [];
    list.push(fn);
    events[name] = (...args) => list.forEach(handler => handler(...args));
  };
  events.flush = () => { while (pending.length) pending.shift()(); };
  const view = new View();
  const ctx = {
    document: doc, module: {},
    require: id => {
      assert.equal(id, "obsidian");
      return {
        Plugin: class {}, PluginSettingTab: class {}, MarkdownView: View,
        debounce(fn) {
          const debounced = () => { if (!pending.includes(fn)) pending.push(fn); };
          debounced.cancel = () => {
            const index = pending.indexOf(fn);
            if (index >= 0) pending.splice(index, 1);
          };
          return debounced;
        }
      };
    }
  };
  vm.runInNewContext(source, ctx);
  const plugin = new ctx.module.exports();
  const savedOut = [];
  Object.assign(plugin, {
    loadData: async () => saved,
    saveData: async data => { savedOut.push(data); },
    app: { workspace: { iterateAllLeaves() {}, on, layoutReady: ready, getLeavesOfType: () => [{view}] } },
    addSettingTab() {}, registerEvent() {}, register(fn) { cleanups.push(fn); events.cleanup = () => cleanups.forEach(item => item()); },
    registerMarkdownPostProcessor(fn) { this.process = fn; }
  });
  await plugin.onload();
  return { plugin, classes, view, doc, events, savedOut, Qi: ctx.module.exports };
}

function gap(plugin, text, lineStart, { nested = false, known = true } = {}) {
  const el = {
    firstElementChild: { matches: () => known },
    closest: () => nested,
    classList: { add: cls => assert.equal(cls, "qi-ink-spaced") },
    style: { getPropertyValue() { return el.gap; }, setProperty(key, value) { assert.equal(key, "--qi-ink-gap"); el.gap = value; } }
  };
  plugin.process(el, { getSectionInfo: () => text == null ? null : { text, lineStart } });
  return el.gap;
}

test("1–10 Enter presses retain exactly the intervening empty lines", async () => {
  const { plugin } = await fixture();
  for (let n = 1; n <= 10; n++) {
    const text = "上段" + "\n".repeat(n) + "下段";
    const expect = n === 1 ? "0px" : (n - 1) * 1.75 + "em";
    assert.equal(gap(plugin, text, n), expect);
    assert.equal(gap(plugin, text, 1), expect);
  }
});

test("heading edges match Live Preview, with full extra rows", async () => {
  const { plugin } = await fixture();
  assert.equal(gap(plugin, "正文\n\n## 标题", 2), "24px");
  assert.equal(gap(plugin, "# 标题\n\n正文", 2), "20px");
  assert.equal(gap(plugin, "# 标题\n\n## 标题", 2), "24px");
  assert.equal(gap(plugin, "# 标题\n\n\n## 标题", 3), "44px");
  assert.equal(gap(plugin, "标题\n\n\n\n## 标题", 4), "calc(24px + 3.5em)");
  assert.equal(gap(plugin, "#hashtag\n\n正文", 2), "1.75em");
});

test("CRLF, whitespace, leading lines and edited content", async () => {
  const { plugin } = await fixture();
  assert.equal(gap(plugin, "A\r\n   \r\n\t\r\nB", 3), "3.5em");
  assert.equal(gap(plugin, "\n\nB", 2), "3.5em");
  assert.equal(gap(plugin, "A\nX\nB", 2), "0px");
  assert.equal(gap(plugin, "A\n\nB", 2), "1.75em");
});

test("unknown, nested and missing sections keep host spacing", async () => {
  const { plugin } = await fixture();
  for (const [text, line] of [[null, 0], ["", 0], ["A", -1], ["A", 4], ["A\n", 1]]) {
    assert.equal(gap(plugin, text, line), undefined);
  }
  assert.equal(gap(plugin, "A\n\nB", 2, {nested:true}), undefined);
  assert.equal(gap(plugin, "A\n\nB", 2, {known:false}), undefined);
});

test("restore width, switch without stale classes, refresh open preview and unload", async () => {
  const { plugin, classes, view, doc } = await fixture({ saved: {width:"wide"} });
  assert.equal(view.rendered, true);
  assert.deepEqual([...classes], ["qi-ink-enabled", "qi-ink-wide"]);
  plugin.width = "full";
  plugin.applyWidth();
  assert.deepEqual([...classes], ["qi-ink-enabled", "qi-ink-full"]);
  const removed = [];
  doc.querySelectorAll = () => [{
    style: {removeProperty: key => removed.push(key)},
    classList: {remove: key => removed.push(key)}
  }];
  plugin.onunload();
  assert.deepEqual(removed, ["--qi-ink-gap", "qi-ink-spaced"]);
  assert.equal(classes.size, 0);
});

test("startup does not force a second render and corrupt data uses standard width", async () => {
  const { view, classes } = await fixture({ saved: {width:"oops"}, ready:false });
  assert.equal(view.rendered, undefined);
  assert.deepEqual([...classes], ["qi-ink-enabled"]);
});

test("rendered sections refresh on returning to Reading and once per edited split", async () => {
  const { plugin, events, view } = await fixture({ ready: false });
  const file = {};
  let count = 2, reads = 0;
  function preview(view) {
    const el = {
      firstElementChild: { matches: () => true }, closest: () => false,
      classList: { add() {} },
      style: {
        getPropertyValue: () => el.gap,
        setProperty: (_, value) => { el.gap = value; }
      }
    };
    view.file = file;
    view.containerEl = {querySelectorAll: () => [el]};
    plugin.process(el, { getSectionInfo() {
      reads++;
      return {text: "甲" + "\n".repeat(count) + "乙", lineStart: count};
    } });
    return el;
  }
  const other = new View();
  const first = preview(view), second = preview(other);
  plugin.app.workspace.getLeavesOfType = () => [{view}, {view:other}];
  view.getMode = () => "source";
  count = 5;
  events["editor-change"](null, view);
  events["editor-change"](null, view);
  assert.equal(reads, 2);
  events.flush();
  assert.equal(second.gap, "7em");
  assert.equal(first.gap, "1.75em");
  view.getMode = () => "preview";
  events["layout-change"]();
  events["layout-change"]();
  assert.equal(first.gap, "7em");
  assert.equal(reads, 4);
  count = 2;
  events["editor-change"](null, view);
  events["layout-change"]();
  events.flush();
  assert.equal(first.gap, "1.75em");
  assert.equal(second.gap, "1.75em");
  assert.equal(reads, 6);
  events.cleanup();
  const after = reads;
  events.flush();
  assert.equal(reads, after);
});

test("column widths clamp, match moved tables, and keep the width setting", async () => {
  const saved = {
    width: "wide",
    tables: { "a.md": [{ line: 2, sig: "项目\x1f说明", nth: 0, widths: [120, 80] }] }
  };
  const { plugin, Qi, savedOut } = await fixture({ saved });
  assert.equal(plugin.width, "wide");
  assert.equal(Qi.clampCol(12), 56);
  assert.equal(Qi.clampCol(90.4), 90);
  assert.deepEqual([...Qi.matchTable(saved.tables["a.md"], { line: 2, sig: "项目\x1f说明", nth: 0 }).widths], [120, 80]);
  assert.deepEqual([...Qi.matchTable(saved.tables["a.md"], { line: 8, sig: "项目\x1f说明", nth: 0 }).widths], [120, 80]);
  const twins = [{ line: 10, sig: "A\x1fB", nth: 1, widths: [200, 90] }];
  assert.equal(Qi.matchTable(twins, { line: 2, sig: "A\x1fB", nth: 0 }), null);
  assert.deepEqual([...Qi.matchTable(twins, { line: 10, sig: "A\x1fB", nth: 1 }).widths], [200, 90]);
  assert.equal(Qi.matchTable(twins, { line: -1, sig: "Z", nth: 0 }), null);
  assert.equal(Qi.matchTable([{ line: 4, sig: "A", nth: 0, widths: [80] }], { line: 4, sig: "B", nth: 1 }), null);
  const live = {
    tHead: { rows: [{ cells: [
      { textContent: "项目", childNodes: [{ nodeType: 1, style: {}, childNodes: [{ nodeType: 3, nodeValue: "项目" }] }] },
      { textContent: "说明说明", childNodes: [
        { nodeType: 1, style: { display: "none" }, childNodes: [{ nodeType: 3, nodeValue: "说明" }] },
        { nodeType: 1, style: {}, childNodes: [{ nodeType: 3, nodeValue: "说明" }] }
      ] }
    ] }] }
  };
  const read = { tHead: { rows: [{ cells: [{ textContent: "项目" }, { textContent: "说明" }] }] } };
  assert.equal(Qi.tableSig(live), Qi.tableSig(read));
  assert.equal(Qi.tableSig(live), "项目\x1f说明");
  plugin.width = "full";
  await plugin.persist();
  assert.equal(JSON.stringify(savedOut.at(-1)), JSON.stringify({ width: "full", tables: saved.tables }));
});

test("rename and delete keep table memory with the note", async () => {
  const { plugin } = await fixture({
    saved: { width: "standard", tables: { "notes/a.md": [{ line: 1, sig: "A", nth: 0, widths: [90] }], "notes/b.md": [] } }
  });
  plugin.renameTables({ path: "notes/c.md" }, "notes/a.md");
  assert.equal(plugin.tables["notes/a.md"], undefined);
  assert.deepEqual([...plugin.tables["notes/c.md"][0].widths], [90]);
  plugin.renameTables({ path: "archive" }, "notes");
  assert.deepEqual([...plugin.tables["archive/c.md"][0].widths], [90]);
  plugin.deleteTables({ path: "archive" });
  assert.equal(JSON.stringify(plugin.tables), "{}");
});

async function tableFixture() {
  const { plugin, doc } = await fixture({ saved: { width: "standard" } });
  const cells = [80, 100].map((width, index) => ({
    textContent: index ? "说明" : "项目",
    cellIndex: index,
    style: {},
    ownerDocument: doc,
    getBoundingClientRect: () => ({ width, right: 40 + index * 100 + width, top: 10, bottom: 34, height: 24, left: 40 + index * 100 })
  }));
  const table = {
    tHead: { rows: [{ cells }] },
    rows: [{ cells }],
    classList: { add(cls) { this.cls = cls; }, remove() { this.cls = ""; }, contains(cls) { return this.cls === cls; } },
    style: {},
    parentElement: { clientWidth: 400 },
    getBoundingClientRect: () => ({ top: 10, bottom: 58, height: 48, width: 180, left: 40, right: 220 }),
    closest: sel => sel.includes("cm-table-widget") || sel.includes("markdown-preview-view") || sel.includes("el-table") || sel.includes("table-wrapper") || sel.includes("cm-scroller") ? table : null
  };
  cells.forEach((cell, index) => {
    cell.previousElementSibling = cells[index - 1] || null;
    cell.closest = sel => sel === "th,td" ? cell : sel === "table" ? table : table.closest(sel);
  });
  const view = plugin.app.workspace.getLeavesOfType()[0].view;
  view.file = { path: "Width.md" };
  view.containerEl = {
    contains: node => node === table || cells.includes(node),
    querySelectorAll: () => [table]
  };
  plugin.tableCtx.set(table, { line: 3 });
  plugin.app.metadataCache = { getFileCache: () => ({ sections: [{ type: "table", position: { start: { line: 3 }, end: { line: 6 } } }] }) };

  return { plugin, doc, view, table, cells };
}

test("double-click fits the widest visible label with one measuring node", async () => {
  const { plugin, doc, table, cells } = await tableFixture();
  const body = { querySelectorAll: () => [
    { style: { display: "none" }, textContent: "hidden duplicate" },
    { style: {}, textContent: "longest" }
  ] };
  table.rows.push({ cells: [body] }, { cells: [] }, { cells: [{ textContent: "end" }] });
  const measured = [];
  let created = 0, mounted = 0, removed = 0;
  doc.defaultView = { getComputedStyle: cell => cell === cells[0]
    ? { font: "bold 18px serif", padding: "8px" }
    : { font: "14px serif", padding: "4px" } };
  doc.createElement = tag => {
    assert.equal(tag, "div");
    created++;
    return {
      style: {},
      getBoundingClientRect() {
        measured.push([this.textContent, this.style.font, this.style.padding]);
        return { width: this.textContent.length * 20 + 2 * parseInt(this.style.padding) };
      },
      remove() { removed++; }
    };
  };
  doc.body.appendChild = () => { mounted++; };
  // The resize guide is already visible when the user double-clicks.
  doc.querySelector = () => ({ style: {} });
  const click = () => plugin.onTableDblClick({
    target: cells[0], clientX: 120, preventDefault() {}, stopPropagation() {}
  });
  click();
  assert.deepEqual([created, mounted, removed], [1, 1, 1]);
  assert.deepEqual(measured, [
    ["项目", "bold 18px serif", "8px"],
    ["longest", "14px serif", "4px"],
    ["end", "14px serif", "4px"]
  ]);
  assert.deepEqual(cells.map(cell => cell.style.width), ["148px", "100px"]);
  table.rows.push({ cells: [{ textContent: "x".repeat(50) }] });
  click();
  assert.equal(cells[0].style.width, "400px");
  doc.defaultView.getComputedStyle = () => { throw new Error("measurement failed"); };
  assert.throws(click, /measurement failed/);
  assert.deepEqual([created, mounted, removed], [3, 3, 3]);
});

test("renaming a header replaces only the saved widths at its line", async () => {
  const { plugin, table, cells } = await tableFixture();
  const other = { line: 20, sig: "Other", nth: 0, widths: [90] };
  plugin.remember(table, [80, 100]);
  plugin.tables["Width.md"].push(other);
  for (const label of ["名称", "标题"]) {
    cells[0].textContent = label;
    plugin.remember(table, [140, 110]);
    const list = plugin.tables["Width.md"];
    assert.equal(list.length, 2);
    assert.equal(list[0].sig, label + "\x1f说明");
    assert.deepEqual([...list[0].widths], [140, 110]);
    assert.equal(list[1], other);
  }
});

test("a reused line preserves a moved table, even when virtualized", async () => {
  for (const state of ["visible", "virtualized", "uncached"]) {
    const { plugin, view, table, cells } = await tableFixture();
    plugin.remember(table, [80, 100]);
    const original = plugin.tables["Width.md"][0];
    const moved = { closest: table.closest, rows: [{ cells: cells.map(cell => ({ textContent: cell.textContent })) }] };
    cells[0].textContent = "新表";
    view.containerEl.querySelectorAll = () => state === "visible" ? [table, moved] : [table];
    if (state === "uncached") delete plugin.app.metadataCache;
    else {
      plugin.app.metadataCache.getFileCache = () => ({
        sections: [3, 20].map(line => ({ type: "table", position: { start: { line }, end: { line: line + 3 } } }))
      });
    }
    plugin.remember(table, [150, 110]);
    assert.equal(plugin.tables["Width.md"].length, 2);
    assert.equal(plugin.tables["Width.md"][0], original);
  }
});

test("resize, cancel, autofit memory and unload restore tables", async () => {
  const { plugin, doc, table, cells } = await tableFixture();
  const start = [80, 100];
  plugin.drag = { table, cell: cells[0], index: 0, startX: 120, moved: false, wasLocked: false, start: start.slice(), widths: start.slice(), doc };
  plugin.onTableUp();
  assert.equal(table.classList.contains("qi-ink-cols"), false);
  assert.equal(cells[0].style.width, undefined);

  plugin.drag = { table, cell: cells[0], index: 0, startX: 120, moved: false, wasLocked: false, start: start.slice(), widths: start.slice(), doc };
  plugin.dragTo(200);
  assert.equal(cells[0].style.width, "160px");
  assert.equal(cells[1].style.width, "100px");
  plugin.cancelDrag();
  assert.equal(table.classList.contains("qi-ink-cols"), false);
  assert.equal(cells[0].style.width, "");

  const frames = [];
  doc.defaultView = {
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
    cancelAnimationFrame(id) { frames[id - 1] = null; }
  };
  plugin.drag = { table, cell: cells[0], index: 0, startX: 120, moved: false, wasLocked: false, start: start.slice(), widths: start.slice(), doc, raf: 0 };
  plugin.scheduleDrag(200);
  assert.equal(cells[0].style.width, "");
  plugin.onTableUp({ clientX: 200 });
  assert.equal(cells[0].style.width, "160px");
  assert.equal(cells[1].style.width, "100px");
  frames.filter(Boolean).forEach(fn => fn());
  assert.equal(cells[0].style.width, "160px");

  plugin.remember(table, [140, 100]);
  plugin.tables["Width.md"][0].line = 9;
  plugin.applySaved(table);
  assert.equal(cells[0].style.width, "140px");

  doc.querySelectorAll = sel => sel === "table.qi-ink-cols" ? [table] : sel === ".qi-ink-col-line" ? [{ remove() { this.gone = true; } }] : [];
  plugin.onunload();
  assert.equal(table.style.width, "");
  assert.equal(cells[0].style.width, "");
});
