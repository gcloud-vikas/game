App.register({
  id: 'colorclash', name: 'Color Clash', icon: '🌈', cat: 'Cards', modes: ['bot', 'bots3', 'pass'],
  start(ctx) {
    const C = ['#e5484d', '#3e8ef7', '#30a46c', '#f5c400'], CN = ['Red', 'Blue', 'Green', 'Yellow'];
    const mk = () => { const d = [];
      for (let c = 0; c < 4; c++) { d.push({ c, v: '0' }); for (let k = 0; k < 2; k++) { for (let n = 1; n <= 9; n++) d.push({ c, v: '' + n }); d.push({ c, v: '⊘' }, { c, v: '⇄' }, { c, v: '+2' }); } }
      for (let k = 0; k < 4; k++) d.push({ c: -1, v: 'W' }, { c: -1, v: '+4' }); return U.shuffle(d); };
    let deck = mk(), pile = [];
    const N = ctx.mode === 'bots3' ? 4 : 2, human = p => p === 0 || ctx.mode === 'pass';
    const names = ctx.mode === 'pass' ? ['Player 1', 'Player 2'] : ['You', 'Bot 1', 'Bot 2', 'Bot 3'];
    const hands = Array.from({ length: N }, () => []);
    const draw1 = () => { if (!deck.length) { const top = pile.pop(); deck = U.shuffle(pile.map(c => c.v === 'W' || c.v === '+4' ? { c: -1, v: c.v } : c)); pile = [top]; } return deck.pop(); };
    for (let k = 0; k < 7; k++) hands.forEach(h => h.push(draw1()));
    let first; do { first = draw1(); if (first.c < 0) { deck.unshift(first); first = null; } } while (!first);
    pile.push(first);
    let cur = 0, dir = 1, color = first.c, drew = false, over = false, shown = ctx.mode !== 'pass';
    const top = () => pile[pile.length - 1];
    const ok = card => card.c < 0 || card.c === color || card.v === top().v;
    const nxt = (k = 1) => (cur + dir * k + N * 4) % N;

    const opp = U.el('div', { class: 'row', style: { marginBottom: '12px' } });
    const mid = U.el('div', { class: 'row', style: { alignItems: 'center', gap: '18px' } });
    const handEl = U.el('div', { style: { display: 'flex', gap: '6px', overflowX: 'auto', maxWidth: '100%', padding: '12px 4px', marginTop: '14px' } });
    const acts = U.el('div', { class: 'row' });
    ctx.stage.append(opp, mid, handEl, acts);
    const cardEl = (card, big, onclick) => U.el('button', { onclick, style: {
      flex: '0 0 auto', width: (big ? 90 : 58) + 'px', height: (big ? 130 : 86) + 'px', borderRadius: '10px', border: '3px solid #fff',
      background: card.c < 0 ? 'conic-gradient(#e5484d 0 25%,#3e8ef7 0 50%,#30a46c 0 75%,#f5c400 0)' : C[card.c],
      color: '#fff', fontSize: (big ? 34 : 24) + 'px', fontWeight: 800, textShadow: '0 1px 3px #000' } }, card.v === 'W' ? '★' : card.v);
    function render() {
      opp.innerHTML = '';
      for (let p = 0; p < N; p++) if (!(ctx.mode === 'pass' ? p === cur : p === 0))
        { const n = hands[p].length, fan = U.el('div', { style: { position: 'relative', height: '50px', width: Math.min(n, 14) * 10 + 26 + 'px', margin: '4px auto' } });
          for (let k = 0; k < Math.min(n, 14); k++) fan.append(U.el('div', { style: { position: 'absolute', left: k * 10 + 'px', top: 0, width: '34px', height: '50px', borderRadius: '6px', border: '2px solid #fff',
            background: 'repeating-linear-gradient(45deg,#222 0 4px,#c62828 4px 8px)', transform: `rotate(${(k - Math.min(n, 14) / 2) * 3}deg)` } }));
          opp.append(U.el('div', { style: { background: p === cur ? '#4a6cf7' : '#2a2e3e', padding: '8px 12px', borderRadius: '12px', textAlign: 'center', minWidth: '96px' } },
            [U.el('div', { text: names[p], style: { fontSize: '15px' } }), fan, U.el('div', { text: n + (n === 1 ? ' card — ONE!' : ' cards'), style: { fontSize: '15px', fontWeight: 700, color: n === 1 ? '#ffd43b' : '#fff' } })])); }
      mid.innerHTML = '';
      mid.append(U.el('button', { style: { width: '70px', height: '100px', borderRadius: '10px', background: '#222', border: '3px solid #fff', fontSize: '14px' }, text: drew ? 'Pass' : 'Draw', onclick: () => { if (!humanTurn()) return; drew ? endTurn() : humanDraw(); } }),
        cardEl(top(), true), U.el('div', { style: { width: '26px', height: '26px', borderRadius: '50%', background: C[color], border: '2px solid #fff' } }));
      handEl.innerHTML = ''; acts.innerHTML = '';
      const hp = ctx.mode === 'pass' ? cur : 0;
      if (ctx.mode === 'pass' && !shown) {
        acts.append(U.el('button', { class: 'btn', text: `Pass phone to ${names[cur]} — tap to show cards`, onclick: () => { shown = true; render(); } }));
      } else hands[hp].forEach((card, i) => { const e = cardEl(card, false, () => humanPlay(i)); if (humanTurn() && !ok(card)) e.style.opacity = '.45'; handEl.append(e); });
      ctx.status(over ? '' : `${names[cur] === 'You' ? 'Your' : names[cur] + "'s"} turn${cur === hp && humanTurn() ? (drew ? ' — play the drawn card or Pass' : '') : '…'}`);
    }
    const humanTurn = () => !over && human(cur) && shown;
    function humanDraw() { const c = draw1(); hands[cur].push(c); drew = true; if (!ok(c)) { render(); setTimeout(() => ctx.alive && endTurn(), 500); } else render(); }
    async function humanPlay(i) {
      if (!humanTurn()) return; const card = hands[cur][i]; if (!ok(card)) return;
      if (drew && i !== hands[cur].length - 1) { U.toast('You can only play the card you drew'); return; }
      let c = card.c; if (c < 0) { c = await U.modal('Choose a color', '', CN); if (!ctx.alive) return; }
      play(i, c);
    }
    function play(i, c) {
      const card = hands[cur].splice(i, 1)[0]; pile.push(card); color = c;
      if (!hands[cur].length) { over = true; render(); ctx.over(`${names[cur]} ${cur === 0 && ctx.mode !== 'pass' ? 'win' : 'wins'}!`); return; }
      if (hands[cur].length === 1) U.toast(`${names[cur]}: One card left!`);
      let skip = 0;
      if (card.v === '⇄') { if (N === 2) skip = 1; else dir = -dir; }
      if (card.v === '⊘') skip = 1;
      if (card.v === '+2' || card.v === '+4') { const v = nxt(), n = card.v === '+2' ? 2 : 4; for (let k = 0; k < n; k++) hands[v].push(draw1()); skip = 1; U.toast(`${names[v]} draws ${n}`); }
      endTurn(skip);
    }
    function endTurn(skip = 0) {
      cur = nxt(1 + skip); drew = false; if (ctx.mode === 'pass') shown = false; render();
      if (!human(cur)) setTimeout(bot, 800);
    }
    function bot() {
      if (!ctx.alive || over) return;
      const h = hands[cur];
      let opts = h.map((c, i) => i).filter(i => ok(h[i]));
      if (!opts.length) { const c = draw1(); h.push(c); render(); if (ok(c)) opts = [h.length - 1]; else return setTimeout(() => ctx.alive && endTurn(), 500); }
      opts.sort((a, b) => (h[a].c < 0) - (h[b].c < 0) || (h[b].v.length - h[a].v.length));
      const i = opts[0];
      let c = h[i].c; if (c < 0) { const cnt = [0, 0, 0, 0]; h.forEach(x => { if (x.c >= 0) cnt[x.c]++; }); c = cnt.indexOf(Math.max(...cnt)); U.toast(`${names[cur]} picks ${CN[c]}`); }
      play(i, c);
    }
    render();
  }
});
