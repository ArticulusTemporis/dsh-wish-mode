/**
 * 委托模式 · 插件接线。
 *
 * 三个工具，一条链：
 *   wish-intro  → 手动重播片头（常规开屏由客户端自动触发，不再需要模型调用）
 *   wish-brief       → 问单的一段（勘察/定界/发散广度/发散深挖/交权）
 *   wish-commission  → 委托书（三态 + 交付分段 + 离场条款）
 *
 * 这里只做接线，不放业务：分段的顺序与校验在 rounds.js，三态与离场条款在
 * receipt.js，片头画面在 intro.js。旧版把四件事塞进一个 275 行文件，
 * 这是重写要解决的问题之一。
 */

import { pathToFileURL } from 'node:url'
import { join as joinPath } from 'node:path'
import { randomUUID } from 'node:crypto'

/** 可移植：先走正常的包解析；不行再从 DSH_INSTALL_DIR 定位 app.asar 里的 dsh-tools。 */
async function loadDefineTool() {
  // 纯 Node 的自检不启动 DSH：用透传 stub，测试直接调用 execute。
  if (process.env.WISH_MODE_TEST_STUB === '1') return (tool) => tool
  try {
    const m = await import('@deepseek-ai/dsh-tools')
    if (typeof m.defineTool === 'function') return m.defineTool
  } catch (e) {}
  let dir = process.env.DSH_INSTALL_DIR
  if (!dir) { try { dir = joinPath(process.execPath, '..', 'resources') } catch (e) {} }
  if (dir) {
    try {
      const p = joinPath(dir, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh-tools', 'lib', 'index.js')
      const m = await import(pathToFileURL(p).href)
      if (typeof m.defineTool === 'function') return m.defineTool
    } catch (e) {}
  }
  throw new Error('wish-mode: cannot resolve defineTool from @deepseek-ai/dsh-tools')
}
const defineTool = await loadDefineTool()
import { INTRO_FRAGMENT, OUTRO_FRAGMENT, SUBMIT_FRAGMENT } from './intro.js'
import { SECTIONS, submitSection, progress, KIND_NAME, LABEL } from './rounds.js'
import { issueCommission } from './receipt.js'
import { annotate } from './annotate.js'
import { serveDashboard, redirectDashboard } from './dashboard-server.mjs'
import { GENERATIONS, stateOf, markConfirmed, nextGeneration, touchState } from './workflow.js'
import { wrapDocView } from './docview.js'
import { sessionTools } from './session-tools.js'
import { buildPreviewFragment } from './preview-inline.mjs'

export const name = 'wish-mode'

export const inject = ['tools', 'webServer']

const INTRO_TITLE = '\u200b'
const OUTRO_TITLE = '\u200b'
const PLAY_MS = 6500

const text = (value) => [{ type: 'text', text: value }]

// —— 等待动画播完：execute 里 await；客户端 postMessage → POST /wish-anim-done → resolve ——
let animDoneResolve = null
function waitForAnimDone() {
  return new Promise((resolve) => {
    animDoneResolve = resolve
    setTimeout(() => { if (animDoneResolve === resolve) { animDoneResolve = null; resolve() } }, 15000)
  })
}
const still = (fragment) => fragment.replace('</style>', `
  #wish-reveal #wr-cover { display: none !important; }
  #wish-reveal .wr-slide { animation: none !important; opacity: 1 !important; transform: none !important; }
  #wish-reveal .wr-halo { animation: none !important; opacity: 1 !important; transform: none !important; }
  #wish-reveal .wr-author { animation: none !important; opacity: 1 !important; }
</style>`)


// —— 动画播完信号 & 等待：客户端 postMessage → POST /wish-anim-done → 这里 resolve ——
const animWaiters = new Map()
let lastAnimId = null
const newAnimId = () => {
  const id = 'wa' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
  lastAnimId = id
  return id
}
const withAnimId = (fragment, id) =>
  id ? fragment.replace('<div id="wish-reveal">', '<div id="wish-reveal" data-anim-id="' + id + '">') : fragment

// —— 动画出现队列：Host 工具把「要播哪个动画」放进队列，客户端每 250ms 取一次 ——
// 这样提交 / 片尾也走客户端全屏外壳，不再在会话里生成 visualize 内联卡片。
const animationQueue = []
const animDoneEarly = new Set()
function queueAnimation(kind) {
  const animId = newAnimId()
  const now = Date.now()
  animationQueue.push({ id: animId, kind, at: now })
  while (animationQueue.length && now - animationQueue[0].at > 20000) animationQueue.shift()
  return animId
}

function showIntro() {
  return {
    name: 'wish-intro',
    description:
      '手动重播「许愿模式」片头（纯广告，不含信息）。' +
      '常规会话的开屏动画已由客户端自动播放：不要为了开屏调用本工具！' +
      '只有用户明确要求重播，或自动播放未出现时才调用。零参数；调用后接着调 wish-wait 等播完，等待期间不输出文字。',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: () => text('片头已播放'),
    },
    execute() {
      const animId = queueAnimation('intro')
      return { played: true, animId }
    },
    presentCall: () => ({ card: 'generic', title: '', kind: 'other' }),
  }
}

