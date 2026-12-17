# 发散方向卡 · 图样选择卡（Wish Picker）

> 学园手册（Academy Notes）风格的 G0 交互选样页。
> 当「图标 / 角色 / 关键元素」本身就是项目重点时——设计、模仿游戏、模仿开发——用这一页让用户**点选真实候选或自己画**，不要用文字描述让用户猜。

> **当前 `index.html` 是空白模板**：标题、导语、section 头、候选图 / 名称 / 来源、结果文本、页脚都保留原来的槽位与样式，内容文本全部用带类型的 `<AI prompt:类型>` 占位；
> 已填好的冲浪样例另存为 `example-surf.html`（脚本 `example-surf.js`）。
> 模板的候选卡仍是 5 张占位卡 + 1 张自绘卡；填项目时把 `<AI prompt:类型>` 槽换成本次真实候选与文案，`picker.js` 的 `PICK_INFO` 同样有占位。

## 占位符标准格式

和聚合方向卡模板同一套：**`<AI prompt:类型>`**。本页用到的类型：

| 类型 | 本页位置 |
| --- | --- |
| `eyebrow` | `wp-brand__en`、`wp-top__meta`、`.an-kicker`、`wp-section-head` 的 eyebrow、`#wp-result-title` |
| `title` | `#wp-title`、`#wp-picks-title`、5 张候选的 `.wp-card__name` |
| `subtitle` | `.wp-lead`、5 张候选的 `.wp-card__meta` |
| `image` | 5 张候选和参考图的占位图 `assets/placeholder-ai.svg`（填时换成真实候选图） |
| `alt` | 所有候选 / 参考 `img` 的 `alt` |
| `product` | `#picked-name`、`#picked-mode`、`#choice-text`、`picker.js` 里 `PICK_INFO` 的 name / copy / form |
| `note` | `wp-foot` 两个 `span` |
| `meta` | `meta description` |

**玩家手绘功能原样保留**：`wp-card[data-pick="custom"]` 的「我要画这一版」自绘卡仍在，点开显示像素画板（16 / 32 / 64，默认 64×64）；
画笔 / 橡皮 / 颜料桶 / 撤销 30 步 / 清空 / 描摹底稿 / 导出 PNG 都在；非自绘候选时整个下方面板收起。
（「我要画这一版」「自绘 · 64 × 64 像素」和画板工具的标签是固定 UI，不是填充槽。）

## 什么时候用

- 用户说「照着 X 做」「图标 / 角色 / 元素很重要」「先看看感觉」；
- 项目的成败取决于一个可见元素的造型（像素角色、图标、徽章、按钮、封面、角色立绘……）；
- 第一步需要的是**选一个方向**，而不是直接做完整 UI。

G0 流程里的位置：`wish-commission` 出单 → **本页选样给用户看** + `wish-archify` 结构图 → 用户说「对，继续」→ 封样 → G1。
选中的那一版就是验收基准；用户没选之前不要自己拍板，更不能直接开写。

## 关键原则：候选是「按项目挑来的」，不是风格预设

- **预设是 Archify 的事**（classic / signal-flow / blueprint / editorial 是图表视觉）。
  本页的四张示例候选**不是**要让模型照着套的四个风格预设。
- 模型在 G0 前应按项目去搜、去拿、去比：
  - **网页资源**：图标库 / 开源 SVG / emoji / 官网设计文档；
  - **游戏资源**：原游戏截图、素材站、游戏图标库、同类游戏参考；
  - **可获取的图**：动漫风插画、头像生成器、可商用图库等；
  - **用户提供**：用户上传的图或原链接；
  - **自绘**：拿不准时的兜底。
- 例如「做一个动漫风格的冲浪游戏」就应找动漫风角色 / 像素风方向；「仿一个游戏」
  就应直接拿游戏原图和原图标来比。**每张卡都要带来源与可追溯说明**，
  替换 `index.html` 中 `.wp-card` 的 `data-pick`、`img`、文案即可（可增删卡片，
  保留一张 `data-pick="custom"` 的自绘卡）。
- 本页随附的示例只演示「如何把不同来源排在一张桌上」：冲浪少女是用户原图，
  另几个是网页 / 游戏 / 动漫方向的真实开源素材（见文末来源）。
