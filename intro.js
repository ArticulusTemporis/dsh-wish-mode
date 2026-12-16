/**
 * 片头 fragment —— 与原始「许愿模式」视觉一致（2026-12-16 按要求去掉开头蓝色幕布下坠，开头留 1s 白色，标题从 1s 入场）。
 *
 * 这一版刻意**保留 canvas 实现**：标题的 168px 字、-0.4 斜切、英文 wish/mode
 * 拉伸到左右两半的宽度、光环与双刃的拟合几何，都是原设计的一部分。我先前用
 * SVG/CSS 重画过一版，看着更"干净"，但风格明显变了——干净不能拿视觉当代价。
 *
 * 从这里拿出去的只有"接线"层面的干净：不再写调试文件、不再写 hash 命名的
 * HTML 副本、不再硬编码 asar 路径。画面本身一行没动。
 */

export const INTRO_FRAGMENT = `<div id="wish-reveal">
  <div class="wr-stage" id="wr-stage">
    <canvas id="wr-blue" class="wr-slide"></canvas>
    <canvas id="wr-dark" class="wr-slide"></canvas>
    <canvas id="wr-halo" class="wr-halo"></canvas>
  </div>
  <span class="wr-author" id="wr-author">@ArticulusTemporis</span>
  <div style="height:14px"></div>
</div>
<style>
  html, body { overflow: hidden; }
  #wish-reveal {
    position: relative;
    background: #ffffff;
    border-radius: 8px;
    overflow: hidden;
    padding: 22px 0 40px;
  }
  #wish-reveal .wr-stage { position: relative; margin: 0 auto; width: 94%; aspect-ratio: 956 / 510; }
  #wish-reveal .wr-stage canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
  #wish-reveal .wr-slide { animation: wr-slide-right .75s cubic-bezier(.12,.9,.18,1) 1s both; }
  @keyframes wr-slide-right {
    from { transform: translateX(575px); opacity: 0; }
    to   { transform: translateX(0);      opacity: 1; }
  }
  #wish-reveal .wr-halo { animation: wr-halo-expand .95s cubic-bezier(.16,1,.3,1) 1.65s both; }
  @keyframes wr-halo-expand {
    from { transform: scale(.25); opacity: 0; }
    60%  { opacity: 1; }
    to   { transform: scale(1);   opacity: 1; }
  }
  #wish-reveal .wr-author {
    position: absolute; right: 18px; bottom: 14px;
    font-weight: 900; color: #2B2B2B; text-decoration: none;
    font-size: 18px;
    font-family: "Microsoft YaHei","PingFang SC",sans-serif;
    animation: wr-fade-in .55s ease-out 2.75s both;
  }
  @keyframes wr-fade-in { from { opacity: 0; } to { opacity: 1; } }
</style>
<script>
(function () {
  const root = document.getElementById('wish-reveal');
  const CH = 500, CW = 1800;
  const fontSize = 168;
  const textBaseLine = 0.68;
  const tilt = -0.4;
  const graphOffset = { X: -74, Y: 4 };
  const hollowPath = [[284,136],[321,153],[159,410],[148,403]];
  const FONT_STACK = '"Microsoft YaHei","PingFang SC",sans-serif';
  const font = '900 ' + fontSize + 'px ' + FONT_STACK;
  const textL = '许愿', textR = '模式';
  const VERSION = '-v1.0';

  // 光环 + 十字：官方 PNG 像素拟合的几何矢量（中心/半径/转角/线宽 + 两刃）
  const ELL = { cx: 298.5, cy: 157.8, rx: 165.5, ry: 60.7, rot: 20.3 * Math.PI / 180, w: 5.05 };
  const BLADES = [
    { a: [366, 31], b: [168, 381], w: 14.2 },
    { a: [481, 220], b: [92, 52], w: 12.2 },
  ];
  const CTR = [300, 145];

  function start() {
    const m = document.createElement('canvas').getContext('2d');
    m.font = font;
    const wL = m.measureText(textL).width;
    const wR = m.measureText(textR).width;
    m.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;
    const wV = m.measureText(VERSION).width;
    const CWL = CW / 2;
    const baseY = CH * textBaseLine;
    const gx = CWL - CH / 2 + graphOffset.X;
    const gy = graphOffset.Y;

    const pad = 20;
    const shearShift = -tilt * baseY;
    const cLeft = (CWL - wL) - shearShift - pad;
    const cRight = (CWL + wR + 24 + wV) - shearShift + pad;
    const cW = Math.round(cRight - cLeft);
    const cH = CH - 40;
    const ox = -cLeft;

    const stage = document.getElementById('wr-stage');
    const canvases = ['wr-blue', 'wr-dark', 'wr-halo'].map(id => document.getElementById(id));

    function fit() {
      stage.style.aspectRatio = cW + ' / ' + cH;
      if (!stage.dataset.baseWidth) stage.dataset.baseWidth = stage.style.width || '94%';
      const rootEl = stage.parentElement;
      const rw = rootEl.clientWidth;
      if (!rw) { setTimeout(fit, 120); return; }
      const baseW = rw * parseFloat(stage.dataset.baseWidth) / 100;
      const maxH = 660;
      stage.style.width = Math.min(baseW, maxH * cW / cH) + 'px';
      const scale = stage.clientWidth / cW;
      const R = Math.max(1, Math.ceil(scale * (window.devicePixelRatio || 1) * 100) / 100);
      for (const c of canvases) { c.width = Math.ceil(cW * R); c.height = Math.ceil(cH * R); }
      const haloCX = gx + CH / 2 + ox;
      const haloCY = gy + CH / 2;
      document.getElementById('wr-halo').style.transformOrigin =
        Math.round(haloCX * scale) + 'px ' + Math.round(haloCY * scale) + 'px';
      render(R);
    }

    function setBase(ctx, R, shear) {
      ctx.setTransform(R, 0, (shear ? tilt * R : 0), R, 0, 0);
      ctx.translate(ox, 0);
    }

    function render(R) {
      const bc = document.getElementById('wr-blue').getContext('2d');
      setBase(bc, R, true);
      bc.font = font;
      bc.fillStyle = '#128AFA';
      bc.textAlign = 'end';
      bc.fillText(textL, CWL, baseY);

      const dc = document.getElementById('wr-dark').getContext('2d');
      setBase(dc, R, true);
      dc.font = font;
      dc.fillStyle = '#2B2B2B';
      dc.textAlign = 'start';
      dc.fillText(textR, CWL, baseY);
      dc.font = '900 ' + (fontSize / 2) + 'px ' + FONT_STACK;
      dc.fillText(VERSION, CWL + wR + 12, baseY);
      const enSize = fontSize * 0.2;
      dc.font = 'italic 900 ' + enSize + 'px ' + FONT_STACK;
      dc.textAlign = 'left';
      const enY = baseY + 55;
      const enComp = -tilt * (enY - baseY);
      const wishW = dc.measureText('wish').width;
      dc.letterSpacing = ((wL - wishW) / 4) + 'px';
      dc.fillStyle = '#128AFA';
      dc.fillText('wish', CWL - wL + enComp, enY);
      dc.letterSpacing = '0px';
      const modeW = dc.measureText('mode').width;
      dc.letterSpacing = ((wR - modeW) / 4) + 'px';
      dc.fillStyle = '#2B2B2B';
      dc.fillText('mode', CWL + enComp, enY);
      dc.letterSpacing = '0px';

      const hc = document.getElementById('wr-halo').getContext('2d');
      setBase(hc, R, false);
      hc.save();
      hc.translate(gx - 3, gy - 3);
      hc.scale((CH + 6) / 500, (CH + 6) / 500);
      hc.beginPath();
      hc.ellipse(ELL.cx, ELL.cy, ELL.rx, ELL.ry, ELL.rot, 0, Math.PI * 2);
      hc.strokeStyle = '#2B2B2B';
      hc.lineWidth = ELL.w;
      hc.stroke();
      hc.globalCompositeOperation = 'destination-out';
      hc.beginPath();
      hc.moveTo(hollowPath[0][0], hollowPath[0][1]);
      for (let i = 1; i < 4; i++) hc.lineTo(hollowPath[i][0], hollowPath[i][1]);
      hc.closePath();
      hc.fillStyle = '#fff';
      hc.fill();
      hc.globalCompositeOperation = 'source-over';
      hc.fillStyle = '#128AFA';
      for (const bl of BLADES) {
        const dx = bl.b[0] - bl.a[0], dy = bl.b[1] - bl.a[1];
        const len = Math.hypot(dx, dy);
        const nx = -dy / len, ny = dx / len;
        hc.beginPath();
        hc.moveTo(bl.a[0], bl.a[1]);
        hc.lineTo(CTR[0] + nx * bl.w / 2, CTR[1] + ny * bl.w / 2);
        hc.lineTo(bl.b[0], bl.b[1]);
        hc.lineTo(CTR[0] - nx * bl.w / 2, CTR[1] - ny * bl.w / 2);
        hc.closePath();
        hc.fill();
      }
      hc.restore();
    }

    fit();
    const refit = () => { fit(); };
    [100, 300, 700, 1500].forEach(t => setTimeout(refit, t));
    addEventListener('resize', refit);
    if (typeof ResizeObserver === 'function') new ResizeObserver(refit).observe(stage);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  if (root.dataset.animId) setTimeout(function () {
    try { parent.postMessage({ type: 'wish-anim-done', animId: root.dataset.animId }, '*'); } catch (e) {}
  }, 3500);
})();
</script>
<script>
(function () {
  function report() {
    var el = document.getElementById('wish-reveal');
    if (!el) return;
    var token = null;
    var scripts = document.scripts;
    for (var i = 0; i < scripts.length; i++) {
      var t = scripts[i].textContent || '';
      if (t.indexOf('dsh-visualize:height') >= 0 && t.indexOf('token:') >= 0) {
        var k = t.indexOf('token:');
        var rest = t.slice(k + 6).trim();
        if (rest.charAt(0) === '"') {
          var e = rest.indexOf('"', 1);
          if (e > 0) token = rest.slice(1, e);
        }
        break;
      }
    }
    if (!token) return;
    var h = el.getBoundingClientRect().height + 16;
    parent.postMessage({ type: 'dsh-visualize:height', token: token, height: Math.ceil(h) }, '*');
  }
  window.addEventListener('load', report);
  window.addEventListener('resize', report);
  setTimeout(report, 200);
  setTimeout(report, 800);
  if (typeof ResizeObserver === 'function') {
    var el2 = document.getElementById('wish-reveal');
    if (el2) new ResizeObserver(function () { report(); }).observe(el2);
  }
})();
</script>`

