# 许愿模式 · dsh-wish-mode

<p align="center">
  <img src="./assets/cover.webp" alt="许愿模式：开场动画标题画面" width="100%">
</p>

<p align="center"><strong>面向 DeepSeek Harness 的结构化规划与交付工作流</strong></p>

<p align="center">v1.0.4 · 高预期性 · 高稳定性</p>

<p align="center">
  <a href="https://github.com/ArticulusTemporis/dsh-wish-mode">
    <img src="https://img.shields.io/badge/GitHub-ArticulusTemporis%2Fdsh--wish--mode-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository">
  </a>
  <a href="https://github.com/ArticulusTemporis/dsh-wish-mode/stargazers">
    <img src="https://img.shields.io/github/stars/ArticulusTemporis/dsh-wish-mode?style=for-the-badge&logo=github&label=Star" alt="Star on GitHub">
  </a>
</p>

## 概述

许愿模式是 DeepSeek Harness 中的任务规划与交付工作流插件，适用于游戏、工具、界面、视觉方案等需要多轮澄清与持续执行的任务，也适用于视频创作中的主角设计、美术风格探索与方向验证。

区别于仅依赖提示词的对话模板，本插件将需求澄清、方向发散、范围界定、验收约定、执行派发、逐代交付与进度记录纳入可持久化的流程状态，并通过工具级门禁与参数校验保证流程约束得到实际执行。

其设计目标是在保留创意空间的同时，提高交付结果的可预期程度，以及长流程执行过程的稳定性。

## 设计目标

以下为默认工作方式，并非不可调整的模板。用户可根据任务范围、交付目标和个人偏好，选用其中一段流程，将范围收敛到单个样本，或仅以流程确定方向、画风与角色设定。

| 维度 | 目标 |
| --- | --- |
| **高预期性** | 在进入实现阶段前明确方向、边界、验收标准与交付形式，使用户能够提前判断最终成果是否符合预期 |
| **高稳定性** | 将流程纪律从提示词约束提升为代码约束，通过状态管理、工具门禁、参数校验与持久化记录降低偏离流程的风险 |

### 高预期性

- **五段问单逐段确认**：依次完成勘察、发散·广度、发散·深挖、定界、交权。每一阶段均返回结构化内容，供用户审阅。
- **先完整调查，再开始工作**：涉及既有作品或游戏时，先采集玩法、实机演示、截图、规则与素材来源，形成可核对的调查记录，再进入设计阶段。
- **充分发散**：默认提供至少 6 个实质不同的方向，围绕用户原始诉求展开，不以换色、换皮替代真正的方案差异；像素画不作为默认表现风格。若用户的目标只是确定方向、画风或主角设定，也可以收窄候选范围，以一个完成的角色或主视觉作为判断样本。
- **先打样，后封样**：G0 阶段先提交可查看、可操作的样本，用户确认后再封样，并将其作为后续验收依据。样稿数量与形式可按任务调整：界面设计可提供多套独立样稿，角色与物品可从真实参照和主视觉逐步收窄，视频创作可专门设计主角。即使只完成一个角色或一个主视觉，也可以用于确定画风或方向，不必继续进入完整开发。
- **交付具备可验证性**：每一代交付均生成独立交付页，记录标题、摘要、版本、时间、证据与正文内容，并可通过成果快报和验收清单进行核对。
- **保留创意空间**：调研、发散与风格建议由智能体主动提出，方案取舍与最终决定权保留给用户。

### 高稳定性

- **工具级硬门禁**：`wish-guard` 通过 `ctx.tools.guard` 在工具执行前检查流程状态。
  - 问单未完成或委托书未生成时，不允许派发执行；
  - 委托书已生成但用户尚未确认时，`subagent`、`wish-dispatch`、`wish-session-send` 会被拒绝；
  - 用户确认后，仍需经过 `wish-submit` 才进入执行阶段；
  - 许愿模式本体保持只读，`write`、`edit` 类工具始终被拦截。
- **流程状态持久化**：问单、确认状态、代次、交付记录、封样、快报与变更单保存于 `$DSH_HOME/wish-workflow-state.json`，重启 DSH 后仍可恢复。
- **交付顺序受控**：`wish-deliver` 按 G1 → G2 → G3 顺序接受当前代次交付，上一代未交付时不能跳至下一代。
- **入口参数校验**：问单顺序、资源类别、证据数量、暂定项上限、验收标准可判定性等均由代码校验，不依赖模型自行遵守。
- **原生会话协作**：单独执行对话、会话查询和会话消息通过 DSH 原生 `sessionController` 实现，不依赖版本不兼容的第三方会话插件。
- **过程与结果可追溯**：实时看板直接读取流程状态，不使用演示数据；交付页、快报与变更记录均对应实际记录。

## 工作流程

<p align="center">
  <a href="./docs/diagrams/wish-mode-v1-process.workflow.html">
    <img src="./assets/wish-mode-v1-process.webp" alt="许愿模式 v1.0 全过程结构图" width="100%">
  </a>
</p>

