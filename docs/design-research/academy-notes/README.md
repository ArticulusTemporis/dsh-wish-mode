# ACADEMY NOTES · 学园手册设计系统

> **v1.0.0** · 2026-12-15
> 来源研究：[蔚蓝档案两个官网的设计拆解](../bluearchive/README.md)
> 实用规范速查页：[index.html](index.html)（颜色 / 空间 / 字体 / 圆角 / 阴影 / 装饰直接摊开，不做展示页）
> 旧版全量设计系统手册（展示型）：[design-system-preview.html](design-system-preview.html)
> 预览：[桌面封面](previews/desktop-cover.png) · [组件区](previews/desktop-components.png) · [全屏目录](previews/desktop-index-menu.png) · [移动端](previews/mobile-cover.png)
> 落地示例：[愿望看板 · 两套看法](../wish-dashboard/index.html) — 用这套规范做的简洁版 / 详细版进度看板

---

## 0. 这是什么

**一套从《蔚蓝档案》两座官网里抽出来的视觉语言规范**：基础 token、排版语法、形状系统、状态/动效规则，以及 11 个有来源的签名单品（按钮、标签、新闻行、倾斜相框……）。

它借用了 Google Material 把设计写成**可执行规范**的方法，但没有沿用 Material 的组件或角色体系：

- **不是换色**：没有 `primary / surface-container` 这类角色的一一映射。颜色命名来自这套页面的语义：`paper`（纸）、`ink`（墨）、`blueprint`（蓝图）、`marker`（记号笔）。
- **不是套皮**：没有把 Material 的按钮、卡片、导航重新涂成蓝色。签名单品（平行四边形标题块、新闻行、倾斜相框、页码轨、整屏编号目录）来自两个官网真实可观察的页面语义。
- **不是站点复刻 / 不是完整产品模板**：`index.html` 是一张规范说明书，不是一个可上线的产品首页；示例里的文案、插画、图标均为原创占位，不含官方素材。表单控件、Toast、数据表等通用业务组件不在此版本范围。
- **不是官方设计系统**：这是基于公开页面所做的非官方设计研究。原站名称、角色、logo 与截图归各自权利人；参考设计语言 ≠ 获得素材授权。

### 文件

| 文件 | 作用 |
| --- | --- |
| [tokens.css](tokens.css) | **唯一的基础定义**：颜色、双声部字体、空间、版心、圆角、阴影、状态、动效变量。前缀 `--an-` |
| [components.css](components.css) | 可复用的排版工具 + 纸面母题 + 11 个签名单品。前缀 `.an-` |
| [spec.css](spec.css) | **只给这份规范页用**的展板布局，不是套件 API |
| [index.html](index.html) | 可运行的规范页与组件标本（含 IndexMenu、轮播、翻页过场、点击复制色值） |
| [tokens.json](tokens.json) | 与 `tokens.css` 对应的机器可读版本 |
| [fonts.css](fonts.css) + `assets/fonts/` | 规范页 demo 的开源字体子集（Barlow Condensed / Space Grotesk / ZCOOL QingKe HuangYou / Noto Sans SC） |
| `assets/*.svg` | 自绘示例插画、三角纸纹、光环徽标 |

### 快速开始

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">

<p class="an-kicker">ACADEMY NOTES / 01</p>
<h2 class="an-headline an-headline--h2">社团快讯</h2>
<span class="an-label"><span class="an-tri" aria-hidden="true"></span>世界观概况</span>

<a class="an-btn an-btn--night" href="#">翻开手册 <span class="an-plus" aria-hidden="true">＋</span></a>

