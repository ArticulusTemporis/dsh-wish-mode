# 愿望看板 · 两套看法（AFK 版）

> 用 [学园手册 · Academy Notes](../academy-notes/index.html) 设计的一套进度看板。
> **默认按「交权已完成 → AFK 阶段」来设计**：你回来时看的是代理做到哪了，不是再问一遍五段问单。
> 入口：[index.html](index.html) · 预览：[简洁版 1440](previews/simple-1440.png) · [详细版 1440](previews/detailed-1440-top.png) · [内嵌 Archify](previews/detailed-archify-embed.png) · [简洁版 390](previews/simple-390-top.png) · [详细版 390](previews/detailed-390-top.png)
> **空白模板**：[template.html](template.html) + [template-data.js](template-data.js) — 简洁版的可填模板：文字槽是 `<AI prompt:类型>`，`overall / percent / completed / passed / total` 等数值槽默认 0。预览：`wish-preview({ file: 'docs/design-research/wish-dashboard/template.html', title: '愿望看板模板', mode: 'wide' })`。下面 `simple.html / detailed.html / index.html` 是已填示例与入口页。
> **实际放哪里**：实时看板是 DSH 的**会话视图**「愿望看板」（和 Chat / Trajectory / Stats 同一行），**只在许愿模式会话出现**（按 `agentPreset === strategist` 动态注册 / 注销；创造、标准等会话看不到这个页签）。`conversation.view` 的 scope 是 session，组件拿到当前 `sessionId`，iframe 用 `/wish-dashboard/?session=<sessionId>` 取该会话的 workflow state；不再使用全局侧栏（会串项目）。

![愿望看板入口页](previews/landing-desktop.png)

---

## 0. 先看这个：看板是给 AFK 阶段用的

`phase` 的默认值是 `afk`。五段问单已经结束，所以这一版做了**减法**：

- **删掉**五段问单进度条、交权 / 定界等流程进度、原来那张常驻的黄色「等你定」大卡。
- **新增 AFK 摘要**：自 21:42 离场后完成 **6** 件 · 现在第 **2** 代 · 待你拍板 **0** 件（无需你介入）。
- **当前阶段**改成 `AFK · 执行中`（详细版仍是「第 2 代」小胶囊；简洁版把它并进 AFK 摘要），保留「现在做什么 / 下一步 / 预计」。
- **顶部左上角**是可填写的项目名：默认占位 **「许愿模式」**，点一下填写；入口、简洁、详细三页共用同一个名字。
- **卡点只在真的存在时才出现**：`waits` 为空时，简洁版隐藏黄色等待卡，详细版隐藏「Blockers / 卡点」整块面板。代码仍然支持 `decide / approve / blocked`，数据来了就显示。
- 任务树按**代次**组织：第 1 代 · 基础（done）→ 第 2 代 · 看板（doing）→ 第 3 代 · 收尾（todo）。

样例里 `waits` 三组都是空数组；AFK 正常状态就是「没有问题要找你」。

---

## 1. 两个视图

| | **简洁版** [simple.html](simple.html) | **详细版** [detailed.html](detailed.html) |
| --- | --- | --- |
| 使用场景 | 路过、开会前 5 秒、抬头扫一眼 | 坐下来盯进度、翻证据、打开交付物 |
| 屏幕目标 | 1440×900 **一屏装完**（实测 `scrollHeight = 900`）；1366×768 也一屏 | 可以滚动（1440 下高 3259） |
| 视线顺序 | ① 68% 记分牌 → ② 68% 比例条 + 下一步 → ③ AFK 摘要（当前阶段、现在做什么并入中格）→ ④ 三项小计数 → ⑤ 右栏新闻：最新一条详细展开 + 4 条过去标题 | ① 总进度 → ② AFK Now 卡 → ③ 任务树 → ④ 子代理 / 自检 → ⑤ 新闻流 → ⑥ 交付物 / 里程碑 → ⑦ 内嵌 Archify 架构图 |
| 保留 | 总进度、AFK 摘要、当前阶段 + 现在做什么 + 下一步、子代理 / 自检 / 交付物小计数、右栏新闻流（最新详细 + 过去仅标题）；**有卡点时**右栏上方出现黄色卡点卡 | 全部：任务树、子代理、自检、新闻流（可展开详情）、交付物（可打开）、里程碑、内嵌 Archify；**有卡点时**才出现卡点面板 |
| 没有 | 五段问单、大任务树、交付物列表、里程碑、自检明细、架构图、原先的右侧 Now 大卡、底部深色 ticker | 五段问单、空卡点、已完成的交权流程 |