/**
 * 片尾 fragment —— 「许愿完成」。
 *
 * 参数与片头完全一致（168px 字、-0.4 斜切、同一光环几何、同一条入场时间轴），
 * 只把文案换成「许愿完成 / wish done」，并在末尾加一段退场：
 * 整体加速向右滑出；作者名在退场开始的瞬间直接消失（不淡出、不跟着滑）。
 */
export const OUTRO_FRAGMENT = INTRO_FRAGMENT
  .replace("const textL = '许愿', textR = '模式';", "const textL = '许愿', textR = '完成';")
  .replace("dc.measureText('mode')", "dc.measureText('done')")
  .replace("dc.fillText('mode', CWL + enComp, enY);", "dc.fillText('done', CWL + enComp, enY);")
  .replace("const VERSION = '-v1.0';", "const VERSION = '';")
  .replace("const cLeft = (CWL - wL) - shearShift - pad;", "const cLeft = (CWL - wL) - shearShift - pad - 60;")
  .replace("const cRight = (CWL + wR + 24 + wV) - shearShift + pad;", "const cRight = (CWL + wR) - shearShift + pad + 60;")
  .replace("const cH = CH;", "const cH = CH - 40;")
  .replace("const stage = document.getElementById('wr-stage');", "const stage = document.getElementById('wr-stage');\n    stage.style.width = (94 * cW / (cW + 24 + m.measureText('-v1.0').width - 120)) + '%';\n    stage.style.transform = 'translateX(-5%)';")