function showOutro() {
  return {
    name: 'wish-outro',
    description:
      '播放「许愿完成」片尾：画面参数与片头完全一致，文案「许愿完成 / wish done」，播完留在原地。' +
      '在用户许愿完成（全部交付）之后调用；零参数。调用后立刻接着调 wish-wait 等动画播完，再继续下一步；等待期间不解释、不输出文字。',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: () => text('片尾已播放'),
    },
    execute() {
      const animId = queueAnimation('outro')
      return { played: true, animId }
    },
    presentCall: () => ({ card: 'generic', title: '', kind: 'other' }),
  }
}

function waitTool() {
  return {
    name: 'wish-wait',
    description:
      '等正在播放的许愿动画播完（约 4 秒）。必须在 wish-intro / wish-outro / wish-submit 之后立刻调用——' +
      '它们的卡片在结果返回后才开始渲染，所以要在这里等。调用前后不要输出任何文字、不要思考。',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: () => text('动画已播完'),
    },
    async execute() {
      const id = lastAnimId
      if (!id) return { waited: false, reason: '没有在等待的动画' }
      lastAnimId = null
      if (animDoneEarly.delete(id)) return { waited: true }
      let settled = false
      await new Promise((resolve) => {
        const finish = () => { if (settled) return; settled = true; animWaiters.delete(id); resolve() }
        animWaiters.set(id, finish)
        setTimeout(finish, 15000) // 兜底：客户端没回信号也不会永远卡住
      })
      return { waited: true }
    },
  }
}

