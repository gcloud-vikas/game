App.register({
  id: 'mines', name: 'Minesweeper', icon: '💣', cat: 'Puzzle', modes: ['easy', 'medium', 'hard'],
  start(ctx) {
    const [C, R, M] = { easy: [8, 10, 12], medium: [10, 14, 25], hard: [12, 18, 45] }[ctx.mode];
    const n = C * R; let mine = null, open = Array(n).fill(false), flag = Array(n).fill(false), flagMode = false, over = false;
    const nb = i => { const r = i / C | 0, c = i % C, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < R && cc >= 0 && cc < C) o.push(rr * C + cc); } return o; };
    const cnt = i => nb(i).filter(j => mine[j]).length;
    const cs = Math.floor(Math.min((ctx.stage.clientWidth - 16) / C, (ctx.stage.clientHeight - 70) / R));
    const b = U.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${C},${cs}px)`, gap: '2px' } });
    const cells = [...Array(n)].map((_, i) => U.el('div', { style: { height: cs + 'px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: cs * 0.55 + 'px', lineHeight: 1, overflow: 'hidden' } }));
    cells.forEach((c, i) => { let t = null, long = false;
      c.addEventListener('pointerdown', () => { long = false; t = setTimeout(() => { long = true; toggleFlag(i); }, 380); });
      c.addEventListener('pointerup', () => { clearTimeout(t); if (!long) flagMode ? toggleFlag(i) : reveal(i); });
      c.addEventListener('pointerleave', () => clearTimeout(t)); });
    b.append(...cells);
    const fb = U.el('button', { class: 'ib', style: { marginTop: '10px' }, onclick: () => { flagMode = !flagMode; draw(); } });
    ctx.stage.append(b, fb);
    ctx.button('💡', () => { if (over) return; if (!mine) { reveal(U.rand(n)); return; }
      const safe = [...Array(n).keys()].filter(i => !open[i] && !mine[i] && nb(i).some(j => open[j])); const any = safe.length ? safe : [...Array(n).keys()].filter(i => !open[i] && !mine[i]);
      if (!any.length) return; const i = U.pick(any); flag[i] = false; reveal(i); });
    const NC = ['', '#4dabf7', '#51cf66', '#ff6b6b', '#cc5de8', '#ff922b', '#22b8cf', '#eee', '#aaa'];
    function draw() {
      cells.forEach((c, i) => {
        c.style.background = open[i] ? '#1b1e2a' : '#3a4160'; c.textContent = '';
        if (open[i]) { if (mine[i]) { c.textContent = '💣'; c.style.background = '#a33'; } else { const k = cnt(i); c.textContent = k || ''; c.style.color = NC[k]; } }
        else if (flag[i]) c.textContent = '🚩';
        else if (over && mine && mine[i]) c.textContent = '💣';
      });
      fb.textContent = flagMode ? '🚩 Flag mode (tap to switch)' : '⛏️ Dig mode (tap to switch)';
      ctx.status(`Mines: ${M - flag.filter(Boolean).length}   (long-press to flag)`);
    }
    function toggleFlag(i) { if (over || open[i]) return; flag[i] = !flag[i]; navigator.vibrate && navigator.vibrate(20); draw(); }
    function reveal(i) {
      if (over || flag[i]) return;
      if (!mine) { const safe = new Set([i, ...nb(i)]); mine = Array(n).fill(false); let k = 0;
        for (const j of U.shuffle([...Array(n).keys()])) { if (k >= M) break; if (!safe.has(j)) { mine[j] = true; k++; } } }
      if (open[i]) { // chord
        if (nb(i).filter(j => flag[j]).length === cnt(i)) nb(i).forEach(j => { if (!open[j] && !flag[j]) reveal1(j); });
      } else reveal1(i);
      draw(); check();
    }
    function reveal1(i) {
      const st = [i];
      while (st.length) { const j = st.pop(); if (open[j] || flag[j]) continue; open[j] = true;
        if (mine[j]) { over = true; return; } if (!cnt(j)) nb(j).forEach(k => { if (!open[k]) st.push(k); }); }
    }
    function check() {
      if (over) { draw(); ctx.over('Boom! 💥'); return; }
      if (open.filter(Boolean).length === n - M) { over = true; draw(); ctx.over('Cleared! 🎉'); }
    }
    draw();
  }
});
