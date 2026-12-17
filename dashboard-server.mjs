/**
 * 新看板（docs/design-research/wish-dashboard）的只读 HTTP 文件服务。
 *
 * 只服务 /wish-dashboard/ 前缀：
 *   /wish-dashboard/                → simple.html（默认界面）
 *   /wish-dashboard/detailed.html   → 详细版
 *   /wish-dashboard/index.html      → 两套看板的入口
 *   /wish-dashboard/_design/...     → 设计系统的 tokens / components / 报告
 *
 * 设计文件不复制、不改写；只在响应 HTML / JS 时把 ../academy-notes/、
 * ../bluearchive/ 这类指向 docs/design-research 的链接改成 /wish-dashboard/_design/。
 */
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyLiveDashboard, findDelivery } from './dashboard-live.mjs'
import { wrapDocView } from './docview.js'

const DESIGN_ROOT = resolve(fileURLToPath(new URL('./docs/design-research/', import.meta.url)))
const DASH_ROOT = resolve(DESIGN_ROOT, 'wish-dashboard')
const PREFIX = '/wish-dashboard/'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
}

function status(res, code, message) {
  res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
  res.end(message)
}

/** /wish-dashboard（无尾斜杠）→ /wish-dashboard/，保证所有相对链接落在新看板目录。 */
export function redirectDashboard(req, res) {
  const u = new URL(req.url || '/wish-dashboard', 'http://127.0.0.1')
  res.writeHead(302, { location: PREFIX + (u.search || ''), 'cache-control': 'no-store' })
  res.end()
}

export async function serveDashboard(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD', 'cache-control': 'no-store' })
      res.end()
      return
    }
    const u = new URL(req.url || PREFIX, 'http://127.0.0.1')
    let pathname
    try { pathname = decodeURIComponent(u.pathname) } catch { status(res, 400, 'bad path'); return }
    if (!pathname.startsWith(PREFIX)) { status(res, 404, 'not found'); return }
    // conversation.view 传入的当前 Session；不传时保留旧的「最近更新」回退（仅供直接打开旧链接）。
    const wantedSession = (u.searchParams.get('session') || '').trim()

    let rest = pathname.slice(PREFIX.length)
    if (rest === '') rest = 'simple.html'

    // 看板页面每 18s 用来判断有没有新进展；有新进展才整页重载，不打乱用户正在看的卡片。
    if (rest === '_live.json') {
      try {
        const demo = await readFile(resolve(DASH_ROOT, 'dashboard-data.js'), 'utf8')
        const data = new Function('window', demo + '\n;return window.DASHBOARD;')({})
        applyLiveDashboard(data, wantedSession)
        const payload = { sessionId: data.meta.sessionId || null, updatedAt: data.meta.updatedAt || null, data }
        const body = Buffer.from(JSON.stringify(payload), 'utf8')
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'content-length': body.length, 'cache-control': 'no-store' })
        if (req.method === 'HEAD') res.end()
        else res.end(body)
      } catch (_) {
        status(res, 500, 'live data error')
      }
      return
    }

    const parts = rest.split('/')
    if (parts.some((p) => p === '' || p === '.' || p === '..' || p.includes('\\') || p.includes('\0'))) {
      status(res, 400, 'bad path')
      return
    }

    // 真实交付页：由 wish-deliver 落进流程状态，不往仓库里写临时 HTML。
    if (parts[0] === 'live' && parts[1] === 'delivery' && parts.length === 4) {
      const record = findDelivery(parts[2], parts[3])
      if (!record || !record.html) { status(res, 404, 'delivery not found'); return }
      const page = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'
        + String(record.title).replace(/[<>&]/g, '') + '</title><style>body{margin:0;padding:32px;background:#fff;color:#1f2328;}main{max-width:980px;margin:0 auto;}html{color-scheme:light;}</style></head><body><main>'
        + wrapDocView({
          title: record.title,
          summary: record.summary,
          meta: [`代次 ${record.generation}`, record.version ? `版本 ${record.version}` : '', `交付 ${record.delivered_at}`, '交付人 许愿模式'],
          html: record.html,
        })
        + '</main></body></html>'
      const body = Buffer.from(page, 'utf8')
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': body.length, 'cache-control': 'no-store' })
      if (req.method === 'HEAD') res.end()
      else res.end(body)
      return
    }

    let fileRoot = DASH_ROOT
    let rel = rest
    if (parts[0] === '_design') {
      if (parts.length < 2) { status(res, 404, 'not found'); return }
      fileRoot = DESIGN_ROOT
      rel = parts.slice(1).join('/')
    }
    const target = resolve(fileRoot, rel)
    if (!target.startsWith(fileRoot + sep)) { status(res, 403, 'forbidden'); return }

    let body
    try {
      body = await readFile(target)
    } catch {
      status(res, 404, 'not found')
      return
    }

    const ext = extname(target).toLowerCase()
    if (ext === '.html' || ext === '.js' || ext === '.css') {
      let text = body.toString('utf8')
      if (ext === '.html' || ext === '.js') {
        text = text
          .replaceAll('../academy-notes/', '/wish-dashboard/_design/academy-notes/')
          .replaceAll('../bluearchive/', '/wish-dashboard/_design/bluearchive/')
          .replaceAll('../wish-dashboard/', '/wish-dashboard/')
      }
      // 看板是嵌在 DSH 主面板里的独立文档：不请求根域 /favicon.ico，避免 404 控制台错误。
      if (ext === '.html') text = text.replace('<head>', '<head>\n<link rel="icon" href="data:,">')
      // 浏览器加载子脚本时不继承页面的 ?session=...，在这里把同一会话透传给实时数据文件。
      if (ext === '.html' && wantedSession) {
        text = text.replaceAll('dashboard-data.js', 'dashboard-data.js?session=' + encodeURIComponent(wantedSession))
      }
      if (ext === '.js' && rest === 'dashboard-data.js') {
        try {
          // 演示数据文件只作为形状底板；真正服务时把同一形状换成流程状态里的实时数据。
          const data = new Function('window', text + '\n;return window.DASHBOARD;')({})
          if (data) {
            applyLiveDashboard(data, wantedSession)
            text = 'window.DASHBOARD = ' + JSON.stringify(data).replace(/</g, '\\u003c') + ';\n'
          }
        } catch (_) { /* 退回原始演示数据，不影响页面打开 */ }
      }
      body = Buffer.from(text, 'utf8')
    }

    const headers = {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'content-length': body.length,
      'cache-control': ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' ? 'no-store' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
    }
    res.writeHead(200, headers)
    if (req.method === 'HEAD') res.end()
    else res.end(body)
  } catch (error) {
    status(res, 500, 'dashboard error')
  }
}