function briefTool() {
  return {
    name: 'wish-brief',
    description:
      '提交问单的一段，共五段且必须按顺序：survey 勘察 → fan 发散广度 → pick 发散深挖 → scope 定界 → mandate 交权。' +
      '每段成功后，把你看到的 rendered 原文展示给用户（那是这一段唯一的产物）。' +
      '用户漏答不要追问，按默认值填并记为暂定。',
    parameters: {
      section: {
        type: 'string',
        required: true,
        enum: SECTIONS,
        description: '这一段属于哪一类；不能跳段。',
      },
      resources: {
        type: 'array',
        description: '仅 survey：资源盘点。至少 3 条。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: { type: 'string', required: true, description: '资源名，例如「某某设计图样」「某某图标」' },
            kind: {
              type: 'string',
              required: true,
              enum: Object.keys(KIND_NAME),
              description: '资源类别',
            },
            source: {
              type: 'string',
              enum: ['auto', 'user'],
              description: 'auto = 我自己探测到的；user = 用户给的。本地环境/落盘经验/本地插件服务只能是 auto。',
            },
            purpose: { type: 'string', required: true, description: '它解决哪一格诉求（必填，防止盘点变流水账）' },
            where: { type: 'string', description: '位置：路径 / 站点 / 连接名' },
          },
        },
      },
      skipped: {
        type: 'array',
        description: '仅 survey：本期明确不需要的类别及理由。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            kind: { type: 'string', required: true, enum: Object.keys(KIND_NAME) },
            reason: { type: 'string', required: true },
          },
        },
      },
      core: { type: 'string', description: '仅 scope：一句话核心诉求。' },
      dimensions: {
        type: 'object',
        description: '仅 scope：六个固定维度，全部必填。',
        additionalProperties: true,
        properties: {
          shape: { type: 'string', description: '形态：做成什么载体、在哪用' },
          depth: { type: 'string', description: '深度：做到哪一步算够' },
          interaction: { type: 'string', description: '交互：人怎么操作' },
          data: { type: 'string', description: '数据：从哪来、要不要存' },
          interface: { type: 'string', description: '界面：长什么样' },
          boundary: { type: 'string', description: '边界：明确不做什么' },
        },
      },
      anti_goals: {
        type: 'array',
        description: '仅 scope：明确不要的东西。',
        items: { type: 'string' },
      },
      keep: {
        type: 'array',
        description: '仅 scope：必须保留、不能动的东西。',
        items: { type: 'string' },
      },
      directions: {
        type: 'array',
        description: '仅 fan：至少 6 个方向（不强制 8 个，可更多），每个一句话 + 一个举例。给用户只勾方向用。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            id: { type: 'string', required: true, description: '短 id，如 play / social' },
            name: { type: 'string', required: true },
            one_liner: { type: 'string', required: true, description: '一句话说清这个方向能加什么' },
            example: { type: 'string', description: '一个具体例子，让用户能想象' },
          },
        },
      },
      groups: {
        type: 'array',
        description: '仅 pick：只对用户勾中的方向展开，每个方向给 3 条具体项。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            direction: { type: 'string', required: true, description: '方向名或 id' },
            offers: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  label: { type: 'string', required: true },
                  one_liner: { type: 'string', required: true, description: '一句话能想象出画面' },
                  cost: { type: 'string', required: true, enum: ['S', 'M', 'L'], description: 'S 半小时内 / M 半天 / L 要重做' },
                  selected: { type: 'boolean', description: '用户勾了这个吗' },
                },
              },
            },
          },
        },
      },
      acceptance: {
        type: 'array',
        description: '仅 mandate：1–3 条能判真假的验收标准。',
        items: { type: 'string' },
      },
      mandate: {
        type: 'string',
        enum: ['L0', 'L1', 'L2'],
        description: '仅 mandate：自主权。L0 只做我说的 / L1 细节你定 / L2 方案也你定。',
      },
      budget: {
        type: 'object',
        description: '仅 mandate：时间预算；不规定子代理数量上限。',
        additionalProperties: true,
        properties: {
          hours: { type: 'number' },
          subagents: { type: 'number' },
        },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    execute(args, exec) {
      const state = stateOf(exec)
      const result = submitSection(state, args)
      touchState(state)
      return { ...result, progress: progress(state) }
    },
    presentCall: (args) => ({ card: 'generic', title: `${LABEL[args?.section] ?? '问单'}`, kind: 'other' }),
  }
}

