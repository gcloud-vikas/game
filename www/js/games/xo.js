App.register({
  id: 'xo', name: 'XO', icon: '❌', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const b = Array(9).fill(''), L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    let turn = 'X', done = false;
    const sz = Math.min(U.fit(ctx.stage), 420);
    const g = U.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(3,${(sz - 12) / 3}px)`, gridTemplateRows: `repeat(3,${(sz - 12) / 3}px)`, gap: '6px', width: sz + 'px', height: sz + 'px' } });
    const cells = b.map((_, i) => U.el('button', { style: { background: '#262b3d', borderRadius: '12px', fontSize: sz / 5 + 'px', fontWeight: 700, lineHeight: 1, overflow: 'hidden', padding: 0 }, onclick: () => move(i, true) }));
    g.append(...cells); ctx.stage.append(g);
    const win = s => { for (const l of L) if (s[l[0]] && s[l[0]] === s[l[1]] && s[l[1]] === s[l[2]]) return s[l[0]]; return s.includes('') ? null : 'draw'; };
    const mm = (s, p) => {
      const w = win(s); if (w === 'O') return { v: 10 }; if (w === 'X') return { v: -10 }; if (w) return { v: 0 };
      let best = { v: p === 'O' ? -99 : 99 };
      s.forEach((c, i) => { if (c) return; s[i] = p; const r = mm(s, p === 'O' ? 'X' : 'O'); s[i] = '';
        if (p === 'O' ? r.v > best.v : r.v < best.v) best = { v: r.v, i }; });
      return best;
    };
    const show = () => { b.forEach((c, i) => { cells[i].textContent = c; cells[i].style.color = c === 'X' ? '#ff6b6b' : '#4dabf7'; });
      ctx.status(done ? '' : (ctx.mode === 'bot' ? (turn === 'X' ? 'Your turn (X)' : 'Bot thinking…') : `Player ${turn}'s turn`)); };
    function move(i, human) {
      if (done || b[i] || (human && ctx.mode === 'bot' && turn === 'O')) return;
      b[i] = turn; turn = turn === 'X' ? 'O' : 'X';
      const w = win(b);
      if (w) { done = true; show(); ctx.over(w === 'draw' ? 'Draw!' : (ctx.mode === 'bot' ? (w === 'X' ? 'You win!' : 'Bot wins') : `${w} wins!`)); return; }
      show();
      if (ctx.mode === 'bot' && turn === 'O') setTimeout(() => { if (!ctx.alive) return;
        const r = Math.random() < 0.15 ? { i: U.pick(b.map((c, k) => c ? -1 : k).filter(k => k >= 0)) } : mm(b.slice(), 'O'); move(r.i, false); }, 350);
    }
    show();
  }
});
