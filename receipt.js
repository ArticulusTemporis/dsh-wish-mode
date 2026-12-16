/**
 * 委托书 —— 五段问单的收口。
 *
 * 三态是这里唯一的产品：✅ 已定（用户说的）/ 🟡 暂定（我替他定的）/
 * ❓ 待你定（必须他拍板的）。三态不全就不能出单，暂定超过 5 条、
 * 待你定超过 1 条也不能出——那是歧义没收干净，不是"交付细节"。
 */

import { SECTIONS, LABEL, KIND_NAME, AXES, MANDATE_LEVEL, COST_NAME } from './rounds.js'

const str = (v) => (typeof v === 'string' ? v.trim() : '')
const arr = (v) => (Array.isArray(v) ? v : [])

const MAX_ASSUMPTIONS = 5
const MAX_OPEN = 1
const MAX_SAMPLES = 3

/**
 * 打样（G0）的形式。打样的对象是项目**核心**，不是外观：
 * 算法/数据模型 → 可跑样；设计 → 轮廓样；大型项目 → 骨架图；视觉 → 材质样；游戏 → 可玩样。
 */
export const SAMPLE_FORMS = {
  swatch: '材质样',
  runnable: '可跑样',
  outline: '轮廓样',
  skeleton: '骨架图',
  playable: '可玩样',
  draft: '样稿',
}

function need(value, message) {
  if (!value) throw new Error(message)
  return value
}

/** 已定栏：从前面五段里回读，不再让模型重述一遍（重述就会走样）。 */
function settledLines(state) {
  const lines = []
  const { survey, scope, fan, pick, mandate } = state.sections

  if (survey) {
    const userGiven = survey.resources.filter((r) => r.source === 'user')
    const auto = survey.resources.filter((r) => r.source === 'auto')
    if (userGiven.length) lines.push(`资源（你给的）：${userGiven.map((r) => r.name).join('、')}`)
    if (auto.length) lines.push(`资源（我自己盘到）：${auto.map((r) => r.name).join('、')}`)
  }
  if (fan && pick) {
    const picked = pick.groups.flatMap((g) => g.offers.filter((o) => o.selected).map((o) => `${o.label}（${COST_NAME[o.cost]}）`))
    if (picked.length) lines.push(`要做的扩展：${picked.join('、')}`)
  }
  if (scope) {
    lines.push(`目标：${scope.core}`)
    lines.push(`反目标：${scope.anti_goals.length ? scope.anti_goals.join('；') : '未指定'}`)
    for (const key of Object.keys(AXES)) {
      lines.push(`${AXES[key].split('：')[0]}：${scope.dimensions[key]}`)
    }
  }
  if (mandate) {
    lines.push(`验收：${mandate.acceptance.join('；')}`)
    lines.push(`自主权：${mandate.mandate}（${MANDATE_LEVEL[mandate.mandate]}）`)
  }
  return lines
}