---

## 2. 这一版做的事

### 2.1 顶部：可填写的项目名（默认占位「许愿模式」）

三页（入口、简洁、详细）顶部不再挂设计系统 logo。左上角现在是**可填写的项目名输入框**：默认显示占位 **「许愿模式」**，旁边有铅笔与虚线提示。点一下输入名字，回车或失焦保存：

- 名字存在 `localStorage` 的 `wish-dashboard:project-name`（`window.name` 兜底），入口 / 简洁 / 详细三页共用；切到详细版或入口页仍是刚填的名字。
- 详细版与入口页页脚的 `[data-bind="project"]` 会即时同步；清空输入就回到占位「许愿模式」。
- 底部小标仍由 `meta.subtitle` 决定，默认 `WISH DASHBOARD · 学园手册看板`。
- 旧 `ACADEMY NOTES` 字标和 halo 图标已移除；`meta.project` 现在是默认预填名，`meta.projectPlaceholder` 是空输入的占位：

```js
meta: {
  project: '许愿模式',              // 改这里可预填真实项目名
  projectPlaceholder: '许愿模式',  // 空输入时显示
  subtitle: 'WISH DASHBOARD · 学园手册看板'
}
```

逻辑在 [project-name.js](project-name.js) 中，输入框标记为 `input[data-project-name]`。

### 2.2 「不是卡住了，是没新的」——呼吸点 + 自检反馈

顶栏现在有一颗一直呼吸的青色圆点与状态文字。刷新 / 自动检查的过程会走：

`已是最新` → **`正在检查…`**（刷新图标转一圈，520ms）→ **`刚刚检查 · 没有新进展`**（浅蓝边框停 2.8s）→ `已是最新`

- 手动点刷新：除了状态文字，还会弹出 toast「检查完成 · 没有新进展」。
- 每 **18 秒**自动检查一次（页面不可见时跳过）；自动检查不弹 toast。
- **`更新于 21:48` 是最后一条新数据的时间，不会因为一次「没新进展」的检查而改变**。这样「更新时间」和「检查状态」不再混在一起。
- `prefers-reduced-motion: reduce`：呼吸点动画关闭，检查立即完成（状态文字直接变成「刚刚检查 · 没有新进展」）。

### 2.3 按 AFK 阶段删减

- `current` 从旧的 `{ no, name, percent, ... }` 改为 `{ title: 'AFK · 执行中', generation: '第 2 代', percent, doing, shortDoing, next, eta }`。
- `stages` 数组与两套视图的渲染全部移除；`d-stages / simple-stages` 不再出现在 DOM。
- 新增 `afk: { since: '21:42', completed: 6 }`；简洁版的 AFK 摘要替代了原来的五段进度条，详细版在 Now 卡底部显示一行 `AFK SUMMARY`。
- `waits` 为空时：简洁版 `#simple-wait` 隐藏；详细版 `#waitings` 隐藏。详细版的媒体数据仍然保留三种卡点类型的渲染支持。
- `selfCheck.hint`、任务、里程碑都改成 AFK 语义（「全部通过才算这一代完成」；代次里程碑）。
- 新闻流与样例文案也同步改成这次迭代的真实记录（AFK、嵌入 Archify、空态动效、标题、项目名、放大进度）。

### 2.4 Archify 直接嵌入

不再只是一个链接卡：

- `archify-embed.html` 是从 `.archify/sequence-wish-ai-human-flow-20261214-212500/wish-ai-human-flow.html` 复制到本文件夹的**自包含成品**。
- 详细版用 `iframe` 直接加载 `archify-embed.html?embed=1&theme=light`：
  - `embed=1` 隐藏 Archify 的 toolbar / header / cards，只留下 diagram；
  - `theme=light` 与纸面保持一致；
  - iframe 宽度 100%，高度实时算：`16 + (w - 16) × 696 / 1080`（图幅 1080×696，外加 embed 的 8px 上下留白）。
- 仍保留「单独打开 ↗」入口，用于全屏查看或导出。
- 实测（1440 / 390）：iframe 内容不裁切、无横向溢出，`data-embed=true`、`data-theme=light`。

