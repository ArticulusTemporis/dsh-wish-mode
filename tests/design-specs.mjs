// 实用规范页与愿望看板空白模板的回归：文件在、占位符在、可被 wish-preview 内联。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPreviewFragment } from '../preview-inline.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
let failed = 0
const check = (label, ok) => { if (ok) console.log(`  ok   ${label}`); else { failed++; console.log(`  FAIL ${label}`) } }

const anDir = 'docs/design-research/academy-notes/'
const mdDir = 'docs/design-research/google-material/'
const dashDir = 'docs/design-research/wish-dashboard/'
const an = read(`${anDir}index.html`)
const md = read(`${mdDir}index.html`)
const anTokens = JSON.parse(read(`${anDir}tokens.json`))
const mdTokens = JSON.parse(read(`${mdDir}tokens.json`))

check('academy: practical spec page exists', an.includes('实用规范速查') && an.includes('--an-space-12') && an.includes('an-label--marker'))
check('academy: all color tokens on page', Object.keys(anTokens.color).every((k) => an.includes(`--an-${k}`)))
check('academy: spacing + shape + motion tokens', ['--an-space-1', '--an-radius-xl', '--an-shadow-card', '--an-dur-page', '--an-z-menu'].every((x) => an.includes(x)))
check('academy: old showcase preserved', fs.existsSync(path.join(root, `${anDir}design-system-preview.html`)))

check('material: practical spec page exists', md.includes('实用规范速查') && md.includes('--md-primary') && md.includes('chip'))
check('material: all color tokens on page', Object.keys(mdTokens.color).every((k) => md.includes(`--md-${k}`)))
check('material: spacing + shape + decoration samples', md.includes('hero padding') && md.includes('brand-mark') && md.includes('ring-a'))
check('material: old flow preserved', fs.existsSync(path.join(root, `${mdDir}flow-standard-preview.html`)))

const dash = read(`${dashDir}template.html`)
const dashData = read(`${dashDir}template-data.js`)
check('dashboard: template loads template-data.js', dash.includes('src="template-data.js"') && dash.includes('空白模板'))
check('dashboard: typed content placeholders', dashData.includes('<AI prompt:title>') && dashData.includes('<AI prompt:stage>') && dashData.includes('<AI prompt:self-check-hint>'))
check('dashboard: numeric slots are zero', /overall:\s*0/.test(dashData) && /passed:\s*0/.test(dashData) && /total:\s*0/.test(dashData))
const built = buildPreviewFragment({ file: 'docs/design-research/wish-dashboard/template.html' })
check('dashboard: inline preview builds', built.includes('window.DASHBOARD') && built.includes('<AI prompt:stage>') && built.length < 980000)
check('dashboard: demo still exists', read(`${dashDir}dashboard-data.js`).includes('WISH-042'))

if (failed) process.exit(1)
console.log('design spec + dashboard template checks passed')
