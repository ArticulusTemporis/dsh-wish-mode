/**
 * 问单的五段：勘察 / 发散·广度 / 发散·深挖 / 定界 / 交权。
 *
 * 这一层的唯一职责是**把分类写死**：段名、顺序、每段必填字段、以及那些
 * "模型可以随便糊过去"的检查（资源必须绑用途、能自动探测的资源不许问人、
 * 发散必须两级……）全部在这里变成会报错的拒绝，而不是提示词里的请求。
 *
 * 每一段提交成功都会返回一段可以直接展示给用户的文本——没有这段文本，
 * 就等于这一段没发生过（对应约束 F2）。
 */

export const SECTIONS = ['survey', 'fan', 'pick', 'scope', 'mandate']

export const LABEL = {
  survey: '勘察',
  fan: '发散·广度',
  pick: '发散·深挖',
  scope: '定界',
  mandate: '交权',
}

/** 只能由 AI 自己探测、不许拿去问用户的资源类别（约束 C4）。 */
export const AUTO_KINDS = ['environment', 'experience', 'plugin_service']

/** 必须由用户提供位置的资源类别。 */
export const USER_KINDS = ['open_source', 'database', 'credentialed', 'local_content']

export const KIND_NAME = {
  environment: '本地环境',
  experience: '落盘经验',
  plugin_service: '本地插件服务',
  open_source: '开源资源站',
  database: '数据库',
  credentialed: '带登录权限的数据源',
  local_content: '本地内容',
}

/** 定界的六个固定维度——不靠模型临场发挥（约束 A2 的配套）。 */
export const AXES = {
  shape: '形态：做成什么载体、在哪用',
  depth: '深度：做到哪一步算够',
  interaction: '交互：人怎么操作',
  data: '数据：从哪来、要不要存',
  interface: '界面：长什么样',
  boundary: '边界：明确不做什么',
}

export const COST_NAME = { S: '★ 半小时内', M: '★★ 半天', L: '★★★ 要重做' }

const str = (v) => (typeof v === 'string' ? v.trim() : '')
const arr = (v) => (Array.isArray(v) ? v : [])

function need(value, message) {
  if (!value) throw new Error(message)
  return value
}

/* ------------------------------------------------------------------ 勘察 */

function validateSurvey(args) {
  const resources = arr(args?.resources).map((r) => ({
    name: need(str(r?.name), '每条资源都要有名字。'),
    kind: need(str(r?.kind), `资源「${str(r?.name)}」缺少类别。`),
    source: str(r?.source) || 'user',
    purpose: need(str(r?.purpose), `资源「${str(r?.name)}」必须写清它解决哪一格诉求。`),
    where: str(r?.where),
  }))

  for (const r of resources) {
    if (!KIND_NAME[r.kind]) {
      throw new Error(`未知资源类别「${r.kind}」；可用：${Object.keys(KIND_NAME).join(' / ')}。`)
    }
    // C4：能自动探测的三类，不许标成"问用户"
    if (AUTO_KINDS.includes(r.kind) && r.source !== 'auto') {
      throw new Error(`「${KIND_NAME[r.kind]}」是 AI 自己探测的类别，不该问用户（source 只能是 auto）。`)
    }
    if (USER_KINDS.includes(r.kind) && r.source === 'auto') {
      throw new Error(`「${KIND_NAME[r.kind]}」必须由用户提供位置，不能标成 auto。`)
    }
  }

  if (resources.length < 3) throw new Error('勘察至少盘出 3 条资源——一条都没有，先别急着问用户。')

  const skipped = arr(args?.skipped).map((s) => ({
    kind: need(str(s?.kind), 'skipped 每项要写类别。'),
    reason: need(str(s?.reason), 'skipped 每项要写理由。'),
  }))

  // 参照物查验：要么交事实，要么明说不看。不许静默跳过——
  // 这一条是实测教训：用户说"模仿 X"时，没看 X 就直接设计，做出了另一个游戏。
  const reference = args?.reference_check
  if (!reference) {
    throw new Error('勘察必须交「参照物查验」：写你看到的事实，或者写明为什么不看。')
  }
  let referenceCheck
  const skipReason = str(reference?.skipped_reason)
  if (skipReason) {
    referenceCheck = { skipped_reason: skipReason }
  } else {
    const facts = arr(reference?.facts).map(str).filter(Boolean)
    if (facts.length < 3) {
      throw new Error('参照物查验至少写 3 条事实（看到了什么），感受不算。')
    }
    referenceCheck = {
      name: need(str(reference?.name), '参照物要有名字。'),
      facts,
      evidence: need(str(reference?.evidence), '参照物查验要留证据：截图路径、页面地址或实测数据。'),
    }
  }

  return { resources, skipped, reference_check: referenceCheck }
}