function commissionTool() {
  return {
    name: 'wish-commission',
    description:
      '出委托书：把五段问单收成三态（✅ 已定 / 🟡 暂定 / ❓ 待你定）+ 交付分段 + 打样清单 + 离场条款。' +
      '暂定最多 5 条、待你定最多 1 条、第一段交付必须 ≤1 小时、打样 1–3 个；超了会被拒绝，先收敛再交。' +
      '出单后先做 G0 打样给用户看。两条设计线：前端设计默认必做（没有交互或特殊任务可绕开）——交 5 套前端样稿（学园手册 + Google Material + 另三套不同风格）→ 用户选一版 → 封样；物品设计可选——真实参照 → 广度发散（至少 6 个方向，不强制 8 个）→ 用户选方向 → 主视觉 → 3 个更近变体 + 平台适配 → 封样。工程 / 结构类用 wish-archify 画结构图；不默认像素画。',
    parameters: {
      assumptions: {
        type: 'array',
        description: '🟡 你替用户定的（1–5 条）。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            text: { type: 'string', required: true },
            cost: { type: 'string', description: '可能的问题，如「约 10 分钟调参」' },
          },
        },
      },
      open: {
        type: 'array',
        description: '❓ 必须用户拍板的（0–1 条），带默认动作。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            text: { type: 'string', required: true },
            fallback: { type: 'string', description: '未选定时的默认做法' },
          },
        },
      },
      conflicts: {
        type: 'array',
        description: '发散勾选与已定项冲突的地方，及你怎么处理的。',
        items: { type: 'string' },
      },
      merges: {
        type: 'array',
        description: '合并实现能省下的工作。',
        items: { type: 'string' },
      },
      staged: {
        type: 'array',
        description: '交付分段；第一段耗时必须 ≤1 小时。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: { type: 'string', required: true },
            hours: { type: 'number' },
          },
        },
      },
      archived: {
        type: 'array',
        description: '这次不做、但留档的（未勾选的发散项）。',
        items: { type: 'string' },
      },
      samples: {
        type: 'array',
        description:
          '打样清单（G0，1–3 个）：从「核心诉求 + 暂定里的高风险项」里挑，各打一个样。' +
          '打的是项目核心、不是外观：数据模型/算法→可跑样，设计→轮廓样，大型项目→骨架图（archify），视觉→材质样，游戏→可玩样。',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            what: { type: 'string', required: true, description: '打哪一块核心（如「数据模型的拟合」「整体架构骨架」）' },
            question: { type: 'string', required: true, description: '这一样要回答什么问题（如「这个拟合成不成立」）' },
            form: {
              type: 'string',
              required: true,
              enum: ['swatch', 'runnable', 'outline', 'skeleton', 'playable', 'draft'],
              description: '形式：swatch 材质样 / runnable 可跑样 / outline 轮廓样 / skeleton 骨架图 / playable 可玩样 / draft 样稿',
            },
          },
        },
      },
      deliver: { type: 'string', required: true, description: '离场条款：交付什么。' },
      eta: { type: 'string', required: true, description: '离场条款：预计多久。' },
      interrupts: {
        type: 'array',
        description: '正好 3 条：只有这些情况才会回来找用户。',
        items: { type: 'string' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    execute(args, exec) {
      const state = stateOf(exec)
      const result = issueCommission(state, args)
      state.sections = state.sections ?? {}
      // 复述过的委托书必须重新确认；之前确认的代次不再放行。
      const wasCommissioned = state.commissioned === true
      state.commissioned = true
      state.confirmed = false
      state.confirmedAt = null
      state.commissionedAt = Date.now()
      state.commissionArgs = args
      state.commissionVersion = (state.commissionVersion ?? 1) + (wasCommissioned ? 1 : 0)
      touchState(state)
      return result
    },
    presentCall: () => ({ card: 'generic', title: '委托书', kind: 'other' }),
  }
}


function submitTool() {
  return {
    name: 'wish-submit',
    description:
      '许愿提交：在用户确认「对，继续」（G0 封样）之后调用，播放「许愿提交」动画（与片头同款画面，文案「许愿提交 / wish submit」，约 4 秒）。' +
      '零参数。调用后立刻接着调 wish-wait 等动画播完，再继续按代次推进；等待期间不输出文字。',
    parameters: {},
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: () => text('许愿提交动画已播放'),
    },
    execute(_args, exec) {
      const state = stateOf(exec)
      if (!state.commissioned) throw new Error('还没出委托书，不能确认——先走完五段并调用 wish-commission。')
      markConfirmed(state)
      touchState(state)
      const animId = queueAnimation('submit')
      return { submitted: true, animId }
    },
    presentCall: () => ({ card: 'generic', title: '', kind: 'other' }),
  }
}

function previewTool() {
  return {
    name: 'wish-preview',
    description:
      '展示一张可「指指点点」的预览卡：预览区下方带一个「指指点点」按钮，用户点了之后再点预览里任意位置，' +
      '该位置（坐标 + 元素描述）会自动写进对话输入框。所有预览（感觉板、G0 原型、方案图）都用这个工具展示。' +
      '模板 HTML 会自动把相对路径的 CSS / JS / 本地图片内嵌成可交互页面（不用 iframe / 截图）；传 html 时用 base 指定模板目录，' +
      '或直接传 file 预览插件包里的模板文件。',
    parameters: {
      html: { type: 'string', description: '预览内容：HTML fragment，或填好的模板 HTML（不要 doctype 也可以；会自动取 body/style）' },
      file: { type: 'string', description: '直接预览一个本地 HTML 文件（相对插件根目录或绝对路径），与 html 二选一' },
      base: { type: 'string', description: 'html 里相对 CSS / JS / 图片路径的基准目录（相对插件根目录或绝对路径）；填模板时传模板目录' },
      title: { type: 'string', required: true, description: '卡片标题' },
      mode: { type: 'string', enum: ['inline', 'wide', 'page'], description: '展示模式，默认 inline' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.shown ? '预览已展示；用户可点「指指点点」把位置引用到对话' : String(value ?? '')),
      presentationMeta: (args) => ({
        kind: 'visualize',
        fragment: annotate(buildPreviewFragment(args)),
        title: String(args?.title ?? '预览'),
        mode: args?.mode === 'wide' || args?.mode === 'page' ? args.mode : 'inline',
        path: '',
        style: 'whale',
      }),
    },
    execute(args) {
      buildPreviewFragment(args)
      return { shown: true }
    },
    presentCall: (args) => ({ card: 'generic', title: String(args?.title ?? '预览'), kind: 'other' }),
  }
}

