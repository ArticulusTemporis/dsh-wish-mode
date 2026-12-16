# 聚合方向卡 · 许愿模式空白预设

G0 的**聚合方向卡空白壳**：**6 张占位卡**（至少 6 张，不强制 8 张），点选一个方向，也可在它基础上继续改。

- 空白模板：`index.html` — 原来的标题 / 导语 / 眉题 / 卡片 / 结果栏 / 说明 / 页脚都保留同样的槽位与样式，所有内容文本都是带类型的 `<AI prompt:类型>` 占位符。
- 已填示例：`example-magic-workbench.html` — 上一版「Minecraft 魔法工作台 · 八个魔法方向」的完整页面（素材在 `assets/`）。

## 占位符标准格式

**`<AI prompt:类型>`**。填的时候把整个 token 换成内容（包括属性值里的），不要留下 token。

| 类型 | 用于什么 | 模板里的位置 |
| --- | --- | --- |
| `eyebrow` | 眉题 / 小标签 | `.mv-muted`、两个 `.mv-eyebrow` |
| `title` | 标题 / 卡片名 | `h2.mv-title`、每张卡的 `.mv-name` |
| `subtitle` | 副标题 / 导语 / 风格 | `.mv-lead`、每张卡的 `.mv-style` |
| `description` | 卡片正文 | 每张卡的 `.mv-desc` |
| `image` | 图片占位 | 空图片槽 `.mv-ph`（填时换成 `<img>`） |
| `alt` | 图片 / 图片区的描述 | `aria-label` |
| `product` | **产物 / 选择文本** | `data-prompt`、`.mv-picked`、文本框内容、结果文本 |
| `revision` | 修改开头 | `data-tweak` |
| `hint` | 操作提示 | `.mv-hint` |
| `label` | 文本框标签 / 分组无障碍标签 | `.mv-out-label`、`aria-label` |
| `note` | 说明、补充、页脚 | `.mv-modify`、`.mv-foot p` ×2 |
| `meta` | 页面 meta 描述 | `<meta name="description">` |

## 模板里保留了什么

- 标题槽：`mv-top`（固定品牌「许愿模式」+ 品牌副标 / `h2.mv-title` / `p.mv-lead`）和 `mv-section > .mv-eyebrow`；
- 6 张卡：空图片槽 + `mv-name` / `mv-style` / `mv-desc`，`data-slot` 1–6、`data-prompt="<AI prompt:product>"`、`data-tweak="<AI prompt:revision>"`；
- 结果栏：eyebrow、picked、按钮（「按这个方向继续」「在它基础上改一改」）、hint、out-label、文本框；
- 下方 `mv-modify` 说明槽和 `mv-foot` 两段页脚槽；
- 所有原来的 class / CSS 不动，填完后就是之前已填示例的版式。

## 填充时替换哪些位置

1. 每张卡的空图片槽：
   ```html
   <span class="mv-art"><img src="assets/your-direction.svg" alt="<AI prompt:alt>" draggable="false"></span>
   ```
2. 该卡的 `.mv-name` / `.mv-style` / `.mv-desc`；`data-prompt` / `data-tweak`；
3. 页头：`.mv-muted` / `.mv-title` / `.mv-lead` / section 眉题；
4. 结果栏：eyebrow / hint / out-label / 文本框（`data-prompt` 与文本框都填 `<AI prompt:product>` 的实际内容）；
5. 说明与页脚；以及 `aria-label` 与 `meta description` 里的 token；
6. 要加卡片就复制 `<button class="mv-card" …>` 块并改 `data-slot`；至少 6 张，不强制 8 张。6 张时桌面 3 列；8 张及以上脚本会把 `--mv-cols` 设为 4，回到之前 8 张的 4×2 版式。少于 6 张时控制台会提醒 `6+`。

脚本从每张卡的 `data-prompt` / `data-tweak` 读取选择与修改文本。

## 交互（保留不变）

- 点选 / 方向键 / Home / End 切换选中卡（蓝边 + ✓）。
- 「按这个方向继续」「在它基础上改一改」：对话卡片里（`dshViz.prompt` 可用）→ 填入输入框；单独打开页面 → 尝试复制，失败会选中文本框，可 Ctrl+C。
- 记住最后选择：有 `dshViz.state` 写卡片状态；否则写 `localStorage` 的 `wishDirectionBoardTemplateV2`。

## 验证

无头 Edge/CDP（`.tmp/verify-direction-board.mjs`）：6 张占位卡与页头 / 结果 / 说明 / 页脚槽都存在且文本为类型化占位符；注入 `data-prompt` / `data-tweak` 后结果与复制正常；1440 / 960 / 390 无横向溢出；localStorage 重载恢复。截图 `preview-1440.png`；已填示例的截图是 `example-magic-workbench-1440.png`。
