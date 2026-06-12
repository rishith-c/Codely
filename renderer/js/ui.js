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

  // ---------- Pip the mascot (inline SVG owl) ----------
  // moods: happy | thinking | celebrate | oops
  C.mascotSVG = function (mood = 'happy', size = 64) {
    const eyes = {
      happy:     '<circle cx="38" cy="44" r="5.5" fill="#221603"/><circle cx="62" cy="44" r="5.5" fill="#221603"/><circle cx="40" cy="42" r="1.8" fill="#fff"/><circle cx="64" cy="42" r="1.8" fill="#fff"/>',
      thinking:  '<path d="M32 44 q6 -6 12 0" stroke="#221603" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="62" cy="44" r="5.5" fill="#221603"/><circle cx="64" cy="42" r="1.8" fill="#fff"/>',
      celebrate: '<path d="M32 46 q6 -9 12 0" stroke="#221603" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M56 46 q6 -9 12 0" stroke="#221603" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
      oops:      '<circle cx="38" cy="44" r="6.5" fill="#221603"/><circle cx="62" cy="44" r="6.5" fill="#221603"/><circle cx="40" cy="41.5" r="2.2" fill="#fff"/><circle cx="64" cy="41.5" r="2.2" fill="#fff"/>'
    }[mood] || '';
    const beak = mood === 'celebrate'
      ? '<path d="M46 54 q4 7 8 0 q-4 6 -8 0" fill="#d98a1c"/>'
      : '<path d="M46 52 l4 6 l4 -6 z" fill="#d98a1c"/>';
    const extra = mood === 'celebrate'
      ? '<text x="14" y="22" font-size="13">✦</text><text x="76" y="16" font-size="11">✦</text>'
      : (mood === 'thinking' ? '<circle cx="80" cy="20" r="3" fill="#6f6253"/><circle cx="88" cy="12" r="2" fill="#6f6253"/>' : '');
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="Pip the owl">
      <ellipse cx="50" cy="58" rx="32" ry="34" fill="#f5a93f"/>
      <ellipse cx="50" cy="64" rx="22" ry="24" fill="#ffd9a0"/>
      <path d="M22 36 q8 -16 28 -16 q20 0 28 16 q-8 -7 -28 -7 q-20 0 -28 7z" fill="#d98a1c"/>
      <circle cx="38" cy="44" r="11" fill="#fff7ea"/>
      <circle cx="62" cy="44" r="11" fill="#fff7ea"/>
      ${eyes}${beak}
      <path d="M30 86 l4 -7 M50 89 l0 -8 M70 86 l-4 -7" stroke="#d98a1c" stroke-width="4" stroke-linecap="round"/>
      ${extra}
    </svg>`;
  };

  C.setMascot = function (elOrId, mood, size) {
    const node = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (node) node.innerHTML = C.mascotSVG(mood, size || 64);
  };

  // ---------- toasts ----------
  C.toast = function (title, sub, color) {
    const zone = document.getElementById('toast-zone');
    const t = C.el('div', { class: 'toast' + (color ? ' ' + color : '') }, title);
    if (sub) t.append(C.el('div', { class: 'toast-sub' }, sub));
    zone.append(t);
    setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 350); }, 4200);
  };

  // ---------- confetti ----------
  C.confetti = function () {
    const cv = document.getElementById('confetti');
    cv.width = innerWidth; cv.height = innerHeight;
    const ctx = cv.getContext('2d');
    const colors = ['#f5a93f', '#ffc56e', '#97cc82', '#87b8e8', '#ff8f7d', '#fff7ea'];
    const bits = Array.from({ length: 130 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 240,
      y: innerHeight / 2.6,
      vx: (Math.random() - .5) * 11,
      vy: -Math.random() * 11 - 4,
      r: Math.random() * 5 + 3,
      c: colors[Math.floor(Math.random() * colors.length)],
      a: Math.random() * Math.PI,
      va: (Math.random() - .5) * .3
    }));
    let frames = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) {
        b.x += b.vx; b.y += b.vy; b.vy += .32; b.a += b.va;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
        ctx.fillStyle = b.c; ctx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r);
        ctx.restore();
      }
      if (++frames < 110) requestAnimationFrame(tick);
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
