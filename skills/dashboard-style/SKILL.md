---
name: dashboard-style
description: 许愿模式看板与流程位置卡的设计样式（dsh-ui 围栏 + genui 组件）。每次维护总展示板或流程位置卡前加载本技能，按模板原样抄写结构、只换 <AI prompt:类型> 占位。
---

# 看板与流程位置卡 · 设计稿（原样抄写）

你看到的下面这份 JSON 就是设计稿。渲染时**结构原样保留**（组件类型、层级、SVG 代码、颜色、字号、动画参数全部照抄），只把 `<AI prompt:类型>` 换成当前项目真实数据。

## 占位符标准格式

与方向卡 / 图标选样台同一套：**`<AI prompt:类型>`**。填的时候把整个 token 换成真实内容，不留 token。
模板里的类型按语义命名：`accent`（功能色）；`count` / `percent` / `progress-percent` / `done-count` / `total-count` / `delivered-count` / `today-added`（数量与进度）；
`progress-width` / `bar-width`（按上方公式算出的 px 宽度，公式里的占比用真实进度）；`unit-summary` / `session-count` / `subagent-count`（执行单元汇总与数量）；
`session-name` / `unit-1..3` / `role` / `progress` / `session-status`（分会话卡）；`summary` / `instruction-summary` / `report-summary` / `message-flow` / `time` / `status`（消息与时间）；
`plan-percent` / `milestone` / `milestone-1..3` / `next-focus`（规划、里程碑、下一步）；`deliverable` / `deliverable-1..3` / `deliverable-status` / `producer` / `evidence-link`（交付物表）；
`tone`（徽章/语义色）。

## 渲染规则（原样沿用）

① 顶部大数字块：<AI prompt:progress-width> = 952 × 1.0总进度 ÷ 100（渐变蓝按比例填充），数字=总进度%；

② 右上轮播：5 张滑片（最新消息/关键指标/版本规划/黑板里程碑/交付物）用离散步进 translate 轮换，每 5s 一跳，只改 values 里的偏移与文案，不加新动画；

③ 分会话卡：每张卡 = 自绘横向进度条（<AI prompt:bar-width> = 300 × 该单元进度 ÷ 100，颜色=该卡 accent）+ 状态徽章 + 最新消息行——最新消息取该会话最近一条：主会话发出的写「主 → 分：指令摘要」，分会话返回的写「分 → 主：汇报摘要」，都带时间；

④ 卡片按功能设色：开发=青/琥珀、研究=紫、验证=绿、待派发=灰；

⑤ 分会话卡用 row 包裹（自动等高），卡内末尾垫 140px 空 SVG 撑到 175% 高度；

⑥ 「全部详情」用 tabs 默认收起（概览页一行提示），点开才显示指标/饼图/版本/黑板/交付物/下一步；

⑦ **badge 流程条（流程位置卡）：完整抄写 12 个阶段——许愿 → 快搜 → 许愿确认 → 轮廓+方案树 → 研究 → 发散 → 预览 → 流程图 → 分级 → 交接简报 → 派发 → 看板验收，✅=已完成 / ▶=进行中 / ○=待办，一个不省略**；

⑧ 每轮汇报后原位刷新（panel:true），数字、进度条、badge 状态、最新消息、轮播文案全部替换，结构不动。

## 完整模板（dashboard-template.json 原文）

