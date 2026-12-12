App.register({
  id: 'shikaku', name: 'Shikaku', icon: '▦', cat: 'Puzzle', modes: ['easy', 'medium', 'hard'],
  start(ctx) {
    const N = { easy: 5, medium: 7, hard: 9 }[ctx.mode];
    // generate a random partition into rectangles
    const own = Array(N * N).fill(-1), sol = [];
    for (let i = 0; i < N * N; i++) {
      if (own[i] >= 0) continue;
      const r = i / N | 0, c = i % N; let opts = [];
      for (let h = 1; r + h <= N; h++) for (let w = 1; c + w <= N; w++) {
        let free = true; for (let y = r; y < r + h && free; y++) for (let x = c; x < c + w; x++) if (own[y * N + x] >= 0) { free = false; break; }
        if (!free) break; const a = h * w; if (a <= Math.max(4, N + 1)) opts.push([h, w, a]);
      }
      const big = opts.filter(o => o[2] >= 2); if (big.length) opts = big;
      const [h, w] = U.pick(opts); const id = sol.length;
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) own[y * N + x] = id;
      const cells = []; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) cells.push(y * N + x);
      sol.push({ r, c, h, w, clue: U.pick(cells) });
    }
    const clue = Array(N * N).fill(0); sol.forEach(s => clue[s.clue] = s.h * s.w);
    let rects = [], drag = null;
    const sz = Math.min(U.fit(ctx.stage), 460), u = sz / N;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const HUES = [0, 30, 55, 120, 170, 200, 230, 270, 300, 330];
    const valid = R => { let k = 0, v = 0; for (let y = R.r; y < R.r + R.h; y++) for (let x = R.c; x < R.c + R.w; x++) if (clue[y * N + x]) { k++; v = clue[y * N + x]; } return k === 1 && v === R.h * R.w; };
    function draw() {
      g.fillStyle = '#1b1e2a'; g.fillRect(0, 0, sz, sz);
      rects.concat(drag ? [norm(drag)] : []).forEach((R, k) => {
        const ok = valid(R); g.fillStyle = drag && k === rects.length ? '#4a6cf766' : ok ? `hsla(${HUES[k % 10]},60%,50%,.55)` : '#8885';
        g.fillRect(R.c * u + 2, R.r * u + 2, R.w * u - 4, R.h * u - 4); g.strokeStyle = ok ? '#fff' : '#f66'; g.lineWidth = 2; g.strokeRect(R.c * u + 2, R.r * u + 2, R.w * u - 4, R.h * u - 4);
      });
      g.strokeStyle = '#ffffff22'; g.lineWidth = 1;
      for (let k = 0; k <= N; k++) { g.beginPath(); g.moveTo(k * u, 0); g.lineTo(k * u, sz); g.moveTo(0, k * u); g.lineTo(sz, k * u); g.stroke(); }
      g.fillStyle = '#fff'; g.font = `bold ${u * 0.45}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      clue.forEach((v, i) => { if (v) g.fillText(v, (i % N) * u + u / 2, (i / N | 0) * u + u / 2); });
      ctx.status('Drag to draw rectangles. Each holds one number equal to its area. Tap a rectangle to remove it.');
    }
    const norm = d => ({ r: Math.min(d.r0, d.r1), c: Math.min(d.c0, d.c1), h: Math.abs(d.r1 - d.r0) + 1, w: Math.abs(d.c1 - d.c0) + 1 });
    const cellAt = e => { const { x, y } = U.pos(e, cv); return [Math.max(0, Math.min(N - 1, y / u | 0)), Math.max(0, Math.min(N - 1, x / u | 0))]; };
    const overlap = (A, B) => A.r < B.r + B.h && B.r < A.r + A.h && A.c < B.c + B.w && B.c < A.c + A.w;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const [r, c] = cellAt(e); drag = { r0: r, c0: c, r1: r, c1: c }; draw(); });
    cv.addEventListener('pointermove', e => { if (!drag) return; const [r, c] = cellAt(e); drag.r1 = r; drag.c1 = c; draw(); });
    cv.addEventListener('pointerup', () => {
      if (!drag) return; const R = norm(drag); drag = null;
      if (R.h * R.w === 1) { const k = rects.findIndex(Q => overlap(Q, R)); if (k >= 0) { rects.splice(k, 1); draw(); return; } }
      rects = rects.filter(Q => !overlap(Q, R)); rects.push(R); draw();
      if (rects.every(valid) && rects.reduce((a, R) => a + R.h * R.w, 0) === N * N) ctx.over('Solved! 🎉');
    });
    draw();
  }
});
