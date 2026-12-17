/* Wish Dashboard — renderer + interactions. Classic script so file:// works. */
(() => {
  'use strict';
  const D = window.DASHBOARD;
  if (!D) return;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clampPct = (value) => Math.max(0, Math.min(100, Number(value) || 0));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const stateSymbol = (state) => (state === 'done' ? '✅' : state === 'doing' ? '▶' : '○');
  const stateLabel = (state) => (state === 'done' ? '已完成' : state === 'doing' ? '进行中' : '未开始');
  const stateClass = (state) => (state === 'done' ? 'is-done' : state === 'doing' ? 'is-doing' : 'is-todo');

  function waitCounts() {
    const w = D.waits || {};
    const decide = w.decide || [], approve = w.approve || [], blocked = w.blocked || [];
    return { decide, approve, blocked, total: decide.length + approve.length + blocked.length };
  }

  /* ----------------------------- shared chrome ---------------------------- */
  function setText(selector, text) { $$(selector).forEach((el) => { el.textContent = text; }); }
  function setUpdated(time) {
    $$('[data-live-updated]').forEach((el) => {
      el.textContent = time;
      el.setAttribute('datetime', D.meta.updateDate + 'T' + time);
      el.title = D.meta.updateDate + ' ' + time + ' · 最后一条新数据的时间';
    });
  }
  let toastTimer;
  function toast(message) {
    const t = $('[data-toast]');
    if (!t) return;
    t.textContent = message;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2300);
  }

  /*
     "still alive" state.
     A breathing dot shows it is polling; every check also turns the refresh
     icon once and says "正在检查…" → "刚刚检查 · 没有新进展" → "已是最新".
     When nothing changed, we do NOT touch the "更新于" data timestamp.
  */
  let isChecking = false;
  let liveResetTimer;
  function runCheck(manual) {
    if (isChecking) return;
    isChecking = true;
    const live = $('[data-live-status]');
    const liveText = $('[data-live-text]');
    const btns = $$('[data-refresh]');
    clearTimeout(liveResetTimer);
    if (live) { live.classList.add('is-checking'); live.classList.remove('is-fresh'); }
    if (liveText) liveText.textContent = '正在检查…';
    btns.forEach((b) => { b.classList.add('is-refreshing'); b.disabled = true; });

    liveResetTimer = setTimeout(() => {
      isChecking = false;
      btns.forEach((b) => { b.classList.remove('is-refreshing'); b.disabled = false; });
      if (live) { live.classList.remove('is-checking'); live.classList.add('is-fresh'); }
      if (liveText) liveText.textContent = '刚刚检查 · 没有新进展';
      if (manual) toast('检查完成 · 没有新进展');
      liveResetTimer = setTimeout(() => {
        if (isChecking) return;
        if (live) live.classList.remove('is-fresh');
        if (liveText) liveText.textContent = '已是最新';
      }, 2800);
    }, reduceMotion.matches ? 0 : 520);
  }

  function setupChrome() {
    setText('[data-bind="subtitle"]', D.meta.subtitle || '');
    setText('[data-bind="code"]', D.meta.code);
    setText('[data-bind="dataBadge"]', D.meta.dataBadge || (D.meta.demo ? 'DEMO DATA · WISH-042' : 'LIVE DATA'));
    setText('[data-bind="updateDate"]', D.meta.updateDate || '');
    setUpdated(D.meta.updated);

    const currentLiveStamp = `${D.meta.sessionId || ''}|${D.meta.updatedAt || ''}`;
    const liveQuery = D.meta.sessionId ? '?session=' + encodeURIComponent(D.meta.sessionId) : '';
    async function probeLive(manual) {
      if (!location.protocol.startsWith('http')) return;
      try {
        const res = await fetch('_live.json' + liveQuery, { cache: 'no-store' });
        if (!res.ok) return;
        const payload = await res.json();
        const nextStamp = `${payload?.sessionId || ''}|${payload?.updatedAt || ''}`;
        if (payload?.updatedAt && nextStamp !== currentLiveStamp) {
          if (manual) toast('发现新进展，正在刷新看板');
          location.reload();
        }
      } catch (_) { /* 本地设计稿 / 演示页没有 _live.json，静默跳过 */ }
    }

    $$('[data-refresh]').forEach((btn) => {
      btn.addEventListener('click', () => runCheck(true));
      btn.addEventListener('click', () => { probeLive(true); });
    });
    // Quiet auto-check: proves the page is alive even when there is no new data.
    if ($('[data-live-status]')) {
      setInterval(() => { if (!document.hidden) runCheck(false); }, 18000);
      setInterval(() => { if (!document.hidden) probeLive(false); }, 18000);
    }
  }

  function animateCounts() {
    $$('[data-countup]').forEach((el) => {
      const target = Number(el.dataset.countup) || 0;
      cancelAnimationFrame(el._anRaf);
      if (reduceMotion.matches) { el.textContent = String(target); return; }
      const started = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - started) / 720);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(target * eased));
        if (t < 1) el._anRaf = requestAnimationFrame(tick);
      };
      el._anRaf = requestAnimationFrame(tick);
    });
  }

  /* -------------------------------- SIMPLE -------------------------------- */
  function renderSimple() {
    const overall = clampPct(D.overall);
    const complete = overall >= 100;
    const slab = $('.simple-number');
    if (slab) slab.classList.toggle('is-complete', complete);
    const totalEl = $('.simple-number__value');
    if (totalEl) {
      if (complete) { totalEl.removeAttribute('data-countup'); totalEl.textContent = '完成'; }
      else { totalEl.dataset.countup = String(overall); totalEl.textContent = String(overall); }
    }
    const unitEl = $('.simple-number__unit');
    if (unitEl) unitEl.textContent = complete ? 'COMPLETE' : '%';
    const bar = $('.simple-bar');
    if (bar) {
      bar.style.setProperty('--p', overall + '%');
      bar.setAttribute('aria-valuenow', String(overall));
      bar.setAttribute('aria-label', '总进度 ' + overall + '%');
    }
    const caption = $('#simple-caption');
    if (caption) caption.innerHTML = '<span class="an-tri" aria-hidden="true"></span>下一步：<b>' + esc(D.current.next) + '</b><span class="simple-caption__dot">·</span>' + esc(D.current.eta);

    const wc = waitCounts();

    /* AFK summary replaces the old 5-step questionnaire rail */
    const afk = $('#simple-afk');
    if (afk) afk.innerHTML =
      '<div class="simple-afk__cell"><span class="an-eyebrow">AFK summary / 你离场后</span><div class="simple-afk__value">' + esc(D.afk.completed) + '<small> 件完成</small></div><p class="simple-afk__note">自 ' + esc(D.afk.since) + ' 起 · 不用你盯着</p></div>' +
      '<div class="simple-afk__cell simple-afk__cell--now"><span class="an-eyebrow">Now / 当前阶段<span class="workdots" aria-hidden="true"><i></i><i></i><i></i></span></span><div class="simple-afk__nowline"><span class="simple-afk__nowtitle">' + esc(D.current.title) + '</span><span class="simple-afk__nowgen">' + esc(D.current.generation) + ' · ' + clampPct(D.current.percent) + '%</span></div><p class="simple-afk__note simple-afk__note--doing">' + esc(D.current.shortDoing) + '</p></div>' +
      '<div class="simple-afk__cell"><span class="an-eyebrow">Needs you / 待你拍板</span><div class="simple-afk__value' + (wc.total ? ' simple-afk__value--alert' : '') + '">' + wc.total + '<small> 件</small></div><p class="simple-afk__note">' + (wc.total ? '看一眼详细版' : '无需你介入') + '</p></div>';

    /* Waiting card only exists if there is actually something for you to do. */
    const waits = $('#simple-wait');
    if (waits) {
      if (!wc.total) {
        waits.hidden = true;
        waits.innerHTML = '';
      } else {
        waits.hidden = false;
        let w = null, label = '', type = '';
        if (wc.decide.length) { w = wc.decide[0]; label = '等你定'; type = 'decide'; }
        else if (wc.approve.length) { w = wc.approve[0]; label = '等你审批'; type = 'approve'; }
        else { w = wc.blocked[0]; label = '被阻塞'; type = 'blocked'; }
        waits.innerHTML =
          '<div class="simple-wait__top"><span class="an-label an-label--ink an-label--sm"><span class="an-tri" aria-hidden="true"></span>' + label + '</span><span class="simple-wait__count">' + (type === 'decide' ? wc.decide.length : type === 'approve' ? wc.approve.length : wc.blocked.length) + '</span></div>' +
          '<h2 class="simple-wait__title">' + esc(w.title) + '</h2>' +
          '<p class="simple-wait__why">' + esc(w.why) + '</p>' +
          '<div class="simple-wait__foot"><span class="simple-wait__counts">待你定 ' + wc.decide.length + ' · 审批 ' + wc.approve.length + ' · 阻塞 ' + wc.blocked.length + '</span><a class="an-btn an-btn--night an-btn--sm" href="detailed.html#waitings">打开详细版 <span aria-hidden="true">→</span></a></div>';
      }
    }

    const minis = $('#simple-minis');
    if (minis) {
      const doingAgents = D.agents.filter((a) => a.state === 'doing').length;
      minis.innerHTML =
        '<span class="simple-metric"><span class="an-eyebrow">Subagents / 子代理</span><b>' + doingAgents + '<small> / ' + D.agents.length + ' 在跑</small></b></span>' +
        '<span class="simple-metric"><span class="an-eyebrow">Self-check / 自检</span><b>' + D.selfCheck.passed + '<small> / ' + D.selfCheck.total + ' 通过</small></b></span>' +
        '<span class="simple-metric"><span class="an-eyebrow">Deliverables / 交付物</span><b>' + D.deliverables.length + '<small> 个可打开</small></b></span>';
    }

    /* Right-side news: latest one opened in full, earlier ones title-only */
    const news = $('#simple-news');
    const latest = D.news[0];
    if (news && latest) {
      const past = D.news.slice(1, 5);
      news.innerHTML =
        '<div class="simple-news__head"><div><p class="an-kicker">Progress feed <span>/ 新闻流</span></p><h2 class="simple-news__title" id="simple-news-title">最新进展</h2></div><a class="simple-news__all" href="detailed.html#news">全部 ' + D.news.length + ' 条 <span aria-hidden="true">→</span></a></div>' +
        '<article class="simple-lead">' +
          '<p class="simple-lead__meta"><span class="simple-lead__time">' + esc(latest.time) + '</span><span class="simple-lead__cat">' + esc(latest.category) + '</span><span class="simple-lead__lift">' + esc(latest.lift) + '</span></p>' +
          '<h3 class="simple-lead__title">' + esc(latest.title) + '</h3>' +
          '<p class="simple-lead__point"><b>提分点</b>' + esc(latest.point) + '</p>' +
          latest.detail.map((p) => '<p class="simple-lead__text">' + esc(p) + '</p>').join('') +
          '<p class="simple-lead__next"><b>下一步</b><span>' + esc(latest.next) + '</span></p>' +
        '</article>' +
        '<ol class="simple-past" aria-label="过去的进展">' +
          past.map((n) => '<li><a href="detailed.html#news"><span class="simple-past__time">' + esc(n.time) + '</span><span class="simple-past__title">' + esc(n.title) + '</span><span class="simple-past__arrow" aria-hidden="true">→</span></a></li>').join('') +
        '</ol>';
    }
    animateCounts();
  }

  /* -------------------------------- DETAILED ------------------------------- */
  function taskCounts() {
    let total = 0, done = 0;
    D.tasks.forEach((t) => { total++; if (t.state === 'done') done++; (t.children || []).forEach((c) => { total++; if (c.state === 'done') done++; }); });
    return { total, done };
  }

  function renderDetailed() {
    const overall = clampPct(D.overall);
    const complete = overall >= 100;
    const big = $('.d-big');
    if (big) big.classList.toggle('is-complete', complete);
    const totalEl = $('.d-big__value');
    if (totalEl) {
      if (complete) { totalEl.removeAttribute('data-countup'); totalEl.textContent = '完成'; }
      else { totalEl.dataset.countup = String(overall); totalEl.textContent = String(overall); }
    }
    const unitEl = $('.d-big__unit');
    if (unitEl) unitEl.textContent = complete ? 'COMPLETE' : '%';
    const bar = $('.d-bar');
    if (bar) {
      bar.style.setProperty('--p', overall + '%');
      bar.setAttribute('aria-valuenow', String(overall));
      bar.setAttribute('aria-label', '总进度 ' + overall + '%');
    }
    const caption = $('#d-hero-caption');
    if (caption) caption.innerHTML = '已完成 <b>' + overall + '%</b>，还差 <b>' + (100 - overall) + '%</b> 走到交付。你不在的时候，它也在往前走。';

    const wc = waitCounts();
    const now = $('#d-now');
    if (now) now.innerHTML =
      '<div class="d-now__head"><p class="an-kicker">AFK <span>/ 执行中</span><span class="workdots" aria-hidden="true"><i></i><i></i><i></i></span></p><span class="d-now__gen">' + esc(D.current.generation) + '</span></div>' +
      '<div class="d-now__titleline"><span class="an-tri" aria-hidden="true"></span><h1 class="d-now__title">' + esc(D.current.title) + '</h1></div>' +
      '<div class="d-now__progressline"><span class="an-eyebrow">本代</span><span class="d-now__bar" aria-hidden="true"><i style="--p:' + clampPct(D.current.percent) + '%"></i></span><b>' + clampPct(D.current.percent) + '%</b></div>' +
      '<p class="d-now__doing"><span class="an-eyebrow">现在做什么</span>' + esc(D.current.doing) + '</p>' +
      '<p class="d-now__next"><span class="d-now__nextlab">下一步</span><span>' + esc(D.current.next) + '</span><span class="d-now__eta">' + esc(D.current.eta) + '</span></p>' +
      '<p class="d-now__afk"><span class="an-eyebrow">AFK summary</span><span>自 ' + esc(D.afk.since) + ' 起已完成 <b>' + esc(D.afk.completed) + '</b> 件 · ' + (wc.total ? '<b>' + wc.total + '</b> 件待你拍板' : '0 件待你拍板 · 无需你介入') + '</span></p>';

    const counts = taskCounts();
    const tasksMeta = $('#d-tasks-meta');
    if (tasksMeta) tasksMeta.textContent = counts.total + ' 项 · ' + counts.done + ' 完成';

    const renderTask = (t, isChild) => {
      const p = clampPct(t.percent);
      return '<div class="d-task ' + (isChild ? 'd-task--child ' : '') + stateClass(t.state) + '">' +
        '<span class="d-task__state" role="img" aria-label="' + stateLabel(t.state) + '">' + stateSymbol(t.state) + '</span>' +
        '<div class="d-task__main">' +
          '<div class="d-task__titleline"><span class="d-task__no">' + esc(t.no) + '</span><span class="d-task__name">' + esc(t.name) + '</span><span class="d-task__pct">' + p + '%</span></div>' +
          (t.note ? '<p class="d-task__note">' + esc(t.note) + '</p>' : '') +
          '<div class="d-task__bar" aria-hidden="true"><i style="--p:' + p + '%"></i></div>' +
        '</div>' +
      '</div>';
    };
    const tasks = $('#d-tasks');
    if (tasks) tasks.innerHTML = D.tasks.map((t, i) => {
      const current = i === (D.tasks.findIndex((x) => x.state === 'doing'));
      return '<section class="d-taskgroup ' + stateClass(t.state) + (current ? ' is-current' : '') + '" aria-label="' + esc(t.no + ' ' + t.name) + '">' +
        renderTask(t, false) +
        ((t.children || []).length ? '<div class="d-taskgroup__kids">' + t.children.map((c) => renderTask(c, true)).join('') + '</div>' : '') +
      '</section>';
    }).join('');

    /* 卡点：只有真的存在时才出现；AFK 的干净状态不会留一张空卡占版面。 */
    const waitPanel = $('#waitings');
    const waitsMeta = $('#d-waits-meta');
    if (waitsMeta) waitsMeta.textContent = wc.decide.length + ' 待你定 · ' + wc.approve.length + ' 审批 · ' + wc.blocked.length + ' 阻塞';
    if (waitPanel) waitPanel.hidden = wc.total === 0;
    const waitHtml = (w, type) => {
      const tagClass = type === 'decide' ? 'an-tag an-tag--marker' : type === 'approve' ? 'an-tag an-tag--outline' : 'an-tag an-tag--quiet';
      const tagText = type === 'decide' ? '待你定' : type === 'approve' ? '审批' : '阻塞';
      return '<article class="d-wait d-wait--' + type + '">' +
        '<header class="d-wait__head"><span class="' + tagClass + '">' + tagText + '</span><span class="d-wait__due">' + esc(w.due || '') + '</span></header>' +
        '<h3 class="d-wait__title">' + esc(w.title) + '</h3>' +
        '<p class="d-wait__why">' + esc(w.why) + '</p>' +
        (w.options && w.options.length ? '<div class="d-wait__options">' + w.options.map((o) => '<span class="d-wait__option">' + esc(o) + '</span>').join('') + '</div>' : '') +
        (w.note ? '<p class="d-wait__note">' + esc(w.note) + '</p>' : '') +
      '</article>';
    };
    const waitsEl = $('#d-waits');
    if (waitsEl) waitsEl.innerHTML = wc.decide.map((w) => waitHtml(w, 'decide')).join('') + wc.approve.map((w) => waitHtml(w, 'approve')).join('') + wc.blocked.map((w) => waitHtml(w, 'blocked')).join('');

    const agents = $('#d-agents');
    if (agents) agents.innerHTML = D.agents.map((a, i) => {
      const p = clampPct(a.percent);
      const avatarClass = i % 3 === 0 ? 'is-blue' : i % 3 === 1 ? 'is-ink' : 'is-marker';
      return '<article class="d-agent ' + stateClass(a.state) + '">' +
        '<span class="d-agent__avatar ' + avatarClass + '" aria-hidden="true">' + esc((a.name || '?').slice(0, 1)) + '</span>' +
        '<div class="d-agent__main">' +
          '<div class="d-agent__name"><b>' + esc(a.name) + '</b><span>' + esc(a.role) + '</span><em>' + (a.state === 'doing' ? '▶ 在跑' : a.state === 'done' ? '✅ 完成' : '○ 待命') + '</em></div>' +
          '<p class="d-agent__task">' + esc(a.task) + '</p>' +
          '<div class="d-agent__bar" aria-hidden="true"><i style="--p:' + p + '%"></i></div>' +
        '</div>' +
        '<span class="d-agent__pct">' + p + '<small>%</small></span>' +
      '</article>';
    }).join('');
    const agentsMeta = $('#d-agents-meta');
    if (agentsMeta) agentsMeta.textContent = D.agents.filter((a) => a.state === 'doing').length + ' 在跑 · ' + D.agents.filter((a) => a.state === 'done').length + ' 完成';

    const self = D.selfCheck;
    const selfEl = $('#d-selfcheck');
    if (selfEl) {
      const dots = Array.from({ length: self.total }, (_, i) => '<i class="' + (i < self.passed ? 'is-on' : '') + '" aria-hidden="true"></i>').join('');
      selfEl.innerHTML =
        '<div class="d-self__top"><div class="d-self__big"><b>' + self.passed + '</b><span>/ ' + self.total + '</span></div><div class="d-self__right"><div class="d-self__dots" aria-label="已通过 ' + self.passed + ' 项，共 ' + self.total + ' 项">' + dots + '</div><p class="d-self__hint">' + esc(self.hint || '全部通过才算这一代完成') + '</p></div></div>' +
        '<ul class="d-self__pending">' + self.pending.map((t) => '<li><span aria-hidden="true">○</span>' + esc(t) + '</li>').join('') + '</ul>';
    }

    const news = $('#d-news');
    if (news) news.innerHTML = D.news.map((n) => {
      const catClass = n.category === '范围' ? 'is-quiet' : n.category === '研究' ? 'is-outline' : '';
      return '<details class="d-news__item">' +
        '<summary class="d-news__summary">' +
          '<span class="d-news__time">' + esc(n.time) + '</span>' +
          '<span class="d-news__cat ' + catClass + '">' + esc(n.category) + '</span>' +
          '<span class="d-news__titlewrap"><span class="d-news__title">' + esc(n.title) + '</span><span class="d-news__point"><b>提分点</b>' + esc(n.point) + '</span></span>' +
          '<span class="d-news__lift">' + esc(n.lift) + '</span>' +
          '<span class="d-news__chev" aria-hidden="true"></span>' +
        '</summary>' +
        '<div class="d-news__detail">' +
          n.detail.map((p) => '<p>' + esc(p) + '</p>').join('') +
          '<dl class="d-news__dl"><div><dt>证据</dt><dd>' + esc(n.evidence) + '</dd></div><div><dt>下一步</dt><dd>' + esc(n.next) + '</dd></div></dl>' +
        '</div>' +
      '</details>';
    }).join('');
    const newsMeta = $('#d-news-meta');
    if (newsMeta) newsMeta.textContent = D.news.length + ' 条 · 点一下展开详情';

    const deliv = $('#d-deliverables');
    if (deliv) deliv.innerHTML = D.deliverables.map((d) => '<a class="d-deliverable" href="' + esc(d.href) + '" target="_blank" rel="noopener">' +
      '<span class="d-deliverable__kind">' + esc(d.kind) + '</span>' +
      '<span class="d-deliverable__main"><b>' + esc(d.title) + '</b><small>' + esc(d.meta) + '</small></span>' +
      '<span class="d-deliverable__open">打开 ↗</span>' +
    '</a>').join('');

    const miles = $('#d-milestones');
    if (miles) miles.innerHTML = D.milestones.map((m) => '<div class="d-milestone ' + stateClass(m.state) + '">' +
      '<span class="d-milestone__dot" aria-hidden="true">' + (m.state === 'done' ? '✓' : m.state === 'doing' ? '▶' : '○') + '</span>' +
      '<div class="d-milestone__main"><span class="d-milestone__date">' + esc(m.date) + '</span><b class="d-milestone__label">' + esc(m.label) + '</b><p class="d-milestone__note">' + esc(m.note) + '</p></div>' +
    '</div>').join('');

    /* Archify：直接嵌入；仍保留单独打开入口 */
    const arch = $('#d-archify');
    const archMeta = $('#d-arch-meta');
    if (archMeta) archMeta.innerHTML = 'Archify · 直接嵌入 · <a class="an-link" href="' + esc(D.archify.href) + '" target="_blank" rel="noopener">单独打开 ↗</a>';
    if (arch) arch.innerHTML =
      '<div class="d-archify-embed"><iframe src="' + esc(D.archify.embedSrc) + '" title="' + esc(D.archify.title) + ' — Archify 架构图" loading="eager"></iframe></div>' +
      '<div class="d-archify-caption"><span><b>' + esc(D.archify.title) + '</b> · ' + esc(D.archify.note) + '</span><span>Archify · embed=1 · theme=light</span></div>';
    fitArchify();
    animateCounts();
  }

  /* Archify embed: body is 16 + (w - 16) * 696 / 1080 tall (see embed CSS of the artifact). */
  function fitArchify() {
    const wrap = $('.d-archify-embed');
    const iframe = wrap ? wrap.querySelector('iframe') : null;
    if (!wrap || !iframe) return;
    const w = wrap.clientWidth;
    if (!w) return;
    iframe.style.height = Math.ceil(16 + Math.max(0, w - 16) * 696 / 1080) + 'px';
  }

  /* ---------------------------------- init -------------------------------- */
  const isSimple = document.body.classList.contains('dash-simple');
  setupChrome();
  if (isSimple) renderSimple(); else renderDetailed();

  if (!isSimple) {
    const archWrap = $('.d-archify-embed');
    if (archWrap && 'ResizeObserver' in window) new ResizeObserver(fitArchify).observe(archWrap);
    window.addEventListener('resize', fitArchify);
  }

  function openTargetNews() {
    if (location.hash === '#news') {
      const first = $('.d-news__item');
      if (first) first.open = true;
    }
  }
  openTargetNews();
  window.addEventListener('hashchange', openTargetNews);
})();
