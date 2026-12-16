/**
 * 交付页/文档预览的共享外壳。
 * 把「标题 + 元信息 + 正文 HTML」统一成一张可读的文档视图；调用方只负责正文。
 */

import { escapeHtml } from './workflow.js'

export function wrapDocView({ title, html, summary = '', meta = [] }) {
  const metaHtml = (meta || []).filter(Boolean)
    .map((item) => `<span class="wish-docview-pill">${escapeHtml(item)}</span>`)
    .join('')
  return `<section class="wish-docview">
  <style>
    .wish-docview { color: var(--foreground, #1f2328); font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif; }
    .wish-docview-head { padding: 2px 2px 18px; border-bottom: 1px solid color-mix(in srgb, currentColor 16%, transparent); margin-bottom: 18px; }
    .wish-docview-kicker { font-size: 12px; letter-spacing: .12em; font-weight: 700; color: var(--primary, #128AFA); margin-bottom: 8px; }
    .wish-docview h2 { margin: 0 0 8px; font-size: 26px; line-height: 1.25; font-weight: 800; }
    .wish-docview-summary { margin: 0 0 12px; line-height: 1.7; opacity: .82; }
    .wish-docview-pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .wish-docview-pill { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; background: color-mix(in srgb, var(--primary, #128AFA) 11%, transparent); font-size: 12px; }
    .wish-docview-body { min-width: 0; }
  </style>
  <header class="wish-docview-head">
    <div class="wish-docview-kicker">DELIVERABLE / 许愿模式</div>
    <h2>${escapeHtml(title)}</h2>
    ${summary ? `<p class="wish-docview-summary">${escapeHtml(summary)}</p>` : ''}
    ${metaHtml ? `<div class="wish-docview-pills">${metaHtml}</div>` : ''}
  </header>
  <div class="wish-docview-body">${html}</div>
</section>`
}
