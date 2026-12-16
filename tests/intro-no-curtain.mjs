// 蓝色幕布下坠动画已移除：片头/提交/片尾都不再有 #wr-cover，开头留 1s 白色，标题从 1s 入场。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const intro = read('intro.js')
const client = read('client.js')
const template = read('scripts/opening-client-ui.template.js')
let failed = 0
const check = (label, ok) => { if (ok) console.log(`  ok   ${label}`); else { failed++; console.log(`  FAIL ${label}`) } }

check('source: no wr-cover', !intro.includes('wr-cover'))
check('source: no wr-cover-drop', !intro.includes('wr-cover-drop'))
check('source: title starts at 1s', intro.includes('wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both'))
check('source: halo at 1.65s', intro.includes('wr-halo-expand .95s cubic-bezier(.16,1,.3,1) 1.65s both'))
check('source: author at 2.75s', intro.includes('wr-fade-in .55s ease-out 2.75s both'))
check('source: completion report at 3500ms', intro.includes('}, 3500);'))
check('bundle: no wr-cover', !client.includes('wr-cover'))
check('bundle: no wr-cover-drop', !client.includes('wr-cover-drop'))
check('client: 3800 / 4200 hold timing', template.includes('HOLD_AFTER_LOAD_MS = 3800') && template.includes('CLOSE_AFTER_LOAD_MS = 4200'))
check('client: rebuilt bundle matches source timing', client.includes('HOLD_AFTER_LOAD_MS = 3800') && client.includes('wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both'))
if (failed) process.exit(1)
console.log('intro no-curtain checks passed')
