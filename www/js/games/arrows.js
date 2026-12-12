// Arrow Escape: tap an arrow to slide it off the board. It only escapes if nothing blocks its path.
App.register({
  id: 'arrows', name: 'Arrow Escape', icon: '➡️', cat: 'Puzzle', modes: ['easy', 'medium', 'hard'],
  start(ctx) {
    const N = { easy: 5, medium: 7, hard: 9 }[ctx.mode], D = [[-1, 0], [0, 1], [1, 0], [0, -1]], GL = ['↑', '→', '↓', '←'];
    const grid = Array(N * N).fill(-1);
    const clear = (r, c, d) => { let [y, x] = [r + D[d][0], c + D[d][1]]; while (y >= 0 && y < N && x >= 0 && x < N) { if (grid[y * N + x] >= 0) return false; y += D[d][0]; x += D[d][1]; } return true; };
    // reverse-build: each new arrow must have a clear path among those already placed -> always solvable
    const target = Math.floor(N * N * 0.8);
    for (let tries = 0, placed = 0; placed < target && tries < 5000; tries++) {
      const i = U.rand(N * N); if (grid[i] >= 0) continue; const ds = U.shuffle([0, 1, 2, 3]).filter(d => clear(i / N | 0, i % N, d));
      if (ds.length) { grid[i] = ds[0]; placed++; }
    }
    let lives = 3, anim = null, flash = -1;
    const sz = Math.min(U.fit(ctx.stage), 460), u = sz / N;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const COL = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffd43b'];
    function arrow(x, y, d, col) { g.save(); g.translate(x, y); g.rotate(d * Math.PI / 2); g.fillStyle = col; g.beginPath();
      const s = u * 0.36; g.moveTo(0, -s); g.lineTo(s * 0.8, 0); g.lineTo(s * 0.32, 0); g.lineTo(s * 0.32, s); g.lineTo(-s * 0.32, s); g.lineTo(-s * 0.32, 0); g.lineTo(-s * 0.8, 0); g.closePath(); g.fill(); g.restore(); }
    function draw() {
      g.fillStyle = '#1b1e2a'; g.fillRect(0, 0, sz, sz);
      for (let i = 0; i < N * N; i++) { const x = (i % N) * u, y = (i / N | 0) * u; g.fillStyle = i === flash ? '#c92a2a55' : '#232838'; g.fillRect(x + 2, y + 2, u - 4, u - 4);
        if (grid[i] >= 0 && !(anim && anim.i === i)) arrow(x + u / 2, y + u / 2, grid[i], COL[grid[i]]); }
      if (anim) arrow(anim.x, anim.y, anim.d, COL[anim.d]);
      const left = grid.filter(v => v >= 0).length;
      ctx.status(`Arrows left: ${left}   ${'❤️'.repeat(lives)}${'🤍'.repeat(3 - lives)}`);
    }
    cv.addEventListener('pointerdown', e => {
      if (anim || lives <= 0) return;
      const { x, y } = U.pos(e, cv), i = (y / u | 0) * N + (x / u | 0); if (grid[i] < 0) return;
      const r = i / N | 0, c = i % N, d = grid[i];
      if (!clear(r, c, d)) { lives--; flash = i; draw(); navigator.vibrate && navigator.vibrate(60); setTimeout(() => { flash = -1; ctx.alive && draw(); }, 300);
        if (!lives) ctx.over('Out of lives', 'That arrow was blocked'); return; }
      anim = { i, d, x: c * u + u / 2, y: r * u + u / 2 };
      const go = () => { if (!ctx.alive) return; anim.x += D[d][1] * u * 0.6; anim.y += D[d][0] * u * 0.6; draw();
        if (anim.x < -u || anim.x > sz + u || anim.y < -u || anim.y > sz + u) { grid[i] = -1; anim = null; draw(); if (grid.every(v => v < 0)) ctx.over('All clear! 🎉'); return; }
        requestAnimationFrame(go); };
      go();
    });
    ctx.button('💡', () => { const i = grid.findIndex((v, k) => v >= 0 && clear(k / N | 0, k % N, v)); if (i < 0) return; flash = -2;
      const x = (i % N) * u, y = (i / N | 0) * u; g.strokeStyle = '#ffd43b'; g.lineWidth = 4; g.strokeRect(x + 3, y + 3, u - 6, u - 6); });
    draw();
  }
});