function renderSurvey(record) {
  const lines = ['【勘察 · 资源盘点】']
  for (const r of record.resources) {
    const place = r.where ? `在 ${r.where} 有 ` : ''
    lines.push(`- ${place}${r.name}（${KIND_NAME[r.kind]} · ${r.source === 'auto' ? '自动盘出' : '用户提供'}）→ 用来：${r.purpose}`)
  }
  if (record.skipped.length) {
    lines.push('', '本期不需要：')
    for (const s of record.skipped) lines.push(`- ${KIND_NAME[s.kind] ?? s.kind}：${s.reason}`)
  }
  const ask = record.resources.filter((r) => r.source === 'user').length
  lines.push('', `问用户 ${ask} 题，其余 ${record.resources.length - ask} 条已经完成。`)
  const ref = record.reference_check
  lines.push('')
  if (ref.skipped_reason) {
    lines.push(`参照物：没看（${ref.skipped_reason}）`)
  } else {
    lines.push(`参照物：${ref.name}（确认，证据：${ref.evidence}）`)
    for (const fact of ref.facts) lines.push(`- ${fact}`)
  }
  return lines.join('\n')
}

/* ------------------------------------------------------------------ 定界 */

function validateScope(args) {
  const core = need(str(args?.core), '定界必须有一句核心诉求。')
  const dims = args?.dimensions ?? {}
  const dimensions = {}
  for (const key of Object.keys(AXES)) {
    dimensions[key] = need(str(dims[key]), `定界的维度「${AXES[key]}」没填。`)
  }
  return {
    core,
    dimensions,
    anti_goals: arr(args?.anti_goals).map(str).filter(Boolean),
    keep: arr(args?.keep).map(str).filter(Boolean),
  }
}

function renderScope(record) {
  const lines = ['【定界】', `核心诉求：${record.core}`, '']
  for (const key of Object.keys(AXES)) {
    lines.push(`- ${AXES[key].split('：')[0]}：${record.dimensions[key]}`)
  }
  lines.push('', `反目标：${record.anti_goals.length ? record.anti_goals.join('；') : '（未指定）'}`)
  if (record.keep.length) lines.push(`不可动：${record.keep.join('；')}`)
  return lines.join('\n')
}

/* ------------------------------------------------- 发散·广度 → 发散·深挖 */

const MIN_FAN_COUNT = 6

function validateFan(args) {
  const directions = arr(args?.directions).map((d, i) => ({
    id: need(str(d?.id) || `d${i + 1}`, '方向要有一个短 id。'),
    name: need(str(d?.name), '方向要有名字。'),
    one_liner: need(str(d?.one_liner), `方向「${str(d?.name)}」必须一句话说清。`),
    example: str(d?.example),
  }))
  if (directions.length < MIN_FAN_COUNT) {
    throw new Error(`发散广度至少 ${MIN_FAN_COUNT} 个方向（当前 ${directions.length}）——少了不够宽；不强制 8 个，可多可少但不低于 ${MIN_FAN_COUNT} 个。`)
  }
  const ids = new Set(directions.map((d) => d.id))
  if (ids.size !== directions.length) throw new Error('方向的 id 不能重复。')
  // 实测教训：发散只给"加新玩法"，就会把复刻做成重设计。
  for (const required of [['keep', '原样保持'], ['skin', '仅换外观']]) {
    if (!ids.has(required[0])) {
      throw new Error(`发散必须包含「${required[1]}」这一方向（id: ${required[0]}）——不然会把复刻做成重设计。`)
    }
  }
  return { directions }
}

function renderFan(record) {
  const lines = [`【发散 · 广度】${record.directions.length} 个方向，供你选取：`]
  record.directions.forEach((d, i) => {
    lines.push(`${i + 1}. ${d.name} —— ${d.one_liner}${d.example ? `（例：${d.example}）` : ''}`)
  })
  return lines.join('\n')
}

function validatePick(args) {
  const groups = arr(args?.groups).map((g) => ({
    direction: need(str(g?.direction), '深挖要标出这是哪个方向。'),
    offers: arr(g?.offers).map((o) => ({
      label: need(str(o?.label), '选项要有名字。'),
      one_liner: need(str(o?.one_liner), `选项「${str(o?.label)}」必须一句话能想象出画面。`),
      cost: need(str(o?.cost), `选项「${str(o?.label)}」要标成本（S/M/L）。`),
      selected: o?.selected === true,
    })),
  }))
  // 用户一个方向都没勾：这是一次合法的跳过，不是错误。
  if (!groups.length) return { groups: [], skipped: true }
  for (const g of groups) {
    if (g.offers.length !== 3) {
      throw new Error(`方向「${g.direction}」要给 3 条具体项（当前 ${g.offers.length}）。`)
    }
    for (const o of g.offers) {
      if (!COST_NAME[o.cost]) throw new Error(`成本只能用 S/M/L，收到「${o.cost}」。`)
    }
  }
  return { groups }
}

