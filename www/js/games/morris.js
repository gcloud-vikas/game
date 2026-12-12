App.register({
  id: 'morris', name: 'Morris', icon: '⭕', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const RC = [[0,0],[0,3],[0,6],[3,6],[6,6],[6,3],[6,0],[3,0]];
    const P = []; for (let r = 0; r < 3; r++) RC.forEach(([y, x]) => P.push([r + y * (3 - r) / 3, r + x * (3 - r) / 3]));
    const ADJ = P.map((_, i) => { const r = i >> 3, k = i & 7, a = [r * 8 + (k + 1) % 8, r * 8 + (k + 7) % 8]; if (k % 2) { if (r > 0) a.push(i - 8); if (r < 2) a.push(i + 8); } return a; });
    const MILLS = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k += 2) MILLS.push([r * 8 + k, r * 8 + k + 1, r * 8 + (k + 2) % 8]);
    for (let k = 1; k < 8; k += 2) MILLS.push([k, 8 + k, 16 + k]);
    const b = Array(24).fill(0), hand = [0, 9, 9];
    let turn = 1, sel = -1, removing = false, over = false;
    const cnt = p => b.filter(x => x === p).length;
    const inMill = (i, p, bb = b) => MILLS.some(m => m.includes(i) && m.every(j => bb[j] === p));
    const movesOf = p => {
      const out = [];
      if (hand[p]) { b.forEach((v, i) => { if (!v) out.push([-1, i]); }); return out; }
      const fly = cnt(p) === 3;
      b.forEach((v, i) => { if (v !== p) return; (fly ? P.map((_, j) => j) : ADJ[i]).forEach(j => { if (!b[j]) out.push([i, j]); }); });
      return out;
    };
    const removable = p => { const o = 3 - p, all = b.map((v, i) => v === o ? i : -1).filter(i => i >= 0); const free = all.filter(i => !inMill(i, o)); return free.length ? free : all; };
    const sz = Math.min(U.fit(ctx.stage), 460), u = sz / 7;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2);
    ctx.stage.append(cv);
    const xy = i => [P[i][1] * u + u / 2, P[i][0] * u + u / 2];
    function draw() {
      g.fillStyle = '#d9b77e'; g.fillRect(0, 0, sz, sz); g.strokeStyle = '#4a3418'; g.lineWidth = 3;
      for (let r = 0; r < 3; r++) { const [x0, y0] = xy(r * 8), [x1, y1] = xy(r * 8 + 4); g.strokeRect(x0, y0, x1 - x0, y1 - y0); }
      for (let k = 1; k < 8; k += 2) { const [a, c] = [xy(k), xy(16 + k)]; g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); }
      const tgt = sel >= 0 ? movesOf(turn).filter(m => m[0] === sel).map(m => m[1]) : [];
      const rem = removing ? removable(turn) : [];
      P.forEach((_, i) => { const [x, y] = xy(i);
        g.beginPath(); g.arc(x, y, b[i] ? u * 0.36 : u * 0.1, 0, 7);
        g.fillStyle = b[i] === 1 ? '#fafafa' : b[i] === 2 ? '#222' : '#4a3418'; g.fill();
        if (b[i]) { g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }
        if (i === sel || tgt.includes(i) || rem.includes(i)) { g.beginPath(); g.arc(x, y, u * 0.42, 0, 7); g.lineWidth = 3; g.strokeStyle = rem.includes(i) ? '#e33' : '#2a7'; g.stroke(); }
      });
      const who = ctx.mode === 'bot' ? (turn === 1 ? 'You (white)' : 'Bot') : (turn === 1 ? 'White' : 'Black');
      ctx.status(over ? '' : `${who}: ${removing ? 'remove an opponent piece' : hand[turn] ? `place a piece (${hand[turn]} left)` : cnt(turn) === 3 ? 'fly a piece anywhere' : 'move a piece'}   ⚪${hand[1] + cnt(1)} ⚫${hand[2] + cnt(2)}`);
    }
    function act(from, to) {
      if (from < 0) hand[turn]--; else b[from] = 0;
      b[to] = turn; sel = -1;
      if (inMill(to, turn)) { removing = true; draw(); if (isBot()) setTimeout(botRemove, 500); return; }
      endTurn();
    }
    function remove(i) { b[i] = 0; removing = false; endTurn(); }
    function endTurn() {
      turn = 3 - turn; draw();
      const o = turn;
      if ((hand[o] === 0 && cnt(o) < 3) || !movesOf(o).length) { over = true; draw();
        const w = 3 - o; ctx.over(ctx.mode === 'bot' ? (w === 1 ? 'You win!' : 'Bot wins') : (w === 1 ? 'White' : 'Black') + ' wins!'); return; }
      if (isBot()) setTimeout(botMove, 500);
    }
    const isBot = () => ctx.mode === 'bot' && turn === 2 && !over;
    function botMove() {
      if (!ctx.alive) return;
      const ms = U.shuffle(movesOf(2)); let best = ms[0], bs = -1e9;
      for (const [f, t] of ms) {
        const bb = b.slice(); if (f >= 0) bb[f] = 0; bb[t] = 2; let s = 0;
        if (inMill(t, 2, bb)) s += 100;
        const bb1 = b.slice(); if (f >= 0) bb1[f] = 0; bb1[t] = 1; if (inMill(t, 1, bb1)) s += 50;
        if (f >= 0 && MILLS.some(m => m.includes(f) && m.every(j => b[j] === 2))) s += 5;
        s += ADJ[t].length; if (s > bs) { bs = s; best = [f, t]; }
      }
      act(...best);
    }
    function botRemove() {
      if (!ctx.alive) return;
      const r = removable(2); let best = r[0], bs = -1;
      for (const i of r) { const s = MILLS.filter(m => m.includes(i) && m.filter(j => b[j] === 1).length === 2 && m.some(j => !b[j])).length * 10 + Math.random(); if (s > bs) { bs = s; best = i; } }
      remove(best);
    }
    cv.addEventListener('pointerdown', e => {
      if (over || isBot()) return;
      const { x, y } = U.pos(e, cv); let i = -1, bd = u * 0.5;
      P.forEach((_, j) => { const [px, py] = xy(j), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; i = j; } });
      if (i < 0) return;
      if (removing) { if (removable(turn).includes(i)) remove(i); return; }
      const ms = movesOf(turn);
      if (hand[turn]) { if (ms.some(m => m[1] === i)) act(-1, i); return; }
      if (b[i] === turn) { sel = i; draw(); return; }
      if (sel >= 0 && ms.some(m => m[0] === sel && m[1] === i)) act(sel, i);
    });
    draw();
  }
});
