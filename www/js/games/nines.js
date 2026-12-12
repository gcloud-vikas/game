// Mahjong Nines: fill your slots 1–9. Flip a tile from the middle; if its number's slot is still hidden,
// place it there and play the tile you uncover. One FREE tile is wild. First to reveal all nine wins.
App.register({
  id: 'nines', name: 'Nines', icon: '🀄', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const FREE = 0;
    const all = U.shuffle([].concat(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, n, n, n]), [FREE]));
    // slot: {v, up}
    const slots = [0, 1].map(() => [...Array(9)].map(() => ({ v: all.pop(), up: false })));
    const mid = all.map(v => ({ v, up: false })); // 19 tiles
    const names = ctx.mode === 'bot' ? ['You', 'Bot'] : ['Player 1', 'Player 2'];
    let cur = 0, busy = false, over = false, hand = null, freeWait = null;
    const done = p => slots[p].every(s => s.up);
    const open = (p, n) => !slots[p][n - 1].up || slots[p][n - 1].v === FREE; // slot n can take real tile n
    const W = Math.min(ctx.stage.clientWidth - 12, 460), tw = W / 9 - 4, th = tw * 1.32;
    const face = (v, small) => v === FREE ? '<b style="color:#c92a2a">FREE</b>' : `<b style="font-size:1.25em">${v}</b><div style="font-size:.6em;color:#c92a2a">萬</div>`;
    const tile = (t, opts = {}) => U.el('div', { onclick: opts.onclick, html: t.up ? face(t.v) : '', style: {
      width: (opts.w || tw) + 'px', height: (opts.h || th) + 'px', borderRadius: '6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: t.up ? (opts.hl ? '#fff3bf' : '#fffaf0') : 'linear-gradient(#2f9e44,#2b8a3e)', color: '#222', fontSize: (opts.w || tw) * (t.v === FREE ? 0.3 : 0.42) + 'px', lineHeight: 1,
      border: opts.ring ? '3px solid #ffd43b' : '1px solid #0004', boxShadow: '0 3px 0 #0005', flex: '0 0 auto' } });
    const rowEl = () => U.el('div', { style: { display: 'flex', gap: '4px', justifyContent: 'center' } });
    const topLbl = U.el('div', { style: { textAlign: 'center', fontSize: '15px', margin: '4px' } }), botLbl = U.el('div', { style: { textAlign: 'center', fontSize: '15px', margin: '4px' } });
    const oppRow = rowEl(), myRow = rowEl(), nums = rowEl();
    const midEl = U.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', maxWidth: W + 'px', margin: '14px 0', alignItems: 'center' } });
    const handEl = U.el('div', { style: { height: th * 1.3 + 'px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', fontSize: '16px' } });
    for (let n = 1; n <= 9; n++) nums.append(U.el('div', { text: n, style: { width: tw + 'px', textAlign: 'center', color: '#8a90a8', fontSize: '13px' } }));
    ctx.stage.append(topLbl, oppRow, midEl, handEl, myRow, nums, botLbl);
    const me = () => ctx.mode === 'bot' ? 0 : cur; // whose row is shown at bottom
    function render() {
      const b = me(), o = 1 - b;
      oppRow.innerHTML = ''; slots[o].forEach(s => oppRow.append(tile(s, { w: tw * 0.8, h: th * 0.8 })));
      myRow.innerHTML = ''; slots[b].forEach((s, i) => myRow.append(tile(s, { ring: freeWait && cur === b && open(b, i + 1) && !(s.up && s.v === FREE), onclick: () => pickSlot(i) })));
      midEl.innerHTML = ''; mid.forEach((t, i) => midEl.append(t ? tile(t, { onclick: () => pick(i), hl: t.up && t.v !== FREE && open(cur, t.v) && !done(cur) }) : U.el('div', { style: { width: tw + 'px', height: th + 'px' } })));
      handEl.innerHTML = ''; if (hand != null) handEl.append(U.el('span', { text: 'In hand:' }), tile({ v: hand, up: true }, { w: tw * 1.3, h: th * 1.3 }));
      topLbl.textContent = `${names[o]}: ${slots[o].filter(s => s.up).length}/9`; botLbl.textContent = `${names[b]}: ${slots[b].filter(s => s.up).length}/9`;
      ctx.status(over ? '' : freeWait ? 'FREE tile! Tap any hidden slot to place it' : `${cur === 0 && names[0] === 'You' ? 'Your' : names[cur] + "'s"} turn — tap a tile in the middle`);
    }
    const human = () => ctx.mode === 'pass' || cur === 0;
    async function pick(i) {
      if (busy || over || freeWait || !mid[i] || !human()) return;
      play(i);
    }
    async function play(i) {
      busy = true; const t = mid[i]; mid[i] = null; t.up = true; hand = t.v; render(); await U.sleep(450); if (!ctx.alive) return;
      while (true) {
        if (hand === FREE) {
          const choices = [...Array(9).keys()].filter(k => !slots[cur][k].up);
          if (!choices.length) break;
          let k;
          if (human()) { k = await new Promise(res => { freeWait = res; render(); }); freeWait = null; if (!ctx.alive) return; }
          else k = U.pick(choices);
          const old = slots[cur][k]; slots[cur][k] = { v: FREE, up: true }; hand = old.v;
        } else if (open(cur, hand)) {
          const old = slots[cur][hand - 1]; slots[cur][hand - 1] = { v: hand, up: true };
          hand = old.up ? FREE : old.v; // a FREE sitting in the slot comes back to hand
        } else break;
        render(); await U.sleep(500); if (!ctx.alive) return;
        if (done(cur)) { over = true; hand = null; render(); ctx.over(cur === 0 && names[0] === 'You' ? 'You win! 🎉' : `${names[cur]} wins!`); return; }
      }
      mid[i] = { v: hand, up: true }; hand = null; cur = 1 - cur; busy = false;
      if (ctx.mode === 'pass') { render(); await U.modal(`${names[cur]}'s turn`, 'Pass the phone', ['Ready']); if (!ctx.alive) return; }
      render();
      if (!human()) setTimeout(bot, 700);
    }
    function pickSlot(k) { if (freeWait && !slots[cur][k].up) freeWait(k); }
    function bot() {
      if (!ctx.alive || over) return;
      const useful = mid.map((t, i) => t && t.up && (t.v === FREE ? slots[1].some(s => !s.up) : open(1, t.v)) ? i : -1).filter(i => i >= 0);
      const hidden = mid.map((t, i) => t && !t.up ? i : -1).filter(i => i >= 0);
      const i = useful.length ? useful[0] : hidden.length ? U.pick(hidden) : mid.findIndex(t => t);
      play(i);
    }
    render();
  }
});