```json
{
  "_说明": "长时间工作看板模板——许愿模式派发执行后持续维护的总展示板。渲染规则：① 顶部大数字块：<AI prompt:progress-width> = 952 × 1.0总进度 ÷ 100（渐变蓝按比例填充），数字=总进度%；② 右上轮播：5 张滑片（最新消息/关键指标/版本规划/黑板里程碑/交付物）用离散步进 translate 轮换，每 5s 一跳，只改 values 里的偏移与文案，不加新动画；③ 分会话卡：每张卡 = 自绘横向进度条（<AI prompt:bar-width> = 300 × 该单元进度 ÷ 100，颜色=该卡 accent）+ 状态徽章 + 最新消息行——最新消息取该会话最近一条：主会话发出的写「主 → 分：<AI prompt:instruction-summary>」，分会话返回的写「分 → 主：<AI prompt:report-summary>」，都带时间；④ 卡片按功能设色：开发=青/琥珀、研究=紫、验证=绿、待派发=灰；⑤ 分会话卡用 row 包裹（自动等高），卡内末尾垫 140px 空 SVG 撑到 175% 高度；⑥ 「全部详情」用 tabs 默认收起（概览页一行提示），点开才显示指标/饼图/版本/黑板/交付物/下一步；⑦ 每轮汇报后原位刷新（panel:true），数字、进度条、最新消息、轮播文案全部替换，结构不动。",
  "title": "长时间工作看板",
  "gap": 10,
  "panel": true,
  "items": [
    { "type": "svg", "height": 220, "code": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1430 220\"><defs><linearGradient id=\"t46\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0%\" stop-color=\"#1e40af\"/><stop offset=\"55%\" stop-color=\"#2563eb\"/><stop offset=\"100%\" stop-color=\"#22d3ee\"/></linearGradient><clipPath id=\"cc\"><rect x=\"968\" y=\"0\" width=\"462\" height=\"220\"/></clipPath></defs><rect x=\"0\" y=\"0\" width=\"952\" height=\"220\" rx=\"14\" fill=\"#1e3a8a\" opacity=\"0.05\"/><rect x=\"0\" y=\"0\" width=\"<AI prompt:progress-width>\" height=\"220\" rx=\"14\" fill=\"url(#t46)\" opacity=\"0.35\"/><text x=\"476\" y=\"152\" text-anchor=\"middle\" font-size=\"120\" font-weight=\"500\" letter-spacing=\"2\" fill=\"url(#t46)\" font-family=\"Segoe UI, system-ui\"><AI prompt:progress-percent>%</text><text x=\"476\" y=\"200\" text-anchor=\"middle\" font-size=\"13\" fill=\"#64748b\" font-family=\"Segoe UI, system-ui\">1.0 总进度 · 验收项 <AI prompt:done-count>/<AI prompt:total-count></text><g clip-path=\"url(#cc)\"><text x=\"1000\" y=\"18\" font-size=\"10\" fill=\"#94a3b8\" letter-spacing=\"2\" font-family=\"Segoe UI, system-ui\">项目动态</text><g><animateTransform attributeName=\"transform\" type=\"translate\" values=\"0,0;-478,0;-956,0;-1434,0;-1912,0\" keyTimes=\"0;0.2;0.4;0.6;0.8\" calcMode=\"discrete\" dur=\"25s\" repeatCount=\"indefinite\"/><g><rect x=\"984\" y=\"30\" width=\"4\" height=\"180\" rx=\"2\" fill=\"#0891b2\"/><text x=\"1000\" y=\"52\" font-size=\"16\" font-weight=\"600\" fill=\"#0891b2\" font-family=\"Segoe UI, system-ui\">最新消息投递</text><text x=\"1000\" y=\"88\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:unit-1> <AI prompt:progress>% · <AI prompt:summary> · <AI prompt:time></text><text x=\"1000\" y=\"116\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:unit-2> <AI prompt:progress>% · <AI prompt:summary> · <AI prompt:time></text><text x=\"1000\" y=\"144\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:unit-3> <AI prompt:progress>% · <AI prompt:summary> · <AI prompt:time></text></g><g><rect x=\"1462\" y=\"30\" width=\"4\" height=\"180\" rx=\"2\" fill=\"#1d4ed8\"/><text x=\"1478\" y=\"52\" font-size=\"16\" font-weight=\"600\" fill=\"#1d4ed8\" font-family=\"Segoe UI, system-ui\">关键指标</text><text x=\"1478\" y=\"88\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">执行单元 <AI prompt:count>（<AI prompt:session-count> 会话 + <AI prompt:subagent-count> 子代理）</text><text x=\"1478\" y=\"116\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">验收项 <AI prompt:done-count>/<AI prompt:total-count>（<AI prompt:today-added>）</text><text x=\"1478\" y=\"144\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">黑板 <AI prompt:count> · 交付物 <AI prompt:delivered-count>/<AI prompt:total-count></text></g><g><rect x=\"1940\" y=\"30\" width=\"4\" height=\"180\" rx=\"2\" fill=\"#1e40af\"/><text x=\"1956\" y=\"52\" font-size=\"16\" font-weight=\"600\" fill=\"#1e40af\" font-family=\"Segoe UI, system-ui\">版本规划</text><text x=\"1956\" y=\"88\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">1.0 先跑起来 — <AI prompt:count>%</text><text x=\"1956\" y=\"116\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">2.0 完全优化 — <AI prompt:plan-percent></text><text x=\"1956\" y=\"144\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\">3.0 高级特性 — <AI prompt:plan-percent></text></g><g><rect x=\"2418\" y=\"30\" width=\"4\" height=\"180\" rx=\"2\" fill=\"#7c3aed\"/><text x=\"2434\" y=\"52\" font-size=\"16\" font-weight=\"600\" fill=\"#7c3aed\" font-family=\"Segoe UI, system-ui\">黑板里程碑</text><text x=\"2434\" y=\"88\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:time> <AI prompt:milestone-1></text><text x=\"2434\" y=\"116\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:time> <AI prompt:milestone-2></text><text x=\"2434\" y=\"144\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:time> <AI prompt:milestone-3></text></g><g><rect x=\"2896\" y=\"30\" width=\"4\" height=\"180\" rx=\"2\" fill=\"#059669\"/><text x=\"2912\" y=\"52\" font-size=\"16\" font-weight=\"600\" fill=\"#059669\" font-family=\"Segoe UI, system-ui\">交付物</text><text x=\"2912\" y=\"88\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:deliverable-1> · <AI prompt:status></text><text x=\"2912\" y=\"116\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:deliverable-2> · <AI prompt:status></text><text x=\"2912\" y=\"144\" font-size=\"13\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:deliverable-3> · <AI prompt:status></text></g></g></g></svg>" },
    { "type": "row", "items": [
      { "type": "card", "accent": "<AI prompt:accent>", "title": "<AI prompt:session-name>", "items": [
        { "type": "svg", "height": 100, "code": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 48\"><text x=\"0\" y=\"13\" font-size=\"12\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:role></text><text x=\"300\" y=\"13\" text-anchor=\"end\" font-size=\"12\" fill=\"#475569\" font-family=\"Segoe UI, system-ui\"><AI prompt:progress>%</text><rect x=\"0\" y=\"24\" width=\"300\" height=\"12\" rx=\"6\" fill=\"#1e3a8a\" opacity=\"0.1\"/><rect x=\"0\" y=\"24\" width=\"<AI prompt:bar-width>\" height=\"12\" rx=\"6\" fill=\"<AI prompt:accent>\"/></svg>" },
        { "type": "badge", "label": "<AI prompt:session-status>", "tone": "<AI prompt:tone>" },
        { "type": "text", "size": "caption", "tone": "muted", "content": "<AI prompt:message-flow> · <AI prompt:time>" },
        { "type": "svg", "height": 140, "code": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 10 10\"></svg>" }
      ]}
    ]},
    { "type": "tabs", "tabs": [
      { "label": "概览", "items": [
        { "type": "text", "size": "muted", "content": "关键数字与动态已在上方与右上角轮播；点「全部详情」查看完整指标、饼图、版本、黑板与交付物。" }
      ]},
      { "label": "全部详情", "items": [
        { "type": "grid", "cols": 4, "items": [
          { "type": "stat", "label": "执行单元", "value": "<AI prompt:count>", "delta": "<AI prompt:unit-summary>" },
          { "type": "stat", "label": "验收项", "value": "<AI prompt:done-count>/<AI prompt:total-count>", "delta": "<AI prompt:today-added>" },
          { "type": "stat", "label": "黑板条目", "value": "<AI prompt:count>" },
          { "type": "stat", "label": "交付物", "value": "<AI prompt:delivered-count>/<AI prompt:total-count>" }
        ]},
        { "type": "row", "items": [
          { "type": "badge", "label": "✅ 许愿", "tone": "success" },
          { "type": "badge", "label": "✅ 快搜", "tone": "success" },
          { "type": "badge", "label": "✅ 许愿确认", "tone": "success" },
          { "type": "badge", "label": "✅ 轮廓+方案树", "tone": "success" },
          { "type": "badge", "label": "✅ 研究", "tone": "success" },
          { "type": "badge", "label": "✅ 发散", "tone": "success" },
          { "type": "badge", "label": "✅ 预览", "tone": "success" },
          { "type": "badge", "label": "✅ 流程图", "tone": "success" },
          { "type": "badge", "label": "✅ 分级", "tone": "success" },
          { "type": "badge", "label": "✅ 交接简报", "tone": "success" },
          { "type": "badge", "label": "▶ 派发", "tone": "accent" },
          { "type": "badge", "label": "○ 看板验收" }
        ]},
        { "type": "grid", "cols": 2, "items": [
          { "type": "chart", "kind": "donut", "palette": ["#1d4ed8", "#38bdf8", "#1e3a8a"], "data": [
            { "label": "已完成", "value": <AI prompt:count> },
            { "label": "进行中", "value": <AI prompt:count> },
            { "label": "待办", "value": <AI prompt:count> }
          ]},
          { "type": "card", "accent": "#1d4ed8", "title": "版本规划", "items": [
            { "type": "progress", "label": "1.0 先跑起来", "value": <AI prompt:count>, "valueLabel": "<AI prompt:percent>" },
            { "type": "progress", "label": "2.0 完全优化", "value": <AI prompt:count>, "valueLabel": "<AI prompt:plan-percent>" },
            { "type": "progress", "label": "3.0 高级特性", "value": <AI prompt:count>, "valueLabel": "<AI prompt:plan-percent>" }
          ]}
        ]},
        { "type": "card", "accent": "#7c3aed", "title": "黑板 · 最新里程碑", "items": [
          { "type": "timeline", "items": [
            { "title": "<AI prompt:milestone>", "desc": "<AI prompt:summary>", "time": "<AI prompt:time>" }
          ]}
        ]},
        { "type": "table", "columns": ["交付物", "产出方", "状态", "提交位置"], "types": ["text", "text", "badge", "text"], "rows": [
          ["<AI prompt:deliverable>", "<AI prompt:producer>", "<AI prompt:deliverable-status>", "<AI prompt:evidence-link>"]
        ]},
        { "type": "callout", "tone": "info", "title": "下一步", "content": "<AI prompt:next-focus>" }
      ]}
    ]}
  ]
}
```

## 使用步骤

1. 抄写上面模板的整体结构（items 数组的组件顺序、类型、SVG 全部保留）；

2. 把所有 `<AI prompt:类型>` 换成真实数据（严格按类型值：数值位直接写数字，不加引号）；总进度、已完成/总数、各分会话卡的名称/职责/进度/功能色/最新消息/时间、badge 流程条的 ✅/▶/○ 状态、版本规划百分比、黑板里程碑、交付物表行、下一步；

3. 作为 dsh-ui 围栏发出，panel:true 原位刷新。
