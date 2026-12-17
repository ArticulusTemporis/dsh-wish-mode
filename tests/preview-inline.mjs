// 模板类 wish-preview 不再用 iframe/截图：CSS / JS / 本地图片内联成可视化 fragment。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPreviewFragment } from '../preview-inline.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
let failed = 0
const check = (label, ok) => { if (ok) console.log(`  ok   ${label}`); else { failed++; console.log(`  FAIL ${label}`) } }

const directionPath = path.join(root, 'docs/design-research/wish-direction-board/index.html')
const pickerPath = path.join(root, 'docs/design-research/wish-icon-picker/index.html')
const direction = buildPreviewFragment({ file: 'docs/design-research/wish-direction-board/index.html' })
const picker = buildPreviewFragment({ file: 'docs/design-research/wish-icon-picker/index.html' })

for (const [name, text, interactive] of [
  ['direction', direction, ['#wish-direction-board', 'mv-grid', 'data-slot']],
  ['picker', picker, ['wish-picker', 'pixel-board', 'data-pick', 'wp-grid']],
]) {
  check(`${name}: fragment only`, !/<(?:!doctype|html|head|body)\b/i.test(text))
  check(`${name}: no stylesheet link`, !/<link\b[^>]*stylesheet/i.test(text))
  check(`${name}: no script src`, !/<script\b[^>]*\bsrc\s*=/i.test(text))
  check(`${name}: no relative asset refs`, !/(?:src|href)\s*=\s*["'](?:assets\/|\.\.\/)/i.test(text))
  check(`${name}: no @font-face / color-scheme`, !/@font-face/i.test(text) && !/color-scheme\s*:/i.test(text))
  check(`${name}: under 1MB`, text.length < 980000)
  check(`${name}: interactive markup present`, interactive.every((token) => text.includes(token)))
}
check('picker: placeholders inlined as data URIs', (picker.match(/data:image\//g) || []).length >= 6)
check('direction: inline script present', direction.includes('function select('))

// 填好的 HTML + base 与直接读模板走同一条内联路径。
const fill = fs.readFileSync(pickerPath, 'utf8').replace('&lt;AI prompt:title&gt;', '测试标题')
const filled = buildPreviewFragment({ html: fill, base: 'docs/design-research/wish-icon-picker' })
check('html + base: filled template inlined', filled.includes('测试标题') && filled.includes('pixel-board'))
check('html + base: matches file build size (+ title diff)', Math.abs(filled.length - picker.length) < 100)

if (failed) process.exit(1)
console.log('preview inline checks passed')
