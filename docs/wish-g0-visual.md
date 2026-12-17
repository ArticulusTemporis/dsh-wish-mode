# G0 视觉 / 游戏方向流程

2026-12-16 实测后固化。这次用「Minecraft 魔法工作台」走了一遍，用户前后三次退回，最后确认：

> **先放开想（但别丢原词）→ 用户选方向 → 保住主视觉 → 用真实平台约束收窄 → 再封样开发。**

适用于：核心是 **风格 / 画风 / 造型 / 世界观 / 游戏体验** 的项目。不是每个项目都要走全套：
纯工程、结构类项目仍然优先画结构图；极小任务直接做。

> **两条设计线**：**前端设计**（默认必做；没有交互或特殊任务可绕开）与 **物品设计**（可选：有物品 / 图标 / 造型要设计时才走，可以不做）。两条线互不替代；各自封样。
> 下面的五步收窄是**物品设计**线；前端设计另走「5 套前端样稿 → 用户选一版 → 前端封样」。

> **以后只使用三张卡片**：**聚合方向卡**（`wish-direction-board`）→ **发散方向卡 / 图样选择卡**（`wish-icon-picker`）→ **看板**（`dashboard-style` 的 `dashboard-template.json` / `wish-dashboard/template.html` 空白看板模板，`wish-dashboard/simple.html` 为已填示例）。
> 保留两张**样式规范速查页**作参照：**学园手册 / Academy Notes**（`docs/design-research/academy-notes/index.html`）与 **Google Material（M3 / Material You）**（`docs/design-research/google-material/index.html`）。两页都把颜色 / 空间 / 字体 / 圆角 / 阴影 / 装饰直接摊开；旧版展示页分别另存为 `design-system-preview.html` 与 `flow-standard-preview.html`。Blue Archive 研究报告只作研究参考。规范速查页不是可填卡片。

## 五步

| 步 | 做什么 | 产物 / 形式 | 这一步不要做什么 |
| --- | --- | --- | --- |
| 1 · 真实参照 | 按 survey 的 `reference_check` 去看真实来源：游戏、官网、Wiki、用户给的参考图；先征得用户许可再取素材；写明来源 / 授权 / 格式 | 几条事实 + 链接 / 截图；参考素材的本地副本 | 不看就说"参考了"；拿素材不说来源 |
| 2 · 广度发散 | 给 **至少 6 个真正不同的方向**（不强制 8 个，多了也可以）：不同世界、画法、媒介、形态。**中心必须是用户的原词**（例：魔法），不是只换画风。可用 SCAMPER（替换 / 合并 / 改造 / 他用 / 消除 / 反转 / 换媒介） | 交互式聚合方向卡：每个方向有图或草图 + 一句说明；用户可选、可改、可写自己的方向。许愿会话用 `wish-preview`；可交互会话可直接用带选向的卡片。空白模板壳：`docs/design-research/wish-direction-board/index.html` | 拿同一造型换颜色当作发散；只换画风却把「魔法」丢了；默认把所有方向都做成像素画 |
| 3 · 主视觉 | 用户选定方向后，先出 **1 张主视觉草图（hero）**：放大这个方向最抓人的场景、构图、配色 | 一张 16:9 主视觉（先草图，不求最终细节）；用户确认「这个保留」 | 还没确认方向就上结构图 / 写实现；一次给十张同等份量的主视觉 |
| 4 · 收窄 + 平台适配 | 围绕已确认的主视觉，给 **3 个左右的更近变体**，逐步加入真实平台约束；讲清楚各档的实现量和建议顺序 | 3 张同源变体 + 一张适配清单：占地 / 高度、方块模型 vs 方块实体渲染器、碰撞、贴图分辨率、物品形态、渲染开销、推荐先做哪档 | 又回到发散；推翻已保留的 hero；只谈美术不谈游戏 / 平台约束 |
| 5 · 封样 → 开发 | 用户选定一档后才封样；再画结构图（Wish-Archify），进入后续实现 | 封样的样 + 结构图 + 实现清单 | 把主视觉缩成低质量图标当交付；提前派发实现 |

## 这一轮的反例（全部真实发生过）

- **换颜色不算发散**：一开始画了四张同轮廓、只换木纹颜色的工作台 → 用户：「内容不够发散……现在只是改了颜色」。
- **只换画风会丢灵魂**：第二次给了 8 个画风 / 媒介（绘本、水彩、星图、蒸汽朋克、魔法少女、霓虹、青花瓷、纸艺），但没有紧扣「魔法」→ 用户：「和最初说的魔法不搭边」。
- **像素画不是默认语言**：用户：「你对于像素画的理解并不好，所以更多去自由设计」。G0 方向阶段可以完全用矢量、场景插画、媒介实验。只在「平台确实是像素游戏」或「做游戏适配」时，才按真实分辨率画必要的方块 / 贴图。
- **主视觉保留后，下一步是收窄，不是再发散**：主视觉 v1 确认后，才给 A / B / C 三个越来越接近工程的体量；A 是 1×1 静态方块模型，B 加方块实体浑天仪环，C 是 3×3 多方块祭坛。
- **平台约束要等用户选定方向后再抛**：方向没定时讲 BlockEntityRenderer / 渲染边界，会把风格问题变成工程问题；到了收窄阶段就必须讲真话（碰撞、物品图标、16×16 贴图、渲染开销）。