<section class="an-field">…三角纸底…</section>
```

> 生产项目通常不需要 `spec.css`、`fonts.css`、`index.html` 的展板外壳；只需要 `tokens.css` + `components.css`，并把 `assets/triangles.svg` 等示例素材换成自己的。

---

## 1. 从官网页面向系统推导

| 官网观察（证据见 [上一份调研](../bluearchive/README.md)） | 系统决策 |
| --- | --- |
| CN 站：近白 `#F8F8F8` 三角底纹、约 80% 留白、亮蓝只用于标题/标签/小图形 | 色彩角色 `paper / ink / blue / marker`；**80 / 15 / 5** 比例；黄只做「贴纸」 |
| CN 站：`KIVOTOS` 100.5px、`SHIROKO` 64.5px 的压缩大写拉丁字 + 圆润中文标题 + 极小 Gilroy 英文 | **双声部字体**：display（拉丁造势）+ voice（中文口气）+ micro（英文标注） |
| CN 站：平行四边形标题块、圆角药丸标签、三角贴纸、点线、斜纹 | `--an-label-skew: -12deg`、`.an-label`、`.an-tag`、`.an-leader`、`.an-hatch`、`.an-tri`；**圆角给容器，尖角给几何** |
| CN 站：档案页白色相纸框、轻倾角、重阴影；新闻行只用 1px 线 | `.an-frame`（唯一的重阴影相框）、`.an-news-row`（无阴影列表） |
| CN 站：左下 `01 / 05` + 24 点 + SCROLL；全屏翻页 | `.an-rail`（PageRail）+ 720ms 翻页时长 + 过场徽标 |
| CN 站：手机端整屏编号菜单（中英双标 + 点线 + 01–05） | `.an-index`（IndexMenu）：`中文 → 英文 → 点线 → 描边编号`，选中项浅蓝边 + 黄三角 |
| Nexon 站：教室插画上的半透明活动卡 / 白卡 | `.an-card--glass`：**只在图/视频上成立**；带 backdrop fallback |
| Nexon 站：点击分区时全屏淡蓝 + Schale S 圆徽过场（实测约 4s） | `.an-splash` 过场组件；示例停留 1.1s，减少动态时 150ms 静态闪切 |
| Nexon 站：章题 55/700、Noto Sans TC 正文 16–18px、页头 86 / 页脚 92 的「画框」结构 | `h1/h2` 尺度、`--an-header-height`、`--an-page-max` 与 80px 级页边距 |
| 两站移动端都不是把桌面等比缩小：CN 换插画主导首屏、Nexon 变单列长滚动 | 分界 `52rem`（832px）：Stage→纵向堆叠；12→4 列；Header→IndexMenu |

### 为可用性做的三处「再设计」（不是原站像素级复刻）

| 原站问题 | 系统修正 | 原因 |
| --- | --- | --- |
| `#1289F9` 上放白字 / 小字（3.52:1） | 保留 `--an-blue` 只给大标题和图形；小字、链接、白字填充按钮用 `--an-blue-ink: #0B72D0`（4.85:1）；`--an-blue-deep` 做 hover | WCAG AA |
| 激活导航文字直接染成 `#21BBFF`（2.18:1） | 激活文字保持墨色，用 3px 信号青下划线/点做标记；`--an-signal` 只做非文字指示 | WCAG AA |
| 黄色贴纸、`#AFB1B5` 小字可能被当作正文色使用 | 黄底只配 `--an-ink`（9.96:1）；`ghost`、`faint` 明令仅用于装饰/不可用态/大字 | 避免低对比正文 |

除此之外，以下参数是**本系统重新定标**的，不是原站 CSS 的复制：type scale 的 token 数值、spacing scale、shadow 命名与数值、motion 时长与曲线、z-index、组件尺寸（按钮 36/48/56、icon 44、标签 24 等）。

---

## 2. 六条原则

1. **纸先于色** — 纸白与浅灰占约 80%。蓝是印刷油墨，不是墙纸；黄是贴纸。
2. **一屏一个重音** — 一个超大拉丁词、一个中文标题、至多两张倾斜照片。
3. **英文造势，中文传意** — display 负责气氛，voice 负责口气，body 负责读懂，micro 负责标注。
4. **几何要成套** — 三角拼片 → 平行四边形标题 → 点线 → 斜纹 → 黄色贴纸，是同一个几何家族。
5. **角色是重力** — 主视觉决定版式重心；文字围绕图排，不压住图。
6. **翻页，不弹跳** — 微反馈 ≤160ms，场景变换 ≥560ms；弹性只留给贴纸（≤6px 过冲）。