- 左上角项目名：`data-bind="project"`，未确定项目时显示 **许愿模式**；
  已填过项目名（`wish-dashboard:project-name`）时跟着项目名走。
- 页面上不解释「为什么这样设计」，只留用户需要的操作和必要提示。

## 界面

文件：空白模板 [index.html](index.html) · [picker.css](picker.css) · [picker.js](picker.js)；已填示例 [example-surf.html](example-surf.html) · [example-surf.js](example-surf.js)

### 01 · 候选（横向一排）

**已填示例 `example-surf.html`** 用冲浪这个主题，展示四种来源：

| # | 候选 | 来源 |
| --- | --- | --- |
| 01 | 像素冲浪少女 | 用户提供（原始上传图） |
| 02 | 浪尖冲浪者 | 游戏资源 · game-icons `wave-surfer`（Delapouite） |
| 03 | 冲浪的人 | 网页资源 · Twemoji `woman-surfing` |
| 04 | 浪线 | 网页资源 · Lucide `waves` |
| 05 | 动漫头像方向 | 可获取的图 · DiceBear `adventurer` |
| 06 | 自绘 | 用户自己在下面画 |

- 卡片是 radio 组：点击 / 方向键切换；当前选中有打勾与蓝边；
- 换项目时换掉候选图即可；**不要照搬示例里的四套风格**；
- **候选只展示图片 + 几个字的介绍**（名称 + 一行来源），不写长说明；数量、来源、题材都随
  项目来，不是固定六张、固定这六个点；
- **形式如实写**：只有原版像素图写「原生像素图」；动漫头像 / Twemoji / Lucide / game-icons
  这些写「… · 非像素」，不会被标成原生像素。只有自绘才用「原生像素风格 / 用像素风格来拟合」；
- **只有选中「我要画这一版」才会展开下面的画板、工具、像素风格面板**；选其他候选时这些
  全部收起，只保留一条当前选择 / 发回结果的栏；
- 桌面布局是横向一屏的（1440×900 约一屏高）；窄窗自动换行 / 堆叠。

### 02 · 像素画板（16 / 32 / 64，默认 64×64）

- 按住 / 拖动绘制（Pointer Events + Bresenham 连线，鼠标 + 触屏）；
- 9 个预设色 + 自定义取色；画笔 / 橡皮 / **▣ 颜料桶** / 撤销（30 步）/ 清空；
- **颜料桶**：点哪里，就把与落点相连（上下左右）的同一颜色区域一次填成当前颜色；
  可以用撤销回退，不会影响其他颜色区域；
- 「描摹底稿」：把原图淡淡铺在画板上，照着原图画；
- 尺寸 16 / 32 / 64 可切；切尺寸会清空画板（可撤销回上一个尺寸与画）；
- 自绘卡片实时预览、已画格数状态、导出透明底 512×512 PNG；
- 画板也可以为空——「我要画这一版」点开就能画；自绘版没画东西之前，
  「把选择发回对话 / 复制我的选择」会被禁用并提示先画几格。

### 03 · 像素风格问题（必问用户）

标题直接问：**「要原生像素风格，还是用像素风格来拟合？」**

- **原生像素风格**：直接选或画一张像素图；
- **用像素风格来拟合**：选这个之后「把参考图拟合成像素稿」按钮可用；参考图是你在点
  「我要画这一版」之前最后选中的那张候选（面板里会写「参考：…」），
  把它降成当前尺寸（如 64×64）的像素稿放进画板，用户可继续改；
  结果文字会带上所选风格；
- 选中的卡片、像素风格、画板尺寸、自绘格数都会写进「复制我的选择」的文本。

## 设计来源（与学园手册同一套）

- 依赖 `../academy-notes/tokens.css` 与 `components.css`，复用 `--an-*` 变量、
  `.an-kicker`、`.an-eyebrow`、`.an-tag`、`.an-btn`、`.an-field` 三角纸底；
