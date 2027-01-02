<div align="center">
  <img src="assets/qi.svg" alt="栖 · Qi" width="96">
  <h1>栖 · Qi</h1>
  <p><b>让编辑与阅读排版一致的 Obsidian 插件</b></p>
  <p><a href="https://community.obsidian.md/plugins/qi"><b>从 Obsidian 社区插件商店安装 Qi</b></a></p>
  <p><a href="README.md">English</a> · 中文 · <a href="#安装">安装</a> · <a href="https://github.com/gofenix/jian/releases">版本记录</a> · <a href="https://github.com/gofenix/jian/issues/new">反馈</a></p>
</div>

故事跳到“二十年后”，你在两段之间留了四行空白。切到阅读视图，四行空白却缩成了普通的段间距。**栖（Qi）会保留这四行空白。**

<img src="assets/hero.zh-CN.png" width="1040" alt="左右窗格都打开了《末班渡轮》，在「二十年后」小标题前都留出了四行空白。">

*同一篇笔记，左侧是实时预览，右侧是阅读视图。*

在左边删掉两行，右边也会跟着收起两行。照常按回车就行，不用插入 `<br>`，也不用改写已有的笔记。

## 为笔记选择合适的宽度

标题、列表、引用、表格和代码块在两种视图里沿用同一套排版。字号跟随 Obsidian，深浅色也随主题切换。

<img src="assets/dark.zh-CN.png" width="1040" alt="深色模式下的《渡轮时刻表》，上方是各港口的首末班时间，下方是乘船须知。">

在 **设置 → Qi → 正文宽度** 里，写文章可以用 **标准**（820 px），表格多就选 **宽版**（1080 px）。选 **全宽** 会铺满当前窗格。分栏时，三种宽度都会自动收窄。

## 调整表格列宽

在桌面端的实时预览或阅读视图里，把鼠标移到某一列的右边缘。拖动出现的蓝线就能调整这一列的宽度，双击则会按内容自动调整。其他列的宽度保持不变。表格超出窗格时，可以横向滚动。

栖会记住每篇笔记里每张表的列宽。列宽保存在插件数据里，不会写进笔记正文。

## 安装

需要 Obsidian 1.8.7 或更高版本。

### 社区插件商店（推荐）

在「设置 → 第三方插件 → 浏览」中搜索 **Qi**，或打开 [Qi 的商店页面](https://community.obsidian.md/plugins/qi)。点击「安装」，然后启用插件。

<details>
<summary>手动安装</summary>

1. 下载 [qi-0.1.5.zip](https://github.com/gofenix/jian/releases/download/0.1.5/qi-0.1.5.zip)。
2. 解压后，确认 `main.js`、`manifest.json` 和 `styles.css` 直接位于笔记库的 `.obsidian/plugins/qi/` 目录下。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 **Qi**。

</details>

<details>
<summary>从 Jian、Jian Typography 或 Yubai 升级</summary>

先查看旧目录里的 `manifest.json`。只有作者为 `gofenix`，且 ID 和版本同时符合下表时，才迁移对应的目录。

| 版本 | 插件 ID | `.obsidian/plugins/` 下的目录 |
| --- | --- | --- |
| 0.1.0 | `jian` | `jian/` |
| 0.1.1 | `jian-typography` | `jian-typography/` |
| 0.1.2 | `yubai` | `yubai/` |

1. 只停用核对过的旧版，不要改动其他作者的同名插件。如果已有 `qi/` 目录，先核对内容，避免覆盖。
2. 把对应的旧目录改名为 `qi/`，只将新压缩包中的 `manifest.json`、`main.js` 和 `styles.css` 复制进去，保留 `data.json` 中的宽度设置。
3. 重新加载 Obsidian，在「设置 → 第三方插件」中启用 **Qi**。

</details>

## 使用说明

- 栖在本地运行，不联网，也不修改笔记。停用后恢复原来的排版。
- 仅保留能定位到原文的顶层内容块之间的空行。单次换行遵循「严格换行」设置。
- 主题和其他调整间距的插件可能影响显示效果。

---

栖，鸟停在枝头。图标里的小鸟，停在一行文字上。英文名 Qi 取自 *Quiet Ink*。

[MIT](LICENSE) · 开发环境 Node.js 20+，运行 `node --test` · 同作者的 Obsidian AI 写作插件 [Miao](https://github.com/gofenix/miao)
