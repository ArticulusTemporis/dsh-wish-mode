/**
 * 把当前进程里的许愿流程状态，转成现有看板页面认识的 DASHBOARD 数据。
 * 只使用真实记录：问单、委托书、封样、快报、交付、变更、派发。
 */

import { listWorkflowStates, GENERATIONS } from './workflow.js'

const SECTION_ORDER = ['survey', 'fan', 'pick', 'scope', 'mandate']
const SECTION_LABEL = { survey: '勘察', fan: '发散 · 广度', pick: '发散 · 深挖', scope: '定界', mandate: '交权' }
const pad = (n) => String(n).padStart(2, '0')
const timeOf = (ms) => {
  const d = new Date(ms || Date.now())
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const dateOf = (ms) => {
  const d = new Date(ms || Date.now())
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const dateTimeLabel = (ms) => {
  const d = new Date(ms || Date.now())
  return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} · ${timeOf(ms)}`
}
const shortId = (id) => String(id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'LOCAL'
const clip = (text, n = 40) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim()
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

function pickState(sessionId) {
  const states = listWorkflowStates().filter((s) => s && typeof s === 'object')
  if (sessionId) return states.find((s) => s.id === sessionId)
  return states.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0]
}

function newsOf(state) {
  const items = []
  const push = (at, category, title, point, evidence = '', next = '', detail = []) => {
    if (!at) return
    items.push({ at, time: timeOf(at), category, title, point, lift: '', evidence, next, detail: detail.length ? detail : [point] })
  }
  if (state.confirmedAt) push(state.confirmedAt, '交接', '委托书确认，进入执行', '用户已确认，G1 开始。', '', '继续交付 / 回报')
  for (const d of state.deliveries || []) {
    push(d.at || state.updatedAt, '交付', `交付 ${d.generation}：${d.title}`, d.summary || '已交付一页可读的交付物。', (d.evidence || []).join('；'), d.next || '', d.summary ? [d.summary] : [])
  }
  for (const r of state.reports || []) {
    push(r.at, '快报', r.summary, r.summary, (r.evidence || []).join('；'), '', [])
  }
  for (const s of state.seals || []) {
    push(s.at, '封样', `封样：${s.label}`, s.note || '已冻结为按样验收的基准。', s.artifact, '', [])
  }
  for (const c of state.changes || []) {
    push(c.updatedAt || c.createdAt, '变更', `变更单：${c.title}`, c.change, c.impact, '', [])
  }
  for (const d of state.dispatches || []) {
    push(d.at, '派活', `发给执行模式：${d.title || shortId(d.sessionId)}`, `独立对话 ${shortId(d.sessionId)}`, '', '', [])
  }
  return items.sort((a, b) => b.at - a.at).map(({ at, ...rest }) => rest)
}

function waitsOf(state) {
  const waits = { decide: [], approve: [], blocked: [] }
  if (state.commissioned && !state.confirmed) {
    waits.decide.push({
      title: '确认委托书，开始执行',
      why: '问单已经收口；确认后才允许派发与动手。',
      due: '',
      options: ['对，继续', '要改'],
      note: '',
    })
  }
  for (const c of state.changes || []) {
    if (c.decision === 'pending') {
      waits.decide.push({ title: c.title, why: c.change, due: '', options: ['批准', '拒绝'], note: c.impact })
    } else if (c.decision === 'approved') {
      waits.approve.push({ title: c.title, why: c.change, due: '', options: [], note: c.impact })
    }
  }
  for (const r of state.reports || []) {
    if (r.status === 'blocked') waits.blocked.push({ title: r.summary, why: (r.evidence || []).join('；'), due: '', options: [], note: '' })
  }
  return waits
}

export function applyLiveDashboard(base, sessionId) {
  const data = base
  const state = pickState(sessionId)
  const now = Date.now()
  const meta = data.meta || {}

  if (!state) {
    data.meta = {
      ...meta,
      demo: false,
      code: 'LIVE',
      sessionId: sessionId || undefined,
      project: '许愿模式',
      updated: timeOf(now),
      updatedAt: now,
      updateDate: dateOf(now),
      dataBadge: 'LIVE DATA · 等待第一个愿望',
    }
    data.phase = 'idle'
    data.overall = 0
    data.current = {
      title: '等待第一个愿望',
      generation: '—',
      percent: 0,
      doing: '还没有许愿流程记录。开始一个许愿模式会话，完成问单后这里会出现真实进展。',
      shortDoing: '还没有记录',
      next: '开始一个许愿会话',
      eta: '—',
    }
    data.afk = { since: timeOf(now), completed: 0 }
    data.tasks = GENERATIONS.map((g, i) => ({ no: g, name: `第 ${i + 1} 代`, state: 'todo', percent: 0, note: '', children: [] }))
    data.agents = []
    data.news = []
    data.waits = { decide: [], approve: [], blocked: [] }
    data.deliverables = []
    data.milestones = []
    data.selfCheck = { passed: 0, total: 1, pending: ['还没有自检记录'], hint: '来自 wish-report 的真实记录' }
    return data
  }

  const sections = state.sections || {}
  const doneSections = SECTION_ORDER.filter((s) => sections[s]).length
  const pendingSection = SECTION_ORDER.find((s) => !sections[s])
  const deliveries = state.deliveries || []
  const reports = state.reports || []
  const dispatches = state.dispatches || []
  const seals = state.seals || []
  const doneReports = reports.filter((r) => r.status === 'done')
  const done = state.generation === 'DONE'
  const overall = done ? 100 : (state.confirmed ? Math.min(99, 20 + deliveries.length * 25) : Math.round(doneSections / 5 * 20))
  const activeGen = state.confirmed && !done ? state.generation : (done ? '完成' : (state.commissioned ? 'G0' : '问单'))

  let title, generation, percent, doing, next, eta
  if (done) {
    title = '全部交付完成'; generation = '完成'; percent = 100
    doing = '三代交付均已记录。'; next = '等用户验收 / 结束'; eta = '—'
  } else if (state.confirmed) {
    title = 'AFK · 执行中'; generation = activeGen
    percent = overall
    doing = reports[0]?.summary || deliveries[deliveries.length - 1]?.summary || '执行模式正在处理当前代次。'
    next = `继续 ${state.generation}`; eta = '—'
  } else if (state.commissioned) {
    title = '待你确认'; generation = 'G0'; percent = 20
    doing = '委托书已出，等待你确认。'; next = '你确认后从 G1 开始'; eta = '—'
  } else {
    title = '问单 · ' + (pendingSection ? SECTION_LABEL[pendingSection] : '收口'); generation = '问单'; percent = overall
    doing = pendingSection ? `正在整理「${SECTION_LABEL[pendingSection]}」。` : '五段已齐，准备出委托书。'
    next = pendingSection ? `继续 ${SECTION_LABEL[pendingSection]}` : '出委托书'; eta = '—'
  }

  data.meta = {
    ...meta,
    demo: false,
    code: 'LIVE-' + shortId(state.id),
    sessionId: state.id,
    project: '许愿模式',
    updated: timeOf(state.updatedAt || now),
    updatedAt: state.updatedAt || now,
    updateDate: dateOf(state.updatedAt || now),
    dataBadge: 'LIVE DATA · ' + shortId(state.id),
  }
  data.phase = state.confirmed && !done ? 'afk' : done ? 'done' : 'planning'
  data.overall = overall
  data.current = {
    title, generation, percent, doing,
    shortDoing: clip(doing, 30), next, eta,
  }
  data.afk = { since: timeOf(state.confirmedAt || state.createdAt || now), completed: doneReports.length + deliveries.length + seals.length }

  data.tasks = GENERATIONS.map((g, i) => {
    const delivered = deliveries.find((d) => d.generation === g)
    const rpt = reports.filter((r) => r.generation === g)
    const children = rpt.map((r, j) => ({
      no: `${g}.${j + 1}`, name: clip(r.summary, 24), state: r.status === 'blocked' ? 'todo' : 'done', percent: r.status === 'blocked' ? 0 : 100,
      note: (r.evidence || []).join('；'),
    }))
    if (delivered) return { no: g, name: `第 ${i + 1} 代 · 交付`, state: 'done', percent: 100, note: `${delivered.title} · ${delivered.delivered_at}`, children }
    if (state.confirmed && !done && state.generation === g) return { no: g, name: `第 ${i + 1} 代 · 进行中`, state: 'doing', percent: Math.max(10, overall - 20 - i * 25), note: rpt[0]?.summary || '当前代次', children }
    return { no: g, name: `第 ${i + 1} 代`, state: 'todo', percent: 0, note: '', children }
  })

  data.agents = dispatches.map((d, i) => ({
    name: d.title || shortId(d.sessionId), role: '执行模式 · 独立对话', task: `会话 ${shortId(d.sessionId)}`, percent: 100, state: 'doing',
  }))
  data.news = newsOf(state)
  data.waits = waitsOf(state)
  data.deliverables = deliveries.map((d) => ({
    kind: d.generation, title: d.title,
    meta: `${d.version ? d.version + ' · ' : ''}${d.delivered_at}${d.summary ? ' · ' + clip(d.summary, 35) : ''}`,
    href: d.href || '/wish-dashboard/',
  }))

  const milestones = []
  if (state.commissionedAt) milestones.push({ date: dateTimeLabel(state.commissionedAt), label: '委托书 · 收口', note: `暂定 ${state.commissionArgs?.assumptions?.length ?? 0} 条`, state: 'done' })
  if (state.confirmedAt) milestones.push({ date: dateTimeLabel(state.confirmedAt), label: '确认 · 交权', note: '用户已确认', state: 'done' })
  for (const s of seals) milestones.push({ date: dateTimeLabel(s.at), label: `封样 · ${s.label}`, note: s.artifact, state: 'done' })
  for (const d of deliveries) milestones.push({ date: dateTimeLabel(d.at || state.updatedAt), label: `交付 · ${d.generation}`, note: d.title, state: 'done' })
  data.milestones = milestones.sort((a, b) => a.date.localeCompare(b.date))

  data.selfCheck = {
    passed: doneReports.length + deliveries.length,
    total: Math.max(1, reports.length + deliveries.length),
    pending: reports.filter((r) => r.status === 'blocked').map((r) => r.summary),
    hint: '来自 wish-report / wish-deliver 的真实记录',
  }
  return data
}

export function findDelivery(sessionId, generation) {
  const state = listWorkflowStates().find((s) => s.id === sessionId)
  return state?.deliveries?.find((d) => d.generation === generation)
}