function renderPick(record) {
  if (record.skipped) return '【发散 · 深挖】用户没有勾任何方向，本轮跳过；全部方向已保存。'
  const lines = ['【发散 · 深挖】']
  for (const g of record.groups) {
    lines.push(`方向：${g.direction}`)
    for (const o of g.offers) {
      const mark = o.selected ? '✔' : '·'
      lines.push(`  ${mark} ${o.label}｜${o.one_liner}｜${COST_NAME[o.cost]}`)
    }
  }
  const picked = record.groups.flatMap((g) => g.offers.filter((o) => o.selected))
  lines.push('', `已选 ${picked.length} 条，未勾的也会保存。`)
  return lines.join('\n')
}

/* ------------------------------------------------------------------ 交权 */

export const MANDATE_LEVEL = { L0: '只做我写的', L1: '细节我定', L2: '方案也我定' }

function validateMandate(args) {
  const acceptance = arr(args?.acceptance).map(str).filter(Boolean)
  if (!acceptance.length) throw new Error('至少给 1 条验收标准。')
  if (acceptance.length > 3) throw new Error('验收标准最多 3 条，多了就等于没验收。')
  const vague = ['体验好', '好用', '流畅', '美观', '大气', '高级感']
  for (const item of acceptance) {
    const hit = vague.find((w) => item.includes(w))
    if (hit) throw new Error(`验收「${item}」里的「${hit}」没法判真假——换成能跑/能搜到 N 条这种。`)
  }
  const mandate = need(str(args?.mandate), '交权必须选 L0 / L1 / L2。')
  if (!MANDATE_LEVEL[mandate]) throw new Error('自主权只能是 L0 / L1 / L2。')
  return {
    acceptance,
    mandate,
    budget: {
      hours: Number.isFinite(args?.budget?.hours) ? args.budget.hours : null,
      subagents: Number.isFinite(args?.budget?.subagents) ? args.budget.subagents : 1,
    },
  }
}

function renderMandate(record) {
  const lines = ['【交权】']
  record.acceptance.forEach((a, i) => lines.push(`${i + 1}. 验收：${a}`))
  lines.push(`自主权：${record.mandate}（${MANDATE_LEVEL[record.mandate]}）`)
  lines.push(`预算：${record.budget.hours ? `${record.budget.hours} 小时` : '不限'}；不规定子代理数量上限。`)
  return lines.join('\n')
}

/* ------------------------------------------------------------------ 提交 */

const VALIDATE = {
  survey: validateSurvey,
  scope: validateScope,
  fan: validateFan,
  pick: validatePick,
  mandate: validateMandate,
}

const RENDER = {
  survey: renderSurvey,
  scope: renderScope,
  fan: renderFan,
  pick: renderPick,
  mandate: renderMandate,
}

/**
 * 记录一段问单。顺序由这里强制：没提交过的段只能按 order 依次进。
 * @returns 这一段的可展示文本，以及下一段是什么（或"该出委托书了"）。
 */
export function submitSection(state, args) {
  const section = str(args?.section)
  if (!SECTIONS.includes(section)) {
    throw new Error(`section 必须是 ${SECTIONS.join(' / ')} 之一。`)
  }
  const pending = SECTIONS.find((s) => !state.sections[s])
  if (!state.sections[section] && pending !== section) {
    throw new Error(`顺序不对：现在该提交「${LABEL[pending]}」，收到「${LABEL[section]}」。`)
  }

  const record = VALIDATE[section](args)
  const resubmitted = Boolean(state.sections[section])
  state.sections[section] = record

  const next = SECTIONS.find((s) => !state.sections[s])
  return {
    section,
    label: LABEL[section],
    resubmitted,
    rendered: RENDER[section](record),
    next_section: next ?? null,
    next_hint: next ? `接着提交「${LABEL[next]}」` : '五段齐了，调 commission 出委托书。',
    // 一屏最多 3 题：实测里 4 题和 8 题的表单都被用户直接取消了。
    limits: { max_questions_per_screen: 3 },
  }
}

export function progress(state) {
  return SECTIONS.map((s) => `${LABEL[s]}${state.sections[s] ? '✔' : '○'}`).join(' ')
}
