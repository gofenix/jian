<div align="center">
  <img src="assets/jian.svg" alt="间 · Jian" width="96">
  <h1>间 · Jian</h1>
  <p><b>让编辑与阅读排版一致的 Obsidian 插件</b></p>
  <p><a href="README.md">English</a> · 中文 · <a href="#安装">安装</a> · <a href="https://github.com/gofenix/jian/releases">版本记录</a> · <a href="https://github.com/gofenix/jian/issues/new">反馈</a></p>
</div>

故事跳到“二十年后”，你在两段之间留了四行空白。切到阅读视图，四行空白却缩成了普通的段间距。**有了间（Jian），这四行就能保留下来。**

<img src="assets/hero.zh-CN.png" width="1040" alt="左右窗格都打开了《末班渡轮》，在「二十年后」小标题前都留出了四行空白。">

*同一篇笔记，左侧是实时预览，右侧是阅读视图。*

在左边删掉两行，右边也会跟着收起两行。照常按回车就行，不用插入 `<br>`，也不用改写已有的笔记。

## 为笔记选择合适的宽度

标题、列表、引用、表格和代码块在两种视图里沿用同一套排版。字号跟随 Obsidian，深浅色也随主题切换。

<img src="assets/dark.zh-CN.png" width="1040" alt="深色模式下的《渡轮时刻表》，上方是各港口的首末班时间，下方是乘船须知。">

在 **设置 → Jian Typography → 正文宽度** 里，写文章可以用 **标准**（820 px），表格多就选 **宽版**（1080 px）。选 **全宽** 会铺满当前窗格。分栏时，三种宽度都会自动收窄。

## 安装

需要 Obsidian 1.8.7 或更高版本。

1. 下载 [jian-typography-0.1.1.zip](https://github.com/gofenix/jian/releases/download/0.1.1/jian-typography-0.1.1.zip)。
2. 解压到笔记库的 `.obsidian/plugins/` 目录，确认插件文件位于 `.obsidian/plugins/jian-typography/`。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 **Jian Typography**。

<details>
<summary>从 gofenix/jian 0.1.0 升级</summary>

请先核对 `.obsidian/plugins/jian/manifest.json`。仅当作者为 `gofenix`、版本为 `0.1.0` 时，才停用旧版并按[升级说明](https://github.com/gofenix/jian/releases/tag/0.1.1)迁移文件夹。请勿改动其他作者的同名插件。

</details>

## 使用说明

- 间在本地运行，不联网，也不修改笔记。停用后恢复原来的排版。
- 仅保留能定位到原文的顶层内容块之间的空行。单次换行遵循「严格换行」设置。
- 主题和其他调整间距的插件可能影响显示效果。

---

「间」取字里行间的间。*Just Ink And Nuance.*

[MIT](LICENSE) · 开发环境 Node.js 20+，运行 `node --test` · 同作者的 Obsidian AI 写作插件 [Miao](https://github.com/gofenix/miao)
