/* Editable project name for the dashboard header.
   Default is the placeholder "许愿模式"; the name typed here is stored in the
   browser (localStorage) and shared by the entry, simple and detailed pages. */
(() => {
  'use strict';
  const D = window.DASHBOARD || {};
  const META = D.meta || {};
  const PLACEHOLDER = META.projectPlaceholder || '许愿模式';
  const DEFAULT_NAME = (META.project && META.project !== PLACEHOLDER) ? META.project : '';
  const KEY = 'wish-dashboard:project-name';
  const WIN_PREFIX = 'wish-project:';
  const storageOK = (() => {
    try { localStorage.setItem('__wish-project-test', '1'); localStorage.removeItem('__wish-project-test'); return true; }
    catch (err) { return false; }
  })();

  function readStored() {
    let value = '';
    try { value = localStorage.getItem(KEY) || ''; } catch (err) { /* ignore */ }
    if (!value && window.name && window.name.indexOf(WIN_PREFIX) === 0) {
      try { value = decodeURIComponent(window.name.slice(WIN_PREFIX.length)); } catch (err) { value = ''; }
    }
    return String(value || '').trim();
  }

  function writeStored(value) {
    const name = String(value || '').trim();
    if (storageOK) {
      try { if (name) localStorage.setItem(KEY, name); else localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
    }
    try { window.name = name ? WIN_PREFIX + encodeURIComponent(name) : ''; } catch (err) { /* ignore */ }
  }

  function initialValue() { return readStored() || DEFAULT_NAME; }
  function current() { return initialValue() || PLACEHOLDER; }

  function syncLabels() {
    const name = current();
    document.querySelectorAll('[data-bind="project"]').forEach((el) => {
      if (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') el.textContent = name;
    });
    document.querySelectorAll('[data-bind="subtitle"]').forEach((el) => {
      if (META.subtitle) el.textContent = META.subtitle;
    });
  }

  const canvas = document.createElement('canvas');
  function measure(input) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cs = window.getComputedStyle(input);
    ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
    const text = input.value || input.placeholder || '';
    const width = ctx.measureText(text).width;
    input.style.width = Math.max(44, Math.ceil(width) + 6) + 'px';
  }

  function refresh() {
    const stored = initialValue();
    document.querySelectorAll('[data-project-name]').forEach((input) => {
      input.placeholder = PLACEHOLDER;
      if (document.activeElement !== input) input.value = stored;
      input.title = stored ? '点击修改项目名称' : '点击填写项目名称';
      measure(input);
    });
    syncLabels();
  }

  function init() {
    document.querySelectorAll('[data-project-name]').forEach((input) => {
      input.addEventListener('input', () => {
        writeStored(input.value);
        syncLabels();
        input.title = input.value.trim() ? '点击修改项目名称' : '点击填写项目名称';
        measure(input);
      });
      input.addEventListener('blur', () => {
        const value = input.value.trim();
        input.value = value;
        writeStored(value);
        syncLabels();
        input.title = value ? '点击修改项目名称' : '点击填写项目名称';
        measure(input);
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
        if (event.key === 'Escape') { input.value = initialValue(); syncLabels(); measure(input); input.blur(); }
      });
    });
    refresh();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => document.querySelectorAll('[data-project-name]').forEach(measure));
    }
    window.addEventListener('storage', refresh);
  }

  window.ProjectName = {
    fallback: PLACEHOLDER,
    current,
    refresh,
    reset() { writeStored(''); refresh(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