### 2.5 百分比更强，而且页面一直在动

**百分比强化**：总进度 68% 是一块**蓝色记分牌**——白字、保留 800 italic 的 Barlow Condensed。**简洁版**放大到 **150%**：1440 下 **432px**（% 号 124.2px）；**详细版沿用上一版设计**：**230.4px**（% 号 81.6px），padding / 圆角 / COMPLETION 标签也保持旧值，并多一枚黄色三角。它是页面唯一的实心蓝色块，扫一眼先落在它上面。

**持续动效**（不依赖刷新或悬停，全部在 `prefers-reduced-motion: reduce` 时停用）：

| 位置 | 动效 | 节奏 |
| --- | --- | --- |
| 68% 记分牌 | 蓝色外环呼吸 `slab-glow`（简洁）/ `slab-glow-detail`（详细） | 3.2s 循环 |
| 总进度条填充 | 斜纹持续向右流动 `bar-flow` + 加载时生长 `bar-grow` | 1.8s 线性循环 |
| 进度条末端黄针 | 轻上下浮动 `pin-bob` + 柔光 | 1.8s 循环 |
| 顶栏呼吸点 | 外圈扩散 `live-ring`（与原有 `live-pulse` 同在） | 2.4s 循环 |
| 「当前阶段」小标后 | 三颗“正在工作”点点 `workdot` | 1.3s 循环，错开 0.16s |

这些动效只表达“还在动 / 正在检查”，**不会伪造进度**：68% 与 62% 的数字不变，刷新检查也不会改「更新于」。

### 2.6 简洁版：新闻搬到右栏，Now 并回 AFK 摘要

简洁版重排为「左进度 / 右新闻」两大块：

- **右栏 = 新闻流**：最新一条 `news[0]` 完整展开（时间 / 类别 / 提分点 / 标题 / 两段详情 / 下一步），下面 4 条过去新闻只保留时间 + 标题 + 箭头；右上角「全部 6 条 →」与每条过去标题都指向 `detailed.html#news`。
- 原来的 **Now 大卡**和 **mini 卡**撤掉：`AFK · 执行中` / 第 2 代 / 本代 62% / 现在做什么进入 AFK 摘要中格；子代理、自检、交付物压缩成一行小计数；底部深色 ticker 与 simple footer 一并删除。
- 左栏保持 68% 记分牌 + 比例条 + 下一步 + AFK 摘要 + 小计数；两栏在剩余高度里垂直居中，1440×900 与 1366×768 仍是一屏。
- 卡点为空时右侧只剩新闻卡；`waits` 非空时黄色卡点卡出现在新闻卡上方（同一 `#simple-wait`，仍由数据驱动）。
- 新闻卡结构由 `renderSimple()` 根据 `D.news` 生成：`latest = D.news[0]`，`past = D.news.slice(1, 5)`；改数据无需改 HTML。

---

## 3. 数据（dashboard-data.js）

```js
window.DASHBOARD = {
  meta:   { code: 'WISH-042', project: '许愿模式', projectPlaceholder: '许愿模式',
            subtitle: 'WISH DASHBOARD · 学园手册看板', updated: '21:48' },
  phase:  'afk',
  overall: 68,
  current: { title: 'AFK · 执行中', generation: '第 2 代', percent: 62,
             doing, shortDoing, next, eta },
  afk:     { since: '21:42', completed: 6 },
  tasks:   [ { no:'G1', name:'第 1 代 · 基础', state:'done', percent:100, note,
               children:[ { no:'1.1', name:'…', state:'done', percent:100, note } ] } ],
  agents:  [ { name:'muse', role:'视觉走查', task:'…', percent:100, state:'done' } ],
  news:    [ { time:'21:42', category:'交接', title:'…', lift:'+8%', point:'…',
               detail:['…'], evidence:'…', next:'…' } ],
  waits:   { decide: [], approve: [], blocked: [] },
  deliverables: [ { kind:'HTML', title:'…', meta:'…', href:'…' } ],
  milestones: [ { date:'…', label:'…', note:'…', state:'done' } ],
  selfCheck: { passed: 7, total: 9, pending: ['…','…'], hint: '全部通过才算这一代完成' },
  archify: { title:'…', note:'…', embedSrc:'archify-embed.html?embed=1&theme=light',
             href:'archify-embed.html' }
};
```

