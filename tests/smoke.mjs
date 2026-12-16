/**
 * 自检：用一次真实的委托走完五段，确认顺序与上限真的会拦人。
 * 运行：node tests/smoke.mjs
 */

import { join } from 'node:path'

// 自检会写流程状态；隔离到 .tmp，绝不落到用户真实的 DSH_HOME。
process.env.DSH_HOME = join(process.cwd(), '.tmp', 'wish-mode-test-home')
process.env.WISH_MODE_TEST_STUB = '1'
const { apply } = await import('../index.js')
const { resetState } = await import('../workflow.js')
resetState('smoke')

const registered = new Map()
apply({
  tools: {
    register(tool) {
      registered.set(tool.name, tool)
      return () => {}
    },
  },
  effect(fn) {
    return fn()
  },
})

const call = (name, args = {}) => registered.get(name).execute(args, { agent: { id: 'smoke' } })

let failures = 0
const check = (label, fn) => {
  try {
    fn()
    console.log(`  ok   ${label}`)
  } catch (error) {
    failures += 1
    console.log(`  FAIL ${label}\n       ${error.message}`)
  }
}
const expectThrow = (label, fn, needle) => {
  try {
    fn()
    failures += 1
    console.log(`  FAIL ${label}（没有抛错）`)
  } catch (error) {
    const ok = !needle || error.message.includes(needle)
    if (!ok) failures += 1
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}\n       → ${error.message}`)
  }
}

console.log('\n[工具注册]')
console.log('  ', [...registered.keys()].join(', '))

console.log('\n[片头]')
const intro = call('wish-intro')
check('片头返回排队动画 id', () => {
  if (!intro.played || !intro.animId) throw new Error('没有排队动画')
})

console.log('\n[预览 · 指指点点]')
const preview = call('wish-preview', { html: '<div class="demo">样例预览</div>', title: '样例预览' })
check('preview 返回带「指指点点」的 fragment', () => {
  const m = registered.get('wish-preview').output.presentationMeta({ html: '<div class="demo">样例预览</div>', title: '样例预览' }, preview)
  if (m.kind !== 'visualize') throw new Error('kind 不对')
  for (const bit of ['pv-annot', 'pv-edit', '指指点点', 'dshViz.prompt']) {
    if (!m.fragment.includes(bit)) throw new Error('缺 ' + bit)
  }
  if (m.mode !== 'inline') throw new Error('默认 mode 应为 inline')
})
expectThrow('preview 没给 html', () => call('wish-preview', { title: 'x' }), 'html')

console.log('\n[拦截]')
expectThrow('跳过勘察直接发散', () => call('wish-brief', { section: 'fan', directions: [] }), '顺序不对')
expectThrow('把"本地环境"标成用户给的', () =>
  call('wish-brief', {
    section: 'survey',
    resources: [{ name: 'Node', kind: 'environment', source: 'user', purpose: '跑游戏' }],
  }), '不该问用户')
expectThrow('资源不写用途', () =>
  call('wish-brief', {
    section: 'survey',
    resources: [
      { name: 'Node', kind: 'environment', source: 'auto', purpose: '跑游戏' },
      { name: '旧作', kind: 'experience', source: 'auto', purpose: '参考' },
      { name: 'B站', kind: 'credentialed', source: 'user' },
    ],
  }), '解决哪一格')
expectThrow('勘察不交参照物查验', () =>
  call('wish-brief', {
    section: 'survey',
    resources: [
      { name: 'Node', kind: 'environment', source: 'auto', purpose: '跑游戏' },
      { name: '旧作', kind: 'experience', source: 'auto', purpose: '参考' },
      { name: '微软原版', kind: 'open_source', source: 'user', purpose: '对齐判定' },
    ],
  }), '参照物查验')
expectThrow('参照物只写感受不写事实', () =>
  call('wish-brief', {
    section: 'survey',
    resources: [
      { name: 'Node', kind: 'environment', source: 'auto', purpose: '跑游戏' },
      { name: '旧作', kind: 'experience', source: 'auto', purpose: '参考' },
      { name: '微软原版', kind: 'open_source', source: 'user', purpose: '对齐判定' },
    ],
    reference_check: { name: 'edge://surf', facts: ['挺好看的'], evidence: '截图' },
  }), '至少写 3 条事实')

console.log('\n[勘察]')
const survey = call('wish-brief', {
  section: 'survey',
  resources: [
    { name: 'Node + 浏览器自动化', kind: 'environment', source: 'auto', purpose: '跑起来就能测' },
    { name: '之前的 Edge Surf 克隆', kind: 'experience', source: 'auto', purpose: '参考手感', where: 'wisherplugintester3/surf-game' },
    { name: '出图/截图/卡片预览插件', kind: 'plugin_service', source: 'auto', purpose: '出预览与验收证据' },
    { name: '微软原版 Let\'s Surf（开源）', kind: 'open_source', source: 'user', purpose: '对齐玩法与判定', where: 'github.com/jackbuehner/MicrosoftEdge-Surf' },
  ],
  skipped: [{ kind: 'database', reason: '小游戏无账号体系' }],
  reference_check: {
    name: 'edge://surf（本机实地打开看过）',
    facts: [
      '斜俯视，障碍从上往下滚，主角在画面中段',
      '左右移动、自动前进，没有上下移动',
      '3 颗心，撞礁石掉一颗',
      '按住左 2 秒 → 变紫章鱼，顶部提示「此轮计分已关闭」',
    ],
    evidence: 'edge://surf 实机截图（菜单 / 游戏内 / 暂停面板 / 章鱼模式）',
  },
})
console.log(survey.rendered)
console.log('  进度：', survey.progress)

console.log('\n[发散 · 广度]')
expectThrow('发散广度少于 6 个方向',
  () => call('wish-brief', {
    section: 'fan',
    directions: Array.from({ length: 5 }, (_, i) => ({
      id: i === 0 ? 'keep' : i === 1 ? 'skin' : `d${i}`,
      name: `方向${i}`,
      one_liner: '一句话',
      example: '一个例子',
    })),
  }), '至少 6 个')
const fan = call('wish-brief', {
  section: 'fan',
  directions: [
    { id: 'play', name: '玩法机制', one_liner: '给跑分加变数', example: '吃到珍珠三秒无敌' },
    { id: 'feel', name: '操作手感', one_liner: '动起来更爽或更准', example: '跳跃越过礁石' },
    { id: 'keep', name: '原样保持', one_liner: '一格都不改，只把主角换成章鱼', example: '连计分都照旧' },
    { id: 'skin', name: '仅换外观', one_liner: '只换形象与配色，机制不动', example: '章鱼 + 深海底色' },
    { id: 'size', name: '内容规模', one_liner: '多一张地图或一个模式', example: '限时 60 秒挑战' },
    { id: 'look', name: '视觉表现', one_liner: '画面更有变化', example: '天色随距离变' },
    { id: 'social', name: '跟人比', one_liner: '成绩能拿出去', example: '生成成绩分享图' },
    { id: 'stretch', name: '拆限制', one_liner: '放弃某个前提换更大空间', example: '拆掉单文件做排行榜' },
  ],
})
console.log(fan.rendered)

console.log('\n[发散 · 深挖]')
const pick = call('wish-brief', {
  section: 'pick',
  groups: [
    {
      direction: 'play',
      offers: [
        { label: '无敌道具', one_liner: '吃到珍珠 3 秒内撞不死', cost: 'S', selected: true },
        { label: '连击加成', one_liner: '连续捡金币倍率上涨', cost: 'S', selected: false },
        { label: '会动的障碍', one_liner: '礁石横移，不能背套路', cost: 'M', selected: false },
      ],
    },
    {
      direction: 'social',
      offers: [
        { label: '成绩分享图', one_liner: '一键生成本局成绩 PNG', cost: 'M', selected: true },
        { label: '好友挑战码', one_liner: '一串码让朋友跑同一条赛道', cost: 'L', selected: false },
        { label: '排行榜', one_liner: '需要服务端，会破坏单文件', cost: 'L', selected: false },
      ],
    },
  ],
})
console.log(pick.rendered)

console.log('\n[定界]')
const scope = call('wish-brief', {
  section: 'scope',
  core: '一个单文件 HTML 的冲浪跑分游戏，撞到就结束，按距离算分',
  dimensions: {
    shape: '单文件 HTML，双击就玩',
    depth: '核心跑分 + 无敌道具，到此为止',
    interaction: '三车道左右移，键盘方向键',
    data: '最高分存本地，不需要服务端',
    interface: '伪 3D 透视，纯色块',
    boundary: '不做账号、不做联机、不做排行榜',
  },
  anti_goals: ['不做排行榜', '不做手机触控', '不做联机'],
  keep: ['双击即玩', '不依赖网络'],
})
console.log(scope.rendered)

console.log('\n[交权]')
expectThrow('验收写"体验好"', () =>
  call('wish-brief', { section: 'mandate', acceptance: ['体验好'], mandate: 'L1' }), '没法判真假')
const mandate = call('wish-brief', {
  section: 'mandate',
  acceptance: ['能连续冲 3 分钟不崩', '帧率稳定'],
  mandate: 'L1',
  budget: { hours: null, subagents: 1 },
})
console.log(mandate.rendered)

console.log('\n[委托书 · 拦截]')
expectThrow('暂定给 6 条', () =>
  call('wish-commission', {
    assumptions: Array.from({ length: 6 }, (_, i) => ({ text: `暂定${i}`, cost: 'x' })),
    deliver: '一个 html', eta: '40 分钟', interrupts: ['a', 'b', 'c'],
    staged: [{ name: '核心版', hours: 0.5 }],
  }), '超过上限')
expectThrow('待你定给 2 条', () =>
  call('wish-commission', {
    assumptions: [{ text: '用纯色块' }],
    open: [{ text: 'a' }, { text: 'b' }],
    deliver: '一个 html', eta: '40 分钟', interrupts: ['a', 'b', 'c'],
    staged: [{ name: '核心版', hours: 0.5 }],
  }), '最多 1 条')
expectThrow('第一段就 3 小时', () =>
  call('wish-commission', {
    assumptions: [{ text: '用纯色块' }],
    deliver: '一个 html', eta: '3 小时', interrupts: ['a', 'b', 'c'],
    staged: [{ name: '完整版', hours: 3 }],
  }), '太长了')

console.log('\n[委托书]')
expectThrow('不带打样清单就出单', () =>
  call('wish-commission', {
    assumptions: [{ text: 'x' }],
    deliver: 'a', eta: 'b', interrupts: ['1', '2', '3'],
    staged: [{ name: '打样', hours: 0.3 }],
  }), '打样清单')
const receipt = call('wish-commission', {
  assumptions: [
    { text: '难度轻微递增（每秒快一点，封顶 2 倍速）', cost: '约 10 分钟调参' },
    { text: '最高分用 localStorage', cost: '几乎为 0' },
    { text: '键盘和鼠标都支持', cost: '约 15 分钟' },
  ],
  open: [{ text: '帧率稳是唯一验收吗', fallback: '按"能连续冲 3 分钟"也算通过处理' }],
  conflicts: ['你勾了"拆掉单文件"，与已定"单文件 HTML"冲突；留下排行榜，其余照旧'],
  merges: ['幽灵回放与排行榜共用一份轨迹数据结构，省半天'],
  staged: [
    { name: '核心版：能跑能计分', hours: 0.67 },
    { name: '无敌道具 + 成绩分享图', hours: 0.85 },
    { name: '幽灵回放', hours: 4 },
  ],
  archived: ['排行榜（要服务端）', '好友挑战码', '会动的障碍', '连击加成'],
  samples: [
    { what: '冲浪手感（八向游 + 撞礁石）', question: '这个移动手感对不对', form: 'playable' },
    { what: '整体骨架（输入→循环→实体→渲染→存档）', question: '这个结构撑不撑得住后面的代次', form: 'skeleton' },
  ],
  deliver: '一个 .html（双击就玩）+ 一页说明',
  eta: '核心版约 40 分钟',
  interrupts: ['素材找不到可商用的、要不要花钱', '要动你已有的文件', '超过 2 小时还没收尾'],
})
console.log(receipt.rendered)
console.log('\n  统计：', JSON.stringify(receipt.stats))

console.log('\n[确认后的新工具]')
expectThrow('未确认不能交付', () => call('wish-deliver', { title: 'G1', html: '<p>demo</p>' }), '还不能交付')
const submitted = call('wish-submit')
check('wish-submit 排队动画并确认委托书', () => !!submitted.submitted && !!submitted.animId)
const seal = call('wish-seal', { label: '核心版样稿', artifact: 'artifacts/demo.html', note: '用户确认' })
check('wish-seal 记录封样', () => seal.sealed === true && !!seal.id)
const change = call('wish-change-request', {
  title: '加一个图例', change: '给交付页加图例', impact: '约 10 分钟', decision: 'pending',
})
check('wish-change-request 记录待定变更', () => change.recorded === true && change.decision === 'pending')
const approved = call('wish-change-request', {
  id: change.id, title: '加一个图例', change: '给交付页加图例', impact: '约 10 分钟', decision: 'approved', note: '用户同意',
})
check('批准变更后委托书升版', () => approved.decision === 'approved' && approved.appliedVersion === 2)
const delivered = call('wish-deliver', {
  title: 'G1 · 核心版', summary: '能跑的最小版本', html: '<p>demo</p>', version: 'v1', evidence: ['自检通过'],
})
check('wish-deliver 交付当前代次并推进', () => delivered.shown === true && delivered.generation === 'G1' && delivered.next_generation === 'G2')
const deliverMeta = registered.get('wish-deliver').output.presentationMeta({ title: 'G1 · 核心版', summary: '能跑的最小版本', html: '<p>demo</p>', version: 'v1', evidence: ['自检通过'] }, delivered)
check('wish-deliver 走 visualize 交付页', () => deliverMeta.kind === 'visualize' && deliverMeta.fragment.includes('wish-docview') && deliverMeta.fragment.includes('代次 G1'))
expectThrow('不能跳过 G2 交付 G3', () => call('wish-deliver', { title: 'G3', html: '<p>x</p>', generation: 'G3' }), '上一代没交付')
const report = call('wish-report', { summary: 'G1 自检通过', evidence: ['11/11'] })
check('wish-report 记录快报', () => report.recorded === true)

console.log(`\n${failures === 0 ? '全部通过' : `${failures} 项失败`}`)
process.exitCode = failures === 0 ? 0 : 1
