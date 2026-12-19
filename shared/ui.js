(function () {
  'use strict';

  // props: class, text, value, checked, on:{event:fn}; anything else becomes an attribute.
  // null, undefined and false are dropped, so pass aria states as the strings 'true' / 'false'.
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'on') for (const [type, fn] of Object.entries(value)) node.addEventListener(type, fn);
      else if (key === 'value' || key === 'checked') node[key] = value;
      else node.setAttribute(key, value === true ? '' : String(value));
    }
    node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
    return node;
  }

  function fill(template, vars) {
    return template.replace(/\{(\w+)\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole));
  }

  function today() { return new Date(); }

  function minutes(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return [h ? `${h} 小時` : '', m || !h ? `${m} 分` : ''].filter(Boolean).join(' ');
  }

  function dates(start, end, withYear) {
    const [y1, m1, d1] = start.split('-').map(Number);
    const first = `${withYear ? `${y1}/` : ''}${m1}/${d1}`;
    if (!end || end === start) return first;
    const [y2, m2, d2] = end.split('-').map(Number);
    return `${first}–${withYear && y2 !== y1 ? `${y2}/` : ''}${m2}/${d2}`;
  }

  async function copy(text) {
    // file:// pages and older browsers have no clipboard API.
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fall through */ }
    const box = el('textarea', { 'aria-hidden': 'true', style: 'position:fixed;top:0;opacity:0;font-size:16px' });
    box.value = text;
    document.body.append(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { /* stays false */ }
    box.remove();
    return ok;
  }

  async function share(data) {
    if (navigator.share) {
      try { await navigator.share(data); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    return (await copy(data.text)) ? 'copied' : 'failed';
  }

  function isStandalone() {
    return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  }

  function isIOS() {
    // iPadOS reports itself as a Mac; the touch points give it away.
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  window.OP_UI = Object.freeze({ el, fill, today, minutes, dates, copy, share, isStandalone, isIOS });
})();