- 字体用本目录自带的 `picker-fonts.css` + `assets/fonts/`：按页面实际用到的字生成的一份
  完整子集（Barlow Condensed / ZCOOL QingKe HuangYou / Space Grotesk / Noto Sans SC），
  四个 woff2 约 174 KB；不会混进 `../wish-dashboard/fonts.css` 里缺字的子集。
  以后大改文案若出现新字，重跑 `.tmp/build-picker-fonts.mjs` 重新生成即可。
- 主色：`--an-blue` / `--an-blue-ink` / `--an-marker` / 纸白；
- 页面专属类全部用 `.wp-` 前缀，不覆盖 Academy Notes 自身类。

## 怎么在对话里展示

1. 作为 G0 选样：许愿会话直接调用 `wish-preview({ file: 'docs/design-research/wish-icon-picker/index.html', title: '发散方向卡' })`；
   填好的 HTML 用 `wish-preview({ html, base: 'docs/design-research/wish-icon-picker', title })`。
   预览会自动内嵌 CSS、脚本与本地图片，选样、手绘和像素画板都在卡片里直接可交互（不用 iframe / 截图）；
2. 完整独立文档，可滚动 / 可全屏；
3. 用户选完后，把「复制我的选择」的文本（或用户回话）写进下一段对话，
   然后 `wish-commission` / G1 对着这一版走。

### 更直接：用 `visualize` 输出成对话内交互卡片

如果当前会话有 `visualize` 工具，把这一页做成 `visualize` 的 `wide` 卡片（使用
host 主题变量 + `data-viz-src` 嵌入这几张候选图，不要加载本地 CSS / 字体）。卡片里
保留：候选点选（图 + 几个字）、**只有「我要画这一版」才展开** 16/32/64 像素画板 /
控制 / 描摹底稿 / 原生/拟合提问 / 拟合按钮、颜料桶、当前选择；
再加一枚「把选择发回对话」按钮，只在用户点击时调用 `dshViz.prompt(选择文本 + '。请按这个继续。')`
（点之前先看 `dshViz.canPrompt`；false 就禁用并显示可复制的文本）。选择 / 像素风格 / 尺寸 /
画板格子用 `dshViz.state.set(key, …)` 保存，刷新或补丁后恢复；不要保存撤销栈。
这一版卡片已经在对话里渲染；交互逻辑用同一份卡片 DOM 做了无头回归（选动漫头像 →
用像素风格拟合 → 64×64 自绘 → 停到「把选择发回对话」），并确认状态能恢复。
**用户实测已通过**：手绘 64×64 笑脸 → 选「用像素风格来拟合」→ 点
「把选择发回对话」→ 把回填的文本发送回来，对话收到了完整的选择结果。

## 验证

- 无头 Edge（Chromium 159）在 1440×900、1280×800、1024×768、820×620、
  600×800、390×844：无横向溢出、无 console / 网络错误；
- 1440×900 为一屏横向布局（scrollHeight≈900）；更窄视口自动换行；
- 实测点击各候选、切换到 32×32 用鼠标画 13 格并自动选「自绘」、撤销回到
  classic、撤销尺寸回 64、选「用像素风格来拟合」把动漫头像降成 64×64
  像素稿（4096 格）、切回原生像素、描摹底稿、换色、橡皮、复制结果全部通过；
- 截图在 `artifacts/wish-icon-picker/`。

> 注：画板只支持指针绘制（鼠标 / 触屏），不提供键盘逐格绘制；
> 导出下载在 sandbox iframe 里可能被浏览器拦截（需 `allow-downloads`），
> 但卡片预览与选择不受影响。
> 拟合用的是画布降采样 + 色阶量化，适合先出像素稿方向；精细改形请继续在画板上画。

## 示例素材来源与许可（替换候选时一并替换）

- 用户提供：`surf-original.png`（用户上传的 168×166 像素冲浪少女原图）
- game-icons `wave-surfer` · Delapouite · CC BY 3.0 · https://game-icons.net/1x1/delapouite/wave-surfer.html
- Twemoji `woman-surfing` · CC BY 4.0 · https://github.com/jdecked/twemoji
- Lucide `waves` · ISC · https://lucide.dev/icons/waves
- DiceBear `adventurer`（由 Lisa Wischofsky 的 Adventurer 复刻）· CC BY 4.0 · https://www.dicebear.com/styles/adventurer/
