/*
 * 生成两张「实用规范速查页」：
 *   docs/design-research/academy-notes/index.html
 *   docs/design-research/google-material/index.html
 * 只摊开值、用法和装饰样例，不做展示型落地页。
 * 用法：node scripts/build-design-specs.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const esc = (value) => String(value).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))

const SPEC_CSS = `
*{box-sizing:border-box}
html{background:#fafafa}
body{margin:0;background:#fafafa;color:#1f2328;font:14px/1.55 "Segoe UI","Microsoft YaHei",sans-serif}
a{color:#0b72d0}
.spec-wrap{max-width:1500px;margin:0 auto;padding:24px 28px 64px}
.spec-head h1{font-size:25px;margin:0 0 4px}
.spec-head p{margin:3px 0;color:#555}
.spec-nav{display:flex;gap:4px 16px;flex-wrap:wrap;margin-top:12px;font-size:13px}
.spec-section{margin:26px 0 0}
.spec-section>h2{font-size:18px;margin:0 0 10px;padding:6px 0;border-bottom:2px solid #222}
.spec-section>h3{font-size:14px;margin:16px 0 6px}
.spec-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.spec-sw{border:1px solid #bcbcbc;background:#fff}
.spec-sw__chip{height:38px;background:repeating-conic-gradient(#e8e8e8 0 25%,#fff 0 50%) 0 0/12px 12px}
.spec-sw__chip i{display:block;height:100%}
.spec-sw__info{padding:5px 7px;font:11px/1.45 ui-monospace,Consolas,monospace;word-break:break-word}
.spec-sw__info code{display:block;font:inherit;color:#333}
.spec-sw__info span{color:#666}
.spec-table{width:100%;border-collapse:collapse;font-size:12.5px}
.spec-table th,.spec-table td{border:1px solid #c9c9c9;padding:4px 7px;text-align:left;vertical-align:top}
.spec-table th{background:#efefef}
.spec-note{margin:8px 0 0;font-size:12.5px;color:#444}
.spec-note ul{margin:4px 0;padding-left:20px}
.spec-row{display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px}
.spec-row .nm{flex:0 0 170px;font-family:ui-monospace,Consolas,monospace}
.spec-bar{display:block;height:12px;min-width:2px;background:#0b72d0;border-radius:2px}
.spec-type{display:flex;align-items:baseline;gap:10px;padding:4px 0;border-bottom:1px dotted #ccc}
.spec-type code{flex:0 0 230px}
.spec-type small{flex:0 0 230px;color:#666;font-family:ui-monospace,Consolas,monospace}
.spec-samples{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;padding:8px 0}
.spec-sample{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-height:44px;font-size:11px;color:#555}
.spec-sample code{font:11px/1.3 ui-monospace,Consolas,monospace}
.spec-sample img{display:block;max-width:170px;height:52px;object-fit:contain}
.spec-samples .an-card{width:240px}
.spec-rule-sample{width:220px;height:44px;border:1px solid #ddd;background:#fff;border-radius:6px}
pre{white-space:pre-wrap;font:11px/1.5 ui-monospace,Consolas,monospace;background:#f1f1f1;padding:8px;border:1px solid #ccc}
details{margin-top:8px}
`

function swatch(varName, value, styleValue) {
  return `<div class="spec-sw"><div class="spec-sw__chip"><i style="background:var(${varName})"></i></div><div class="spec-sw__info"><code>${esc(varName)}</code><span>${esc(value)}</span>${styleValue || ''}</div></div>`
}

function table(headers, rows) {
  return `<table class="spec-table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}

/* ------------------------------ Academy Notes ------------------------------ */

