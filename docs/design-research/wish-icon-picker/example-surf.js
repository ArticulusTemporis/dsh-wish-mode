/**
 * Wish Picker — 许愿模式 G0 的「图标 / 元素选样」交互。
 * 无依赖，file:// 或 HTTP 都能用。
 *
 * - 候选卡由模型按项目挑选后替换（网页资源 / 游戏资源 / 可获取的图 / 用户提供 / 自绘）。
 * - 像素画板支持 16 / 32 / 64 三档，默认 64×64；拖动绘制、橡皮、撤销（30 步）、清空、描摹底稿。
 * - 问用户：原生像素风格，还是用像素风格来拟合？选「拟合」后可把当前候选图降成像素稿再改。
 * - 选择结果写入 readonly textarea，可一键复制；自绘可导出透明底 PNG。
 */
(() => {
  'use strict';

  const PX = 512;
  const MAX_UNDO = 30;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const cards = $$('.wp-card');
  const grid = $('.wp-grid');
  const board = $('#pixel-board');
  const boardCtx = board.getContext('2d');
  const customPreview = $('#custom-preview');
  const customPreviewCtx = customPreview.getContext('2d');
  const customArt = $('.wp-card__art--custom');
  const pickedName = $('#picked-name');
  const pickedMode = $('#picked-mode');
  const choiceText = $('#choice-text');
  const customStatus = $('#custom-status');
  const downloadBtn = $('#download-custom');
  const undoBtn = $('#undo');
  const clearBtn = $('#clear');
  const ghostBtn = $('#ghost-toggle');
  const toastEl = $('#wp-toast');
  const drawBtn = $('#tool-draw');
  const eraseBtn = $('#tool-erase');
  const fillBtn = $('#tool-fill');
  const fitBtn = $('#fit-current');
  const boardTitle = $('#wp-board-title');
  const sizeButtons = $$('.wp-size__btn');
  const modeButtons = $$('.wp-opt');
  const lower = $('#wp-lower');
  const copyChoice = $('#copy-choice');

  const PICK_INFO = {
    classic: {
      name: '01 · 像素冲浪少女 · 用户原图',
      copy: '01 像素冲浪少女（用户原图）',
      form: '原生像素图',
    },
    game: {
      name: '02 · 浪尖冲浪者 · 游戏资源',
      copy: '02 浪尖冲浪者（game-icons · 游戏资源）',
      form: '游戏图标 · 非像素',
    },
    twemoji: {
      name: '03 · 冲浪的人 · 网页资源',
      copy: '03 冲浪的人（Twemoji · 网页资源）',
      form: '彩色表情 · 非像素',
    },
    lucide: {
      name: '04 · 浪线 · 网页资源',
      copy: '04 浪线（Lucide · 网页资源）',
      form: '线稿图标 · 非像素',
    },
    anime: {
      name: '05 · 动漫头像方向 · 可获取的图',
      copy: '05 动漫头像方向（DiceBear Adventurer · 可获取的图）',
      form: '动漫头像 · 非像素',
    },
    custom: {
      name: (size) => '06 · 自绘 · ' + size + ' × ' + size + ' 像素',
      copy: '06 自绘像素稿',
    },
  };

  const state = {
    pick: 'classic',
    size: 64,
    color: '#29292c',
    tool: 'draw',
    showGhost: false,
    hasDrawing: false,
    pixelMode: 'native',
    fitSource: 'classic',
  };

  /** Row-major colours; null = empty. Length = state.size². */
  let cells = new Array(state.size * state.size).fill(null);
  /** Entries: { size, pick, cells }. Undo restores size / pick too. */
  const undoStack = [];
  let ghostImage = null;
  let drawing = false;
  let strokeSnapshot = null;
  let lastCell = null;
  let toastTimer = 0;

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-on'), 2300);
  }

  function cellCount() {
    let count = 0;
    for (const cell of cells) if (cell !== null) count++;
    return count;
  }

  function modeLabel() {
    return state.pixelMode === 'fit' ? '用像素风格来拟合' : '原生像素风格';
  }

  /** 固定候选如实写它是不是像素图；只有自绘才用「原生 / 拟合」的说法。 */
  function formLabel() {
    if (state.pick === 'custom') return modeLabel();
    return PICK_INFO[state.pick].form || '原图';
  }

  function resultText() {
    const info = PICK_INFO[state.pick];
    const copy = state.pick === 'custom'
      ? '06 自绘像素稿（' + state.size + ' × ' + state.size + '）'
      : info.copy;
    return '图标/元素选择：' + copy + '；形式：' + formLabel();
  }

  function syncResult() {
    const info = PICK_INFO[state.pick];
    pickedName.textContent = typeof info.name === 'function' ? info.name(state.size) : info.name;
    pickedMode.textContent = formLabel();
    choiceText.value = resultText();
  }

  function drawPure(ctx) {
    ctx.clearRect(0, 0, PX, PX);
    const n = state.size;
    const step = PX / n;
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const color = cells[row * n + col];
        if (color === null) continue;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(col * step), Math.round(row * step), Math.ceil(step), Math.ceil(step));
      }
    }
  }

  function renderBoard() {
    const n = state.size;
    const step = PX / n;
    boardCtx.clearRect(0, 0, PX, PX);
    boardCtx.fillStyle = '#ffffff';
    boardCtx.fillRect(0, 0, PX, PX);
    if (state.showGhost && ghostImage && ghostImage.complete) {
      boardCtx.save();
      boardCtx.globalAlpha = 0.17;
      boardCtx.imageSmoothingEnabled = false;
      boardCtx.drawImage(ghostImage, 0, 0, PX, PX);
      boardCtx.restore();
    }
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const color = cells[row * n + col];
        if (color === null) continue;
        boardCtx.fillStyle = color;
        boardCtx.fillRect(col * step, row * step, step, step);
      }
    }
    boardCtx.save();
    boardCtx.strokeStyle = n > 32 ? 'rgba(41, 41, 44, 0.085)' : 'rgba(41, 41, 44, 0.12)';
    boardCtx.lineWidth = 1;
    boardCtx.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = i * step + 0.5;
      boardCtx.moveTo(p, 0);
      boardCtx.lineTo(p, PX);
      boardCtx.moveTo(0, p);
      boardCtx.lineTo(PX, p);
    }
    boardCtx.stroke();
    boardCtx.restore();
  }

  function renderCustomPreview() {
    customPreviewCtx.clearRect(0, 0, PX, PX);
    customPreviewCtx.fillStyle = '#ffffff';
    customPreviewCtx.fillRect(0, 0, PX, PX);
    drawPure(customPreviewCtx);
    customArt.classList.toggle('has-drawing', state.hasDrawing);
  }

  function refreshCustomState() {
    const count = cellCount();
    state.hasDrawing = count > 0;
    customStatus.textContent = state.hasDrawing
      ? '已画 ' + count + ' 格。可以继续改。'
      : '画板还是空的。';
    downloadBtn.disabled = !state.hasDrawing;
    undoBtn.disabled = undoStack.length === 0;
    clearBtn.disabled = !state.hasDrawing;
    renderBoard();
    renderCustomPreview();
    updateFitButton();
    syncResult();
    if (lower) lower.hidden = state.pick !== 'custom';
    if (copyChoice) copyChoice.disabled = state.pick === 'custom' && !state.hasDrawing;
  }

  function updateFitButton() {
    fitBtn.disabled = !(state.pixelMode === 'fit' && state.pick === 'custom');
  }

  function updateSizeUI() {
    for (const button of sizeButtons) {
      const on = Number(button.dataset.size) === state.size;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    boardTitle.textContent = state.size + ' × ' + state.size + ' 像素画板';
  }

  function choosePick(id) {
    if (!PICK_INFO[id]) return;
    if (id !== 'custom') state.fitSource = id;
    state.pick = id;
    for (const card of cards) {
      const on = card.dataset.pick === id;
      card.setAttribute('aria-checked', on ? 'true' : 'false');
      card.tabIndex = on ? 0 : -1;
    }
    refreshCustomState();
    try { history.replaceState(null, '', '#pick=' + id); } catch (_) { /* file:// / sandbox iframe 可能不允许 */ }
  }

  function activateCard(id) {
    choosePick(id);
  }

  // ---- undo ---------------------------------------------------------------
  function pushUndo() {
    undoStack.push({ size: state.size, pick: state.pick, cells: cells.slice() });
    while (undoStack.length > MAX_UNDO) undoStack.shift();
    undoBtn.disabled = undoStack.length === 0;
  }

  function restoreSnapshot(snapshot) {
    state.size = snapshot.size;
    cells = snapshot.cells.slice();
    updateSizeUI();
    choosePick(snapshot.pick);
  }

  // ---- tools / colours ----------------------------------------------------
  function selectTool(tool) {
    state.tool = tool === 'erase' ? 'erase' : tool === 'fill' ? 'fill' : 'draw';
    const drawOn = state.tool === 'draw';
    const eraseOn = state.tool === 'erase';
    const fillOn = state.tool === 'fill';
    drawBtn.classList.toggle('is-active', drawOn);
    drawBtn.setAttribute('aria-pressed', drawOn ? 'true' : 'false');
    eraseBtn.classList.toggle('is-active', eraseOn);
    eraseBtn.setAttribute('aria-pressed', eraseOn ? 'true' : 'false');
    fillBtn.classList.toggle('is-active', fillOn);
    fillBtn.setAttribute('aria-pressed', fillOn ? 'true' : 'false');
  }

  function selectSwatch(button) {
    for (const swatch of $$('.wp-swatch')) {
      const on = swatch === button;
      swatch.classList.toggle('is-active', on);
      swatch.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    state.color = button.dataset.color;
    selectTool('draw');
  }

  // ---- pixel board input --------------------------------------------------
  function cellFromEvent(event) {
    const rect = board.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.min(state.size - 1, Math.max(0, Math.floor((x / rect.width) * state.size)));
    const row = Math.min(state.size - 1, Math.max(0, Math.floor((y / rect.height) * state.size)));
    return row * state.size + col;
  }

  function lineIndices(from, to) {
    const n = state.size;
    const x0 = from % n, y0 = Math.floor(from / n);
    const x1 = to % n, y1 = Math.floor(to / n);
    const out = [];
    let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      out.push(y * n + x);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
    return out;
  }

  function paintCells(indices) {
    const value = state.tool === 'erase' ? null : state.color;
    let changed = false;
    for (const index of indices) {
      if (cells[index] !== value) { cells[index] = value; changed = true; }
    }
    if (!changed) return;
    refreshCustomState();
    if (state.hasDrawing && state.pick !== 'custom') choosePick('custom');
  }

  /** 颜料桶：把与落点连通的同色区域一次填成当前颜色。 */
  function floodFill(seed) {
    const target = cells[seed];
    const value = state.color;
    if (target === value) { toast('这一片已经是同一个颜色'); return; }
    pushUndo();
    const n = state.size;
    const stack = [seed];
    let count = 0;
    while (stack.length) {
      const index = stack.pop();
      if (cells[index] !== target) continue;
      cells[index] = value;
      count++;
      const x = index % n;
      const y = Math.floor(index / n);
      if (x > 0) stack.push(index - 1);
      if (x < n - 1) stack.push(index + 1);
      if (y > 0) stack.push(index - n);
      if (y < n - 1) stack.push(index + n);
    }
    refreshCustomState();
    if (state.hasDrawing && state.pick !== 'custom') choosePick('custom');
    toast('颜料桶已填充 ' + count + ' 格');
  }

  board.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    board.focus({ preventScroll: true });
    if (state.tool === 'fill') {
      const fillIndex = cellFromEvent(event);
      if (fillIndex !== null) floodFill(fillIndex);
      return;
    }
    pushUndo();
    strokeSnapshot = { size: state.size, cells: cells.slice() };
    drawing = true;
    lastCell = null;
    try { board.setPointerCapture(event.pointerId); } catch (_) {}
    const index = cellFromEvent(event);
    if (index !== null) {
      lastCell = index;
      paintCells([index]);
    }
  });

  board.addEventListener('pointermove', (event) => {
    if (!drawing) return;
    event.preventDefault();
    const index = cellFromEvent(event);
    if (index === null) return;
    if (lastCell === null) {
      lastCell = index;
      paintCells([index]);
    } else if (index !== lastCell) {
      paintCells(lineIndices(lastCell, index));
      lastCell = index;
    }
  });

  function endStroke() {
    if (!drawing) return;
    drawing = false;
    if (strokeSnapshot && strokeSnapshot.size === state.size
      && strokeSnapshot.cells.every((value, i) => value === cells[i])) {
      undoStack.pop();
      undoBtn.disabled = undoStack.length === 0;
    }
    strokeSnapshot = null;
    lastCell = null;
  }
  board.addEventListener('pointerup', endStroke);
  board.addEventListener('pointercancel', endStroke);
  board.addEventListener('lostpointercapture', endStroke);

  // ---- cards / controls ---------------------------------------------------
  for (const card of cards) {
    card.addEventListener('click', () => activateCard(card.dataset.pick));
  }

  grid.addEventListener('keydown', (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    const current = cards.indexOf(document.activeElement.closest('.wp-card'));
    if (current < 0) return;
    event.preventDefault();
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % cards.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + cards.length) % cards.length;
    else if (event.key === 'ArrowDown') next = Math.min(cards.length - 1, current + 1);
    else if (event.key === 'ArrowUp') next = Math.max(0, current - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = cards.length - 1;
    const target = cards[next];
    target.focus();
    choosePick(target.dataset.pick);
  });

  for (const swatch of $$('.wp-swatch')) {
    swatch.addEventListener('click', () => selectSwatch(swatch));
  }
  $('#custom-color').addEventListener('input', (event) => {
    state.color = event.target.value;
    for (const swatch of $$('.wp-swatch')) {
      swatch.classList.remove('is-active');
      swatch.setAttribute('aria-pressed', 'false');
    }
    selectTool('draw');
  });
  drawBtn.addEventListener('click', () => selectTool('draw'));
  eraseBtn.addEventListener('click', () => selectTool('erase'));
  fillBtn.addEventListener('click', () => selectTool('fill'));

  for (const button of sizeButtons) {
    button.addEventListener('click', () => {
      const nextSize = Number(button.dataset.size);
      if (![16, 32, 64].includes(nextSize) || nextSize === state.size) return;
      pushUndo();
      state.size = nextSize;
      cells = new Array(nextSize * nextSize).fill(null);
      updateSizeUI();
      refreshCustomState();
      toast('画板已切换为 ' + nextSize + ' × ' + nextSize);
    });
  }

  undoBtn.addEventListener('click', () => {
    const snapshot = undoStack.pop();
    if (!snapshot) { toast('没有可撤销的步骤'); return; }
    restoreSnapshot(snapshot);
    toast('已撤销一步');
  });

  clearBtn.addEventListener('click', () => {
    if (!cells.some((value) => value !== null)) return;
    pushUndo();
    cells = new Array(state.size * state.size).fill(null);
    refreshCustomState();
    toast('画板已清空');
  });

  ghostBtn.addEventListener('click', () => {
    state.showGhost = !state.showGhost;
    ghostBtn.classList.toggle('is-active', state.showGhost);
    ghostBtn.setAttribute('aria-pressed', state.showGhost ? 'true' : 'false');
    ghostBtn.textContent = state.showGhost ? '◉ 隐藏描摹底稿' : '◌ 描摹底稿';
    renderBoard();
  });

  downloadBtn.addEventListener('click', () => {
    if (!state.hasDrawing) return;
    const temp = document.createElement('canvas');
    temp.width = PX;
    temp.height = PX;
    drawPure(temp.getContext('2d')); // 透明底，可直接当图标用
    temp.toBlob((blob) => {
      if (!blob) { toast('导出失败，请稍后再试'); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'wish-icon-' + state.size + '.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('已导出 wish-icon-' + state.size + '.png（透明底 512×512）');
    }, 'image/png');
  });

  // ---- pixel style + fit --------------------------------------------------
  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      state.pixelMode = button.dataset.pixelMode === 'fit' ? 'fit' : 'native';
      for (const other of modeButtons) {
        const on = other === button;
        other.setAttribute('aria-checked', on ? 'true' : 'false');
        other.tabIndex = on ? 0 : -1;
      }
      updateFitButton();
      syncResult();
    });
  }

  fitBtn.addEventListener('click', () => {
    if (state.pixelMode !== 'fit') return;
    if (state.pick !== 'custom') return;
    const sourceId = state.fitSource || 'classic';
    const card = cards.find((item) => item.dataset.pick === sourceId);
    const img = card ? card.querySelector('img') : null;
    if (!img || !img.complete || !img.naturalWidth) { toast('图片还在加载，稍后再试'); return; }
    try {
      pushUndo();
      const n = state.size;
      const sample = document.createElement('canvas');
      sample.width = n;
      sample.height = n;
      const sctx = sample.getContext('2d');
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, n, n);
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(n / iw, n / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      sctx.drawImage(img, (n - dw) / 2, (n - dh) / 2, dw, dh);
      const data = sctx.getImageData(0, 0, n, n).data;
      const quant = (value) => Math.min(255, Math.round(value / 32) * 32);
      const next = new Array(n * n);
      for (let i = 0; i < n * n; i++) {
        const r = quant(data[i * 4]);
        const g = quant(data[i * 4 + 1]);
        const b = quant(data[i * 4 + 2]);
        next[i] = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
      }
      cells = next;
      refreshCustomState();
      toast('已把参考图拟合为 ' + n + ' × ' + n + ' 像素稿，可继续改');
    } catch (error) {
      toast('这张图无法自动拟合，请在画板上手动画');
    }
  });

  // ---- copy ---------------------------------------------------------------
  $('#copy-choice').addEventListener('click', async () => {
    const text = choiceText.value;
    try {
      await navigator.clipboard.writeText(text);
      toast('已复制，贴回对话就行');
      return;
    } catch (_) { /* 某些 iframe / file:// 下 clipboard 不可用，走兜底 */ }
    try {
      choiceText.focus();
      choiceText.select();
      const ok = document.execCommand('copy');
      toast(ok ? '已复制，贴回对话就行' : '已选中文本，请按 Ctrl+C 复制');
    } catch (_) {
      toast('已选中文本，请按 Ctrl+C 复制');
    }
  });

  // ---- init ---------------------------------------------------------------
  ghostImage = new Image();
  ghostImage.onload = () => { if (state.showGhost) renderBoard(); };
  ghostImage.src = 'assets/surf-original.png';

  const initial = new URLSearchParams(location.hash.replace(/^#/, '')).get('pick');
  const initialPick = initial && PICK_INFO[initial] ? initial : 'classic';
  state.pick = initialPick;
  if (initialPick !== 'custom') state.fitSource = initialPick;
  updateSizeUI();
  updateFitButton();
  for (const card of cards) {
    const on = card.dataset.pick === state.pick;
    card.setAttribute('aria-checked', on ? 'true' : 'false');
    card.tabIndex = on ? 0 : -1;
  }
  syncResult();
  refreshCustomState();
  try { history.replaceState(null, '', '#pick=' + state.pick); } catch (_) {}
})();
