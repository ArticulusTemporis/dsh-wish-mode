// 纯逻辑自检：门禁不依赖 DSH 运行时即可验证。
import {
  stateOf, resetState, checkWorkflowGate, markCommissioned, markConfirmed,
} from '../workflow.js'

const id = 'guard-test-' + Date.now()
const state = stateOf(id)
const agent = { id }
let failed = 0
const check = (label, ok) => {
  if (ok) console.log(`  ok   ${label}`)
  else { failed++; console.log(`  FAIL ${label}`) }
}

check('未出委托书：subagent 被拒', /委托书/.test(checkWorkflowGate({ name: 'subagent', agent }) || ''))
check('未出委托书：wish-dispatch 被拒', /委托书/.test(checkWorkflowGate({ name: 'wish-dispatch', agent }) || ''))
check('wish-brief 本身不受门禁影响', checkWorkflowGate({ name: 'wish-brief', agent }) === undefined)
check('只读模式：write 永远被拒', /只读/.test(checkWorkflowGate({ name: 'write', agent }) || ''))

markCommissioned(state, {})
check('已出委托书但未确认：仍被拒', /用户明确确认/.test(checkWorkflowGate({ name: 'subagent', agent }) || ''))
check('已出委托书但未确认：wish-session-send 被拒', /用户明确确认/.test(checkWorkflowGate({ name: 'wish-session-send', agent }) || ''))

markConfirmed(state)
check('确认后：subagent 放行', checkWorkflowGate({ name: 'subagent', agent }) === undefined)
check('确认后：wish-dispatch 放行', checkWorkflowGate({ name: 'wish-dispatch', agent }) === undefined)
check('确认后：wish-session-send 放行', checkWorkflowGate({ name: 'wish-session-send', agent }) === undefined)
check('确认后：只读模式仍禁止 write', /只读/.test(checkWorkflowGate({ name: 'write', agent }) || ''))

resetState(id)
if (failed) {
  console.log(`${failed} 项失败`)
  process.exit(1)
}
console.log('workflow guard checks passed')