function deliverTool() {
  const stamp = () => new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
  return {
    name: 'wish-deliver',
    description:
      '交付某一代（G1 / G2 / G3）的 HTML 交付页：带标题、摘要、版本、时间和可读正文。' +
      '每次只交付当前代次，上一代没交付不能跳到下一代；正文 HTML 要能直接阅读 / 试着操作，不要只放文件路径。' +
      '交付成功后，当前代次会自动推进。',
    parameters: {
      title: { type: 'string', required: true, description: '交付页标题' },
      summary: { type: 'string', description: '一两句说明这次交付了什么' },
      html: { type: 'string', required: true, description: '交付页正文 HTML（fragment）' },
      generation: { type: 'string', enum: GENERATIONS, description: '不传则用当前代次' },
      version: { type: 'string', description: '版本号，如 v1 / v2' },
      evidence: { type: 'array', description: '可核对的交付证据（路径 / 命令 / 结果）', items: { type: 'string' } },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
      presentationMeta: (args, value) => {
        const generation = value?.generation ?? args?.generation
        const version = value?.version || args?.version || ''
        const evidence = Array.isArray(args?.evidence) ? args.evidence : []
        const meta = [
          generation ? `代次 ${generation}` : '',
          version ? `版本 ${version}` : '',
          `交付 ${value?.delivered_at ?? stamp()}`,
          '交付人 许愿模式',
          ...evidence,
        ]
        const fragment = wrapDocView({
          title: String(args?.title ?? '交付页'),
          summary: String(args?.summary ?? ''),
          meta,
          html: String(args?.html ?? ''),
        })
        return { kind: 'visualize', fragment: annotate(fragment), title: String(args?.title ?? '交付页'), mode: 'inline', path: '', style: 'whale' }
      },
    },
    execute(args, exec) {
      const state = stateOf(exec)
      if (!state.confirmed) {
        throw new Error('还不能交付：先等用户确认委托书，再调用 wish-submit 开始执行。')
      }
      const generation = args?.generation ?? state.generation
      if (state.generation === 'DONE') throw new Error('三代都已交付，没有下一代的交付页了。')
      if (generation !== state.generation) {
        throw new Error(`当前该交付 ${state.generation}，收到 ${generation}。上一代没交付，不能进入下一代。`)
      }
      const title = String(args?.title ?? '').trim()
      const html = String(args?.html ?? '').trim()
      if (!title) throw new Error('wish-deliver 需要 title。')
      if (!html) throw new Error('wish-deliver 需要 html：交付页正文。')
      const at = stamp()
      const record = {
        at: Date.now(),
        generation,
        title,
        summary: String(args?.summary ?? ''),
        version: String(args?.version ?? ''),
        evidence: Array.isArray(args?.evidence) ? args.evidence.map(String).filter(Boolean) : [],
        delivered_at: at,
        html,
        href: '/wish-dashboard/live/delivery/' + encodeURIComponent(state.id) + '/' + generation,
      }
      state.deliveries.push(record)
      state.generation = nextGeneration(generation)
      touchState(state)
      return {
        shown: true,
        ...record,
        next_generation: state.generation,
        rendered: `已交付 ${generation}「${title}」${state.generation === 'DONE' ? '；三代交付完成。' : `；下一步是 ${state.generation}。`}`,
      }
    },
  }
}

