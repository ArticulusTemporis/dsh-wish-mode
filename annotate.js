/**
 * 预览「指指点点」包装层 —— 选部件，不是选点。
 *
 * 预览区外面一枚「✎ 指指点点」按钮；点它进入选部件模式：
 *   - 鼠标移到哪个元素上，那个元素整块被框出来（同一个部件的边界）
 *   - 点一下 → 这个部件被选中（编号框）并写进清单
 *   - 通过 dshViz.prompt() 把「编号 + 文字/aria-label + 标签 + 位置」引用到对话输入框
 *
 * 选的是 DOM 元素（最小可指部件）：一个数字、一个按钮、一段文字、一张卡。
 * 只有从点击回调里能调 dshViz.prompt；canPrompt 为 false 时只提示、不假装成功。
 */

export function annotate(html) {
  return `<div id="pv-annot" class="pv-annot">
<div class="pv-stage" id="pv-stage">
${html}
<div class="pv-layer" id="pv-layer">
  <div class="pv-hover" id="pv-hover"></div>
</div>
</div>
<div class="pv-bar">
  <button class="pv-btn" id="pv-edit" type="button">✎ 指指点点</button>
  <span class="pv-hint" id="pv-hint">点「指指点点」后，点预览里的某个部件（数字、按钮、文字）引到对话</span>
  <span class="pv-count" id="pv-count"></span>
</div>
<style>
  .pv-annot { font-family: var(--font-sans); }
  .pv-annot .pv-stage { position: relative; }
  .pv-annot.is-editing .pv-stage { outline: 2px dashed var(--primary); outline-offset: 4px; border-radius: var(--radius); }
  .pv-annot .pv-layer { position: absolute; inset: 0; z-index: 99; pointer-events: none; }
  .pv-annot.is-editing .pv-layer { pointer-events: auto; cursor: crosshair; }
  .pv-annot .pv-hover {
    position: absolute; display: none; border: 2px solid var(--primary); border-radius: 4px;
    background: color-mix(in oklab, var(--primary) 12%, transparent); pointer-events: none;
  }
  .pv-annot .pv-pick {
    position: absolute; border: 2px solid var(--primary); border-radius: 4px;
    background: color-mix(in oklab, var(--primary) 10%, transparent); pointer-events: none;
  }
  .pv-annot .pv-n {
    position: absolute; left: -9px; top: -11px; width: 20px; height: 20px; border-radius: 50%;
    display: grid; place-items: center; background: var(--primary); color: var(--primary-foreground);
    font-size: 11px; font-weight: 700; border: 1.5px solid var(--primary-foreground);
  }
  .pv-annot .pv-bar { display: flex; align-items: center; gap: 10px; padding-top: 10px; flex-wrap: wrap; }
  .pv-annot .pv-btn {
    font: inherit; font-size: 12.5px; padding: 6px 14px; border-radius: var(--radius);
    border: 1px solid var(--border); background: var(--card); color: var(--foreground); cursor: pointer;
  }
  .pv-annot.is-editing .pv-btn { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
  .pv-annot .pv-hint { font-size: 11.5px; color: var(--muted-foreground); }
  .pv-annot .pv-count { font-size: 11.5px; color: var(--primary); margin-left: auto; }
</style>
<script>
(function () {
  var root = document.getElementById('pv-annot');
  if (!root) return;
  var stage = document.getElementById('pv-stage');
  var layer = document.getElementById('pv-layer');
  var hover = document.getElementById('pv-hover');
  var btn = document.getElementById('pv-edit');
  var hint = document.getElementById('pv-hint');
  var countEl = document.getElementById('pv-count');
  var editing = false;
  var picks = [];
  var hoverEl = null;

  function boxOf(el) {
    var r = el.getBoundingClientRect();
    var s = stage.getBoundingClientRect();
    return {
      x: (r.left - s.left) / s.width * 100,
      y: (r.top - s.top) / s.height * 100,
      w: r.width / s.width * 100,
      h: r.height / s.height * 100,
    };
  }

  function elementAt(cx, cy) {
    var under = document.elementsFromPoint(cx, cy);
    for (var i = 0; i < under.length; i++) {
      var n = under[i];
      if (!n || n.nodeType !== 1) continue;
      if (n === document.documentElement || n === document.body) continue;
      if (n.closest && (n.closest('.pv-layer') || n.closest('.pv-bar'))) continue;
      return n;
    }
    return null;
  }

  function describe(el) {
    var label = el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'));
    var tag = String(el.tagName || '').toLowerCase();
    if (label) return { text: String(label).slice(0, 40), tag: tag };
    var t = (el.textContent || '').replace(/\\s+/g, ' ').trim();
    if (t) return { text: t.length <= 20 ? t : t.slice(0, 20) + '…', tag: tag };
    var alt = el.getAttribute && el.getAttribute('alt');
    if (alt) return { text: String(alt).slice(0, 20), tag: tag };
    // 没文字也没标签的装饰性元素：用祖辈里最近的一段文字做上下文，
    // 免得一堆 <span> 都长一样、引用出来分不清是谁。
    var p = el.parentElement;
    while (p) {
      var pt = (p.textContent || '').replace(/\\s+/g, ' ').trim();
      if (pt) {
        var ctx = pt.length <= 20 ? pt : pt.slice(0, 20) + '…';
        return { text: '<' + tag + '>（在「' + ctx + '」里）', tag: tag };
      }
      p = p.parentElement;
    }
    return { text: '<' + tag + '>', tag: tag };
  }

  function showHover(el) {
    if (!el) { hover.style.display = 'none'; return; }
    var b = boxOf(el);
    hover.style.display = 'block';
    hover.style.left = b.x + '%';
    hover.style.top = b.y + '%';
    hover.style.width = b.w + '%';
    hover.style.height = b.h + '%';
  }

  function render() {
    var old = layer.querySelectorAll('.pv-pick');
    for (var k = 0; k < old.length; k++) old[k].remove();
    for (var i = 0; i < picks.length; i++) {
      var p = picks[i];
      var d = document.createElement('div');
      d.className = 'pv-pick';
      d.style.left = p.x + '%'; d.style.top = p.y + '%';
      d.style.width = p.w + '%'; d.style.height = p.h + '%';
      var n = document.createElement('span');
      n.className = 'pv-n'; n.textContent = String(i + 1);
      d.appendChild(n);
      layer.appendChild(d);
    }
    countEl.textContent = picks.length ? '已选 ' + picks.length + ' 个部件' : '';
  }

  function quote() {
    var lines = ['【指指点点】'];
    for (var i = 0; i < picks.length; i++) {
      var p = picks[i];
      lines.push((i + 1) + '. “' + p.text + '”');
    }
    lines.push('我的意见：');
    return lines.join('\\n');
  }

  function send() {
    if (!picks.length) return;
    if (!window.dshViz || !dshViz.canPrompt) {
      hint.textContent = '这个入口不能回填输入框，把编号告诉许愿就行';
      return;
    }
    dshViz.prompt(quote());
    hint.textContent = '已把 ' + picks.length + ' 个部件引用到输入框，补一句意见再发送';
  }

  layer.addEventListener('pointermove', function (e) {
    if (!editing) return;
    var el = elementAt(e.clientX, e.clientY);
    hoverEl = el;
    showHover(el);
  }, true);

  layer.addEventListener('pointerleave', function () {
    if (editing) showHover(null);
  });

  layer.addEventListener('pointerdown', function (e) {
    if (!editing) return;
    e.preventDefault();
    e.stopPropagation();
    var el = elementAt(e.clientX, e.clientY);
    if (!el) return;
    var b = boxOf(el);
    var d = describe(el);
    picks.push({ text: d.text, tag: d.tag, x: b.x, y: b.y, w: b.w, h: b.h });
    render();
    send();
  }, true);

  btn.addEventListener('click', function () {
    editing = !editing;
    root.classList.toggle('is-editing', editing);
    btn.textContent = editing ? '退出指指点点' : '✎ 指指点点';
    hint.textContent = editing
      ? '鼠标移到部件上高亮，点一下选中（数字 / 按钮 / 文字都行）'
      : '点「指指点点」后，点预览里的某个部件引到对话';
    if (!editing) showHover(null);
  });

  render();
})();
</script>
</div>`
}
