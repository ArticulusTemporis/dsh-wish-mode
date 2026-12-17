/**
 * 许愿模式 · 动画出现方式（客户端半边；原动画代码一帧不动）。
 *
 * 模板由 scripts/build-opening-client.mjs 原样内嵌 intro.js 的
 * INTRO_FRAGMENT / SUBMIT_FRAGMENT / OUTRO_FRAGMENT，生成根目录 client.js。
 *
 * - 开屏：仅许愿模式（agentPreset === 'strategist'）的空白会话第一次发送时自动播（每个会话一次）。
 * - 提交 / 片尾：模型调 wish-submit / wish-outro 时，Host 把事件放进队列；
 *   这里每 250ms 取一次，用同一个全屏外壳播放对应原动画，播完通知
 *   /wish-anim-done 让 wish-wait 结束。
 * - 三个画面都以「许愿模式 / 许愿提交 / 许愿完成」四个大字的中心对齐屏幕中心。
 */
window.__ModuleLoader__.load({
  id: 'dsh-wish-mode',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const SLOT = 'conversation.input.overlay'
    const STORE_PREFIX = 'wish-mode:opening-auto:'
    const HOLD_AFTER_LOAD_MS = 3800
    const CLOSE_AFTER_LOAD_MS = 4200
    const FALLBACK_MS = 7000
    const HTML = {
      intro: "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>许愿模式</title></head><body><div id=\"wish-reveal\">\n  <div class=\"wr-stage\" id=\"wr-stage\">\n    <canvas id=\"wr-blue\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-dark\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-halo\" class=\"wr-halo\"></canvas>\n  </div>\n  <span class=\"wr-author\" id=\"wr-author\">@ArticulusTemporis</span>\n  <div style=\"height:14px\"></div>\n</div>\n<style>\n  html, body { overflow: hidden; }\n  #wish-reveal {\n    position: relative;\n    background: #ffffff;\n    border-radius: 8px;\n    overflow: hidden;\n    padding: 22px 0 40px;\n  }\n  #wish-reveal .wr-stage { position: relative; margin: 0 auto; width: 94%; aspect-ratio: 956 / 510; }\n  #wish-reveal .wr-stage canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }\n  #wish-reveal .wr-slide { animation: wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both; }\n  @keyframes wr-slide-right {\n    from { transform: translateX(575px); opacity: 0; }\n    to   { transform: translateX(0);      opacity: 1; }\n  }\n  #wish-reveal .wr-halo { animation: wr-halo-expand .95s cubic-bezier(.16,1,.3,1) 1.65s both; }\n  @keyframes wr-halo-expand {\n    from { transform: scale(.25); opacity: 0; }\n    60%  { opacity: 1; }\n    to   { transform: scale(1);   opacity: 1; }\n  }\n  #wish-reveal .wr-author {\n    position: absolute; right: 18px; bottom: 14px;\n    font-weight: 900; color: #2B2B2B; text-decoration: none;\n    font-size: 18px;\n    font-family: \"Microsoft YaHei\",\"PingFang SC\",sans-serif;\n    animation: wr-fade-in .55s ease-out 2.75s both;\n  }\n  @keyframes wr-fade-in { from { opacity: 0; } to { opacity: 1; } }\n</style>\n<script>\n(function () {\n  const root = document.getElementById('wish-reveal');\n  const CH = 500, CW = 1800;\n  const fontSize = 168;\n  const textBaseLine = 0.68;\n  const tilt = -0.4;\n  const graphOffset = { X: -74, Y: 4 };\n  const hollowPath = [[284,136],[321,153],[159,410],[148,403]];\n  const FONT_STACK = '\"Microsoft YaHei\",\"PingFang SC\",sans-serif';\n  const font = '900 ' + fontSize + 'px ' + FONT_STACK;\n  const textL = '许愿', textR = '模式';\n  const VERSION = '-v1.0';\n\n  // 光环 + 十字：官方 PNG 像素拟合的几何矢量（中心/半径/转角/线宽 + 两刃）\n  const ELL = { cx: 298.5, cy: 157.8, rx: 165.5, ry: 60.7, rot: 20.3 * Math.PI / 180, w: 5.05 };\n  const BLADES = [\n    { a: [366, 31], b: [168, 381], w: 14.2 },\n    { a: [481, 220], b: [92, 52], w: 12.2 },\n  ];\n  const CTR = [300, 145];\n\n  function start() {\n    const m = document.createElement('canvas').getContext('2d');\n    m.font = font;\n    const wL = m.measureText(textL).width;\n    const wR = m.measureText(textR).width;\n    m.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n    const wV = m.measureText(VERSION).width;\n    const CWL = CW / 2;\n    const baseY = CH * textBaseLine;\n    const gx = CWL - CH / 2 + graphOffset.X;\n    const gy = graphOffset.Y;\n\n    const pad = 20;\n    const shearShift = -tilt * baseY;\n    const cLeft = (CWL - wL) - shearShift - pad;\n    const cRight = (CWL + wR + 24 + wV) - shearShift + pad;\n    const cW = Math.round(cRight - cLeft);\n    const cH = CH - 40;\n    const ox = -cLeft;\n\n    const stage = document.getElementById('wr-stage');\n    const canvases = ['wr-blue', 'wr-dark', 'wr-halo'].map(id => document.getElementById(id));\n\n    function fit() {\n      stage.style.aspectRatio = cW + ' / ' + cH;\n      if (!stage.dataset.baseWidth) stage.dataset.baseWidth = stage.style.width || '94%';\n      const rootEl = stage.parentElement;\n      const rw = rootEl.clientWidth;\n      if (!rw) { setTimeout(fit, 120); return; }\n      const baseW = rw * parseFloat(stage.dataset.baseWidth) / 100;\n      const maxH = 660;\n      stage.style.width = Math.min(baseW, maxH * cW / cH) + 'px';\n      const scale = stage.clientWidth / cW;\n      const R = Math.max(1, Math.ceil(scale * (window.devicePixelRatio || 1) * 100) / 100);\n      for (const c of canvases) { c.width = Math.ceil(cW * R); c.height = Math.ceil(cH * R); }\n      const haloCX = gx + CH / 2 + ox;\n      const haloCY = gy + CH / 2;\n      document.getElementById('wr-halo').style.transformOrigin =\n        Math.round(haloCX * scale) + 'px ' + Math.round(haloCY * scale) + 'px';\n      render(R);\n    }\n\n    function setBase(ctx, R, shear) {\n      ctx.setTransform(R, 0, (shear ? tilt * R : 0), R, 0, 0);\n      ctx.translate(ox, 0);\n    }\n\n    function render(R) {\n      const bc = document.getElementById('wr-blue').getContext('2d');\n      setBase(bc, R, true);\n      bc.font = font;\n      bc.fillStyle = '#128AFA';\n      bc.textAlign = 'end';\n      bc.fillText(textL, CWL, baseY);\n\n      const dc = document.getElementById('wr-dark').getContext('2d');\n      setBase(dc, R, true);\n      dc.font = font;\n      dc.fillStyle = '#2B2B2B';\n      dc.textAlign = 'start';\n      dc.fillText(textR, CWL, baseY);\n      dc.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n      dc.fillText(VERSION, CWL + wR + 12, baseY);\n      const enSize = fontSize * 0.2;\n      dc.font = 'italic 900 ' + enSize + 'px ' + FONT_STACK;\n      dc.textAlign = 'left';\n      const enY = baseY + 55;\n      const enComp = -tilt * (enY - baseY);\n      const wishW = dc.measureText('wish').width;\n      dc.letterSpacing = ((wL - wishW) / 4) + 'px';\n      dc.fillStyle = '#128AFA';\n      dc.fillText('wish', CWL - wL + enComp, enY);\n      dc.letterSpacing = '0px';\n      const modeW = dc.measureText('mode').width;\n      dc.letterSpacing = ((wR - modeW) / 4) + 'px';\n      dc.fillStyle = '#2B2B2B';\n      dc.fillText('mode', CWL + enComp, enY);\n      dc.letterSpacing = '0px';\n\n      const hc = document.getElementById('wr-halo').getContext('2d');\n      setBase(hc, R, false);\n      hc.save();\n      hc.translate(gx - 3, gy - 3);\n      hc.scale((CH + 6) / 500, (CH + 6) / 500);\n      hc.beginPath();\n      hc.ellipse(ELL.cx, ELL.cy, ELL.rx, ELL.ry, ELL.rot, 0, Math.PI * 2);\n      hc.strokeStyle = '#2B2B2B';\n      hc.lineWidth = ELL.w;\n      hc.stroke();\n      hc.globalCompositeOperation = 'destination-out';\n      hc.beginPath();\n      hc.moveTo(hollowPath[0][0], hollowPath[0][1]);\n      for (let i = 1; i < 4; i++) hc.lineTo(hollowPath[i][0], hollowPath[i][1]);\n      hc.closePath();\n      hc.fillStyle = '#fff';\n      hc.fill();\n      hc.globalCompositeOperation = 'source-over';\n      hc.fillStyle = '#128AFA';\n      for (const bl of BLADES) {\n        const dx = bl.b[0] - bl.a[0], dy = bl.b[1] - bl.a[1];\n        const len = Math.hypot(dx, dy);\n        const nx = -dy / len, ny = dx / len;\n        hc.beginPath();\n        hc.moveTo(bl.a[0], bl.a[1]);\n        hc.lineTo(CTR[0] + nx * bl.w / 2, CTR[1] + ny * bl.w / 2);\n        hc.lineTo(bl.b[0], bl.b[1]);\n        hc.lineTo(CTR[0] - nx * bl.w / 2, CTR[1] - ny * bl.w / 2);\n        hc.closePath();\n        hc.fill();\n      }\n      hc.restore();\n    }\n\n    fit();\n    const refit = () => { fit(); };\n    [100, 300, 700, 1500].forEach(t => setTimeout(refit, t));\n    addEventListener('resize', refit);\n    if (typeof ResizeObserver === 'function') new ResizeObserver(refit).observe(stage);\n  }\n\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);\n  else start();\n\n  if (root.dataset.animId) setTimeout(function () {\n    try { parent.postMessage({ type: 'wish-anim-done', animId: root.dataset.animId }, '*'); } catch (e) {}\n  }, 3500);\n})();\n</script>\n<script>\n(function () {\n  function report() {\n    var el = document.getElementById('wish-reveal');\n    if (!el) return;\n    var token = null;\n    var scripts = document.scripts;\n    for (var i = 0; i < scripts.length; i++) {\n      var t = scripts[i].textContent || '';\n      if (t.indexOf('dsh-visualize:height') >= 0 && t.indexOf('token:') >= 0) {\n        var k = t.indexOf('token:');\n        var rest = t.slice(k + 6).trim();\n        if (rest.charAt(0) === '\"') {\n          var e = rest.indexOf('\"', 1);\n          if (e > 0) token = rest.slice(1, e);\n        }\n        break;\n      }\n    }\n    if (!token) return;\n    var h = el.getBoundingClientRect().height + 16;\n    parent.postMessage({ type: 'dsh-visualize:height', token: token, height: Math.ceil(h) }, '*');\n  }\n  window.addEventListener('load', report);\n  window.addEventListener('resize', report);\n  setTimeout(report, 200);\n  setTimeout(report, 800);\n  if (typeof ResizeObserver === 'function') {\n    var el2 = document.getElementById('wish-reveal');\n    if (el2) new ResizeObserver(function () { report(); }).observe(el2);\n  }\n})();\n</script><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#ffffff;}#wish-reveal{position:relative!important;width:100vw!important;height:100vh!important;padding:0!important;border-radius:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:#ffffff!important;}#wish-reveal .wr-stage{width:84.6vw!important;translate:8.96% -10.76%;}</style></body></html>",
      submit: "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>许愿模式</title></head><body><div id=\"wish-reveal\">\n  <div class=\"wr-stage\" id=\"wr-stage\">\n    <canvas id=\"wr-blue\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-dark\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-halo\" class=\"wr-halo\"></canvas>\n  </div>\n  <span class=\"wr-author\" id=\"wr-author\">@ArticulusTemporis</span>\n  <div style=\"height:14px\"></div>\n</div>\n<style>\n  html, body { overflow: hidden; }\n  #wish-reveal {\n    position: relative;\n    background: #ffffff;\n    border-radius: 8px;\n    overflow: hidden;\n    padding: 22px 0 40px;\n  }\n  #wish-reveal .wr-stage { position: relative; margin: 0 auto; width: 94%; aspect-ratio: 956 / 510; }\n  #wish-reveal .wr-stage canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }\n  #wish-reveal .wr-slide { animation: wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both; }\n  @keyframes wr-slide-right {\n    from { transform: translateX(575px); opacity: 0; }\n    to   { transform: translateX(0);      opacity: 1; }\n  }\n  #wish-reveal .wr-halo { animation: wr-halo-expand .95s cubic-bezier(.16,1,.3,1) 1.65s both; }\n  @keyframes wr-halo-expand {\n    from { transform: scale(.25); opacity: 0; }\n    60%  { opacity: 1; }\n    to   { transform: scale(1);   opacity: 1; }\n  }\n  #wish-reveal .wr-author {\n    position: absolute; right: 18px; bottom: 14px;\n    font-weight: 900; color: #2B2B2B; text-decoration: none;\n    font-size: 18px;\n    font-family: \"Microsoft YaHei\",\"PingFang SC\",sans-serif;\n    animation: wr-fade-in .55s ease-out 2.75s both;\n  }\n  @keyframes wr-fade-in { from { opacity: 0; } to { opacity: 1; } }\n</style>\n<script>\n(function () {\n  const root = document.getElementById('wish-reveal');\n  const CH = 500, CW = 1800;\n  const fontSize = 168;\n  const textBaseLine = 0.68;\n  const tilt = -0.4;\n  const graphOffset = { X: -74, Y: 4 };\n  const hollowPath = [[284,136],[321,153],[159,410],[148,403]];\n  const FONT_STACK = '\"Microsoft YaHei\",\"PingFang SC\",sans-serif';\n  const font = '900 ' + fontSize + 'px ' + FONT_STACK;\n  const textL = '许愿', textR = '提交';\n  const VERSION = '';\n\n  // 光环 + 十字：官方 PNG 像素拟合的几何矢量（中心/半径/转角/线宽 + 两刃）\n  const ELL = { cx: 298.5, cy: 157.8, rx: 165.5, ry: 60.7, rot: 20.3 * Math.PI / 180, w: 5.05 };\n  const BLADES = [\n    { a: [366, 31], b: [168, 381], w: 14.2 },\n    { a: [481, 220], b: [92, 52], w: 12.2 },\n  ];\n  const CTR = [300, 145];\n\n  function start() {\n    const m = document.createElement('canvas').getContext('2d');\n    m.font = font;\n    const wL = m.measureText(textL).width;\n    const wR = m.measureText(textR).width;\n    m.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n    const wV = m.measureText(VERSION).width;\n    const CWL = CW / 2;\n    const baseY = CH * textBaseLine;\n    const gx = CWL - CH / 2 + graphOffset.X;\n    const gy = graphOffset.Y;\n\n    const pad = 20;\n    const shearShift = -tilt * baseY;\n    const cLeft = (CWL - wL) - shearShift - pad - 60;\n    const cRight = (CWL + wR) - shearShift + pad + 60;\n    const cW = Math.round(cRight - cLeft);\n    const cH = CH - 40;\n    const ox = -cLeft;\n\n    const stage = document.getElementById('wr-stage');\n    stage.style.width = (94 * cW / (cW + 24 + m.measureText('-v1.0').width - 120)) + '%';\n    stage.style.transform = 'translateX(-5%)';\n    const canvases = ['wr-blue', 'wr-dark', 'wr-halo'].map(id => document.getElementById(id));\n\n    function fit() {\n      stage.style.aspectRatio = cW + ' / ' + cH;\n      if (!stage.dataset.baseWidth) stage.dataset.baseWidth = stage.style.width || '94%';\n      const rootEl = stage.parentElement;\n      const rw = rootEl.clientWidth;\n      if (!rw) { setTimeout(fit, 120); return; }\n      const baseW = rw * parseFloat(stage.dataset.baseWidth) / 100;\n      const maxH = 660;\n      stage.style.width = Math.min(baseW, maxH * cW / cH) + 'px';\n      const scale = stage.clientWidth / cW;\n      const R = Math.max(1, Math.ceil(scale * (window.devicePixelRatio || 1) * 100) / 100);\n      for (const c of canvases) { c.width = Math.ceil(cW * R); c.height = Math.ceil(cH * R); }\n      const haloCX = gx + CH / 2 + ox;\n      const haloCY = gy + CH / 2;\n      document.getElementById('wr-halo').style.transformOrigin =\n        Math.round(haloCX * scale) + 'px ' + Math.round(haloCY * scale) + 'px';\n      render(R);\n    }\n\n    function setBase(ctx, R, shear) {\n      ctx.setTransform(R, 0, (shear ? tilt * R : 0), R, 0, 0);\n      ctx.translate(ox, 0);\n    }\n\n    function render(R) {\n      const bc = document.getElementById('wr-blue').getContext('2d');\n      setBase(bc, R, true);\n      bc.font = font;\n      bc.fillStyle = '#128AFA';\n      bc.textAlign = 'end';\n      bc.fillText(textL, CWL, baseY);\n\n      const dc = document.getElementById('wr-dark').getContext('2d');\n      setBase(dc, R, true);\n      dc.font = font;\n      dc.fillStyle = '#2B2B2B';\n      dc.textAlign = 'start';\n      dc.fillText(textR, CWL, baseY);\n      dc.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n      dc.fillText(VERSION, CWL + wR + 12, baseY);\n      const enSize = fontSize * 0.2;\n      dc.font = 'italic 900 ' + enSize + 'px ' + FONT_STACK;\n      dc.textAlign = 'left';\n      const enY = baseY + 55;\n      const enComp = -tilt * (enY - baseY);\n      const wishW = dc.measureText('wish').width;\n      dc.letterSpacing = ((wL - wishW) / 4) + 'px';\n      dc.fillStyle = '#128AFA';\n      dc.fillText('wish', CWL - wL + enComp, enY);\n      dc.letterSpacing = '0px';\n      const modeW = dc.measureText('submit').width;\n      dc.letterSpacing = ((wR - modeW) / 5) + 'px';\n      dc.fillStyle = '#2B2B2B';\n      dc.fillText('submit', CWL + enComp, enY);\n      dc.letterSpacing = '0px';\n\n      const hc = document.getElementById('wr-halo').getContext('2d');\n      setBase(hc, R, false);\n      hc.save();\n      hc.translate(gx - 3, gy - 3);\n      hc.scale((CH + 6) / 500, (CH + 6) / 500);\n      hc.beginPath();\n      hc.ellipse(ELL.cx, ELL.cy, ELL.rx, ELL.ry, ELL.rot, 0, Math.PI * 2);\n      hc.strokeStyle = '#2B2B2B';\n      hc.lineWidth = ELL.w;\n      hc.stroke();\n      hc.globalCompositeOperation = 'destination-out';\n      hc.beginPath();\n      hc.moveTo(hollowPath[0][0], hollowPath[0][1]);\n      for (let i = 1; i < 4; i++) hc.lineTo(hollowPath[i][0], hollowPath[i][1]);\n      hc.closePath();\n      hc.fillStyle = '#fff';\n      hc.fill();\n      hc.globalCompositeOperation = 'source-over';\n      hc.fillStyle = '#128AFA';\n      for (const bl of BLADES) {\n        const dx = bl.b[0] - bl.a[0], dy = bl.b[1] - bl.a[1];\n        const len = Math.hypot(dx, dy);\n        const nx = -dy / len, ny = dx / len;\n        hc.beginPath();\n        hc.moveTo(bl.a[0], bl.a[1]);\n        hc.lineTo(CTR[0] + nx * bl.w / 2, CTR[1] + ny * bl.w / 2);\n        hc.lineTo(bl.b[0], bl.b[1]);\n        hc.lineTo(CTR[0] - nx * bl.w / 2, CTR[1] - ny * bl.w / 2);\n        hc.closePath();\n        hc.fill();\n      }\n      hc.restore();\n    }\n\n    fit();\n    const refit = () => { fit(); };\n    [100, 300, 700, 1500].forEach(t => setTimeout(refit, t));\n    addEventListener('resize', refit);\n    if (typeof ResizeObserver === 'function') new ResizeObserver(refit).observe(stage);\n  }\n\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);\n  else start();\n\n  if (root.dataset.animId) setTimeout(function () {\n    try { parent.postMessage({ type: 'wish-anim-done', animId: root.dataset.animId }, '*'); } catch (e) {}\n  }, 3500);\n})();\n</script>\n<script>\n(function () {\n  function report() {\n    var el = document.getElementById('wish-reveal');\n    if (!el) return;\n    var token = null;\n    var scripts = document.scripts;\n    for (var i = 0; i < scripts.length; i++) {\n      var t = scripts[i].textContent || '';\n      if (t.indexOf('dsh-visualize:height') >= 0 && t.indexOf('token:') >= 0) {\n        var k = t.indexOf('token:');\n        var rest = t.slice(k + 6).trim();\n        if (rest.charAt(0) === '\"') {\n          var e = rest.indexOf('\"', 1);\n          if (e > 0) token = rest.slice(1, e);\n        }\n        break;\n      }\n    }\n    if (!token) return;\n    var h = el.getBoundingClientRect().height + 16;\n    parent.postMessage({ type: 'dsh-visualize:height', token: token, height: Math.ceil(h) }, '*');\n  }\n  window.addEventListener('load', report);\n  window.addEventListener('resize', report);\n  setTimeout(report, 200);\n  setTimeout(report, 800);\n  if (typeof ResizeObserver === 'function') {\n    var el2 = document.getElementById('wish-reveal');\n    if (el2) new ResizeObserver(function () { report(); }).observe(el2);\n  }\n})();\n</script><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#ffffff;}#wish-reveal{position:relative!important;width:100vw!important;height:100vh!important;padding:0!important;border-radius:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:#ffffff!important;}#wish-reveal .wr-stage{width:94vw!important;translate:1.678% -11.30%;}</style></body></html>",
      outro: "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>许愿模式</title></head><body><div id=\"wish-reveal\">\n  <div class=\"wr-stage\" id=\"wr-stage\">\n    <canvas id=\"wr-blue\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-dark\" class=\"wr-slide\"></canvas>\n    <canvas id=\"wr-halo\" class=\"wr-halo\"></canvas>\n  </div>\n  <span class=\"wr-author\" id=\"wr-author\">@ArticulusTemporis</span>\n  <div style=\"height:14px\"></div>\n</div>\n<style>\n  html, body { overflow: hidden; }\n  #wish-reveal {\n    position: relative;\n    background: #ffffff;\n    border-radius: 8px;\n    overflow: hidden;\n    padding: 22px 0 40px;\n  }\n  #wish-reveal .wr-stage { position: relative; margin: 0 auto; width: 94%; aspect-ratio: 956 / 510; }\n  #wish-reveal .wr-stage canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }\n  #wish-reveal .wr-slide { animation: wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both; }\n  @keyframes wr-slide-right {\n    from { transform: translateX(575px); opacity: 0; }\n    to   { transform: translateX(0);      opacity: 1; }\n  }\n  #wish-reveal .wr-halo { animation: wr-halo-expand .95s cubic-bezier(.16,1,.3,1) 1.65s both; }\n  @keyframes wr-halo-expand {\n    from { transform: scale(.25); opacity: 0; }\n    60%  { opacity: 1; }\n    to   { transform: scale(1);   opacity: 1; }\n  }\n  #wish-reveal .wr-author {\n    position: absolute; right: 18px; bottom: 14px;\n    font-weight: 900; color: #2B2B2B; text-decoration: none;\n    font-size: 18px;\n    font-family: \"Microsoft YaHei\",\"PingFang SC\",sans-serif;\n    animation: wr-fade-in .55s ease-out 2.75s both;\n  }\n  @keyframes wr-fade-in { from { opacity: 0; } to { opacity: 1; } }\n</style>\n<script>\n(function () {\n  const root = document.getElementById('wish-reveal');\n  const CH = 500, CW = 1800;\n  const fontSize = 168;\n  const textBaseLine = 0.68;\n  const tilt = -0.4;\n  const graphOffset = { X: -74, Y: 4 };\n  const hollowPath = [[284,136],[321,153],[159,410],[148,403]];\n  const FONT_STACK = '\"Microsoft YaHei\",\"PingFang SC\",sans-serif';\n  const font = '900 ' + fontSize + 'px ' + FONT_STACK;\n  const textL = '许愿', textR = '完成';\n  const VERSION = '';\n\n  // 光环 + 十字：官方 PNG 像素拟合的几何矢量（中心/半径/转角/线宽 + 两刃）\n  const ELL = { cx: 298.5, cy: 157.8, rx: 165.5, ry: 60.7, rot: 20.3 * Math.PI / 180, w: 5.05 };\n  const BLADES = [\n    { a: [366, 31], b: [168, 381], w: 14.2 },\n    { a: [481, 220], b: [92, 52], w: 12.2 },\n  ];\n  const CTR = [300, 145];\n\n  function start() {\n    const m = document.createElement('canvas').getContext('2d');\n    m.font = font;\n    const wL = m.measureText(textL).width;\n    const wR = m.measureText(textR).width;\n    m.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n    const wV = m.measureText(VERSION).width;\n    const CWL = CW / 2;\n    const baseY = CH * textBaseLine;\n    const gx = CWL - CH / 2 + graphOffset.X;\n    const gy = graphOffset.Y;\n\n    const pad = 20;\n    const shearShift = -tilt * baseY;\n    const cLeft = (CWL - wL) - shearShift - pad - 60;\n    const cRight = (CWL + wR) - shearShift + pad + 60;\n    const cW = Math.round(cRight - cLeft);\n    const cH = CH - 40;\n    const ox = -cLeft;\n\n    const stage = document.getElementById('wr-stage');\n    stage.style.width = (94 * cW / (cW + 24 + m.measureText('-v1.0').width - 120)) + '%';\n    stage.style.transform = 'translateX(-5%)';\n    const canvases = ['wr-blue', 'wr-dark', 'wr-halo'].map(id => document.getElementById(id));\n\n    function fit() {\n      stage.style.aspectRatio = cW + ' / ' + cH;\n      if (!stage.dataset.baseWidth) stage.dataset.baseWidth = stage.style.width || '94%';\n      const rootEl = stage.parentElement;\n      const rw = rootEl.clientWidth;\n      if (!rw) { setTimeout(fit, 120); return; }\n      const baseW = rw * parseFloat(stage.dataset.baseWidth) / 100;\n      const maxH = 660;\n      stage.style.width = Math.min(baseW, maxH * cW / cH) + 'px';\n      const scale = stage.clientWidth / cW;\n      const R = Math.max(1, Math.ceil(scale * (window.devicePixelRatio || 1) * 100) / 100);\n      for (const c of canvases) { c.width = Math.ceil(cW * R); c.height = Math.ceil(cH * R); }\n      const haloCX = gx + CH / 2 + ox;\n      const haloCY = gy + CH / 2;\n      document.getElementById('wr-halo').style.transformOrigin =\n        Math.round(haloCX * scale) + 'px ' + Math.round(haloCY * scale) + 'px';\n      render(R);\n    }\n\n    function setBase(ctx, R, shear) {\n      ctx.setTransform(R, 0, (shear ? tilt * R : 0), R, 0, 0);\n      ctx.translate(ox, 0);\n    }\n\n    function render(R) {\n      const bc = document.getElementById('wr-blue').getContext('2d');\n      setBase(bc, R, true);\n      bc.font = font;\n      bc.fillStyle = '#128AFA';\n      bc.textAlign = 'end';\n      bc.fillText(textL, CWL, baseY);\n\n      const dc = document.getElementById('wr-dark').getContext('2d');\n      setBase(dc, R, true);\n      dc.font = font;\n      dc.fillStyle = '#2B2B2B';\n      dc.textAlign = 'start';\n      dc.fillText(textR, CWL, baseY);\n      dc.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;\n      dc.fillText(VERSION, CWL + wR + 12, baseY);\n      const enSize = fontSize * 0.2;\n      dc.font = 'italic 900 ' + enSize + 'px ' + FONT_STACK;\n      dc.textAlign = 'left';\n      const enY = baseY + 55;\n      const enComp = -tilt * (enY - baseY);\n      const wishW = dc.measureText('wish').width;\n      dc.letterSpacing = ((wL - wishW) / 4) + 'px';\n      dc.fillStyle = '#128AFA';\n      dc.fillText('wish', CWL - wL + enComp, enY);\n      dc.letterSpacing = '0px';\n      const modeW = dc.measureText('done').width;\n      dc.letterSpacing = ((wR - modeW) / 4) + 'px';\n      dc.fillStyle = '#2B2B2B';\n      dc.fillText('done', CWL + enComp, enY);\n      dc.letterSpacing = '0px';\n\n      const hc = document.getElementById('wr-halo').getContext('2d');\n      setBase(hc, R, false);\n      hc.save();\n      hc.translate(gx - 3, gy - 3);\n      hc.scale((CH + 6) / 500, (CH + 6) / 500);\n      hc.beginPath();\n      hc.ellipse(ELL.cx, ELL.cy, ELL.rx, ELL.ry, ELL.rot, 0, Math.PI * 2);\n      hc.strokeStyle = '#2B2B2B';\n      hc.lineWidth = ELL.w;\n      hc.stroke();\n      hc.globalCompositeOperation = 'destination-out';\n      hc.beginPath();\n      hc.moveTo(hollowPath[0][0], hollowPath[0][1]);\n      for (let i = 1; i < 4; i++) hc.lineTo(hollowPath[i][0], hollowPath[i][1]);\n      hc.closePath();\n      hc.fillStyle = '#fff';\n      hc.fill();\n      hc.globalCompositeOperation = 'source-over';\n      hc.fillStyle = '#128AFA';\n      for (const bl of BLADES) {\n        const dx = bl.b[0] - bl.a[0], dy = bl.b[1] - bl.a[1];\n        const len = Math.hypot(dx, dy);\n        const nx = -dy / len, ny = dx / len;\n        hc.beginPath();\n        hc.moveTo(bl.a[0], bl.a[1]);\n        hc.lineTo(CTR[0] + nx * bl.w / 2, CTR[1] + ny * bl.w / 2);\n        hc.lineTo(bl.b[0], bl.b[1]);\n        hc.lineTo(CTR[0] - nx * bl.w / 2, CTR[1] - ny * bl.w / 2);\n        hc.closePath();\n        hc.fill();\n      }\n      hc.restore();\n    }\n\n    fit();\n    const refit = () => { fit(); };\n    [100, 300, 700, 1500].forEach(t => setTimeout(refit, t));\n    addEventListener('resize', refit);\n    if (typeof ResizeObserver === 'function') new ResizeObserver(refit).observe(stage);\n  }\n\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);\n  else start();\n\n  if (root.dataset.animId) setTimeout(function () {\n    try { parent.postMessage({ type: 'wish-anim-done', animId: root.dataset.animId }, '*'); } catch (e) {}\n  }, 3500);\n})();\n</script>\n<script>\n(function () {\n  function report() {\n    var el = document.getElementById('wish-reveal');\n    if (!el) return;\n    var token = null;\n    var scripts = document.scripts;\n    for (var i = 0; i < scripts.length; i++) {\n      var t = scripts[i].textContent || '';\n      if (t.indexOf('dsh-visualize:height') >= 0 && t.indexOf('token:') >= 0) {\n        var k = t.indexOf('token:');\n        var rest = t.slice(k + 6).trim();\n        if (rest.charAt(0) === '\"') {\n          var e = rest.indexOf('\"', 1);\n          if (e > 0) token = rest.slice(1, e);\n        }\n        break;\n      }\n    }\n    if (!token) return;\n    var h = el.getBoundingClientRect().height + 16;\n    parent.postMessage({ type: 'dsh-visualize:height', token: token, height: Math.ceil(h) }, '*');\n  }\n  window.addEventListener('load', report);\n  window.addEventListener('resize', report);\n  setTimeout(report, 200);\n  setTimeout(report, 800);\n  if (typeof ResizeObserver === 'function') {\n    var el2 = document.getElementById('wish-reveal');\n    if (el2) new ResizeObserver(function () { report(); }).observe(el2);\n  }\n})();\n</script><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#ffffff;}#wish-reveal{position:relative!important;width:100vw!important;height:100vh!important;padding:0!important;border-radius:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:#ffffff!important;}#wish-reveal .wr-stage{width:94vw!important;translate:1.773% -11.30%;}</style></body></html>",
    }

    const CSS = `
.wish-opening {
  position: fixed; inset: 0; z-index: 2147483000; overflow: hidden;
  background: #ffffff; cursor: pointer;
  transition: opacity .35s ease;
}
.wish-opening iframe {
  display: block; width: 100%; height: 100%; border: 0; pointer-events: none;
}
.wish-opening.is-leaving { opacity: 0; }
`

    function OpeningAuto({ sessionId, useSession, useProjection, useDocumentPortal }) {
      const Portal = useDocumentPortal()
      const [current, setCurrent] = useState(null)
      const [frameLoaded, setFrameLoaded] = useState(false)
      const [leaving, setLeaving] = useState(false)
      const currentRef = useRef(null)
      const pendingRef = useRef([])
      const seqRef = useRef(0)
      const armedRef = useRef(false)
      const firedRef = useRef(false)

      const showNext = () => {
        if (currentRef.current || pendingRef.current.length === 0) return
        const next = pendingRef.current.shift()
        const item = { ...next, seq: ++seqRef.current }
        currentRef.current = item
        setFrameLoaded(false)
        setLeaving(false)
        setCurrent(item)
      }

      const finishCurrent = () => {
        const done = currentRef.current
        if (!done) return
        currentRef.current = null
        setCurrent(null)
        if (done.animId) {
          try {
            fetch('/wish-anim-done?id=' + encodeURIComponent(done.animId), { method: 'POST' }).catch(() => {})
          } catch (error) {
            // 通知失败时 Host 侧 wish-wait 还有 15 秒兜底
          }
        }
        window.setTimeout(showNext, 30)
      }

      const blank = useSession((snapshot) => snapshot.blank)
      const promptAttempted = useSession((snapshot) => snapshot.promptAttempted)
      const pending = useSession((snapshot) => snapshot.pendingSubmissions.length > 0)
      const running = useSession((snapshot) => snapshot.running)
      const active = promptAttempted || pending || running
      // 这个客户端插件挂在所有预设上：只有许愿模式的会话才允许自动开屏 / 播放许愿动画。
      // 新会话的 agentPreset 可能在首轮开始前短暂为空，等它落成 strategist 再触发。
      const preset = useProjection('agentPreset')
      const isWishSession = preset === 'strategist'

      // 只有见过空白会话才武装；打开历史会话或追问都不会触发开屏。
      useEffect(() => {
        if (blank) armedRef.current = true
      }, [blank])

      useEffect(() => {
        if (firedRef.current || !active || !armedRef.current || !isWishSession) return
        firedRef.current = true
        let played = false
        try {
          const key = STORE_PREFIX + sessionId
          played = window.sessionStorage.getItem(key) === '1'
          if (!played) window.sessionStorage.setItem(key, '1')
        } catch (error) {
          // 存储不可用时仍靠 firedRef 只播一次
        }
        if (!played) {
          pendingRef.current.push({ kind: 'intro', animId: null })
          showNext()
        }
      }, [active, sessionId, isWishSession])

      // 轮询 Host 的动画队列：wish-submit / wish-outro / 手动 wish-intro 都会进这里。
      useEffect(() => {
        if (!isWishSession) return undefined
        let cancelled = false
        let since = Date.now() - 1
        let timer = 0
        const tick = async () => {
          let delay = 250
          try {
            const response = await fetch('/wish-animation/pending?since=' + since, { cache: 'no-store' })
            if (response.ok) {
              const list = await response.json()
              if (Array.isArray(list)) {
                for (const item of list) {
                  if (!item || typeof item.at !== 'number' || item.at < since) continue
                  since = Math.max(since, item.at)
                  if (item.kind === 'intro' || item.kind === 'submit' || item.kind === 'outro') {
                    pendingRef.current.push({ kind: item.kind, animId: item.id })
                    showNext()
                  }
                }
              }
            } else {
              // Host 侧还没加载队列路由（旧进程）时放慢轮询，重启后页面重载即恢复。
              delay = 2000
            }
          } catch (error) {
            // 队列暂不可用时下一轮再取
          }
          if (!cancelled) timer = window.setTimeout(tick, delay)
        }
        tick()
        return () => {
          cancelled = true
          window.clearTimeout(timer)
        }
      }, [sessionId, isWishSession])

      // 播放兜底 / Esc 跳过
      useEffect(() => {
        if (!current) return undefined
        const fallback = window.setTimeout(finishCurrent, FALLBACK_MS)
        const onKey = (event) => { if (event.key === 'Escape') finishCurrent() }
        window.addEventListener('keydown', onKey)
        return () => {
          window.clearTimeout(fallback)
          window.removeEventListener('keydown', onKey)
        }
      }, [current])

      // 蓝色幕布已去掉；开头留 1s 白色，标题 1s 入场 → 光环 1.65s → 作者 2.75s+0.55s，约 3.3 秒跑完。
      // 从 iframe onLoad 起等 3.8s 再淡出 0.35s，不截断结尾。
      useEffect(() => {
        if (!current || !frameLoaded) return undefined
        const hold = window.setTimeout(() => setLeaving(true), HOLD_AFTER_LOAD_MS)
        const close = window.setTimeout(finishCurrent, CLOSE_AFTER_LOAD_MS)
        return () => {
          window.clearTimeout(hold)
          window.clearTimeout(close)
        }
      }, [current, frameLoaded])

      if (!current || !Portal) return null
      const srcDoc = HTML[current.kind] || HTML.intro
      return h(
        Portal,
        null,
        h('style', null, CSS),
        h(
          'div',
          {
            className: 'wish-opening' + (leaving ? ' is-leaving' : ''),
            'data-wish-opening': current.kind,
            'aria-hidden': 'true',
            style: { visibility: frameLoaded ? 'visible' : 'hidden' },
            onClick: finishCurrent,
          },
          h('iframe', {
            key: current.seq,
            srcDoc,
            sandbox: 'allow-scripts',
            title: '许愿模式动画',
            tabIndex: -1,
            'data-wish-opening-frame': current.kind,
            onLoad: () => setFrameLoaded(true),
          }),
        ),
      )
    }

    /** 左侧固定入口的图标：四格看板 + 一条上升的勾。 */
    function DashboardGlyph({ size = 16, active = false }) {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true', style: { display: 'block' } },
        h('rect', { x: 2, y: 2, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.85 }),
        h('rect', { x: 9, y: 2, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.55 }),
        h('rect', { x: 2, y: 9, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.55 }),
        h('path', {
          d: 'M9.4 13.2l1.8-2 1.2 1.2 2-3.1',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          opacity: active ? 1 : 0.85,
        }),
      )
    }

    /**
     * DSH 固定主面板：填满中央区域，里面是新看板的 iframe。
     * 页面自己负责响应式布局；iframe 始终 100% 宽高，不写死像素，
     * 因此随主面板宽度 / 窗口尺寸变化时不会出现外层裁切或双滚动条。
     */
    function DashboardPanel() {
      return h(
        'div',
        {
          'data-wish-dashboard-panel': '1',
          style: {
            width: '100%', height: '100%', minHeight: 0, display: 'flex',
            flexDirection: 'column', background: '#f8f8f8',
          },
        },
        h('iframe', {
          src: '/wish-dashboard/',
          title: '愿望看板',
          style: {
            flex: '1 1 0', width: '100%', minHeight: 0, border: 0,
            display: 'block', background: '#f8f8f8',
          },
        }),
      )
    }

    /**
     * DSH 会话视图（落在 Chat / Trajectory / Stats 同一 View 行）。
     * conversation.view 的 scope 是 session，标准 props 直接带 sessionId：
     * 看板始终取当前会话的 workflow state，切会话自动换数据，不放在全局侧栏。
     */
    function WishDashboardView({ sessionId, useProjection }) {
      const preset = useProjection('agentPreset')
      if (preset && preset !== 'strategist') {
        return h(
          'div',
          { style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--muted-foreground)', fontSize: 14 } },
          '当前会话不是许愿模式，没有愿望看板。',
        )
      }
      return h(
        'div',
        {
          'data-wish-dashboard-view': '1',
          style: {
            width: '100%', height: '100%', minHeight: 0, display: 'flex',
            flexDirection: 'column', background: '#f8f8f8',
          },
        },
        h('iframe', {
          src: '/wish-dashboard/?session=' + encodeURIComponent(sessionId || ''),
          title: '愿望看板',
          style: {
            flex: '1 1 0', width: '100%', minHeight: 0, border: 0,
            display: 'block', background: '#f8f8f8',
          },
        }),
      )
    }

    return {
      name: 'wish-mode-client',
      inject: ['slots'],
      apply(ctx) {
        /**
         * conversation.view 的名单是全局的，不会按会话过滤；所以不能永久注册，
         * 否则创造 / 标准等会话也会出现「愿望看板」页签。
         * 这个零渲染观察者挂在 session 级的 conversation.input.overlay：
         * 只有当前会话是许愿模式时才注册视图，切走后立即 dispose。
         * 必须定义在 apply 内：effect 里要用到 apply(ctx) 这个 ctx。
         */
        let viewGates = 0
        let disposeDashboardView = null
        function WishDashboardViewGate({ useProjection }) {
          const isWish = useProjection('agentPreset') === 'strategist'
          useEffect(() => {
            if (!isWish) return undefined
            viewGates += 1
            if (viewGates === 1) {
              try {
                disposeDashboardView = ctx.slots.register(
                  { name: 'conversation.view', id: 'wish-dashboard', order: 20, label: '愿望看板' },
                  WishDashboardView,
                )
              } catch (error) {
                viewGates -= 1
                console.warn('wish-mode: cannot register dashboard view', error)
              }
            }
            return () => {
              viewGates -= 1
              if (viewGates === 0 && disposeDashboardView) {
                try { disposeDashboardView() } catch (_) {}
                disposeDashboardView = null
              }
            }
          }, [isWish])
          return null
        }

        ctx.slots.inject(SLOT, () => ctx.slots.register(
          { name: SLOT, id: 'wish-mode.opening-auto', order: 900 },
          OpeningAuto,
        ))
        ctx.slots.inject(SLOT, () => ctx.slots.register(
          { name: SLOT, id: 'wish-mode.dashboard-view-gate', order: 910 },
          WishDashboardViewGate,
        ))
      },
    }
  },
});