export function issueCommission(state, args) {
  const missing = SECTIONS.filter((s) => !state.sections[s])
  if (missing.length) {
    throw new Error(`还差 ${missing.map((s) => `「${LABEL[s]}」`).join('、')} 没提交，不能出委托书。`)
  }

  const assumptions = arr(args?.assumptions).map((a, i) => ({
    text: need(str(a?.text), `第 ${i + 1} 条暂定没写内容。`),
    cost: str(a?.cost) || '不确定',
  }))

  // 实测教训：验收项永远被点少（两次都只勾一条）。只有一条时，
  // 自动补一条"能走完主流程"并标成暂定——让用户看到我拿什么在判交付。
  if (state.sections.mandate && state.sections.mandate.acceptance.length < 2) {
    assumptions.push({
      text: '验收只有一条，我把「主流程能完整走完」也算通过',
      cost: '如果这不算，交付标准会偏松',
    })
  }

  if (!assumptions.length) throw new Error('至少写 1 条暂定——一条都没有，说明你没替用户做任何决定，那他为什么需要你？')
  if (assumptions.length > MAX_ASSUMPTIONS) {
    throw new Error(`暂定 ${assumptions.length} 条超过上限 ${MAX_ASSUMPTIONS}：先合并或升级成「待你定」，别带着一堆猜测就开工。`)
  }

  const open = arr(args?.open).map((o, i) => ({
    text: need(str(o?.text), `第 ${i + 1} 条待定没写内容。`),
    fallback: str(o?.fallback) || '按我的判断走',
  }))
  if (open.length > MAX_OPEN) {
    throw new Error(`「待你定」最多 ${MAX_OPEN} 条（当前 ${open.length}）：其余的都写成暂定，先让用户能走。`)
  }

  const deliver = need(str(args?.deliver), '离场条款要写清"我交付什么"。')
  const eta = need(str(args?.eta), '离场条款要写"预计多久"。')
  const interrupts = arr(args?.interrupts).map(str).filter(Boolean)
  if (interrupts.length !== 3) {
    throw new Error(`"会回来找你"的情况必须正好 3 条（当前 ${interrupts.length}）：多了就成打扰，少了就是隐瞒。`)
  }

  const staged = arr(args?.staged).map((s) => ({
    name: need(str(s?.name), '交付分段要写名字。'),
    hours: Number.isFinite(s?.hours) ? s.hours : null,
  }))
  if (!staged.length) throw new Error('交付要分段：先说清第一段交什么。')
  const firstHours = staged[0].hours
  if (firstHours !== null && firstHours > 1) {
    throw new Error(`第一段就 ${firstHours} 小时——太长了。先交能用的一版（≤1 小时）再往下做，用户才敢离场。`)
  }

  const archived = arr(args?.archived).map(str).filter(Boolean)
  const conflicts = arr(args?.conflicts).map(str).filter(Boolean)
  const merges = arr(args?.merges).map(str).filter(Boolean)

  // ── 打样清单：从「核心诉求 + 暂定里的高风险项」里挑 1–3 个，各打一个样 ──
  const samples = arr(args?.samples).map((s, i) => ({
    what: need(str(s?.what), `第 ${i + 1} 个打样没写"打哪一块核心"。`),
    question: need(str(s?.question), `第 ${i + 1} 个打样没写"这一样要回答什么问题"。`),
    form: need(str(s?.form), `第 ${i + 1} 个打样没写形式。`),
  }))
  if (!samples.length) {
    throw new Error('commission 必须带「打样清单」：每个写 核心 / 要回答的问题 / 形式（swatch·runnable·outline·skeleton·playable·draft）。')
  }
  if (samples.length > MAX_SAMPLES) {
    throw new Error(`打样最多 ${MAX_SAMPLES} 个（当前 ${samples.length}）：挑核心，不是列清单。`)
  }
  for (const s of samples) {
    if (!SAMPLE_FORMS[s.form]) {
      throw new Error(`打样形式「${s.form}」不认识；可用：${Object.keys(SAMPLE_FORMS).join(' / ')}。`)
    }
  }

  const lines = ['【委托书】', '', '✅ 已定']
  for (const line of settledLines(state)) lines.push(`- ${line}`)

  lines.push('', '🟡 暂定（划掉就行）')
  for (const a of assumptions) lines.push(`- ${a.text}｜可能的问题：${a.cost}`)

  lines.push('', `❓ 待你定（${open.length}）`)
  for (const o of open) lines.push(`- ${o.text}｜默认 ${o.fallback}`)
  if (!open.length) lines.push('- 无')

  if (conflicts.length) {
    lines.push('', '⚠ 冲突（已处理）')
    for (const c of conflicts) lines.push(`- ${c}`)
  }
  if (merges.length) {
    lines.push('', '🔗 合并省下的（已省）')
    for (const m of merges) lines.push(`- ${m}`)
  }

  lines.push('', '📦 交付分段')
  staged.forEach((s, i) => lines.push(`${i + 1}. ${s.name}${s.hours !== null ? `（约 ${s.hours} 小时）` : ''}`))

  lines.push('', '🧪 打样清单（G0）')
  samples.forEach((s, i) => {
    lines.push(`${i + 1}. [${SAMPLE_FORMS[s.form]}] ${s.what}`)
    lines.push(`   要回答：${s.question}`)
  })
  lines.push('', '封样：用户确认「对」后，该版本即定稿，作为后续验收的依据。')
  lines.push('G0 打样：先向用户展示打样，用户确认「对，继续」后方可继续推进。前端设计默认必做（没有交互或特殊任务可绕开）：提交 5 套前端样稿（学园手册、Google Material 及另外三套不同风格），由用户选定一版后封样。物品设计可选：按「真实参照 → 广度发散（至少 6 个方向，不强制 8 个）→ 用户选择方向 → 主视觉 → 3 个更近变体及平台适配 → 封样」推进，不默认采用像素画风。工程 / 结构类：使用 wish-archify 绘制结构图。')

  if (archived.length) {
    lines.push('', '🗂 留档（这次不做，想要随时捡）')
    for (const a of archived) lines.push(`- ${a}`)
  }

  lines.push('', '🚪 离场条款')
  lines.push(`- 交付内容：${deliver}`)
  lines.push(`- 预计时长：${eta}`)
  lines.push('- 仅在以下情况下联系用户：')
  interrupts.forEach((t, i) => lines.push(`  ${i + 1}. ${t}`))

  return {
    rendered: lines.join('\n'),
    ready: true,
    stats: {
      assumptions: assumptions.length,
      open: open.length,
      first_stage_hours: firstHours,
      samples: samples.length,
    },
  }
}
