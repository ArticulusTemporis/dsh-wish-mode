/**
 * 许愿模式的执行门禁：挂在 strategist 预设作用域内，只影响许愿会话。
 * 真正的拦截在 ctx.tools.guard（tool-pipeline 里），不是提示词请求。
 */

import { checkWorkflowGate } from './workflow.js'

export const name = 'wish-guard'

export const inject = ['tools']

export function apply(ctx) {
  const check = (exec) => checkWorkflowGate(exec)
  if (typeof ctx.effect === 'function') ctx.effect(() => ctx.tools.guard(check))
  else ctx.tools.guard(check)
}
