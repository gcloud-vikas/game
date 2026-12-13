App.register({
  id: 'g2048', name: '2048', icon: '🔢', cat: 'Puzzle', modes: ['solo'],
  start(ctx) {
    const N = 4; let g = Array(16).fill(0), score = 0, won = false, dead = false;
    const COL = { 0: '#3a3f52', 2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e' };
    const sz = Math.min(U.fit(ctx.stage), 440);
    const b = U.el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gridTemplateRows: 'repeat(4,minmax(0,1fr))', gap: '8px', padding: '8px', width: sz + 'px', height: sz + 'px', background: '#2a2e3e', borderRadius: '12px', touchAction: 'none' } });
    const cells = g.map(() => U.el('div', { style: { borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, lineHeight: 1, overflow: 'hidden' } }));
    b.append(...cells); ctx.stage.append(b);
    const add = () => { const e = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (e.length) g[U.pick(e)] = Math.random() < 0.9 ? 2 : 4; };
    function draw() { g.forEach((v, i) => { const c = cells[i]; c.textContent = v || ''; c.style.background = COL[v] || '#3c3a32'; c.style.color = v > 4 ? '#fff' : '#776e65'; c.style.fontSize = sz / (v >= 1024 ? 9 : v >= 128 ? 7.5 : 6) + 'px'; });
      ctx.status(`Score: ${score}`); }
    function slide(dir) {
      if (dead) return;
      let moved = false;
      for (let a = 0; a < N; a++) {
        const idx = []; for (let k = 0; k < N; k++) idx.push(dir === 'L' ? a * N + k : dir === 'R' ? a * N + N - 1 - k : dir === 'U' ? k * N + a : (N - 1 - k) * N + a);
        const v = idx.map(i => g[i]).filter(x => x), out = [];
        for (let k = 0; k < v.length; k++) { if (v[k] === v[k + 1]) { out.push(v[k] * 2); score += v[k] * 2; k++; } else out.push(v[k]); }
        while (out.length < N) out.push(0);
        idx.forEach((i, k) => { if (g[i] !== out[k]) moved = true; g[i] = out[k]; });
      }
      if (!moved) return;
      add(); draw();
      if (!won && g.includes(2048)) { won = true; U.modal('2048! 🎉', 'Keep going?', ['Continue']); }
      const can = g.includes(0) || g.some((v, i) => (i % N < N - 1 && v === g[i + 1]) || (i < 12 && v === g[i + N]));
      if (!can) { dead = true; ctx.over('Game over', `Score: ${score}`); }
    }
    U.swipe(b, slide);
    const kd = e => { const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key]; if (m) slide(m); };
    window.addEventListener('keydown', kd);
    add(); add(); draw();
    return () => window.removeEventListener('keydown', kd);
  }
});