## 交互与保存

- 许愿模式（只读的 strategist 会话）里的聚合方向卡 / 发散方向卡 / 主视觉 / 适配卡都用 **`wish-preview`** 展示；开发 / lead 会话可用自己的可视化卡片。
- **聚合方向卡预设壳**：`docs/design-research/wish-direction-board/index.html` 是不绑定项目的**空白模板**（6 张占位卡，至少 6 张，不强制 8 张；标题 / 导语 / 眉题 / 卡片 / 结果栏 / 说明 / 页脚的全部槽位与样式都保留，内容文本统一写标准占位符 `<AI prompt:类型>`，不预填自己的说明 / 示例）。类型：`eyebrow` / `title` / `subtitle` / `description` / `image` / `alt` / `product` / `revision` / `hint` / `label` / `note` / `meta`，见同目录 README。填好的 Minecraft 魔法方向示例另存为同目录 `example-magic-workbench.html`。
- **发散方向卡（图样选择卡）也是空白模板**：`docs/design-research/wish-icon-picker/index.html` 的标题 / 导语 / section 头 / 候选 / 结果 / 页脚槽位同样保留，内容文本写 `<AI prompt:类型>`（`eyebrow` / `title` / `subtitle` / `image` / `alt` / `product` / `note` / `meta`）；**玩家手绘卡、像素画板和工具原样保留**。已填好的冲浪示例另存为 `example-surf.html`（脚本 `example-surf.js`）。
- **AI 直接填**：用 `read` 读模板 HTML → 把每个 `<AI prompt:类型>`（包括属性里的）换成本次真实内容，保留标签、class 与样式 → 把填好的 HTML 交给 `wish-preview({ html, base: '<模板目录>', title })`（聚合方向卡 base 是 `docs/design-research/wish-direction-board`，发散方向卡是 `docs/design-research/wish-icon-picker`；会自动内嵌 CSS/JS/图片）。聚合方向卡至少 6 张、不强制 8 张；不要另写一套 HTML。发散方向卡同样读 `index.html` + `picker.js`，替换 `<AI prompt:类型>`、占位图与 `PICK_INFO`，保留玩家手绘卡与像素画板。
- **看板与流程位置卡模板**：`dashboard-style` 技能里的 `dashboard-template.json`（以及 SKILL 内的同一份模板）也已改成同一套 `<AI prompt:类型>` 占位；加载该技能后原样抄写结构，把 token 换成本次真实值 / 数值 / 链接即可。另外，`docs/design-research/wish-dashboard/template.html` + `template-data.js` 是「愿望看板 · 简洁版」空白模板：`<AI prompt:类型>` 是文字槽，`overall / percent / completed / passed / total` 等数值槽默认 0；直接 `wish-preview({ file: 'docs/design-research/wish-dashboard/template.html', title, mode: 'wide' })` 预览空白模板，填好后用 `wish-preview({ html, base: 'docs/design-research/wish-dashboard', title })`。入口页 / 详细版仍是示例（详细版内嵌 Archify iframe，不放进内联预览）。
- **收口壳**：聚合方向卡展示后，用 1–3 句概括：先总称（如「卡片已经换成六个 / 八个真正的魔法方向」）→ 列出所有方向名 → 说明每个方向是不同的魔法体系 / 画风 → 最后说「可以点选一个方向继续，也可以在这个方向上继续修改」。不要只丢一张卡不解释，也不要把内部 schema / 工具话术写上去。
- 聚合方向卡每张只放必要内容：图 + 名称 + 一句说明。用户点选后，再让 AI 按其选定方向继续。用户永远可以「改方向 / 改这版」。
- 用户说「这个保留」的 hero 不覆盖。新的变体另起文件，例如：`hero-v1` 保留 → `variant-a / b / c` 另存。
- 封样前，所有东西都还是「草图 / 候选」，不要把它们说成最终实现或测量过的性能。

## 本次案例的落盘位置

- 广度发散（8 种画风 → 被判不搭魔法）：
  `artifacts/minecraft-magic-table/divergent/01-…08-*.svg`
- 回到魔法（8 种魔法体系，最终聚合方向卡）：
  `artifacts/minecraft-magic-table/divergent/11-arcane-circle.svg` …
  `15-talisman-altar.svg`、`02-tree-spirit.svg`、`03-astral-observatory.svg`、`05-magical-girl-desk.svg`
- 用户选「星灵召唤台」后的主视觉 hero v1：
  `artifacts/star-summoning-hero/hero-v1.svg` / `.png`（另有 `README.md`）
- 主视觉保留后的游戏适配三案：
  `artifacts/star-summoning-game-fit/README.md`、`variant-a-star-pedestal.png`、`variant-b-armillary-table.png`、`variant-c-star-covenant-dais.png`

## 一句话判据

如果下一步的图 **不能说明用户原词（如「魔法」）**，或者还 **没把用户选的主视觉保住**，
或者还 **没把真实平台约束摆上桌**，就不要进入封样 / 开发。
