App.register({
  id: 'sholo', name: '16 Soldiers', icon: '⚔️', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const pts = [], id = {};
    const add = (r, c) => { id[r + ',' + c] = pts.length; pts.push([r, c]); };
    [[0, [0, 2, 4]], [1, [1, 2, 3]]].forEach(([r, cs]) => cs.forEach(c => add(r, c)));
    for (let r = 2; r <= 6; r++) for (let c = 0; c < 5; c++) add(r, c);
    [[7, [1, 2, 3]], [8, [0, 2, 4]]].forEach(([r, cs]) => cs.forEach(c => add(r, c)));
    const L = [];
    for (let r = 2; r <= 6; r++) L.push([0, 1, 2, 3, 4].map(c => [r, c]));
    for (let c = 0; c < 5; c++) L.push(c === 2 ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map(r => [r, 2]) : [2, 3, 4, 5, 6].map(r => [r, c]));
    L.push([[0,0],[1,1],[2,2],[3,3],[4,4]], [[0,4],[1,3],[2,2],[3,1],[4,0]], [[8,0],[7,1],[6,2],[5,3],[4,4]], [[8,4],[7,3],[6,2],[5,1],[4,0]],
      [[2,0],[3,1],[4,2],[5,3],[6,4]], [[2,4],[3,3],[4,2],[5,1],[6,0]], [[1,1],[1,2],[1,3]], [[0,0],[0,2],[0,4]], [[7,1],[7,2],[7,3]], [[8,0],[8,2],[8,4]]);
    const adj = pts.map(() => []), jmp = pts.map(() => []);
    for (const l of L) { const ix = l.map(([r, c]) => id[r + ',' + c]);
      for (let i = 0; i < ix.length; i++) {
        if (i + 1 < ix.length) { adj[ix[i]].push(ix[i + 1]); adj[ix[i + 1]].push(ix[i]); }
        if (i + 2 < ix.length) { jmp[ix[i]].push([ix[i + 1], ix[i + 2]]); jmp[ix[i + 2]].push([ix[i + 1], ix[i]]); }
      } }
    const b = pts.map(([r]) => r >= 5 ? 1 : r <= 3 ? 2 : 0);
    let turn = 1, sel = -1, chain = false, over = false;
    const caps = (i, bb = b) => jmp[i].filter(([m, t]) => bb[m] === 3 - bb[i] && !bb[t]);
    const steps = i => adj[i].filter(j => !b[j]);
    const allMoves = p => { const o = []; b.forEach((v, i) => { if (v !== p) return; steps(i).forEach(t => o.push({ f: i, t })); caps(i).forEach(([m, t]) => o.push({ f: i, t, m })); }); return o; };
    const sz = U.fit(ctx.stage, 1.8), u = Math.min(sz, 330) / 5;
    const W = u * 5, H = u * 9;
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const xy = i => [pts[i][1] * u + u / 2, pts[i][0] * u + u / 2];
    function draw() {
      g.fillStyle = '#e8d3a8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6b4c22'; g.lineWidth = 2;
      for (const l of L) { g.beginPath(); l.forEach(([r, c], k) => { const [x, y] = xy(id[r + ',' + c]); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
      const tg = sel >= 0 ? (chain ? caps(sel).map(c => c[1]) : steps(sel).concat(caps(sel).map(c => c[1]))) : [];
      pts.forEach((_, i) => { const [x, y] = xy(i);
        g.beginPath(); g.arc(x, y, b[i] ? u * 0.32 : u * 0.08, 0, 7); g.fillStyle = b[i] === 1 ? '#d33' : b[i] === 2 ? '#1a5fd0' : '#6b4c22'; g.fill();
        if (b[i]) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
        if (i === sel || tg.includes(i)) { g.beginPath(); g.arc(x, y, u * 0.38, 0, 7); g.strokeStyle = '#0a0'; g.lineWidth = 3; g.stroke(); } });
      const c1 = b.filter(v => v === 1).length, c2 = b.filter(v => v === 2).length;
      const who = ctx.mode === 'bot' ? (turn === 1 ? 'Your turn (red)' : 'Bot thinking…') : (turn === 1 ? 'Red' : 'Blue') + "'s turn";
      ctx.status(over ? '' : `${who}${chain ? ' — keep jumping or tap piece to stop' : ''}   🔴${c1} 🔵${c2}`);
    }
    function doMove(m) {
      b[m.t] = b[m.f]; b[m.f] = 0;
      if (m.m != null) { b[m.m] = 0; if (caps(m.t).length) { sel = m.t; chain = true; draw(); if (isBot()) setTimeout(botMove, 450); return; } }
      endTurn();
    }
    function endTurn() {
      sel = -1; chain = false; turn = 3 - turn; draw();
      if (!b.includes(turn) || !allMoves(turn).length) { over = true; draw(); const w = 3 - turn;
        ctx.over(ctx.mode === 'bot' ? (w === 1 ? 'You win!' : 'Bot wins') : (w === 1 ? 'Red' : 'Blue') + ' wins!'); return; }
      if (isBot()) setTimeout(botMove, 450);
    }
    const isBot = () => ctx.mode === 'bot' && turn === 2 && !over;
    function botMove() {
      if (!ctx.alive) return;
      let ms = chain ? caps(sel).map(([m, t]) => ({ f: sel, t, m })) : allMoves(2);
      const capMs = ms.filter(m => m.m != null); if (capMs.length) ms = capMs;
      let best = null, bs = -1e9;
      for (const m of U.shuffle(ms)) {
        const bb = b.slice(); bb[m.t] = 2; bb[m.f] = 0; if (m.m != null) bb[m.m] = 0;
        let danger = 0; bb.forEach((v, i) => { if (v === 1) danger += caps(i, bb).length; });
        const s = (m.m != null ? 50 : 0) - danger * 20 + (m.m != null ? caps(m.t, bb).length * 30 : 0) + pts[m.t][0];
        if (s > bs) { bs = s; best = m; }
      }
      doMove(best);
    }
    cv.addEventListener('pointerdown', e => {
      if (over || isBot()) return;
      const { x, y } = U.pos(e, cv); let i = -1, bd = u * 0.5;
      pts.forEach((_, j) => { const [px, py] = xy(j), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; i = j; } });
      if (i < 0) return;
      if (chain) { if (i === sel) return endTurn(); const c = caps(sel).find(c => c[1] === i); if (c) doMove({ f: sel, t: i, m: c[0] }); return; }
      if (b[i] === turn) { sel = i; draw(); return; }
      if (sel >= 0) { const c = caps(sel).find(c => c[1] === i); if (c) return doMove({ f: sel, t: i, m: c[0] }); if (steps(sel).includes(i)) doMove({ f: sel, t: i }); }
    });
    draw();
  }
});
