/**
 * 把 intro.js 的三个动画 fragment 原样内嵌进客户端入口 client.js。
 * 动画仍只有 intro.js 一份源码；改了任一片头之后跑一次本脚本即可同步触发层。
 *
 *   node scripts/build-opening-client.mjs
 *
 * 外壳只负责「出现方式」：100vw×100vh 铺满、按原比例缩放、以四个大字的中心
 * 对齐屏幕中心。片头 DOM / canvas / CSS 关键帧 / 时间轴一行不改。
 * 下面的 width / translate 数值由 1680×1008 无头渲染实测得到：
 *   intro:  四字中心 (840, 506)  vs 窗口中心 (840, 504)
 *   submit: 四字中心 (840.5, 504) vs 窗口中心 (840, 504)（用 % 换算后也验证过）
 *   outro:  四字中心 (840, 504)  vs 窗口中心 (840, 504)
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { INTRO_FRAGMENT, SUBMIT_FRAGMENT, OUTRO_FRAGMENT } from '../intro.js'

const here = dirname(fileURLToPath(import.meta.url))
const tpl = await readFile(join(here, 'opening-client-ui.template.js'), 'utf8')

function buildDocument(fragment, width, translate) {
  return (
    '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>许愿模式</title>' +
    '</head><body>' + fragment +
    '<style>' +
    'html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#ffffff;}' +
    '#wish-reveal{position:relative!important;width:100vw!important;height:100vh!important;' +
    'padding:0!important;border-radius:0!important;display:flex!important;align-items:center!important;' +
    'justify-content:center!important;background:#ffffff!important;}' +
    // 用独立的 translate 属性（不用 transform），保留提交/片尾 fragment 自带的 translateX(-5%)。
    `#wish-reveal .wr-stage{width:${width}!important;translate:${translate};}` +
    '</style>' +
    '</body></html>'
  )
}

const docs = {
  intro: buildDocument(INTRO_FRAGMENT, '84.6vw', '8.96% -10.76%'),
  submit: buildDocument(SUBMIT_FRAGMENT, '94vw', '1.678% -11.30%'),
  outro: buildDocument(OUTRO_FRAGMENT, '94vw', '1.773% -11.30%'),
}

let out = tpl
for (const [kind, placeholder] of [
  ['intro', '"__WISH_INTRO_HTML__"'],
  ['submit', '"__WISH_SUBMIT_HTML__"'],
  ['outro', '"__WISH_OUTRO_HTML__"'],
]) {
  if (!out.includes(placeholder)) throw new Error('opening template placeholder missing: ' + placeholder)
  out = out.replace(placeholder, () => JSON.stringify(docs[kind]))
}
await writeFile(join(here, '..', 'client.js'), out)
console.log(
  `client.js written (intro ${docs.intro.length}, submit ${docs.submit.length}, outro ${docs.outro.length} chars)`,
)