| 阶段 | 主要内容 | 阶段产出 |
| --- | --- | --- |
| 勘察 | 资源盘点、参照物查验与证据记录 | 资源清单与调查结论 |
| 发散·广度 | 至少 6 个实质不同的方向 | 方向卡片与选择项 |
| 发散·深挖 | 对选定方向给出具体方案与成本 | 深化选项 |
| 定界 | 明确核心诉求、六个维度与反目标 | 范围定义 |
| 交权 | 验收标准、自主权等级与时间预算 | 交接约定 |
| 委托书与 G0 | 暂定项、待定项、交付分段、打样清单 | 经用户确认的委托书与封样 |
| G1–G3 | 按代次实现、自检并交付；可按任务范围合并、调整或提前收尾 | 交付页、快报与验收记录 |

## 可视化与交互

- **开场动画**：以封面中的「许愿模式」标题画面为开场。标题于 1 秒处入场，随后光环展开、署名淡入，全程约 3.3 秒。
- **可填模板与规范速查**：方向卡 / 图样选择卡 / 愿望看板简洁版都有空白模板；学园手册与 Google Material 各保留一张实用规范速查页（颜色、空间、字体、圆角、阴影、装饰直接摊开）。
- **指向式预览**：`wish-preview` 支持在预览卡片中点选界面元素，并将位置与元素描述写回对话；传 `file`（模板文件）或 `html` + `base`（模板目录）时自动内嵌 CSS/JS/本地图片，模板选样与像素画板在卡内直接可交互（不需要 iframe / 截图）。
- **方向卡与选样台**：提供聚合方向卡与发散图样选择卡，支持查看、选择、修改与手绘。
- **实时愿望看板**：DSH 会话视图（Chat / Trajectory / Stats 同一栏）里的「愿望看板」页签，**只在许愿模式会话出现**（创造 / 标准等不显示），按当前 `sessionId` 读取状态——多个项目/会话并行也不串数据；展示总体进度、当前代次、交付物、快报、待确认事项与阻塞项，并通过 `_live.json?session=…` 检测新进展。
- **与内置插件协同**：与 Archify、可视化卡片和设计画布配合使用，保持一致的视觉与交互体系。

## 核心工具

| 工具 | 功能 |
| --- | --- |
| `wish-brief` | 提交五段问单中的一段；顺序与字段由插件强制校验 |
| `wish-commission` | 生成委托书，包含三态项、交付分段、打样清单与离场条款 |
| `wish-deliver` | 提交当前代次的 HTML 交付页，记录版本、时间与证据 |
| `wish-report` | 记录成果快报，包含完成状态与可核对证据 |
| `wish-seal` | 记录用户确认后的封样版本，作为后续验收基准 |
| `wish-change-request` | 登记变更请求、影响评估与处理决定；批准后委托书升版 |
| `wish-dispatch` | 向独立执行模式对话发送完整交接要求 |
| `wish-session-list` / `wish-session-send` | 查询可见会话；向已有会话排队或立即引导一条消息 |
| `wish-submit` / `wish-wait` | 进入执行阶段并等待提交动画完成 |
| `wish-guard` | 工具级门禁：确认前禁止派发、只读禁止写入、交付顺序受控 |

用户确认后，许愿模式可将完整要求交给子代理或单独的执行对话；执行会话不出现在普通模式选择器中。**执行模式是许愿模式专用执行器**：相比官方通用模式更适配许愿流程的交接、验收与汇报约定，**不建议个人直接使用**。

## 安装

运行环境：DeepSeek Harness `0.3.0-rc.3`（Windows desktop profile）。

从 1.0.1 起，npm 包自带「许愿模式」preset、流程门禁、工具限制、提示词与技能，无需手工编辑 profile。可通过 npm 或本仓库安装：

1. 在 DSH 中打开「插件」→「添加插件」，填写 `dsh-wish-mode` 或本仓库地址；也可以选择本地目录；
2. 重启 DSH；
3. 新建会话，在模式选择器中选择「许愿模式」。

命令行方式（需替换 `<profile>`）：

```bash
dsh plugin --profile <profile> add dsh-wish-mode
```

安装后，工具列表应包含 `wish-brief`、`wish-commission`、`wish-deliver`、`wish-dispatch` 等工具；新建会话的模式选择器保留常规模式（标准 / 聊天 / 创造等）与「许愿模式」，只隐藏「执行模式」。

## 自检

```bash
node tests/smoke.mjs            # 五段问单、委托书、新工具与拦截规则
node tests/workflow-guard.mjs   # 状态机与工具门禁
node tests/intro-no-curtain.mjs # 开场动画与时间轴
node tests/preview-inline.mjs   # 模板类 wish-preview 内联 CSS/JS/图片（无 iframe）
node tests/design-specs.mjs     # 学园手册 / Google Material 规范速查 + 愿望看板空白模板
node tests/session-dashboard.mjs # 会话级看板路由与 ?session 取数隔离
```

`tests/smoke.mjs` 使用隔离的测试目录与轻量 `defineTool` stub，不会写入真实 DSH 状态。

## 联系方式

- 微信：**Articulus Temporis**（扫描下方二维码）
- QQ：**Articulus Temporis**（3942476743，扫描下方二维码）
- 邮箱：[arlecchino0822@qq.com](mailto:arlecchino0822@qq.com)

<p align="center">
  <img src="assets/contact/wechat-qr.png" alt="微信二维码：Articulus Temporis" width="220">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="assets/contact/qq-qr.png" alt="QQ 二维码：Articulus Temporis" width="220">
</p>

## 版本

当前版本：`1.0.4`。
