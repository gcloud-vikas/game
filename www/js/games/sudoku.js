App.register({
  id: 'sudoku', name: 'Sudoku', icon: '9️⃣', cat: 'Puzzle', modes: ['easy', 'medium', 'hard'],
  start(ctx) {
    const ok = (g, i, v) => { const r = i / 9 | 0, c = i % 9, br = r - r % 3, bc = c - c % 3;
      for (let k = 0; k < 9; k++) if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + (k / 3 | 0)) * 9 + bc + k % 3] === v) return false; return true; };
    function solve(g, limit = 2) { let count = 0;
      (function rec() { const i = g.indexOf(0); if (i < 0) { count++; return; }
        for (const v of U.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) if (ok(g, i, v)) { g[i] = v; rec(); if (count >= limit) return; g[i] = 0; } })();
      return count; }
    const full = Array(81).fill(0); solve(full, 1);
    const puz = full.slice(), holes = { easy: 38, medium: 47, hard: 54 }[ctx.mode];
    let removed = 0;
    for (const i of U.shuffle([...Array(81).keys()])) { if (removed >= holes) break; const v = puz[i]; puz[i] = 0; if (solve(puz.slice(), 2) !== 1) puz[i] = v; else removed++; }
    const g = puz.slice(); let sel = -1, mistakes = 0, notes = false; const nt = Array.from({ length: 81 }, () => new Set());
    const sz = Math.min(ctx.stage.clientWidth - 16, ctx.stage.clientHeight - 140, 480);
    const board = U.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(9,${(sz - 4) / 9}px)`, gridTemplateRows: `repeat(9,${(sz - 4) / 9}px)`, width: sz + 'px', height: sz + 'px', border: '2px solid #aab' } });
    const cells = g.map((_, i) => U.el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: sz / 16 + 'px', lineHeight: 1, overflow: 'hidden',
      borderRight: (i % 9 === 2 || i % 9 === 5) ? '2px solid #aab' : '1px solid #445', borderBottom: ((i / 9 | 0) === 2 || (i / 9 | 0) === 5) ? '2px solid #aab' : '1px solid #445' }, onclick: () => { sel = i; draw(); } }));
    board.append(...cells);
    const pad = U.el('div', { class: 'row', style: { marginTop: '10px', gap: '6px' } });
    for (let v = 1; v <= 9; v++) pad.append(U.el('button', { class: 'ib', style: { fontSize: '20px', width: sz / 10.5 + 'px', padding: '10px 0' }, text: v, onclick: () => put(v) }));
    const tools = U.el('div', { class: 'row', style: { marginTop: '6px' } });
    const nb = U.el('button', { class: 'ib', text: '✏️ Notes: off', onclick: () => { notes = !notes; nb.textContent = '✏️ Notes: ' + (notes ? 'on' : 'off'); } });
    tools.append(U.el('button', { class: 'ib', text: '⌫ Erase', onclick: () => put(0) }), nb, U.el('button', { class: 'ib', text: '💡 Hint', onclick: () => {
      if (sel < 0 || puz[sel] || g[sel] === full[sel]) { const e = g.map((v, i) => v === full[i] ? -1 : i).filter(i => i >= 0); if (!e.length) return; sel = U.pick(e); }
      const n = notes; notes = false; put(full[sel]); notes = n; } }));
    ctx.stage.append(board, pad, tools);
    function put(v) {
      if (sel < 0 || puz[sel]) return;
      if (notes && v) { nt[sel].has(v) ? nt[sel].delete(v) : nt[sel].add(v); draw(); return; }
      g[sel] = v; nt[sel].clear();
      if (v && v !== full[sel]) { mistakes++; U.toast('Not right'); }
      draw();
      if (g.every((x, i) => x === full[i])) ctx.over('Solved! 🎉', `Mistakes: ${mistakes}`);
    }
    function draw() {
      const sv = sel >= 0 ? g[sel] : 0;
      cells.forEach((c, i) => {
        const r = i / 9 | 0, col = i % 9, sr = sel / 9 | 0, sc = sel % 9;
        const rel = sel >= 0 && (r === sr || col === sc || ((r / 3 | 0) === (sr / 3 | 0) && (col / 3 | 0) === (sc / 3 | 0)));
        c.style.background = i === sel ? '#4a6cf7' : (sv && g[i] === sv) ? '#3b4c8a' : rel ? '#262c40' : '#1b1e2a';
        if (g[i]) { c.textContent = g[i]; c.style.fontSize = sz / 16 + 'px'; c.style.color = puz[i] ? '#fff' : g[i] === full[i] ? '#8fb3ff' : '#ff6b6b'; c.style.fontWeight = puz[i] ? 700 : 500; }
        else { c.innerHTML = nt[i].size ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);font-size:${sz / 34}px;color:#9aa;width:100%;text-align:center">${[1,2,3,4,5,6,7,8,9].map(n => `<span>${nt[i].has(n) ? n : '&nbsp;'}</span>`).join('')}</div>` : ''; }
      });
      ctx.status(`${ctx.mode[0].toUpperCase() + ctx.mode.slice(1)}   Mistakes: ${mistakes}`);
    }
    draw();
  }
});
