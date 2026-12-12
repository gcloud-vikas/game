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
    stage.style.justifyContent = 'flex-start'; stage.style.background = '#0f5132';
    stage.append(t); return t;
  },
};
