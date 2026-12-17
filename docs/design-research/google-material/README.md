# Google Material · 实用规范速查

Material 3 / Material You 的实用规范页。seed 用 `#128AFA`，颜色角色从种子推导（primary / secondary / tertiary / error / surface / outline / inverse）。

- 速查页：`index.html` — 颜色、空间、字体、圆角、阴影、装饰与组件直接摊开，不做展示页。
- 颜色 token：`tokens.json` — 从许愿流程 Material 样式稿的 `--md-*` 变量导出。
- 旧版流程展示页：`flow-standard-preview.html`（单文件，无外部依赖，可直接打开）— 主线「片头 → 五段问单 → 委托书 → 你离场」；G0 视觉 / 游戏打样支线；离场后的执行与验收。
- 与 `academy-notes/index.html` 并列为两张**样式规范速查页**；它们不是可填卡片。
- 后续只使用三张可用卡片：聚合方向卡、发散方向卡（图样选择卡）、愿望看板（`wish-dashboard/template.html` 为空白模板）。

重建：`node scripts/build-design-specs.mjs`。