function buildAcademy() {
  const dir = 'docs/design-research/academy-notes'
  const t = JSON.parse(read(`${dir}/tokens.json`))
  const compCss = read(`${dir}/components.css`)
  const classList = [...new Set([...compCss.matchAll(/(?:^|\n)\.([a-zA-Z0-9_-]+)/g)].map((m) => m[1]))].sort()

  const colors = Object.entries(t.color).map(([name, value]) => swatch(`--an-${name}`, value)).join('\n')
  const colorRules = [
    `<li>纸 / 蓝 / 记号笔比例：<code>${t.colorRules.ratioPaperBlueMarker.join(' / ')}</code></li>`,
    ...Object.entries(t.colorRules).filter(([k]) => k !== 'ratioPaperBlueMarker').map(([k, v]) => `<li><code>${esc(k)}</code>：${esc(v)}</li>`),
  ].join('')
  const space = Object.entries(t.space).map(([name, value]) => `<div class="spec-row"><code class="nm">--an-space-${name} · ${esc(value)}</code><span class="spec-bar" style="width:var(--an-space-${name})"></span></div>`).join('\n')
  const layout = table(['token', 'value'], Object.entries(t.layout).map(([k, v]) => [`<code>--an-${k}</code>`, esc(v)]))
  const families = Object.entries(t.fontFamily).map(([k, v]) => `<div class="spec-type"><code>--an-font-${k}</code><span style="font-family:var(--an-font-${k});font-size:20px">学园手册 Wish 0123</span><small>${esc(v)}</small></div>`).join('\n')
  const weights = Object.entries(t.fontWeight).map(([k, v]) => `<span style="font-family:var(--an-font-body);font-weight:var(--an-weight-${k});font-size:20px">学园手册 <code style="font-weight:400">--an-weight-${k}</code> = ${v}</span>`).join('<br>')
  const sizes = Object.entries(t.fontSize).map(([k, v]) => `<div class="spec-type"><code>--an-text-${k}</code><span style="font-family:var(--an-font-voice);font-size:min(30px,var(--an-text-${k}));line-height:var(--an-leading-heading)">学园手册 Aa</span><small>${esc(v)}</small></div>`).join('\n')
  const metrics = table(['类别', 'token = 值'], [
    ['行高', Object.entries(t.lineHeight).map(([k, v]) => `<code>--an-leading-${k}: ${v}</code>`).join('<br>')],
    ['字距', Object.entries(t.letterSpacing).map(([k, v]) => `<code>--an-tracking-${k}: ${esc(v)}</code>`).join('<br>')],
    ['字重', Object.entries(t.fontWeight).map(([k, v]) => `<code>--an-weight-${k}: ${v}</code>`).join('<br>')],
  ])
  const shapes = table(['token', 'value'], [
    ...Object.entries(t.shape).map(([k, v]) => [`<code>--an-${k}</code>`, esc(v)]),
    ...Object.entries(t.shape).filter(([k]) => k.startsWith('radius-')).map(([k]) => ['']),
  ].slice(0, Object.keys(t.shape).length))
  const radiusSamples = Object.entries(t.shape).filter(([k]) => k.startsWith('radius-')).map(([k, v]) => `<div class="spec-sample"><div style="width:54px;height:54px;border:1px solid #4073b8;background:#d1e4ff;border-radius:var(--an-${k})"></div><code>--an-${k} · ${esc(v)}</code></div>`).join('\n')
  const shadows = Object.entries(t.elevation).map(([k, v]) => {
    if (k === 'glass') return `<div class="spec-sample"><div class="spec-rule-sample" style="background:rgba(0,80,140,.8);border:1px solid rgba(255,255,255,.34);color:#fff;padding:8px;backdrop-filter:blur(10px)">glass</div><code>${esc(v)}</code></div>`
    return `<div class="spec-sample"><div class="spec-rule-sample" style="box-shadow:var(--an-shadow-${k})">${k}</div><code>--an-shadow-${k} · ${esc(v)}</code></div>`
  }).join('\n')
  const motion = table(['类别', 'token = 值'], [
    ['时长', Object.entries(t.motion.dur).map(([k, v]) => `<code>--an-dur-${k}: ${esc(v)}</code>`).join('<br>')],
    ['缓动', Object.entries(t.motion.ease).map(([k, v]) => `<code>--an-ease-${k}: ${esc(v)}</code>`).join('<br>')],
    ['动效规则', Object.entries(t.motion.rules).map(([k, v]) => `<code>${esc(k)}: ${esc(v)}</code>`).join('<br>')],
  ])
  const zLayers = Object.entries(t.z).map(([k, v]) => `<code>--an-z-${k}: ${v}</code>`).join(' · ')
  const assets = ['halo-mark.svg', 'halo-mark-light.svg', 'frame-art.svg', 'stage-sky.svg', 'triangles.svg']
    .map((name) => `<figure class="spec-sample"><img src="assets/${name}" alt=""><figcaption><code>assets/${name}</code></figcaption></figure>`).join('\n')

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Academy Notes · 实用规范速查</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
<style>${SPEC_CSS}</style>
</head>
<body>
<div class="spec-wrap spec-head">
  <h1>Academy Notes · 实用规范速查</h1>
  <p>学园手册设计系统 · 所有值一次摊开，不做展示型落地页。值来自 <a href="tokens.css">tokens.css</a> / <a href="tokens.json">tokens.json</a>；装饰 class 来自 <a href="components.css">components.css</a>；旧版全量设计系统手册另存 <a href="design-system-preview.html">design-system-preview.html</a>。</p>
  <nav class="spec-nav"><a href="#colors">颜色</a><a href="#space">空间</a><a href="#type">字体</a><a href="#shape">圆角 / 阴影</a><a href="#motion">动效 / 层级</a><a href="#decor">装饰与组件</a></nav>
</div>
<main class="spec-wrap">
<section id="colors" class="spec-section"><h2>颜色 · --an-*</h2><div class="spec-grid">${colors}</div><div class="spec-note"><b>用法与配比：</b><ul>${colorRules}</ul></div></section>
<section id="space" class="spec-section"><h2>空间 · spacing / layout</h2><div class="spec-note">间距条按真实 token 宽度画（1rem = 16px）：</div><div>${space}</div><table class="spec-table" style="margin-top:10px">${layout.replace('<table class="spec-table">','').replace('</table>','')}</table></section>
<section id="type" class="spec-section"><h2>字体 · font / text</h2>${families}<h3>字号（样例最大 30px，值仍为完整 token）</h3>${sizes}<h3>行高 / 字距 / 字重</h3>${metrics}<div class="spec-samples" style="display:block;line-height:1.8">${weights}</div></section>
<section id="shape" class="spec-section"><h2>圆角 / 描边 / 阴影</h2>${shapes}<div class="spec-samples" style="margin-top:10px">${radiusSamples}</div><div class="spec-samples">${shadows}</div></section>
<section id="motion" class="spec-section"><h2>动效 / 层级</h2>${motion}<p class="spec-note">z-index：${zLayers}</p></section>
<section id="decor" class="spec-section"><h2>装饰与签名单品</h2>
<h3>几何 / 纸底 / 斜纹</h3>
<div class="spec-samples">
  <div class="spec-sample"><span class="an-tri an-tri--blue" aria-hidden="true"></span><code>an-tri an-tri--blue</code></div>
  <div class="spec-sample"><span class="an-tri an-tri--ink" aria-hidden="true"></span><code>an-tri an-tri--ink</code></div>
  <div class="spec-sample"><span class="an-tri" aria-hidden="true"></span><code>an-tri</code></div>
  <div class="spec-sample"><div class="an-field" style="width:190px;height:54px"></div><code>an-field</code></div>
  <div class="spec-sample"><div class="an-hatch" style="width:190px;height:50px"></div><code>an-hatch</code></div>
  <div class="spec-sample"><div style="width:190px;height:16px;background:var(--an-rule)"></div><code>--an-rule 分隔线</code></div>
</div>
<h3>标签 / 徽标 / 按钮 / 文字</h3>
<div class="spec-samples">
  <span class="an-label an-label--marker">an-label--marker</span>
  <span class="an-label an-label--ink">an-label--ink</span>
  <span class="an-label an-label--paper">an-label--paper</span>
  <span class="an-label an-label--sm">an-label--sm</span>
  <span class="an-label an-label--lg">an-label--lg</span>
  <span class="an-tag an-tag--marker">an-tag--marker</span>
  <span class="an-tag an-tag--outline">an-tag--outline</span>
  <span class="an-tag an-tag--quiet">an-tag--quiet</span>
  <span class="an-tag"><span class="an-tag__dot"></span>an-tag + an-tag__dot</span>
</div>
<div class="spec-samples">
  <button class="an-btn an-btn--paper" type="button">an-btn--paper</button>
  <button class="an-btn an-btn--secondary" type="button">an-btn--secondary</button>
  <button class="an-btn an-btn--night" type="button">an-btn--night</button>
  <button class="an-btn an-btn--outline-light" type="button">an-btn--outline-light</button>
  <button class="an-btn an-btn--ghost" type="button">an-btn--ghost</button>
  <button class="an-btn an-btn--sm" type="button">an-btn--sm</button>
  <button class="an-btn an-btn--lg" type="button">an-btn--lg</button>
</div>
<div class="spec-samples" style="align-items:flex-start">
  <p class="an-eyebrow an-eyebrow--blue">an-eyebrow--blue · 眉题</p>
  <p class="an-kicker">an-kicker · 栏目标</p>
  <h3 class="an-headline an-headline--h2" style="margin:0">an-headline--h2</h3>
  <span class="an-outline" style="font-size:34px">an-outline</span>
  <span class="an-display an-display--md" style="font-size:34px">an-display--md</span>
  <code class="an-micro">an-micro</code>
</div>
<div class="spec-samples">
  <article class="an-card"><div class="an-card__body"><p class="an-card__eyebrow">an-card__eyebrow</p><h3 class="an-card__title">an-card__title</h3><p class="an-card__meta">an-card__meta</p><p>an-card / an-card__body 卡片样例</p></div></article>
  <div class="an-frame" style="width:190px;padding:8px;background:#fff"><div style="height:78px;background:#e6eefc;border:1px solid #b6c8e6"></div><span class="an-frame__caption">an-frame 相框样例</span></div>
</div>
<h3>装饰图片</h3>
<div class="spec-samples">${assets}</div>
<details><summary>components.css 全部根类名（${classList.length} 个）</summary><pre>${esc(classList.join('  '))}</pre></details>
</section>
<p class="spec-note">重建：<code>node scripts/build-design-specs.mjs</code>（本页是生成物；改 tokens.json / components.css 后重跑）。</p>
</main>
</body>
</html>
`
}

/* ------------------------------ Google Material ----------------------------- */

function buildMaterial() {
  const dir = 'docs/design-research/google-material'
  const t = JSON.parse(read(`${dir}/tokens.json`))
  const vars = Object.entries(t.color).map(([k, v]) => `--md-${k}:${v}`).join(';')
  const colors = Object.entries(t.color).map(([name, value]) => `<div class="spec-sw"><div class="spec-sw__chip"><i style="background:var(--md-${name})"></i></div><div class="spec-sw__info"><code>--md-${name}</code><span>${esc(value)}</span></div></div>`).join('\n')
  const typeRows = [
    ['display', '56px / 1.03 / 750', '许愿模式'],
    ['lead', '15px / 1.7', '提前规划，确保智能体最大限度地覆盖你的愿望'],
    ['body', '14px / 1.55', '所有正文与控件文字'],
    ['overline', '11px / 600 / .13em', 'WISH BRIEF · 五段问单'],
    ['chip', '12px / 600', 'Material 3'],
    ['mono/code', '12px / Roboto Mono', '#128AFA'],
  ].map(([k, v, sample]) => `<div class="spec-type"><code>${esc(k)}</code><span style="font:${v.split(' / ')[0]} var(--m-font)">${esc(sample)}</span><small>${esc(v)}</small></div>`).join('\n')
  const shapeRows = [
    ['hero / hero-art / rounds-card', '32px'], ['brand-mark', '14px'], ['chip', '8px'], ['m3-tag / seed', '999px'],
    ['hero padding', '30px 32px 30px 32px'], ['chip padding', '7px 13px'], ['页面边距', '24px（.m3-flow）'], ['列间距 / 区块间距', '26px'],
  ].map(([k, v]) => [`<code>${esc(k)}</code>`, esc(v)]).join('')
  const elevations = [
    ['brand-mark', '0 2px 6px rgba(0,97,164,.25)'], ['hero-copy', '0 6px 22px rgba(0,80,140,.22)'], ['ring-c', '0 8px 20px rgba(0,97,164,.28)'],
  ].map(([name, val]) => `<div class="spec-sample"><div class="spec-rule-sample" style="box-shadow:${val}">${esc(name)}</div><code>${esc(val)}</code></div>`).join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Google Material · 实用规范速查</title>
<style>
:root{${vars};--m-font:'Google Sans','Roboto','Noto Sans SC','Segoe UI','Microsoft YaHei',sans-serif}
${SPEC_CSS}
</style>
</head>
<body>
<div class="spec-wrap spec-head">
  <h1>Google Material · 实用规范速查</h1>
  <p>Material 3 / Material You 参考速查。seed = <code>${esc(t.meta.seed)}</code>；颜色角色来自 <a href="tokens.json">tokens.json</a>。值取自许愿流程 Material 样式稿，旧版流程页另存 <a href="flow-standard-preview.html">flow-standard-preview.html</a>。</p>
  <nav class="spec-nav"><a href="#colors">颜色</a><a href="#space">空间</a><a href="#type">字体</a><a href="#shape">圆角 / 阴影</a><a href="#decor">装饰与组件</a></nav>
</div>
<main class="spec-wrap">
<section id="colors" class="spec-section"><h2>颜色角色 · --md-*</h2><div class="spec-grid">${colors}</div><p class="spec-note">seed #128AFA 推导出 primary / secondary / tertiary / error / surface / outline / inverse 角色；<code>--md-on-*</code> 是对应前景色。</p></section>
<section id="space" class="spec-section"><h2>空间 / 布局</h2>${table(['位置 / 用途', 'value'], [['页面边距','24px'],['hero 列间距','26px'],['hero-copy padding','30px 32px'],['chip gap','8px'],['section 间距','26px'],['最小触控建议','44px']])}<p class="spec-note">常用间距：4 / 8 / 12 / 16 / 24 / 32 / 44。</p></section>
<section id="type" class="spec-section"><h2>字体 · Google Sans / Roboto</h2>${typeRows}<p class="spec-note">字体栈：<code>${esc(t.meta.name)}</code> · <code>--m-font</code>；等宽用 Roboto Mono / Cascadia Mono / Consolas。</p></section>
<section id="shape" class="spec-section"><h2>圆角 / 阴影</h2>${table(['用途', 'value'], Object.entries({ 'hero / hero-art / rounds-card': '32px', 'brand-mark': '14px', 'chip': '8px', 'm3-tag / seed': '999px', 'hero padding': '30px 32px 30px 32px', 'chip padding': '7px 13px', '页面边距': '24px', '列间距 / 区块间距': '26px' }).map(([k,v])=>[k,v]))}<div class="spec-samples">${elevations}</div></section>
<section id="decor" class="spec-section"><h2>装饰与签名单品</h2>
<div class="spec-samples">
  <div class="spec-sample"><span style="display:inline-block;width:38px;height:38px;border-radius:14px;background:var(--md-primary);box-shadow:0 2px 6px rgba(0,97,164,.25);position:relative"><i style="position:absolute;width:14px;height:14px;border-radius:999px;background:var(--md-on-primary);left:8px;top:8px"></i><i style="position:absolute;width:14px;height:14px;border-radius:999px;background:var(--md-on-primary);right:8px;bottom:8px;opacity:.72"></i></span><code>brand-mark · 38px / r14</code></div>
  <div class="spec-sample"><span style="display:inline-block;padding:5px 11px;border-radius:999px;background:var(--md-primary-container);color:var(--md-on-primary-container);font-size:11px;font-weight:600">Material 3 · m3-tag</span><code>m3-tag</code></div>
  <div class="spec-sample"><span style="display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:8px;font-size:12px;font-weight:600;background:var(--md-surface-container-high);color:var(--md-on-surface-variant)">chip · 8px</span><code>chip / chip--primary / chip--error</code></div>
  <div class="spec-sample"><span style="display:inline-block;width:32px;height:16px;border-radius:999px;background:var(--md-primary);position:relative"><i style="position:absolute;right:2px;top:2px;width:12px;height:12px;border-radius:50%;background:var(--md-on-primary)"></i></span><code>Material You dot / toggle</code></div>
</div>
<h3>圆环 / 色块舞台</h3>
<div class="spec-samples">
  <div class="spec-sample"><div style="width:130px;height:130px;display:grid;place-items:center;border-radius:24px;background:var(--md-surface-container-low);border:1px solid var(--md-outline-variant);position:relative"><span style="position:absolute;width:96px;height:96px;border-radius:50%;background:var(--md-primary-container);opacity:.8"></span><span style="position:absolute;width:66px;height:66px;border-radius:50%;background:var(--md-secondary-container)"></span><span style="position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--md-primary);color:#fff;box-shadow:0 8px 20px rgba(0,97,164,.28);font-weight:700">许</span></div><code>ring-a / ring-b / ring-c</code></div>
  <div class="spec-sample"><div style="width:240px;height:88px;border-radius:32px;background:linear-gradient(135deg,var(--md-primary) 0%,#0a74bc 70%,#1686ca 100%);color:var(--md-on-primary);box-shadow:0 6px 22px rgba(0,80,140,.22);position:relative;overflow:hidden;display:flex;align-items:center;padding:0 20px">hero-copy · r32 · 渐变<span style="position:absolute;right:-30px;bottom:-50px;width:140px;height:140px;border:1px solid rgba(255,255,255,.2);border-radius:50%;box-shadow:0 0 0 20px rgba(255,255,255,.05),0 0 0 40px rgba(255,255,255,.04)"></span></div><code>hero-copy / hero-copy::after 圆弧</code></div>
</div>
<h3>chip 角色色</h3>
<div class="spec-samples">
  <span style="padding:7px 13px;border-radius:8px;font-size:12px;font-weight:600;background:var(--md-primary-container);color:var(--md-on-primary-container)">chip--primary</span>
  <span style="padding:7px 13px;border-radius:8px;font-size:12px;font-weight:600;background:var(--md-secondary-container);color:var(--md-on-secondary-container)">chip--secondary</span>
  <span style="padding:7px 13px;border-radius:8px;font-size:12px;font-weight:600;background:var(--md-tertiary-container);color:var(--md-on-tertiary-container)">chip--tertiary</span>
  <span style="padding:7px 13px;border-radius:8px;font-size:12px;font-weight:600;background:var(--md-error-container);color:var(--md-on-error-container)">chip--error</span>
</div>
<p class="spec-note">重建：<code>node scripts/build-design-specs.mjs</code>（本页是生成物）。</p>
</section>
</main>
</body>
</html>
`
}

const outputs = {
  'docs/design-research/academy-notes/index.html': buildAcademy(),
  'docs/design-research/google-material/index.html': buildMaterial(),
}
for (const [rel, html] of Object.entries(outputs)) {
  fs.writeFileSync(path.join(root, rel), html, 'utf8')
  console.log(`${rel}: ${html.length} chars`)
}