- `state`：`done` → `✅`、`doing` → `▶`、`todo` → `○`；`percent` 是 0–100，进度条宽度直接用它（`--p:62%`）。
- `waits`：`decide`（待你定）、`approve`（审批）、`blocked`（阻塞）——非空才显示。
- `selfCheck.hint` 现在可配置。
- 交付物链接指向上一步真实产出；Archify 已复制进本文件夹。
- 数据是虚构演示（WISH-042）；交付物与 Archify 产物是真实的。
- `meta.project` / `meta.projectPlaceholder` 管顶部可填写项目名的默认值与占位；用户填写后的名字存在浏览器 localStorage，不在数据文件里。

---

## 4. 文件

| 文件 | 作用 |
| --- | --- |
| [index.html](index.html) | 入口页：两套看法 + 预览 + 选择链接 |
| [simple.html](simple.html) | **简洁版**（1440×900 一屏；手机可滚动） |
| [detailed.html](detailed.html) | **详细版**（完整看板 + 内嵌 Archify） |
| [archify-embed.html](archify-embed.html) | Archify 自包含成品，iframe 直接嵌入的对象 |
| [dashboard-data.js](dashboard-data.js) | 唯一数据源（AFK 演示数据） |
| [project-name.js](project-name.js) | 顶部可填写项目名：默认占位「许愿模式」、本地保存、三页同步 |
| [dashboard.js](dashboard.js) | 渲染、检查/刷新动效、afk 摘要、Archify iframe 高度自适应 |
| [dashboard.css](dashboard.css) | 两套看板布局与组件样式 |
| [landing.css](landing.css) | 仅入口页 |
| [fonts.css](fonts.css) + `assets/fonts/` | 开源字体子集（Barlow Condensed / Space Grotesk / ZCOOL QingKe HuangYou / Noto Sans SC） |
| `previews/` | 最终预览图（1440 / 390 / Archify 嵌入 / 入口页） |

**依赖**：`../academy-notes/tokens.css`、`../academy-notes/components.css`、`../academy-notes/assets/*`（相对路径）；请把 `wish-dashboard/` 与 `academy-notes/` 保持在同一父目录。

> 字体子集是用当前页面出现过的字符生成的 demo 子集。新增中文文案后如果字形缺失，请换成完整字体或重新生成子集；不要当生产字体包发布。

---

## 5. 验证记录（2026-12-15 · Headless Chrome）

