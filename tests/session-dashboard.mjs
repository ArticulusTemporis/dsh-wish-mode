// 会话级看板：同一个服务同时有两个项目状态时，?session=... 只能看到指定会话的数据。
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { workflows, stateOf, listWorkflowStates } from '../workflow.js'
import { applyLiveDashboard } from '../dashboard-live.mjs'
import { serveDashboard } from '../dashboard-server.mjs'

let failed = 0
const check = (label, ok) => { if (ok) console.log(`  ok   ${label}`); else { failed++; console.log(`  FAIL ${label}`) } }

listWorkflowStates() // 先让 workflow.js 完成一次 load；测试只在内存里改状态
workflows.clear()
const a = stateOf('session-a')
a.updatedAt = 100
a.confirmed = true
a.commissioned = true
a.sections = { survey: 1 }
const b = stateOf('session-b')
b.updatedAt = 999
b.confirmed = true
b.commissioned = true
b.sections = { survey: 1, fan: 1, pick: 1, scope: 1, mandate: 1 }
b.generation = 'DONE'

const base = { meta: { subtitle: 'x' }, current: {}, afk: {}, tasks: [], agents: [], news: [], waits: { decide: [], approve: [], blocked: [] }, deliverables: [], milestones: [], selfCheck: { passed: 0, total: 0, pending: [] } }
const da = applyLiveDashboard(structuredClone(base), 'session-a')
const db = applyLiveDashboard(structuredClone(base), 'session-b')
check('apply: picks requested older session (not latest)', da.meta.sessionId === 'session-a' && da.overall < db.overall)
check('apply: picks requested latest session', db.meta.sessionId === 'session-b')
const missing = applyLiveDashboard(structuredClone(base), 'session-missing')
check('apply: missing session is an empty board, not another project', missing.meta.sessionId === 'session-missing' && missing.overall === 0 && missing.news.length === 0 && /等待第一个愿望/.test(missing.current.title))

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const client = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
check('client: dashboard view is gated by strategist preset', client.includes('function WishDashboardViewGate') && client.includes("useProjection('agentPreset') === 'strategist'") && client.includes("name: 'conversation.view', id: 'wish-dashboard'"))
check('client: dashboard gate is mounted in session overlay', client.includes("id: 'wish-mode.dashboard-view-gate', order: 910"))
check('client: gate is defined inside apply so ctx is in scope', /apply\(ctx\) \{[\s\S]{0,2500}function WishDashboardViewGate/.test(client))
check('client: iframe URL carries the current session', client.includes("'/wish-dashboard/?session=' + encodeURIComponent(sessionId || '')"))
check('client: old global sidebar entry removed', !client.includes('sidebar.panellist') && !client.includes("name: 'main', key: 'wish-dashboard'"))
const indexSource = fs.readFileSync(path.join(root, 'index.js'), 'utf8')
check('presets: regular modes stay, only executor hidden', indexSource.includes('row?.id !== EXECUTOR_PRESET') && indexSource.includes('hideExecutorFromPresetRoster(ctx)'))
check('server: prefix route has no trailing slash (subpath CSS/JS must match)', /kind: 'prefix',[\s\S]{0,500}path: '\/wish-dashboard',/.test(indexSource) && !/kind: 'prefix',[\s\S]{0,500}path: '\/wish-dashboard\/',/.test(indexSource))
const cordisPatch = fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8')
check('executor downgrade: mode description is the requested sentence', cordisPatch.includes('description: 供许愿模式调度的执行器，相比于官方模式有着更好的适配性，但是不建议个人使用'))
check('executor downgrade: hide failure logs a warning instead of throwing', indexSource.includes('隐藏过滤安装失败') && indexSource.includes('agentPresets.list 不可用'))

const server = http.createServer((req, res) => serveDashboard(req, res))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
try {
  const html = await (await fetch(`http://127.0.0.1:${port}/wish-dashboard/?session=session-a`)).text()
  check('server: HTML passes session to data script', html.includes('dashboard-data.js?session=session-a'))
  const live = await (await fetch(`http://127.0.0.1:${port}/wish-dashboard/_live.json?session=session-a`)).json()
  check('server: _live.json is scoped to session', live.data.meta.sessionId === 'session-a' && live.sessionId === 'session-a')
  const dataText = await (await fetch(`http://127.0.0.1:${port}/wish-dashboard/dashboard-data.js?session=session-b`)).text()
  const data = new Function('window', dataText + '\n;return window.DASHBOARD;')({})
  check('server: dashboard-data.js is scoped to session', data.meta.sessionId === 'session-b')
} finally {
  await new Promise((resolve) => server.close(resolve))
}

if (failed) process.exit(1)
console.log('session dashboard checks passed')
