App.register({
  id: 'match3', name: 'Candy Match', icon: '🍬', cat: 'Puzzle', modes: ['solo'],
  start(ctx) {
    const N = 8, K = 6, COL = ['#ff4d6d', '#ffa62b', '#ffe066', '#51cf66', '#4dabf7', '#b197fc'];
    let b, score = 0, movesLeft = 30, busy = false;
    const at = (r, c) => b[r * N + c];
    function matches() {
      const m = new Set();
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const v = at(r, c); if (v < 0) continue;
        if (c < N - 2 && at(r, c + 1) === v && at(r, c + 2) === v) { let k = c; while (k < N && at(r, k) === v) m.add(r * N + k++); }
        if (r < N - 2 && at(r + 1, c) === v && at(r + 2, c) === v) { let k = r; while (k < N && at(k, c) === v) m.add(k++ * N + c); }
      }
      return m;
    }
    const sw = (i, j) => { [b[i], b[j]] = [b[j], b[i]]; };
    function hasMove() { for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) { if ((j === i + 1 && i % N === N - 1) || j >= N * N) continue; sw(i, j); const ok = matches().size > 0; sw(i, j); if (ok) return true; } return false; }
    function fresh() { do { b = [...Array(N * N)].map(() => U.rand(K)); let m; while ((m = matches()).size) m.forEach(i => b[i] = U.rand(K)); } while (!hasMove()); }
    fresh();
    const sz = Math.min(U.fit(ctx.stage), 460), u = sz / N;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px', borderRadius: '12px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    let pop = new Set();
    function draw() {
      g.fillStyle = '#2a1f3d'; g.fillRect(0, 0, sz, sz);
      for (let i = 0; i < N * N; i++) { const r = i / N | 0, c = i % N; if ((r + c) % 2) { g.fillStyle = '#33264a'; g.fillRect(c * u, r * u, u, u); }
        const v = b[i]; if (v < 0) continue; const x = c * u + u / 2, y = r * u + u / 2, s = pop.has(i) ? u * 0.2 : u * 0.38;
        g.fillStyle = COL[v]; g.beginPath();
        if (v === 0) g.arc(x, y, s, 0, 7); else if (v === 1) g.roundRect(x - s, y - s, 2 * s, 2 * s, s * 0.3);
        else if (v === 2) { for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? s * 0.5 : s * 1.05; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } }
        else if (v === 3) { g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); }
        else if (v === 4) { g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); }
        else { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(x + s * Math.cos(a), y + s * Math.sin(a)); } }
        g.closePath(); g.fill(); g.fillStyle = '#ffffff55'; g.beginPath(); g.arc(x - s * 0.3, y - s * 0.35, s * 0.22, 0, 7); g.fill();
      }
      ctx.status(`Score: ${score}   Moves left: ${movesLeft}`);
    }
    async function resolve() {
      let combo = 0, m;
      while ((m = matches()).size) {
        combo++; score += m.size * 10 * combo; pop = m; draw(); await U.sleep(160); if (!ctx.alive) return;
        m.forEach(i => b[i] = -1); pop = new Set();
        for (let c = 0; c < N; c++) { const col = []; for (let r = N - 1; r >= 0; r--) if (at(r, c) >= 0) col.push(at(r, c)); for (let r = N - 1, k = 0; r >= 0; r--, k++) b[r * N + c] = k < col.length ? col[k] : U.rand(K); }
        draw(); await U.sleep(160); if (!ctx.alive) return;
      }
      if (combo > 1) U.toast(`Combo x${combo}!`, 800);
      if (!hasMove()) { U.toast('No moves — reshuffling'); fresh(); draw(); }
    }
    let start = null;
    cv.addEventListener('pointerdown', e => { const { x, y } = U.pos(e, cv); start = { x, y, i: (y / u | 0) * N + (x / u | 0) }; });
    cv.addEventListener('pointerup', async e => {
      if (!start || busy || movesLeft <= 0) return; const { x, y } = U.pos(e, cv), dx = x - start.x, dy = y - start.y, i = start.i; start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < u * 0.3) return;
      const r = i / N | 0, c = i % N, [rr, cc] = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) return;
      const j = rr * N + cc; busy = true; sw(i, j); draw(); await U.sleep(120); if (!ctx.alive) return;
      if (!matches().size) { sw(i, j); draw(); busy = false; return; }
      movesLeft--; await resolve(); busy = false; draw();
      if (movesLeft <= 0 && ctx.alive) ctx.over('Out of moves', `Score: ${score}`);
    });
    let hintPair = null;
    ctx.button('💡', () => { if (busy) return; for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) { if ((j === i + 1 && i % N === N - 1) || j >= N * N) continue; sw(i, j); const ok = matches().size > 0; sw(i, j);
      if (ok) { hintPair = [i, j]; draw(); setTimeout(() => { hintPair = null; ctx.alive && draw(); }, 1500); return; } } });
    const _draw = draw; draw = function () { _draw(); if (hintPair) { g.strokeStyle = '#fff'; g.lineWidth = 4; hintPair.forEach(i => g.strokeRect((i % N) * u + 3, (i / N | 0) * u + 3, u - 6, u - 6)); } };
    draw();
  }
});