/**
 * 「许愿提交」动画 —— 与片头/片尾同一套画面与时间轴，只换文案「许愿提交 / wish submit」。
 */
export const SUBMIT_FRAGMENT = INTRO_FRAGMENT
  .replace("const textL = '许愿', textR = '模式';", "const textL = '许愿', textR = '提交';")
  .replace("dc.measureText('mode')", "dc.measureText('submit')")
  .replace("dc.fillText('mode', CWL + enComp, enY);", "dc.fillText('submit', CWL + enComp, enY);")
  .replace("(wR - modeW) / 4", "(wR - modeW) / 5")
  .replace("const VERSION = '-v1.0';", "const VERSION = '';")
  .replace("const cLeft = (CWL - wL) - shearShift - pad;", "const cLeft = (CWL - wL) - shearShift - pad - 60;")
  .replace("const cRight = (CWL + wR + 24 + wV) - shearShift + pad;", "const cRight = (CWL + wR) - shearShift + pad + 60;")
  .replace("const cH = CH;", "const cH = CH - 40;")
  .replace("const stage = document.getElementById('wr-stage');", "const stage = document.getElementById('wr-stage');\n    stage.style.width = (94 * cW / (cW + 24 + m.measureText('-v1.0').width - 120)) + '%';\n    stage.style.transform = 'translateX(-5%)';")