更细的「为什么不是换色」对照表在 [index.html 的原则节](index.html#principles) 中。

---

## 3. Foundations

### 3.1 Color

**角色名**（全部在 `tokens.css` 中，前缀 `--an-`）：

| 角色 | token | 值 | 用途 |
| --- | --- | --- | --- |
| 纸 | `paper` / `paper-1` / `paper-2` | `#FFFFFF` / `#F8F8F8` / `#F1F1F1` | 卡片、页面、浅块 |
| 纸边 | `rule` / `rule-strong` | `#E7E7E7` / `#CFD6E2` | 1px 分隔线、需要更清晰结构时的边框 |
| 墨 | `ink` / `ink-2` | `#29292C` / `#3F3F43` | 标题、正文强调 |
| 次级文字 | `muted` | `#666666` | 正文、说明（AA on paper-1 = 5.41:1） |
| 弱化色 | `faint` / `ghost` | `#858585` / `#AFB1B5` | 仅装饰 / 不可用 / 大字；**不写正文** |
| 展示蓝 | `blue` | `#1289F9` | ≥24px 标题、粗体 ≥18.66px、图形、色块 |
| 行动蓝 | `blue-ink` / `blue-deep` | `#0B72D0` / `#0A63B6` | 链接、小字、白字填充按钮；hover |
| 信号青 | `signal` | `#21BBFF` | 下划线、点、进度、指示器（不做正文） |
| 记号黄 | `marker` / `marker-soft` / `marker-wash` | `#FFD131` / `#FFE178` / `#FFE793` | 高亮、贴纸底/边；黄底只配墨字 |
| 深蓝墨 | `night` / `night-2` | `#071B45` / `#0D2B61` | 压在图上的深色，不要用纯黑 |
| 图上文字 | `white` / `on-dark` 规则 | — | 图上文字用白；副文字最高 82% 白 |
| 遮罩 / 玻璃 | `scrim` / `scrim-soft` / `glass` / `glass-line` / `glass-fallback` | rgba | 图上可读性；玻璃卡（带 fallback） |
| 焦点 | `focus` / `focus-on-dark` | `#0B72D0` / `#FFFFFF` | 3px 外轮廓 + 3px offset |

**规则**

- 比例是 80 / 15 / 5（纸 / 蓝+墨 / 黄）。黄不要做大面积底色；不要用黄表示 warning，warning 该用文案 + 图标 + `ink` 说明。
- 蓝不能承担「所有蓝色文字」：小字用 `blue-ink`，展示用 `blue`，指示用 `signal`。
- UI 不做装饰性渐变。渐变只出现在：照片/视频、图上遮罩、splash 过场。按钮保持纯色。
- 不要给内容容器加彩色光晕、发光描边或玻璃高光。

**对比度（实测）**

| 组合 | 对比 |
| --- | --- |
| ink on paper-1 | 13.66 : 1（AAA） |
| muted on paper-1 | 5.41 : 1（AA） |
| blue-ink on white | 4.85 : 1（AA） |
| white on blue-ink | 4.85 : 1（AA） |
| ink on marker | 9.96 : 1（AAA） |
| blue on white | 3.52 : 1（仅大字号/图形） |
| signal on white | 2.18 : 1（非文字） |
| ghost on white | 2.15 : 1（装饰/禁用） |

### 3.2 Typography

**双声部 + 标注**，不是「一个无衬线按大小排」。

| 角色 | token | 字体族（开源示例替代） | 关键尺寸 |
| --- | --- | --- | --- |
| 拉丁展示 | `--an-font-display` | Barlow Condensed 800 italic（替代原站 TVPS Vain Capital 2） | `display-xxl` clamp(4.5rem, 8.6vw, 8.5rem) .92；`display-xl` clamp(3.25rem, 6.4vw, 6.5rem) |
| 描边大字 | `.an-outline` | 同上，fill transparent + 1.5px stroke | `--an-text-outline` clamp(4.5rem, 11vw, 11rem) |
| 中文口气 | `--an-font-voice` | ZCOOL QingKe HuangYou（替代原站方正兰亭圆） | `h1` clamp(2.5rem, 4.8vw, 4.5rem)；`h2` clamp(1.75rem, 2.8vw, 2.75rem)；`h3` 1.375–1.75rem |
| 正文 | `--an-font-body` | Noto Sans SC（替代 SourceHanSansCN） | body-lg 18 / body 16 / sm 14；行高 1.8；measure 34rem |
| 微标 | `--an-font-micro` | Space Grotesk 500–700（替代 Gilroy） | 11px / tracking .13em / uppercase |
| 代码 | `--an-font-mono` | 系统等宽 | 仅代码、token |

**规则**

- 一屏最多三种声音同时出场：1 个 display、1 个 voice、1 组 micro。不要用两种拉丁字体混排同一句，不要把中文正文放进描边大字。
- 拉丁展示一律 uppercase + italic；中文标题 letter-spacing 只到 `.015em`；不要给中文加大字距来「装英文」。
- 正文最小 14px；micro 只写英文标注（日期、SCROLL、eyebrow），不写中文长句。
- 描边字 `an-outline` 只放在留白里当背景字，不能压住正文，不要用于标题。
- **字体授权**：以上是开源替代。原站使用的 TVPS Vain Capital 2、方正兰亭圆、Gilroy、junegull 等为商业/专有字体，没有随本系统分发；要使用请自行确认许可。

### 3.3 Shape & layout

- **圆角尺度**：`xs 4`（相框内边/图片）· `sm 6`（标签）· `md 10`（按钮/小卡）· `lg 16`（卡片/面板）· `xl 28`（舞台/大容器）· `pill 999`（所有 CTA / 页码）。
- **几何母题是尖的**：`--an-label-skew: -12deg` 的平行四边形标题；`--an-tri` 黄色三角贴纸；点线 `.an-leader`；斜纹 `.an-hatch`；轻微倾斜的白色相框（`--an-frame-tilt: -1.6deg`，右倾 `.an-frame--right`）。
- **版心**：`--an-page-max: 80rem`（1280px）；`--an-gutter: clamp(1.25rem, 5.5vw, 5rem)`（1440 → 79px，≥1920 封顶 80px）；12 列、gap `clamp(.75rem, 1.6vw, 1.5rem)`；分界 `52rem`（832px）。
- **纵向节奏**：section space `clamp(3.5rem, 7vw, 7.5rem)`；正文 measure 34rem；卡片内边距随 `clamp(1.25rem, 2.2vw, 1.75rem)`。
- **移动端**（≤832px）：Stage → 纵向堆叠；文案列 100%；12 列 → 4 列；Header 收成品牌 + `IndexMenu` 按钮；触控目标 ≥44px，主操作 48px；**重排，不是缩放**。

### 3.4 Elevation · 纸张叠层

这不是 Material 的「0–5 级阴影」，而是五种纸面关系：

| 名称 | token | 用法 |
| --- | --- | --- |
| Flat | 无阴影 | 默认纸面、正文、列表 |
| Rule | `--an-shadow-rule` | 1px 纸边，最基础的分层 |
| Card | `--an-shadow-card` | 卡片可被拿起 |
| Frame | `--an-shadow-frame` | 相框 / 斜贴照片，**唯一重阴影** |
| Glass | `--an-glass` + 16px blur + 1px `--an-glass-line` | 只用于图像/视频上的卡片；不支持 blur 时用 `--an-glass-fallback` |

规则：不为按钮默认加阴影（focus 用 outline，不用 glow）；文字永远不加投影；深底上不要用卡片阴影做层次，用透明度/边框；一屏最多一个重阴影主体。

### 3.5 States

- **Hover**：墨色变化或底色变深（`blue` → `blue-deep`），≤160ms。不加放大、发光或旋转（相框回正是例外）。
- **Pressed**：`translateY(1px)` 或变深一档；不缩放。
- **Focus**：永远可见的 3px outline，offset 3px；纸上 `--an-focus`，图上 `--an-focus-on-dark`。不能 `outline:none`。
- **Disabled**：不透明度 0.38，不改变布局；图标按钮也要可用 label。
- **Selected / Current**：文字保持墨色或 `blue-ink`，用信号青下划线/点标记；不做整块填充。
- **Link in text**：`blue-ink` + 1.5px 下划线，hover 变墨色。

### 3.6 Motion · 翻页的仪式

| token | 值 | 用途 |
| --- | --- | --- |
| `--an-dur-1` | 80ms | 按压 / 墨色变化 |
| `--an-dur-2` | 160ms | hover / focus |
| `--an-dur-3` | 260ms | 小型展开，轮播控制 |
| `--an-dur-4` | 560ms | 入场、图片推进、相框回正 |
| `--an-dur-page` | 720ms | 翻页 wipe / 场景切换 |
| `--an-ease-out` | `cubic-bezier(.22,.61,.36,1)` | hover / 入场 / 展开 |
| `--an-ease-inout` | `cubic-bezier(.65,0,.35,1)` | 翻页 / 轮播 |
| `--an-ease-stamp` | `cubic-bezier(.2,.9,.25,1.3)` | 仅贴纸小三角 ≤6px 过冲 |

- **翻页 (`.an-splash`)**：淡蓝径向渐层 → 白色徽标（`an-mark-in` 560ms）→ 停留 → 内容入场（12–24px 上升 + 淡入）。示例停留 1.1s；生产可按原站用 720ms wipe + 徽标停留。
- **约束**：视差位移 ≤12px；图片缩放 1.00→1.04；不能自动播放声音；背景视频必须有暂停控件；轮播自动播放只是 Hero 的特权。
- **减少动态**：`prefers-reduced-motion: reduce` 时 `tokens.css` 把 5 个 duration 折叠到 1ms；`.an-splash` 的徽标动画设为 none，JS 示例使用 150ms 静态闪切；Carousel 用 `behavior:auto`。

---

## 4. 十一个签名单品

| # | 名称 | 来源（官网观察） | 结构 / 状态 | 关键规则 |
| --- | --- | --- | --- | --- |
| 01 | **Button / IconButton** `.an-btn`, `.an-icon-btn` | CN 首页下载矩阵；Nexon 登入胶囊 | `md 48 / sm 36 / lg 56`；icon 44 圆形；pill | Hover 变深，Active 下压 1px，Focus 3px 环，Disabled .38 |
| 02 | **Tag** `.an-tag` | CN 快讯蓝色分类标签 | 高 24 / 圆角 6 / 12px 700；蓝、黄、浅灰、描边 | 黄底配墨；标签不承载长句 |
| 03 | **Parallelogram Label** `.an-label` | CN「社团快讯 / 世界观概况」平行四边形标题 | `::before` skew -12°，文字不歪；蓝/黄/墨/纸 | 每屏 ≤2 个；`--sm/--lg`；可带黄三角 |
| 04 | **NewsRow** `.an-news-row` | CN 快讯列表 | `Tag · Date · Title · Arrow`；仅 1px 底边 | Hover 标题→`blue-ink`，箭头移 4px；手机折两行 |
| 05 | **PhotoFrame** `.an-frame` | CN 设定页倾斜白相框 | 10px 白边，-1.6°/+1.6°，重阴影；可选胶带 | 只转图片；hover 560ms 回正；文字卡不旋转 |
| 06 | **GlassCard** `.an-card--glass` | Nexon 首页教室内活动卡 | 半透明白 .14 + blur 16 + 白描边；fallback 深蓝 | 只压在图/视频上；一屏 ≤3；卡内不嵌套 |
| 07 | **PageRail** `.an-rail` | CN 左下 01/05 + 点轨 + SCROLL | 点轨 + `01 / 05` + hint；on-dark 变体 | 是进度不是主导航；数字用 display italic |
| 08 | **IndexMenu** `.an-index` | CN 移动端整屏编号菜单 | 全屏纸底 + 三角底纹；`中文→英文→点线→描边编号` | `inert`、锁滚动、Esc 关闭、焦点归还；选中项浅蓝边+黄三角 |
| 09 | **Header** `.an-head` | CN 页头（logo/导航/图标）+ Nexon 白条 | 高 `--an-header-height`；on-dark 变体 | 激活 = 墨字 + 信号青下划线；不要把 nav 小字染成 signal |
| 10 | **Carousel** `.an-carousel` | CN 新闻/头像轮播，Nexon 影片 1/4、插图 1/5 | 横向 scroll-snap；箭头 44 圆形；display italic pager | pager `aria-live`；自动播放仅 Hero 视频，需暂停控件 |
| 11 | **HeroStage** `.an-stage` | CN 全屏视频首屏 + 右侧 404px 文案列；Nexon 场景页 | 媒体 + scrim + 右侧 26rem 文案 + 页脚 rail/badge | 一屏一个主题；图上文字必须留遮罩；≤832px 纵向堆叠 |

**辅助母题**（不是独立组件，但同属规范）：`.an-field` 三角纸底｜`.an-leader` 点线｜`.an-hatch` 斜纹｜`.an-tri` 三角贴纸｜`.an-outline` 描边大字｜`.an-kicker` 带 2px 前置线的眉题。

**模式层**（在 `index.html#patterns` 有活例）：`Stage` 舞台、`Spread` 跨页、`Index` 索引、`Re-layout` 重排。

---

## 5. Accessibility 清单

- 3px focus ring，offset 3px，纸/图分别用 `--an-focus` / `--an-focus-on-dark`；不准 `outline:none`。
- 触控：IconButton 44px；主按钮 ≥48px；相邻可点区 ≥8px 间隔。
- 动效：`prefers-reduced-motion` 折叠时长；禁视差/自动轮播/splash 动画；保留状态变化。
- 键盘：IndexMenu 锁滚动、Esc 关闭、关闭时 `inert` + 焦点归还触发按钮；Carousel 箭头可操作并有标签。
- 视频/音频：静音、有暂停；音频按钮默认关闭且可切换；不以纯视频传达必要信息。
- 语义：每屏 1 个 h2/h3；装饰 `aria-hidden`；图片写 alt；pager `aria-live="polite"`。
- 可读性红线：`signal` / `ghost` 不做正文；黄底不配白字；`blue` 只做大字与图形。
- Token 对比验证见上表；任何改色都要重新测量。

---

## 6. Do / Don't 速查

| ✅ Do | ❌ Don't |
| --- | --- |
| 让 80% 的页面是纸白与浅灰；一屏一个蓝色重音 | 把亮蓝铺满整屏当背景 / 每个按钮都填亮蓝 |
| 用 `blue-ink` 写正文链接，用 `blue` 做展示大字 | 在 `#1289F9` 上放 14px 白字 |
| 用 signal 做下划线、点、进度 | 把激活导航文字直接染成 `#21BBFF` |
| 用 `.an-label` 标标题、用 `.an-tri` 做贴纸 | 把每一块文字都做成平行四边形 / 满屏黄三角 |
| 相框倾斜 ±1.6° 并在 hover 回正 | 给卡片、文字、按钮做旋转或弹跳 |
| 图上卡片用玻璃 + 16px blur + 白描边 | 在纯纸面上用玻璃；或玻璃叠玻璃 |
| 过场用 1 个徽标 + 渐层 + 720ms | 飞入弹跳、无限循环装饰动画 |
| 移动端重新排版：Stage → 堆叠、12→4 列、IndexMenu | 把桌面 1440 等比缩到 390、留 6px 的文字 |
| 用开源替代字体做 demo，生产按授权选字 | 打包原站的商业字体文件 / 官方角色插画 |

---

## 7. 验证

本机 Chrome（Headless, Windows, 2026-12-15）对 [index.html](index.html) 的检查结果：

- **视口**：桌面 1440×1000、移动 390×844 — 均无横向溢出；控制台 0 error、无失败请求。
- **资源**：0 张破图；CSS 内 4 个 SVG `url()` 均存在；30 个本地字体 face 加载成功（Barlow Condensed / Space Grotesk / ZCOOL QingKe HuangYou / Noto Sans SC）。
- **IndexMenu**：打开后 `aria-hidden=false`、移除 `inert`、`documentElement.overflow=hidden`；Esc 关闭后恢复 `aria-hidden=true` 与 `inert`。
- **Carousel**：点击下一张后 `scrollLeft` 从 4 → 440，pager `01 → 02`（4 张 slide 下箭头生效）。
- **Splash**：点击「播放翻页过场」出现 `is-active`，1.15s 后消失；减少动态偏好下 `--an-dur-4` 与 `--an-dur-page` 均计算为 `1ms`。
- **色块**：点击后加上 `is-copied` 并复制 hex（本机 file:// 下 clipboard API 不可用时会回退到 `execCommand('copy')`）。
- **Scroll spy**：初始 IndexMenu 激活项为封面（`#cover`）；滚到 Color / Principles / Components 后分别切换为对应章节与顶栏 `aria-current`。
- **对比度**：第 3.1 节表格的比值来自 WCAG 相对亮度公式计算（非目测）。

**没有验证的**：Safari / Firefox、真实触屏手势、屏幕阅读器实机、触底后懒加载/长页性能。这些需要在生产项目里再跑一遍。

---

*ACADEMY NOTES · 学园手册设计系统 v1.0 — 基于 bluearchive-cn.com（Yostar）与 bluearchive.nexon.com/home（NEXON，zh-TW）的公开页面所做的非官方设计研究。示例文案、SVG 插画与图标为原创；原站名称、角色、logo、字体与截图归各自权利人。*
