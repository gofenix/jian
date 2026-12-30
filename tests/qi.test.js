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
  const on = (name, fn) => { events[name] = fn; };
  const view = new View();
  const ctx = {
    document: doc, module: {},
    require: id => {
      assert.equal(id, "obsidian");
      return {
        Plugin: class {}, PluginSettingTab: class {}, MarkdownView: View,
        debounce(fn) {
          const debounced = () => { events.flush = fn; };
          debounced.cancel = () => { delete events.flush; };
          return debounced;
        }
      };
    }
  };
  vm.runInNewContext(source, ctx);
  const plugin = new ctx.module.exports();
  Object.assign(plugin, {
    loadData: async () => saved,
    app: { workspace: { iterateAllLeaves() {}, on, layoutReady: ready, getLeavesOfType: () => [{view}] } },
    addSettingTab() {}, registerEvent() {}, register(fn) { events.cleanup = fn; },
    registerMarkdownPostProcessor(fn) { this.process = fn; }
  });
  await plugin.onload();
  return { plugin, classes, view, doc, events };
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
  assert.equal(events.flush, undefined);
});