| 检查 | 结果 |
| --- | --- |
| 简洁版 1440×900 | `scrollHeight = 900`（一屏），`scrollWidth = 1440`，无横向滚动，0 破图，0 console error |
| 简洁版 1366×768 | `scrollHeight = 768`（仍一屏） |
| 详细版 1440×900 | `scrollHeight = 3259`（可滚动），无横向滚动，0 破图，0 console error |
| 手机 390×844 | 简洁 `scrollHeight = 1142`，详细 `4385`；两者 `scrollWidth = 390`，无横向溢出 |
| 总进度 68% 字号（当前） | 简洁：**432px**（1440）/ 345.6px（1366×768）/ 240px（390）；详细沿用旧设计：**230.4px**（1440）/ 128px（390）。字重保持 **800 italic**、字体仍是 Barlow Condensed；简洁版 1440×900 仍为 900 高 / 1366×768 仍为 768 高 |
| 字体 | 简洁 29（1440 与 390），详细 30 / 30，入口 24 个本地 font-face 加载 |
| 顶部项目名 | 三页 `input[data-project-name]` 初始为空、placeholder=「许愿模式」，带铅笔与虚线提示；输入「星海计划 · WISH-099」后切到详细版仍保留、页脚同步更新；清空回车后回到 placeholder「许愿模式」 |
| 简洁版新闻右栏 | `#simple-news` = 最新一条详细新闻（标题 + 提分点 + 2 段详情 + 下一步）+ 4 条仅标题的过去新闻；过去条目无提分点；`#simple-now`、`#simple-newsline`、`.simple-foot` 均已移除；3 项小计数留在左栏 |
| 详细版沿用旧设计 | 68% 字号回到 230.4px（1440），详细版总高 3259；其余模块 / 内嵌 Archify 与上一版一致 |
| 五段问单 | 详细版 `hasStages: false`；简洁版无 `#simple-stages`；AFK 摘要存在 |
| 卡点空态 | `#simple-wait` 与 `#waitings` 均为 `hidden`；`waits` 非空时仍支持渲染 |
| 刷新 | 更新于 `21:48 → 21:48` 不变；`已是最新 → 正在检查… → 刚刚检查 · 没有新进展 → 已是最新`；toast 正确；按钮与状态点亮起 |
| 自动检查 | 页面打开约 18s 后观测到状态进入「正在检查…」；标签页不可见时跳过 |
| 减少动态 | 呼吸点 `animation-name: none`；计数直接是 `68`；刷新立即显示「刚刚检查 · 没有新进展」 |
| 新闻详情 | 点击第一条 `details[open]` 0 → 1；`#news` 深链会自动展开第一条 |
| Archify 嵌入 | 桌面 iframe `1231×799`，内部 `scroll == inner`，SVG `1215×783`，`theme=light`、`data-embed=true`、toolbar `display:none`；手机 `314×209`，同样不裁切 |
| 链接 | 详细版 8 个本地链接全部存在（含 4 个交付物、Archify 单独打开） |
| 任务树 | `12 项 · 7 完成`；代次 G1 done / G2 doing / G3 todo |
| 计数最终值 | 加载后大数字 `68` |
| 百分比强度 | 68% 为蓝底白字记分牌；简洁 432px、详细 230.4px（1440），`font-weight: 800`、`font-style: italic` 未变；简洁的蓝底 padding / 圆角 / COMPLETION 标签 / 阴影为 ×150%，详细沿用旧值 |
| 持续动效 | 间隔 440ms 采样：填充条 `backgroundPosition`、黄针 `transform`、记分牌 `boxShadow`、三点点 `opacity` 都在变化；`animationName` = `slab-glow / slab-glow-detail / bar-grow+bar-flow / pin-bob / live-ring / workdot` |
| 减少动态 | `slab-glow / bar-flow / pin-bob / live-ring / workdot` 全部 `animation: none`；白字蓝底与布局保持 |

**未覆盖**：Firefox / Safari、真机触控、屏幕阅读器实机、真实后端。生产接入时让 `dashboard-data.js` 变成 API 返回即可；两套 DOM 不需要改。

---

## 6. 改动时间线

| 时间 | 改动 |
| --- | --- |
| 22:00 | 子代理卡百分比放大到 1440 下 43.2px、条 4→6px、头像 2.4rem |
| 22:06 | 详细版卡片标题统一：英文小标（11px 蓝色 + 前置短线）+ 下方中文 voice 大标题（1440 下 28.8px / 390 下 24px） |
| 22:20 | 顶部 logo 去掉，改由 `meta.project / meta.subtitle` 驱动；删除五段问单进度，改为 AFK 摘要；空卡点隐藏；无新进展的呼吸点 + 自动检查；Archify 用 iframe 直接嵌入（`embed=1&theme=light`）；数据改为 AFK 演示（第 2 代、12 项任务、6 条新新闻） |
| 22:30 | 只放大「总进度 68%」：简洁 225→288px、详细 187.2→230.4px（1440），单位 % 同比放大；字重保持 800 italic 不变。其它数字（子代理 / 自检 / AFK 摘要）保持原尺寸。 |
| 22:42 | 68% 改为蓝底白字记分牌（视觉强度 ↑）；新增持续动效：记分牌呼吸外环、进度条斜纹流动、黄色针浮动、顶栏呼吸点扩散环、「当前阶段」三点工作指示。全部在 reduce-motion 下关闭；运动不改变任何进度数据。 |
| 22:52 | 总进度 68% 再放大到 **150%**：简洁 288→432px、详细 230.4→345.6px（1440）；% 号、蓝底 padding、圆角、COMPLETION 标签、阴影同步 ×150%；详细版同步。简洁版 1440×900 仍是一屏，1366×768 仍是一屏；其它数字不放大。 |
| 23:05 | 详细版回到旧设计（68% = 230.4px，蓝底小一圈）；左上角改成可填写的「许愿模式」占位（localStorage，三页同步）；简洁版新闻搬到右栏：最新一条详细、过去 4 条仅标题；右栏替换原 Now 卡 / mini 卡，Now 并入 AFK 摘要中格，底部 ticker 与 footer 移除；左栏新增一行小计数。简洁版 1440×900、1366×768 仍是一屏。 |
