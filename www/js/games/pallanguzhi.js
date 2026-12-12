App.register({
  id: 'pallanguzhi', name: 'Pallanguzhi', icon: '🥥', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    let b = Array(14).fill(6), store = [0, 0, 0], turn = 1, over = false, lastMsg = '';
    const own = i => i < 7 ? 1 : 2;
    function sim(bb, st, i, p) {
      bb = bb.slice(); st = st.slice(); let s = bb[i], j = i, guard = 0; bb[i] = 0; let got = 0;
      while (guard++ < 500) {
        while (s) { j = (j + 1) % 14; bb[j]++; s--; if (bb[j] === 4) { st[own(j)] += 4; if (own(j) === p) got += 4; bb[j] = 0; } }
        const n = (j + 1) % 14;
        if (bb[n]) { s = bb[n]; bb[n] = 0; j = n; continue; }
        const m = (n + 1) % 14; if (bb[m]) { st[p] += bb[m]; got += bb[m]; bb[m] = 0; }
        break;
      }
      return { bb, st, got };
    }
    const side = p => p === 1 ? [0, 1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12, 13];
    const w = Math.min(ctx.stage.clientWidth - 16, 560), pit = w / 7;
    const wrap = U.el('div', { style: { width: w + 'px', background: '#7a4a1e', borderRadius: '18px', padding: '8px 0' } });
    const rows = [U.el('div', { class: 'row', style: { gap: 0, flexWrap: 'nowrap' } }), U.el('div', { class: 'row', style: { gap: 0, flexWrap: 'nowrap' } })];
    const cells = [];
    const sb = U.el('div', { style: { fontSize: '18px', margin: '10px', textAlign: 'center' } });
    for (let i = 0; i < 14; i++) cells[i] = U.el('button', { style: { width: pit - 6 + 'px', height: pit - 6 + 'px', margin: '3px', borderRadius: '50%', background: '#4a2a0c', color: '#ffe9b8', fontSize: pit * 0.32 + 'px', fontWeight: 700, boxShadow: 'inset 0 4px 8px #0008' }, onclick: () => tap(i) });
    for (let i = 13; i >= 7; i--) rows[0].append(cells[i]);
    for (let i = 0; i < 7; i++) rows[1].append(cells[i]);
    wrap.append(rows[0], rows[1]); ctx.stage.append(sb, wrap);
    const n1 = ctx.mode === 'bot' ? 'You' : 'Player 1', n2 = ctx.mode === 'bot' ? 'Bot' : 'Player 2';
    function draw() {
      b.forEach((v, i) => { cells[i].textContent = v || ''; cells[i].style.outline = !over && own(i) === turn && v ? '2px solid #ffd36b' : 'none'; });
      sb.textContent = `${n2} (top): ${store[2]}   •   ${n1} (bottom): ${store[1]}`;
      ctx.status(over ? '' : `${turn === 1 && n1 === 'You' ? 'Your' : (turn === 1 ? n1 : n2) + "'s"} turn${lastMsg ? ' — ' + lastMsg : ''}`);
    }
    function play(i) {
      const r = sim(b, store, i, turn); b = r.bb; store = r.st; lastMsg = r.got ? `${turn === 1 ? n1 : n2} took ${r.got}` : '';
      turn = 3 - turn;
      if (!side(turn).some(k => b[k])) {
        side(3 - turn).forEach(k => { store[3 - turn] += b[k]; b[k] = 0; }); over = true; draw();
        const msg = `${n1}: ${store[1]}  ${n2}: ${store[2]}`;
        ctx.over(store[1] === store[2] ? 'Draw!' : (store[1] > store[2] ? n1 : n2) + (ctx.mode === 'bot' && store[1] > store[2] ? ' win!' : ' wins!'), msg); return;
      }
      draw();
      if (ctx.mode === 'bot' && turn === 2) setTimeout(bot, 700);
    }
    function bot() {
      if (!ctx.alive || over) return;
      let best = -1, bs = -1e9;
      for (const i of side(2)) if (b[i]) { const r = sim(b, store, i, 2); const s = (r.st[2] - store[2]) - (r.st[1] - store[1]) + Math.random() * 0.5; if (s > bs) { bs = s; best = i; } }
      play(best);
    }
    function tap(i) { if (over || own(i) !== turn || !b[i] || (ctx.mode === 'bot' && turn === 2)) return; play(i); }
    draw();
  }
});
