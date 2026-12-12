App.register({
  id: 'bubble', name: 'Bubble Blast', icon: '🫧', cat: 'Arcade', modes: ['solo'],
  start(ctx) {
    const N = 10, COL = ['#ff4d6d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#ff922b'];
    const W = Math.min(ctx.stage.clientWidth - 8, (ctx.stage.clientHeight - 8) / 1.5, 460), R = W / (2 * N + 1), H = W * 1.5, DY = R * Math.sqrt(3);
    const MAXR = Math.floor((H - 4 * R) / DY);
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px', background: '#101426', borderRadius: '10px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    let shift = 0, grid = [], score = 0, misses = 0, shot = null, aim = null, raf = 0, over = false;
    const odd = r => (r + shift) % 2 === 1;
    const XY = (r, c) => [R + c * 2 * R + (odd(r) ? R : 0), R + r * DY];
    const ncols = r => odd(r) ? N - 1 : N;
    const row = () => [...Array(N)].map(() => U.rand(5));
    for (let r = 0; r < 6; r++) grid.push(row());
    while (grid.length < MAXR + 2) grid.push(Array(N).fill(-1));
    const sx = W / 2, sy = H - 2 * R;
    const present = () => { const s = new Set(); grid.forEach((rw, r) => rw.forEach((v, c) => { if (v >= 0 && c < ncols(r)) s.add(v); })); return [...s]; };
    const nextColor = () => { const p = present(); return p.length ? U.pick(p) : U.rand(5); };
    let cur = nextColor(), nxt = nextColor();
    const nbrs = (r, c) => (odd(r) ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]])
      .map(([dr, dc]) => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && a < grid.length && b >= 0 && b < ncols(a));
    function bubble(x, y, c, rr = R) { g.fillStyle = COL[c]; g.beginPath(); g.arc(x, y, rr - 1, 0, 7); g.fill(); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.28, 0, 7); g.fill(); }
    function draw() {
      g.clearRect(0, 0, W, H);
      g.strokeStyle = '#ff6b6b55'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, R + MAXR * DY); g.lineTo(W, R + MAXR * DY); g.stroke(); g.setLineDash([]);
      grid.forEach((rw, r) => rw.forEach((v, c) => { if (v >= 0 && c < ncols(r)) bubble(...XY(r, c), v); }));
      if (aim && !shot) { g.strokeStyle = '#ffffff44'; g.setLineDash([4, 8]); g.beginPath(); g.moveTo(sx, sy);
        let x = sx, y = sy, [dx, dy] = aim; for (let k = 0; k < 60; k++) { x += dx * 12; y += dy * 12; if (x < R || x > W - R) { dx = -dx; } g.lineTo(x, y); if (y < R) break; } g.stroke(); g.setLineDash([]); }
      if (shot) bubble(shot.x, shot.y, shot.c); else bubble(sx, sy, cur);
      bubble(sx + 3 * R, sy + R * 0.5, nxt, R * 0.7);
      ctx.status(`Score: ${score}   New row in ${6 - misses} misses`);
    }
    function aimAt(e) { const { x, y } = U.pos(e, cv); let dx = x - sx, dy = y - sy; if (dy > -10) dy = -10; const l = Math.hypot(dx, dy); aim = [dx / l, dy / l]; }
    cv.addEventListener('pointerdown', e => { if (shot || over) return; cv.setPointerCapture(e.pointerId); aimAt(e); draw(); });
    cv.addEventListener('pointermove', e => { if (!aim || shot) return; aimAt(e); draw(); });
    cv.addEventListener('pointerup', () => { if (!aim || shot || over) return; shot = { x: sx, y: sy, dx: aim[0] * R * 0.9, dy: aim[1] * R * 0.9, c: cur }; aim = null; cur = nxt; nxt = nextColor(); raf = requestAnimationFrame(step); });
    function step() {
      if (!ctx.alive) return;
      for (let k = 0; k < 2; k++) {
        shot.x += shot.dx; shot.y += shot.dy;
        if (shot.x < R) { shot.x = R; shot.dx = -shot.dx; } if (shot.x > W - R) { shot.x = W - R; shot.dx = -shot.dx; }
        let hit = shot.y <= R;
        if (!hit) grid.forEach((rw, r) => rw.forEach((v, c) => { if (v >= 0 && c < ncols(r)) { const [x, y] = XY(r, c); if (Math.hypot(x - shot.x, y - shot.y) < R * 1.8) hit = true; } }));
        if (hit) return land();
      }
      draw(); raf = requestAnimationFrame(step);
    }
    function land() {
      let best = null, bd = 1e9;
      grid.forEach((rw, r) => rw.forEach((v, c) => { if (v < 0 && c < ncols(r)) { const [x, y] = XY(r, c), d = Math.hypot(x - shot.x, y - shot.y); if (d < bd) { bd = d; best = [r, c]; } } }));
      const [r0, c0] = best; grid[r0][c0] = shot.c; shot = null;
      const same = [[r0, c0]], seen = new Set([r0 + ',' + c0]);
      for (let k = 0; k < same.length; k++) for (const [a, b] of nbrs(...same[k])) if (!seen.has(a + ',' + b) && grid[a][b] === grid[r0][c0]) { seen.add(a + ',' + b); same.push([a, b]); }
      if (same.length >= 3) {
        same.forEach(([a, b]) => grid[a][b] = -1); score += same.length * 10;
        const keep = new Set(), st = []; for (let c = 0; c < ncols(0); c++) if (grid[0][c] >= 0) { keep.add('0,' + c); st.push([0, c]); }
        while (st.length) { const [a, b] = st.pop(); for (const [x, y] of nbrs(a, b)) if (grid[x][y] >= 0 && !keep.has(x + ',' + y)) { keep.add(x + ',' + y); st.push([x, y]); } }
        let dropped = 0; grid.forEach((rw, r) => rw.forEach((v, c) => { if (v >= 0 && !keep.has(r + ',' + c)) { rw[c] = -1; dropped++; } }));
        if (dropped) { score += dropped * 20; U.toast(`+${dropped} dropped!`, 700); }
      } else if (++misses >= 6) { misses = 0; grid.pop(); grid.unshift(row()); shift = (shift + 1) % 2; }
      if (!present().length) { over = true; draw(); ctx.over('Board cleared! 🎉', `Score: ${score}`); return; }
      if (grid.some((rw, r) => r >= MAXR && rw.some((v, c) => v >= 0 && c < ncols(r)))) { over = true; draw(); ctx.over('Game over', `Score: ${score}`); return; }
      if (!present().includes(cur)) cur = nextColor(); if (!present().includes(nxt)) nxt = nextColor();
      draw();
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }
});
