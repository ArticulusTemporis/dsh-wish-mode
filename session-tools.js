/**
 * dsh-call-session 的原生平替（基于 0.3 的 sessionController）：
 *   session_query  → wish-session-list
 *   session_call   → wish-session-send
 *   session_create → wish-dispatch（在 index.js）
 */

import { randomUUID } from 'node:crypto'
import { checkWorkflowGate, stateOf, touchState } from './workflow.js'

const text = (value) => [{ type: 'text', text: value }]

function titleOf(summary) {
  const v = summary?.projections?.values
  if (!v) return ''
  for (const key of ['sessionTitle', 'title']) {
    const t = v[key]
    if (typeof t === 'string') return t
    if (t && typeof t === 'object' && typeof t.title === 'string') return t.title
  }
  return ''
}

export function sessionTools(ctx) {
  const controllerOf = () => (typeof ctx.get === 'function' ? ctx.get('sessionController') : ctx.sessionController)

  const list = {
    name: 'wish-session-list',
    description:
      '查询可见的会话（sessionController.list，不唤醒它们）。默认只看当前工作区、隐藏子代理；可按 running / 关键词筛选。' +
      '返回 sessionId、标题（如有）、cwd、是否在运行、是否空白、更新时间。',
    parameters: {
      query: { type: 'string', description: '按标题或 sessionId 包含的关键词筛选' },
      running_only: { type: 'boolean', description: '只看正在运行的会话' },
      all_workspaces: { type: 'boolean', description: '不按当前工作区过滤' },
      include_subagents: { type: 'boolean', description: '包含子代理 / side 会话，默认不包含' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    async execute(args, exec) {
      const controller = controllerOf()
      if (!controller || typeof controller.list !== 'function') throw new Error('wish-session-list：当前组合没有 sessionController。')
      const signal = exec?.signal ?? new AbortController().signal
      const listed = await controller.list({}, signal)
      let items = Array.isArray(listed?.items) ? [...listed.items] : []
      if (!args?.include_subagents) items = items.filter((s) => !s.origin)
      if (!args?.all_workspaces) {
        const reg = typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : ctx.workspaceRegistry
        const ws = reg?.list?.().find((w) => Array.isArray(w.sessionIds) && exec?.agent?.id && w.sessionIds.includes(exec.agent.id))
        if (ws) items = items.filter((s) => s.cwd === ws.path || ws.sessionIds.includes(s.sessionId))
      }
      const q = String(args?.query ?? '').trim().toLowerCase()
      if (q) items = items.filter((s) => String(s.sessionId).toLowerCase().includes(q) || titleOf(s).toLowerCase().includes(q))
      if (args?.running_only) items = items.filter((s) => s.running)
      items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      const sessions = items.map((s) => ({
        sessionId: s.sessionId,
        title: titleOf(s) || undefined,
        cwd: s.cwd,
        running: s.running,
        blank: s.blank,
        updatedAt: s.updatedAt,
        origin: s.origin,
      }))
      const lines = sessions.length
        ? sessions.map((s) => `- ${s.running ? '▶' : '·'} ${s.sessionId}${s.title ? '｜' + s.title : ''}${s.blank ? '（空白）' : ''}${s.running ? '（运行中）' : ''}${s.cwd ? '｜' + s.cwd : ''}`).join('\n')
        : '当前没有符合条件的会话。'
      return { count: sessions.length, sessions, rendered: lines }
    },
  }

  const send = {
    name: 'wish-session-send',
    description:
      '给已有的单独会话发送一条消息（sessionController.prompt）。' +
      'mode=queue 将消息排入待处理队列；mode=steer 在当前轮立即引导。用于和独立执行会话继续对话；新开单独对话用 wish-dispatch。',
    parameters: {
      session_id: { type: 'string', required: true, description: '目标会话 sessionId' },
      message: { type: 'string', required: true, description: '发送给该会话的消息（完整、自包含）' },
      mode: { type: 'string', enum: ['queue', 'steer'], description: '默认 queue' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    async execute(args, exec) {
      const denial = checkWorkflowGate({ ...exec, name: 'wish-session-send' })
      if (denial) throw new Error(denial)
      const controller = controllerOf()
      if (!controller || typeof controller.prompt !== 'function') throw new Error('wish-session-send：当前组合没有 sessionController。')
      const sessionId = String(args?.session_id ?? '').trim()
      const message = String(args?.message ?? '').trim()
      if (!sessionId) throw new Error('wish-session-send 需要 session_id。')
      if (!message) throw new Error('wish-session-send 需要 message。')
      const mode = args?.mode === 'steer' ? 'steer' : 'queue'
      const signal = exec?.signal ?? new AbortController().signal
      await controller.prompt({
        requestId: 'wish-session-send-' + randomUUID(),
        sessionId,
        mode,
        content: [{ type: 'text', text: message }],
      }, signal)
      const state = stateOf(exec)
      state.sessionMessages = state.sessionMessages ?? []
      state.sessionMessages.push({ sessionId, mode, at: Date.now() })
      touchState(state)
      return { sent: true, sessionId, mode, rendered: `已发送到会话 ${sessionId}（${mode === 'steer' ? '立即引导当前轮' : '排入待处理队列'}）。` }
    },
  }

  return [list, send]
}
