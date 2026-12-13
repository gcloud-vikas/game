// Shared playing-card helpers (no images: pure text + CSS)
const Cards = {
  SUIT: ['♠', '♥', '♦', '♣'],
  RANK: ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
  red: s => s === 1 || s === 2,
  deck(copies = 1, suits = [0, 1, 2, 3]) {
    const d = [];
    for (let k = 0; k < copies; k++) for (const s of suits) for (let r = 1; r <= 13; r++) d.push({ r, s, up: false });
    return U.shuffle(d);
  },
  // sizes the table: returns {cw,ch} for `cols` columns across width w
  size(stage, cols, gap = 4) {
    const w = Math.min(stage.clientWidth - 8, 640);
    const cw = Math.floor((w - gap * (cols + 1)) / cols);
    return { w, cw, ch: Math.round(cw * 1.4), gap };
  },
  el(c, x, y, data) {
    const e = U.el('div', { class: 'card' + (c.up ? (Cards.red(c.s) ? ' red' : '') : ' back') });
    if (c.up) e.innerHTML = `${Cards.RANK[c.r]}<span style="font-size:.85em">${Cards.SUIT[c.s]}</span><div class="c2">${Cards.SUIT[c.s]}</div>`;
    e.style.left = x + 'px'; e.style.top = y + 'px';
    for (const k in data) e.dataset[k] = data[k];
    return e;
  },
  slot(x, y, data, label = '') {
    const e = U.el('div', { class: 'slot', text: label, style: { left: x + 'px', top: y + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff44', fontSize: '20px' } });
    for (const k in data) e.dataset[k] = data[k];
    return e;
  },
  table(stage, cw, ch, w) {
    const t = U.el('div', { style: { position: 'relative', width: w + 'px', height: '100%', '--cw': cw + 'px', '--ch': ch + 'px' } });
    t.style.setProperty('--cw', cw + 'px'); t.style.setProperty('--ch', ch + 'px');
    stage.style.justifyContent = 'flex-start'; stage.style.background = '#0f5132'; t.style.touchAction = 'none';
    stage.append(t); return t;
  },
};

// Card interaction: tap a card to select it (its legal destinations glow green), then tap where it should go.
// Tap the selected card again to send it to the best spot automatically. Or drag cards straight to a column.
Cards.interact = (t, o) => {
  let sel = null, start = null, drag = null;
  const clear = () => { sel = null; t.querySelectorAll('.sel,.dest').forEach(e => e.classList.remove('sel', 'dest')); };
  const mark = () => { if (!sel) return; o.elsOf(sel).forEach(e => e.classList.add('sel')); o.dests(sel).forEach(e => e && e.classList.add('dest')); };
  const shake = el => el && el.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200);
  t.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-p]'); if (!el) return;
    start = { x: e.clientX, y: e.clientY, el, s: o.pick(el), id: e.pointerId }; drag = null;
  });
  t.addEventListener('pointermove', e => {
    if (!start || !start.s) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!drag && Math.hypot(dx, dy) > 10) {
      clear(); drag = { els: o.elsOf(start.s) };
      try { t.setPointerCapture(start.id); } catch (_) { }
      drag.els.forEach((x, k) => { x.style.transition = 'none'; x.style.zIndex = 200 + k; x.style.boxShadow = '0 8px 16px #0008'; });
    }
    if (drag) drag.els.forEach(x => x.style.transform = `translate(${dx}px,${dy}px)`);
  });
  const end = e => {
    if (!start) return; const s = start; start = null;
    if (drag) {
      drag = null; const r = t.getBoundingClientRect(), dest = o.targetAt(e.clientX - r.left, e.clientY - r.top);
      if (dest && o.canTo(s.s, dest)) o.moveTo(s.s, dest); else o.render();
      return;
    }
    if (o.other && o.other(s.el)) { clear(); return; }
    if (sel) {
      if (s.s && o.same(sel, s.s)) { const cur = sel; clear(); if (!o.auto(cur)) shake(s.el); return; }
      const dest = o.targetOfEl(s.el);
      if (dest && o.canTo(sel, dest)) { const cur = sel; clear(); o.moveTo(cur, dest); return; }
    }
    clear();
    if (s.s) { sel = s.s; mark(); if (!o.dests(sel).length) { shake(s.el); } }
  };
  t.addEventListener('pointerup', end);
  t.addEventListener('pointercancel', () => { if (drag) { drag = null; o.render(); } start = null; });
  return { clear };
};
