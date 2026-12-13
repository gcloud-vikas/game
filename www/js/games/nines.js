// Nines (mahjong tiles): line up 1–9 from left to right before your rival.
// Flip a tile in the middle, then drag it to its number in your row. It pushes out the face-down tile
// sitting there, which you play next. One Green Dragon (發) is wild and can go on any number.
App.register({
  id: 'nines', name: 'Nines', icon: '🀄', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const DRAGON = 0;
    const DOTS = { 1: [[15, 20, 9]], 2: [[15, 11], [15, 29]], 3: [[8, 9], [15, 20], [22, 31]], 4: [[9, 11], [21, 11], [9, 29], [21, 29]],
      5: [[9, 10], [21, 10], [15, 20], [9, 30], [21, 30]], 6: [[9, 8], [21, 8], [9, 20], [21, 20], [9, 32], [21, 32]],
      7: [[7, 6], [15, 11], [23, 16], [9, 25], [21, 25], [9, 34], [21, 34]], 8: [[9, 6], [21, 6], [9, 15], [21, 15], [9, 25], [21, 25], [9, 34], [21, 34]],
      9: [[7, 8], [15, 8], [23, 8], [7, 20], [15, 20], [23, 20], [7, 32], [15, 32], [23, 32]] };
    const DC = ['#2b8a3e', '#c92a2a', '#1864ab'];
    const face = v => v === DRAGON
      ? `<svg viewBox="0 0 30 40" width="100%" height="100%"><text x="15" y="29" text-anchor="middle" font-size="24" font-weight="700" fill="#2b8a3e" font-family="serif">發</text></svg>`
      : `<svg viewBox="0 0 30 40" width="100%" height="100%">${DOTS[v].map(([x, y, r], k) => { const R = r || (v >= 7 ? 3.6 : v >= 5 ? 4.2 : 5); const c = v === 1 ? '#c92a2a' : DC[(k + v) % 3];
          return `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="${R * 0.45}" fill="${c}"/>`; }).join('')}</svg>`;
    // tiles: 4 × (1–9) + 1 dragon = 37
    let id = 0;
    const tiles = U.shuffle([].concat(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, n, n, n]), [DRAGON])).map(v => ({ id: id++, v, up: false, loc: 'mid', idx: 0 }));
    tiles.forEach((t, k) => { if (k < 9) { t.loc = 'p0'; t.idx = k; } else if (k < 18) { t.loc = 'p1'; t.idx = k - 9; } else { t.idx = k - 18; } });
    const names = ctx.mode === 'bot' ? ['You', 'Bot'] : ['Player 1', 'Player 2'];
    let cur = 0, hand = null, pickIdx = -1, busy = false, over = false;
    const human = () => ctx.mode === 'pass' || cur === 0;
    const slot = (p, k) => tiles.find(t => t.loc === 'p' + p && t.idx === k);
    const filled = (p, k) => { const s = slot(p, k); return s.up && s.v !== DRAGON; };
    const canPlace = (p, v, k) => v === DRAGON ? !slot(p, k).up : (k === v - 1 && !filled(p, k));
    const anyPlace = (p, v) => [...Array(9).keys()].some(k => canPlace(p, v, k));
    const done = p => [...Array(9).keys()].every(k => slot(p, k).up);
    // layout
    const W = Math.min(ctx.stage.clientWidth - 8, 460), H = ctx.stage.clientHeight - 8;
    const tw = Math.floor((W - 8 * 4) / 9), th = Math.round(tw * 4 / 3), MC = 7, mw = Math.min(tw + 4, Math.floor((W - (MC - 1) * 6) / MC)), mh = Math.round(mw * 4 / 3);
    const yTop = 24, yMid = yTop + th + 22, yHand = yMid + 3 * (mh + 6) + 10, yMe = Math.max(yHand + th * 1.5 + 20, H - th - 30);
    const box = U.el('div', { style: { position: 'relative', width: W + 'px', height: yMe + th + 26 + 'px', touchAction: 'none' } });
    const lbl = (y, txt) => { const e = U.el('div', { style: { position: 'absolute', left: 0, right: 0, top: y + 'px', textAlign: 'center', fontSize: '15px', color: '#ced4da' }, text: txt }); box.append(e); return e; };
    const l1 = lbl(2, ''), l0 = lbl(yMe + th + 4, '');
    for (let k = 0; k < 9; k++) {
      ['p0', 'p1'].forEach(p => box.append(U.el('div', { style: { position: 'absolute', left: k * (tw + 4) + 'px', top: (p === 'p0' ? yMe : yTop) + 'px', width: tw + 'px', height: th + 'px', borderRadius: '6px', border: '2px dashed #ffffff22' } })));
      box.append(U.el('div', { text: k + 1, style: { position: 'absolute', left: k * (tw + 4) + 'px', width: tw + 'px', top: yMe - 18 + 'px', textAlign: 'center', fontSize: '13px', color: '#8a90a8' } }));
    }
    ctx.stage.append(box);
    const els = {};
    const posOf = t => {
      if (t.loc === 'p0' || t.loc === 'p1') return [t.idx * (tw + 4), t.loc === 'p0' ? yMe : yTop, tw, th];
      if (t.loc === 'hand') return [(W - tw * 1.5) / 2, yHand, tw * 1.5, th * 1.5];
      const mOff = (W - (MC * mw + (MC - 1) * 6)) / 2; return [mOff + (t.idx % MC) * (mw + 6), yMid + Math.floor(t.idx / MC) * (mh + 6), mw, mh];
    };
    function el(t) {
      if (els[t.id]) return els[t.id];
      const e = U.el('div', { style: { position: 'absolute', borderRadius: '6px', transition: 'left .28s, top .28s, width .28s, height .28s, transform .28s', boxShadow: '0 4px 0 #c9c2ad, 0 6px 8px #0006', overflow: 'hidden', touchAction: 'none' } });
      e.addEventListener('pointerdown', ev => down(t, ev)); box.append(e); return (els[t.id] = e);
    }
    function render() {
      const vs = new Set();
      for (const t of tiles) {
        const e = el(t), [x, y, w, h] = posOf(t); vs.add(t.id);
        if (!e.dataset.drag) { e.style.left = x + 'px'; e.style.top = y + 'px'; }
        e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.zIndex = t.loc === 'hand' ? 50 : 1;
        const key = t.up ? 'u' + t.v : 'd';
        if (e.dataset.key !== key) { e.dataset.key = key; e.innerHTML = t.up ? face(t.v) : '';
          e.style.background = t.up ? 'linear-gradient(#fffdf6,#f1ead8)' : 'linear-gradient(135deg,#40c057,#2b8a3e)'; e.style.boxShadow = t.up ? '0 4px 0 #c9c2ad, 0 6px 8px #0006' : '0 4px 0 #1e6b31, 0 6px 8px #0006'; }
        const glow = hand === t && human() && !busy ? '0 0 0 3px #ffd43b' : (hand && human() && !busy && (t.loc === 'p' + cur) && canPlace(cur, hand.v, t.idx)) ? '0 0 0 3px #51cf66' : '';
        e.style.outline = glow ? (glow.includes('ffd43b') ? '3px solid #ffd43b' : '3px solid #51cf66') : 'none';
      }
      const n = p => [...Array(9).keys()].filter(k => slot(p, k).up).length;
      l1.textContent = `${names[1]} — ${n(1)}/9`; l0.textContent = `${names[0]} — ${n(0)}/9`;
      ctx.status(over ? '' : !human() ? 'Bot is playing…' : hand && !anyPlace(cur, hand.v) ? 'No place for this tile — turn over' : hand ? (hand.v === DRAGON ? 'Green Dragon! Drag it onto any hidden tile' : `Drag the ${hand.v} to your row`) : `${cur === 0 && ctx.mode === 'bot' ? 'Your' : names[cur] + "'s"} turn — tap a tile in the middle`);
    }
    // pointer: tap middle tile to flip; drag hand tile onto a slot (or tap a glowing slot)
    let drag = null;
    function down(t, ev) {
      if (over || busy || !human()) return;
      if (t.loc === 'mid' && !hand) { pick(t); return; }
      if (t === hand) { const e = els[t.id]; e.setPointerCapture(ev.pointerId); drag = { t, x: ev.clientX, y: ev.clientY, l: parseFloat(e.style.left), tp: parseFloat(e.style.top) }; e.dataset.drag = 1; e.style.transition = 'width .28s, height .28s'; return; }
      if (hand && t.loc === 'p' + cur && canPlace(cur, hand.v, t.idx)) place(t.idx);
    }
    box.addEventListener('pointermove', ev => { if (!drag) return; const e = els[drag.t.id]; e.style.left = drag.l + ev.clientX - drag.x + 'px'; e.style.top = drag.tp + ev.clientY - drag.y + 'px'; });
    box.addEventListener('pointerup', ev => {
      if (!drag) return; const e = els[drag.t.id], d = drag; drag = null; delete e.dataset.drag; e.style.transition = 'left .28s, top .28s, width .28s, height .28s';
      const r = box.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, rowY = cur === 0 ? yMe : yTop;
      const k = Math.floor(x / (tw + 4));
      if (Math.abs(y - (rowY + th / 2)) < th * 1.3 && k >= 0 && k < 9 && canPlace(cur, hand.v, k)) place(k);
      else { if (Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y) > 12 && Math.abs(y - (rowY + th / 2)) < th * 1.3) U.toast(hand.v === DRAGON ? 'That tile is already open' : `The ${hand.v} goes on number ${hand.v}`, 900); render(); }
    });
    async function pick(t) {
      busy = true; pickIdx = t.idx; t.loc = 'hand'; t.up = true; hand = t; render(); await U.sleep(380); if (!ctx.alive) return; busy = false;
      await afterHand();
    }
    async function place(k) {
      busy = true; const old = slot(cur, k), t = hand;
      t.loc = 'p' + cur; t.idx = k; t.up = true;
      old.loc = 'hand'; hand = old; render(); await U.sleep(320); if (!ctx.alive) return;
      if (!old.up) { old.up = true; render(); await U.sleep(250); if (!ctx.alive) return; }
      busy = false;
      if (done(cur)) { over = true; hand.loc = 'mid'; hand.idx = pickIdx; hand = null; render(); ctx.over(cur === 0 && ctx.mode === 'bot' ? 'You win! 🎉' : `${names[cur]} wins!`); return; }
      await afterHand();
    }
    async function afterHand() {
      render();
      if (!anyPlace(cur, hand.v)) {
        busy = true; U.toast(`No place for this ${hand.v === DRAGON ? 'dragon' : hand.v} — turn over`, 1000); await U.sleep(1000); if (!ctx.alive) return;
        hand.loc = 'mid'; hand.idx = pickIdx; hand = null; cur = 1 - cur; busy = false; render();
        if (ctx.mode === 'pass') { await U.modal(`${names[cur]}'s turn`, cur ? 'Your row is at the top' : 'Your row is at the bottom', ['Ready']); if (!ctx.alive) return; }
        if (!human()) setTimeout(bot, 600);
        return;
      }
      if (!human()) setTimeout(bot, 650);
    }
    function bot() {
      if (!ctx.alive || over) return;
      if (!hand) {
        const mid = tiles.filter(t => t.loc === 'mid');
        const useful = mid.filter(t => t.up && anyPlace(1, t.v)), hidden = mid.filter(t => !t.up);
        const t = useful.length ? useful[0] : hidden.length ? U.pick(hidden) : U.pick(mid);
        pick(t); return;
      }
      const ks = [...Array(9).keys()].filter(k => canPlace(1, hand.v, k));
      // dragon: prefer a number whose copies are mostly still hidden
      const seen = k => tiles.filter(t => t.up && t.v === k + 1).length;
      place(hand.v === DRAGON ? ks.sort((a, b) => seen(b) - seen(a))[0] : ks[0]);
    }
    render();
    ctx.button('❔', () => U.modal('How to play', 'Tap a tile in the middle to flip it. Drag it to its number in your row — it pushes out the hidden tile there, which you play next. The green 發 dragon is wild. If a tile has no place, your turn ends. First to open all nine wins!', ['OK']));
  }
});
