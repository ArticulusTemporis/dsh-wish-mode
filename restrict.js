/**
 * 军师模式工具限制 — 每个挂到本预设的 Agent 创建/绑定时收敛工具面。
 *
 * 机制同 dsh-harness-restrict：不能在预设挂载时调用 tools.restrict()，
 * 预设激活早于全局工具注册（archify、genui、office-tools 等），allow 名单
 * 会被判「unknown global tools」，整个预设会 broken。改为在 Agent 作用域上
 * restrict（此时全部工具已注册，且早于第一次 prompt 组装），两条路径都覆盖：
 *
 * A. 创建时携带预设：setup 内 presets.mount 绑定后广播 agent/created
 *    （预设子树能收到挂到本预设的 Agent 的事件）；
 * B. 会话建立后客户端 select 应用预设（暂存流程）：recompose 绑定后追加
 *    agent-preset/selected 会话事件（无作用域广播，所有监听器可见）。
 *
 * allow 名单必须覆盖 Agent 继承到的全部工具（根全局 + 预设作用域注册的），
 * 因为 restrict 只豁免 Agent 自己注册的工具。
 *
 * 军师模式 = 只读商讨 + 可视化展示：
 * - 保留预设内挂载的只读研究工具（read/glob/grep/web/ask/todo/skill）；
 * - 保留可视化插件（archify 图表、genui 卡片）——其产物是军师自己生成的
 *   展示文件，不属于"修改用户的文件"；
 * - 其余全局工具（office 写文件、浏览器、桌面控制、知识库写入、任务板、
 *   会话管理等）全部隐藏，保证"完全不帮我改文件、写文件"。
 *
 * v5：军师派出去的执行子代理（spawn，session.header.origin === 'subagent'）
 * 不收敛——它们是军师的手，需要完整读写/shell 工具落地交接简报；军师本体
 * （顶层会话）保持只读。子代理的预设由 subagent 工具的 agentPreset 配置
 * 指到「执行模式」，与本插件无关。
 *
 * v7：KEEP 换成新流程三件：wish-intro / wish-brief / wish-commission。
 *
 * 开屏动画改由客户端自动播放后，这里不再向模型注入「第一动作」指令；
 * 模型的第一个动作直接进入问单流程。
 */

const PRESET_ID = 'strategist'

const KEEP = [
  // 预设内挂载（继承自预设作用域，对 Agent 而言是 inherited，同样受限）
  // 军师不配 read/grep/web_fetch/read_image——规划阶段读代码/研究结构/自测 bug
  // 这些开发回合行为直接从工具面上杜绝，快搜用 web_search、工作区用 glob 就够
  'glob',
  'web_search',
  'ask_user_question',
  'wish-intro',
  'wish-outro',
  'wish-wait',
  'wish-brief',
  'wish-commission',
  'wish-dispatch',
  'wish-deliver',
  'wish-report',
  'wish-seal',
  'wish-change-request',
  'wish-session-list',
  'wish-session-send',
  'document_render',
  'document_convert',
  'document_recalculate',
  'todo_write',
  'skill',
  // 时间线（任务树 + 加权进度）：进度测算来源，喂给 genui 看板
  'timeline_tree',
  'timeline_tasks',
  'timeline_pull',
  'timeline_read',
  'timeline_reply',
  // 根挂载的可视化插件（archify / genui）
  'archify_render',
  'archify_cli',
  'archify_scan',
  'archify_review',
  'render_ui',
  'validate_dsh_ui',
  'visualize',
  // 根挂载的协作插件：Claude 子会话 + 多会话协调（dsh-call-session）
  'subagent_claude_code',
  'subagent',
  'session_call',
  'session_create',
  'session_query',
  'board_post',
  'board_list',
  'board_clear',
  // 根挂载的定时工具：周期巡检进度线、自动解卡（免操作执行）
  'schedule_create',
  'schedule_list',
  'schedule_view',
  'schedule_edit',
]

/** 依赖的 Host 服务：tools（工具注册表与限制）、agents（按会话 id 找 Agent）。 */
export const inject = ['tools', 'agents']

export const name = 'strategist-restrict'

/** 每个 Agent 只收敛一次（重复 restrict 语义等价但会堆积条目）。 */
const restricted = new WeakSet()

function restrictAgent(ctx, agent) {
  if (agent === undefined || restricted.has(agent)) return
  // 派出去的执行子代理不收敛：origin === 'subagent' 的 Agent 是军师的手，
  // 需要完整工具落地交接简报。军师本体（顶层会话）保持只读。
  if (agent.session?.header?.origin === 'subagent') return
  // 开屏动画由客户端自动播放，不再向模型注入「第一动作」提示。
  try {
    agent.ctx.tools.restrict({ allow: KEEP })
    restricted.add(agent)
  } catch (firstError) {
    // 部署可能缺 KEEP 里的某些工具。restrict 的报错会列出当前作用域全部
    // 可点名的工具，取交集重试，保证其余工具仍被收敛。
    try {
      const known = knownToolsFromError(firstError)
      if (known === null) throw firstError
      const allow = KEEP.filter(name => known.has(name))
      if (allow.length === 0) throw firstError
      agent.ctx.tools.restrict({ allow })
      restricted.add(agent)
    } catch (error) {
      ctx.logger?.warn(`strategist-restrict: ${error?.message ?? error}`)
    }
  }
}

/** 从 restrict 的 unknown-tools 报错里解析当前作用域可点名的全部工具。 */
function knownToolsFromError(error) {
  const message = error?.message ?? ''
  const marker = 'known global tools: '
  const index = message.indexOf(marker)
  if (index < 0) return null
  const list = message.slice(index + marker.length).trim()
  if (list === '' || list === '(none)') return new Set()
  return new Set(list.split(',').map(name => name.trim().replaceAll('"', '')).filter(Boolean))
}

export function apply(ctx) {
  // 路径 A：创建时携带预设（含 resume 与预设内委派的子代理）。
  ctx.on('agent/created', ({ agent }) => restrictAgent(ctx, agent))
  // 路径 B：暂存预设流程——客户端在会话建立后 select 应用预设。
  ctx.on('agent-preset/selected', (sessionId, agentPreset) => {
    if (agentPreset !== PRESET_ID) return
    restrictAgent(ctx, ctx.agents?.get(sessionId))
  })
}