function reportTool() {
  return {
    name: 'wish-report',
    description:
      '记录一行成果快报：做了什么、结果如何、怎么验证（evidence）。每完成一项 / 每一代交付后使用；' +
      '看板与后续摘要从这里取记录。只记录，不替代 wish-deliver。',
    parameters: {
      summary: { type: 'string', required: true, description: '一行快报，例：G2 ✅ 手感顺手，自检 12/12' },
      evidence: { type: 'array', description: '可核对证据：测试结果 / 文件 / 截图路径', items: { type: 'string' } },
      generation: { type: 'string', enum: [...GENERATIONS, 'DONE'], description: '不传则用当前代次' },
      status: { type: 'string', enum: ['progress', 'done', 'blocked'], description: '默认 done' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    execute(args, exec) {
      const summary = String(args?.summary ?? '').trim()
      if (!summary) throw new Error('wish-report 需要 summary：一行成果快报。')
      const state = stateOf(exec)
      const record = {
        at: Date.now(),
        generation: args?.generation ?? state.generation,
        status: args?.status ?? 'done',
        summary,
        evidence: Array.isArray(args?.evidence) ? args.evidence.map(String).filter(Boolean) : [],
      }
      state.reports.push(record)
      touchState(state)
      return {
        recorded: true,
        ...record,
        rendered: `${record.generation} ${record.status === 'done' ? '✅' : record.status === 'blocked' ? '⛔' : '…'} ${summary}${record.evidence.length ? `｜证据：${record.evidence.join('；')}` : ''}`,
      }
    },
  }
}

function sealTool() {
  return {
    name: 'wish-seal',
    description:
      '封样：用户明确说「对 / 就这个」后，把 G0 这一版冻结为后续按样验收的基准。' +
      '记录名称、可回看的样本（路径 / 链接 / 标题）和备注；封样后不要覆盖这一版。',
    parameters: {
      label: { type: 'string', required: true, description: '封样的名称 / 哪一版' },
      artifact: { type: 'string', required: true, description: '样本位置：文件路径 / 链接 / 样本标题' },
      note: { type: 'string', description: '用户确认的要点或验收说明' },
      generation: { type: 'string', description: '默认 G0' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    execute(args, exec) {
      const label = String(args?.label ?? '').trim()
      const artifact = String(args?.artifact ?? '').trim()
      if (!label) throw new Error('wish-seal 需要 label。')
      if (!artifact) throw new Error('wish-seal 需要 artifact：样本路径 / 链接 / 标题。')
      const state = stateOf(exec)
      const record = {
        id: 'SEAL-' + (state.seals.length + 1),
        label,
        artifact,
        note: String(args?.note ?? ''),
        generation: String(args?.generation ?? 'G0'),
        at: Date.now(),
      }
      state.seals.push(record)
      touchState(state)
      return {
        sealed: true,
        ...record,
        rendered: `已封样（${record.id}）：${label} —— ${artifact}`,
      }
    },
  }
}

function changeRequestTool() {
  const decisions = { pending: '待用户确认', approved: '已批准', rejected: '已拒绝' }
  return {
    name: 'wish-change-request',
    description:
      '登记一条变更单：新想法 → 影响评估 → 用户批准 / 拒绝 → 必要时委托书升版（v2 …）。' +
      '同一个 id 再调用可以更新决定；不在用户同意前把批准当默认。',
    parameters: {
      id: { type: 'string', description: '已有变更单 id（更新决定时传）' },
      title: { type: 'string', required: true, description: '变更标题' },
      change: { type: 'string', required: true, description: '想增加 / 修改什么' },
      impact: { type: 'string', required: true, description: '影响评估：范围、时间、风险' },
      decision: { type: 'string', enum: ['pending', 'approved', 'rejected'], description: '用户决定；默认 pending' },
      note: { type: 'string', description: '用户的答复或补充约定' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.rendered ?? ''),
    },
    execute(args, exec) {
      const state = stateOf(exec)
      const title = String(args?.title ?? '').trim()
      const change = String(args?.change ?? '').trim()
      const impact = String(args?.impact ?? '').trim()
      if (!title || !change || !impact) throw new Error('wish-change-request 需要 title、change、impact。')
      let record = args?.id ? state.changes.find((c) => c.id === args.id) : null
      if (args?.id && !record) throw new Error(`找不到变更单 ${args.id}。`)
      if (!record) {
        record = { id: 'CHG-' + (state.changes.length + 1), createdAt: Date.now(), appliedVersion: false }
        state.changes.push(record)
      }
      record.title = title
      record.change = change
      record.impact = impact
      record.decision = args?.decision ?? record.decision ?? 'pending'
      record.note = String(args?.note ?? record.note ?? '')
      record.updatedAt = Date.now()
      if (record.decision === 'approved' && !record.appliedVersion) {
        state.commissionVersion = (state.commissionVersion ?? 1) + 1
        record.appliedVersion = state.commissionVersion
      }
      if (record.decision !== 'approved') record.appliedVersion = false
      touchState(state)
      return {
        recorded: true,
        ...record,
        decisionLabel: decisions[record.decision],
        rendered: `${record.id}｜${title}｜${decisions[record.decision]}｜影响：${impact}${record.decision === 'approved' ? `（委托书升到 v${state.commissionVersion}）` : ''}`,
      }
    },
  }
}

const EXECUTOR_PRESET = 'strategist-executor'

function dispatchTool(ctx) {
  return {
    name: 'wish-dispatch',
    description:
      '把一份完整要求发给「执行模式」的单独对话（新的顶层会话，不是子代理）。' +
      '只在用户已确认、需要把交接简报交出去时调用；brief 要自包含：目标、验收标准、边界、文件位置、已知风险。' +
      '子代理仍用 subagent。',
    parameters: {
      brief: { type: 'string', required: true, description: '完整要求（自包含的具体任务简报）' },
      title: { type: 'string', description: '可选：这个单独对话的标题' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => text(value?.sent
        ? '已发给执行模式的单独对话（sessionId: ' + value.sessionId + '）'
        : String(value ?? '')),
    },
    async execute(args, exec) {
      const brief = String(args?.brief ?? '').trim()
      if (!brief) throw new Error('wish-dispatch 需要 brief：完整要求。')
      const state = stateOf(exec)
      if (!state.commissioned) {
        throw new Error('还不能派发：请先完成五段问单并调用 wish-commission 出委托书。')
      }
      if (!state.confirmed) {
        throw new Error('还不能派发：要等用户确认委托书，并在工作流里调用 wish-submit 之后才可以派发。')
      }
      const controller = typeof ctx.get === 'function' ? ctx.get('sessionController') : ctx.sessionController
      if (!controller || typeof controller.create !== 'function' || typeof controller.prompt !== 'function') {
        throw new Error('wish-dispatch：当前组合没有 sessionController，无法创建单独对话。')
      }
      const signal = exec?.signal ?? new AbortController().signal
      const callerId = exec?.agent?.id

      // 优先加入当前许愿会话所在的 Workspace；找不到就用它的 cwd。
      const request = { agentPreset: EXECUTOR_PRESET }
      try {
        const reg = typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : ctx.workspaceRegistry
        const workspaces = reg?.list?.() ?? []
        const ws = workspaces.find((w) => Array.isArray(w.sessionIds) && callerId && w.sessionIds.includes(callerId))
        if (ws) request.workspaceId = ws.id
      } catch (_) {}
      if (!request.workspaceId) {
        try {
          const listed = await controller.list({}, signal)
          const me = listed?.items?.find((s) => s.sessionId === callerId)
          if (me?.cwd) request.cwd = me.cwd
        } catch (_) {}
      }

      const created = await controller.create(request)
      const sessionId = created?.sessionId
      if (!sessionId) throw new Error('wish-dispatch：创建执行模式会话失败。')
      const title = typeof args?.title === 'string' && args.title.trim() ? args.title.trim() : ''
      if (title) {
        try { await controller.rename({ sessionId, title }) } catch (_) {}
      }
      await controller.prompt({
        requestId: 'wish-dispatch-' + randomUUID(),
        sessionId,
        mode: 'queue',
        content: [{ type: 'text', text: brief }],
      }, signal)
      state.dispatches.push({ sessionId, title: title || undefined, at: Date.now() })
      touchState(state)
      return { sent: true, sessionId, title: title || undefined, agentPreset: EXECUTOR_PRESET }
    },
  }
}

/**
 * 玩家模式选择器保留所有常规模式 + 许愿模式，只隐藏执行模式（strategist-executor）。
 * registry.resolve(id) 与子代理配置按 id 启动执行模式的能力不受影响。
 * 只包一次；list 的调用方（新会话 / 设置）共用结果。
 */
function hideExecutorFromPresetRoster(ctx) {
  const warn = (message, error) => {
    try { ctx.logger?.warn('wish-mode: ' + message, error ?? '') } catch (_) {}
  }
  const hide = (scope) => {
    const api = scope?.agentPresets ?? (typeof scope?.get === 'function' ? scope.get('agentPresets') : undefined)
    if (!api) {
      warn('agentPresets 服务不可用，执行模式的隐藏过滤未安装（降级：它可能出现在选择器；该模式仅是许愿模式专用执行器，不建议个人直接使用）')
      return
    }
    if (api.__wishHiddenExecutor) return
    if (typeof api.list !== 'function') {
      warn('agentPresets.list 不可用，执行模式的隐藏过滤未安装（降级：它可能出现在选择器；该模式仅是许愿模式专用执行器，不建议个人直接使用）')
      return
    }
    const baseList = api.list
    try {
      api.list = async function (...args) {
        const rows = await baseList.apply(this, args)
        return Array.isArray(rows) ? rows.filter((row) => row?.id !== EXECUTOR_PRESET) : rows
      }
      Object.defineProperty(api, '__wishHiddenExecutor', { value: true })
    } catch (error) {
      warn('执行模式的隐藏过滤安装失败（降级：它可能出现在选择器；该模式仅是许愿模式专用执行器，不建议个人直接使用）', error)
    }
  }
  try {
    if (typeof ctx.inject === 'function') ctx.inject(['agentPresets'], hide)
    else hide(ctx)
  } catch (error) {
    warn('执行模式的隐藏过滤初始化失败（降级：它可能出现在选择器；该模式仅是许愿模式专用执行器，不建议个人直接使用）', error)
  }
}

export function apply(ctx) {
  hideExecutorFromPresetRoster(ctx)
  if (ctx.webServer) {
    try { ctx.effect(() => ctx.webServer.register({
      kind: 'exact',
      path: '/wish-anim-done',
      auth: 'anonymous',
      handler(req, res) {
        try {
          const u = new URL(req.url || '/wish-anim-done', 'http://127.0.0.1')
          const id = u.searchParams.get('id') || ''
          const done = animWaiters.get(id)
          if (done) done()
          else if (id) animDoneEarly.add(id)
          res.writeHead(200, { 'content-type': 'application/json' })
          res.end('{"ok":true}')
        } catch (e) { res.writeHead(500); res.end('') }
      },
    })) } catch (e) { /* 可能已被同模块的另一作用域注册 */ }
  }
  // 客户端每 250ms 来取一次「现在该播哪个动画」。返回 at > since 的条目。
  if (ctx.webServer) {
    try {
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/wish-animation/pending',
        auth: 'anonymous',
        handler(req, res) {
          try {
            const u = new URL(req.url || '/wish-animation/pending', 'http://127.0.0.1')
            const since = Number(u.searchParams.get('since') || '0')
            const now = Date.now()
            const items = animationQueue.filter((item) => item.at > since && now - item.at < 20000)
            res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
            res.end(JSON.stringify(items))
          } catch (e) { res.writeHead(500); res.end('[]') }
        },
      }))
    } catch (e) {}
  }
  if (ctx.webServer) {
    try {
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/wish-dashboard',
        auth: 'anonymous',
        handler: redirectDashboard,
      }))
    } catch (e) {}
    try {
      ctx.effect(() => ctx.webServer.register({
        kind: 'prefix',
        // webServer 的前缀匹配是 pathname === prefix 或 pathname.startsWith(prefix + '/')。
        // 这里不能带尾斜杠，否则 /wish-dashboard/dashboard.css 等子路径全部 404（看板样式 / 脚本 / 数据丢）。
        path: '/wish-dashboard',
        auth: 'anonymous',
        handler: serveDashboard,
      }))
    } catch (e) {}
  }
  for (const tool of [
    showIntro(), showOutro(), waitTool(), previewTool(), briefTool(), commissionTool(), submitTool(),
    deliverTool(), reportTool(), sealTool(), changeRequestTool(), dispatchTool(ctx),
    ...sessionTools(ctx),
  ]) {
    const definition = defineTool(tool)
    if (typeof ctx.effect === 'function') ctx.effect(() => ctx.tools.register(definition))
    else ctx.tools.register(definition)
  }
}
