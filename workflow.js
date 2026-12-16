/**
 * 许愿模式的流程状态与门禁规则。
 *
 * 状态按会话（agent id）保存在 Host 进程内：问单、委托书、确认、代次。
 * 门禁是真正的工具 guard，不是提示词里的一句请求。
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'

export const workflows = new Map()

const STATE_FILE = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'wish-workflow-state.json')
let loaded = false

function loadWorkflows() {
  if (loaded) return
  loaded = true
  try {
    const raw = JSON.parse(readFileSync(STATE_FILE, 'utf8'))
    const states = raw && typeof raw === 'object' && raw.states && typeof raw.states === 'object' ? raw.states : raw
    if (states && typeof states === 'object') {
      for (const [id, state] of Object.entries(states)) {
        if (state && typeof state === 'object') workflows.set(id, state)
      }
    }
  } catch (_) {
    // 第一次运行没有状态文件是正常情况。
  }
}

export function saveWorkflows() {
  try {
    mkdirSync(dirname(STATE_FILE), { recursive: true })
    writeFileSync(STATE_FILE, JSON.stringify({ version: 1, states: Object.fromEntries(workflows) }, null, 2), 'utf8')
  } catch (_) {}
}

export function touchState(state) {
  state.updatedAt = Date.now()
  if (!state.createdAt) state.createdAt = state.updatedAt
  saveWorkflows()
}

export function listWorkflowStates() {
  loadWorkflows()
  return [...workflows.values()]
}

export const GENERATIONS = ['G1', 'G2', 'G3']

/** 需要先走完问单并得到用户确认的执行类工具。 */
export const GATED_TOOLS = new Set([
  'subagent',
  'subagent_claude_code',
  'wish-dispatch',
  'session_create',
  'session_call',
  'wish-session-send',
  'taskboard_create',
  'schedule_create',
])

/** 许愿模式本身只读；就算上游误把这些工具放进工具面，也不允许调用。 */
export const READONLY_TOOLS = new Set([
  'write',
  'edit',
  'apply_patch',
  'bash',
  'shell',
  'pwsh',
  'powershell',
  'terminal',
])

export function stateOf(value) {
  loadWorkflows()
  const id = typeof value === 'string' ? value : value?.agent?.id ?? value?.id ?? 'standalone'
  let state = workflows.get(id)
  if (!state) {
    state = {
      id,
      sections: {},
      commissioned: false,
      confirmed: false,
      confirmedAt: null,
      commissionedAt: null,
      generation: 'G1',
      deliveries: [],
      seals: [],
      reports: [],
      changes: [],
      dispatches: [],
      commissionVersion: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    workflows.set(id, state)
  }
  return state
}

export function resetState(value) {
  loadWorkflows()
  const id = typeof value === 'string' ? value : value?.agent?.id ?? value?.id ?? 'standalone'
  workflows.delete(id)
}

/**
 * 返回拒绝原因字符串；undefined 表示放行。
 * 这是 `ctx.tools.guard` 的回调主体，也可直接做单元测试。
 */
export function checkWorkflowGate(exec) {
  const name = exec?.name
  if (!name) return undefined

  if (READONLY_TOOLS.has(name)) {
    return '许愿模式是只读的：不写文件、不改配置。需要实现时，先出委托书并得到用户确认，再交给执行模式或子代理。'
  }
  if (!GATED_TOOLS.has(name)) return undefined

  const state = stateOf(exec.agent)
  if (!state.commissioned) {
    return '还不能派发：请先完成五段问单，调用 wish-commission 出委托书。'
  }
  if (!state.confirmed) {
    return '还不能派发：委托书已出，但要等用户明确确认；确认后先调用 wish-submit。'
  }
  return undefined
}

export function markCommissioned(state, args) {
  const already = state.commissioned === true
  state.commissioned = true
  state.confirmed = false
  state.confirmedAt = null
  state.commissionedAt = Date.now()
  state.commissionArgs = args
  state.commissionVersion = (state.commissionVersion ?? 1) + (already ? 1 : 0)
}

export function markConfirmed(state) {
  state.confirmed = true
  state.confirmedAt = Date.now()
  if (!state.generation || state.generation === 'DONE') state.generation = 'G1'
}

export function nextGeneration(generation) {
  const i = GENERATIONS.indexOf(generation)
  if (i < 0) return null
  return GENERATIONS[i + 1] ?? 'DONE'
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]))
}
