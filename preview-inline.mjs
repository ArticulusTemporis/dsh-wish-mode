/**
 * 把模板 HTML 变成可以直接交给 dsh-visualize 的「真页面」fragment。
 *
 * 为什么不用 iframe：visualize 的 CSP 禁止嵌套 iframe（frame-src 'none'），
 * 截图又不可交互。这里把模板的 CSS / 本地脚本 / 本地图片内联到同一个
 * fragment 里，点击、选样、像素画板就能在预览卡里直接工作。
 *
 * - 字体（@font-face）不内嵌：体积太大，回退到系统中文字体。
 * - 只允许本地文件；远程 URL 保持原样（visualize 的 CDN 白名单照常生效）。
 * - 返回值永远是 fragment（不含 doctype / html / head / body）。
 */

import { readFileSync } from 'node:fs'
import { dirname, extname, isAbsolute, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))

const MIME = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
}

const TEXT_ASSET = /\.(?:svg|png|jpe?g|webp|gif)(?:\?.*)?$/i

function attr(tag, name) {
  const m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'))
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : undefined
}

function isLocalUrl(value) {
  if (!value) return false
  return !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value.trim())
}

function localPath(baseDir, value) {
  const clean = String(value).trim().replace(/^['"]|['"]$/g, '').split('#')[0].split('?')[0]
  return isAbsolute(clean) ? clean : resolve(baseDir, clean)
}

function dataUri(file) {
  const ext = extname(file).toLowerCase()
  const mime = MIME[ext]
  if (!mime) return null
  return 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
}

function inlineCssUrls(css, cssDir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (whole, _quote, raw) => {
    const value = String(raw).trim()
    if (!isLocalUrl(value)) return whole
    if (/\.(?:woff2?|ttf|otf|eot)(?:\?.*)?$/i.test(value)) return whole
    try {
      const uri = dataUri(localPath(cssDir, value))
      return uri ? 'url("' + uri + '")' : whole
    } catch (_) { return whole }
  })
}

function cleanCss(css) {
  // 预览卡由宿主提供配色；模板的 color-scheme / 字体文件不能带进卡里。
  return css
    .replace(/@font-face\s*\{[\s\S]*?\}/gi, '')
    .replace(/(^|[;{\s])color-scheme\s*:[^;}]*;?/gi, '$1')
}

function inlineCssFile(file) {
  let css = cleanCss(readFileSync(file, 'utf8'))
  css = inlineCssUrls(css, dirname(file))
  return '<style>\n' + css.replace(/<\/style/gi, '<\\/style') + '\n</style>'
}

function inlineJsFile(file) {
  let js = readFileSync(file, 'utf8')
  // picker.js 里有一处 ghostImage.src = 'assets/...svg'，脚本里的相对资源也要变成 data URI。
  js = js.replace(/(['"])([^'"\n]+?\.(?:svg|png|jpe?g|webp|gif)(?:\?.*)?)\1/gi, (whole, quote, raw) => {
    if (!isLocalUrl(raw)) return whole
    try {
      const uri = dataUri(localPath(dirname(file), raw))
      return uri ? quote + uri + quote : whole
    } catch (_) { return whole }
  })
  return '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>'
}

function inlineAssets(html, baseDir) {
  let out = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const rel = attr(tag, 'rel') || ''
    const href = attr(tag, 'href')
    if (!/\bstylesheet\b/i.test(rel) || !href || !isLocalUrl(href)) return tag
    try { return inlineCssFile(localPath(baseDir, href)) } catch (_) { return tag }
  })
  out = out.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (whole, attributes) => {
    const src = attr(attributes, 'src')
    if (!src || !isLocalUrl(src)) return whole
    try { return inlineJsFile(localPath(baseDir, src)) } catch (_) { return whole }
  })
  out = out.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = attr(tag, 'src')
    if (!src || !isLocalUrl(src)) return tag
    try {
      const uri = dataUri(localPath(baseDir, src))
      if (!uri) return tag
      return tag.replace(/(\bsrc\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, (m) => m.replace(/(=\s*).*/, '$1"' + uri + '"'))
    } catch (_) { return tag }
  })
  return out
}

function documentFragment(html) {
  if (!/<html\b/i.test(html)) return html.trim()
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || ''
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || ''
  const styles = [...head.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/gi)].map((m) => m[0]).join('\n')
  let out = (styles + '\n' + body).trim()
  const bodyClass = attr(html.match(/<body\b[^>]*>/i)?.[0] || '', 'class') || ''
  // 图标选样台的 CSS 用 .wish-picker 作用域，并有一条 body.wish-picker 的基样式。
  if (/\bwish-picker\b/.test(bodyClass)) {
    out = out.replace(/body\.wish-picker\b/g, '.wish-picker')
    out = '<div class="' + bodyClass.replace(/"/g, '') + '">\n' + out + '\n</div>'
  }
  // 模板自己（非外链 stylesheet）的内联 <style> 里也可能有 color-scheme。
  out = out.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open, css, close) => open + cleanCss(css) + close)
  return out
}

function resolveLocal(rootDir, value) {
  const p = localPath(rootDir, value)
  return p
}

/**
 * @param {{ html?: string, file?: string, base?: string }} args
 * @returns {string} 内联好的 fragment（不要带 doctype/html/head/body）
 */
export function buildPreviewFragment(args = {}) {
  const html = typeof args.html === 'string' ? args.html.trim() : ''
  const file = typeof args.file === 'string' ? args.file.trim() : ''
  if (!html && !file) throw new Error('wish-preview 需要 html 或 file。')

  let source
  let baseDir = ROOT
  if (file) {
    const full = resolveLocal(ROOT, file)
    source = readFileSync(full, 'utf8')
    baseDir = dirname(full)
  } else {
    source = html
  }
  if (typeof args.base === 'string' && args.base.trim()) baseDir = resolveLocal(ROOT, args.base.trim())

  let out = inlineAssets(source, baseDir)
  out = documentFragment(out)
  if (out.length > 980000) throw new Error('wish-preview：内联后超过 visualize 的 1MB 限制（' + out.length + ' 字符），请精简内容。')
  return out
}

export { ROOT as PREVIEW_ROOT }
