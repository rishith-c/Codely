'use strict';

window.Codley = window.Codley || {};

(function (C) {

  // ---------- tiny DOM helper ----------
  C.el = function (tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'html') node.innerHTML = v;
      else node.setAttribute(k, v);
    }
    for (const ch of children) {
      if (ch == null) continue;
      node.append(ch.nodeType ? ch : document.createTextNode(ch));
    }
    return node;
  };

  C.esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Mini-markdown: escapes everything first, then supports **bold**,
  // `inline code` and ``` fenced blocks. Enough for Pip + lessons.
  C.mdLite = function (text) {
    let s = C.esc(text);
    s = s.replace(/```(\w*)\n([\s\S]*?)```/g, (_, _lang, code) => `<pre>${code.trimEnd()}</pre>`);
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/\n/g, '<br/>');
    s = s.replace(/<\/pre><br\/>/g, '</pre>');
    s = s.replace(/<br\/><pre>/g, '<pre>');
    return s;
  };

  // ---------- Pip's avatar (real VS Code codicons, mood-mapped) ----------
  // moods: happy | thinking | celebrate | oops
  const MASCOT_ICONS = {
    happy: 'sparkle',
    thinking: 'loading codicon-modifier-spin',
    celebrate: 'star-full',
    oops: 'lightbulb'
  };

  C.setMascot = function (elOrId, mood) {
    const node = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (node) node.innerHTML = `<i class="codicon codicon-${MASCOT_ICONS[mood] || MASCOT_ICONS.happy}"></i>`;
  };

  // ---------- toasts ----------
  C.toast = function (title, sub, color) {
    const zone = document.getElementById('toast-zone');
    const t = C.el('div', { class: 'toast' + (color ? ' ' + color : '') }, title);
    if (sub) t.append(C.el('div', { class: 'toast-sub' }, sub));
    zone.append(t);
    setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 350); }, 4200);
  };

  // ---------- confetti (brief and restrained) ----------
  C.confetti = function () {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.getElementById('confetti');
    cv.width = innerWidth; cv.height = innerHeight;
    const ctx = cv.getContext('2d');
    const colors = ['#0078d4', '#89d185', '#cccccc', '#cca700'];
    const bits = Array.from({ length: 56 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 200,
      y: innerHeight / 2.8,
      vx: (Math.random() - .5) * 8,
      vy: -Math.random() * 8 - 3,
      r: Math.random() * 3.5 + 2,
      c: colors[Math.floor(Math.random() * colors.length)],
      a: Math.random() * Math.PI,
      va: (Math.random() - .5) * .25
    }));
    let frames = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) {
        b.x += b.vx; b.y += b.vy; b.vy += .32; b.a += b.va;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
        ctx.globalAlpha = Math.max(0, 1 - frames / 75);
        ctx.fillStyle = b.c; ctx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r);
        ctx.restore();
      }
      if (++frames < 75) requestAnimationFrame(tick);
      else { ctx.clearRect(0, 0, cv.width, cv.height); cv.width = 0; cv.height = 0; }
    })();
  };

  // ---------- modal prompt ----------
  C.modalPrompt = function ({ title, body, placeholder, value, okLabel }) {
    return new Promise((resolve) => {
      const input = C.el('input', { type: 'text', placeholder: placeholder || '', spellcheck: 'false' });
      if (value) input.value = value;
      const close = (result) => { back.remove(); resolve(result); };
      const back = C.el('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } },
        C.el('div', { class: 'modal' },
          C.el('h3', {}, title),
          body ? C.el('p', {}, body) : null,
          input,
          C.el('div', { class: 'modal-row' },
            C.el('button', { class: 'btn btn-ghost btn-small', onclick: () => close(null) }, 'Cancel'),
            C.el('button', { class: 'btn btn-small', onclick: () => close(input.value.trim() || null) }, okLabel || 'OK'))));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') close(input.value.trim() || null);
        if (e.key === 'Escape') close(null);
      });
      document.body.append(back);
      setTimeout(() => input.focus(), 30);
    });
  };

  C.modalConfirm = function ({ title, body, okLabel }) {
    return new Promise((resolve) => {
      const close = (r) => { back.remove(); resolve(r); };
      const back = C.el('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(false); } },
        C.el('div', { class: 'modal' },
          C.el('h3', {}, title),
          body ? C.el('p', {}, body) : null,
          C.el('div', { class: 'modal-row' },
            C.el('button', { class: 'btn btn-ghost btn-small', onclick: () => close(false) }, 'Cancel'),
            C.el('button', { class: 'btn btn-small', onclick: () => close(true) }, okLabel || 'Yes'))));
      document.body.append(back);
    });
  };

})(window.Codley);
