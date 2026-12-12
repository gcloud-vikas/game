App.register({
  id: 'spider', name: 'Spider', icon: '🕷️', cat: 'Cards', modes: ['s1', 's2', 's4'],
  start(ctx) {
    const suits = ctx.mode === 's1' ? [0] : ctx.mode === 's2' ? [0, 1] : [0, 1, 2, 3];
    const d = Cards.deck(8 / suits.length, suits), tab = [];
    for (let i = 0; i < 10; i++) { tab.push(d.splice(0, i < 4 ? 6 : 5)); tab[i][tab[i].length - 1].up = true; }
    const stock = d; let done = 0, moves = 0, hist = [], won = false;
    const { w, cw, ch, gap } = Cards.size(ctx.stage, 10, 3);
    const t = Cards.table(ctx.stage, cw, ch, w);
    const X = i => gap + i * (cw + gap);
    const undoBtn = U.el('button', { class: 'ib', text: '↶', onclick: undo }); ctx.top.insertBefore(undoBtn, ctx.top.lastChild);
    const save = () => { hist.push(JSON.stringify({ tab, stock, done, moves })); if (hist.length > 60) hist.shift(); };
    function undo() { if (!hist.length) return; const s = JSON.parse(hist.pop()); tab.splice(0, 10, ...s.tab); stock.splice(0, stock.length, ...s.stock); done = s.done; moves = s.moves; render(); }
    function render() {
      t.innerHTML = '';
      const y0 = 8, avail = t.clientHeight - y0 - ch - 60;
      tab.forEach((col, i) => {
        t.append(Cards.slot(X(i), y0, { p: 't', i, k: -1 }));
        const nUp = col.filter(c => c.up).length, nDn = col.length - nUp;
        let dUp = ch * 0.26, dDn = ch * 0.1; const need = nDn * dDn + Math.max(0, nUp - 1) * dUp;
        if (need > avail && need > 0) { const f = avail / need; dUp *= f; dDn *= f; }
        let y = y0; col.forEach((c, k) => { t.append(Cards.el(c, X(i), y, c.up ? { p: 't', i, k } : {})); y += c.up ? dUp : dDn; });
      });
      const sy = t.clientHeight - ch - 8;
      for (let k = 0; k < stock.length / 10; k++) t.append(Cards.el({ up: false }, X(9) - k * 8, sy, { p: 'stock' }));
      for (let k = 0; k < done; k++) t.append(Cards.el({ r: 13, s: suits[k % suits.length], up: true }, X(0) + k * 10, sy, {}));
      ctx.status(`Completed: ${done}/8   Moves: ${moves}   Deals left: ${stock.length / 10}`);
      if (!won && done === 8 && (won = true)) ctx.over('You win! 🎉', `Solved in ${moves} moves`);
    }
    const runOK = cards => cards.every((c, k) => c.up && (k === 0 || (c.s === cards[k - 1].s && c.r === cards[k - 1].r - 1)));
    function check(i) {
      const col = tab[i]; if (col.length < 13) return;
      const run = col.slice(-13); if (run[0].r === 13 && runOK(run)) { col.splice(-13); done++; U.toast('Suit complete!'); }
    }
    const flip = () => tab.forEach(col => { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; });
    t.addEventListener('click', e => {
      const el = e.target.closest('[data-p]'); if (!el) return;
      if (el.dataset.p === 'stock') {
        if (!stock.length) return;
        if (tab.some(c => !c.length)) { U.toast('Fill every empty column before dealing'); return; }
        save(); tab.forEach((col, i) => { const c = stock.pop(); c.up = true; col.push(c); }); tab.forEach((_, i) => check(i)); moves++; render(); return;
      }
      const i = +el.dataset.i, k = +el.dataset.k; if (k < 0) return;
      const cards = tab[i].slice(k); if (!runOK(cards)) { el.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 200); return; }
      const c = cards[0]; let dest = -1;
      const opts = [...tab.keys()].filter(j => j !== i);
      dest = opts.find(j => tab[j].length && tab[j][tab[j].length - 1].r === c.r + 1 && tab[j][tab[j].length - 1].s === c.s);
      if (dest == null) dest = opts.find(j => tab[j].length && tab[j][tab[j].length - 1].r === c.r + 1);
      if (dest == null && k > 0) dest = opts.find(j => !tab[j].length);
      if (dest == null) { el.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], 200); return; }
      save(); tab[i].splice(k); tab[dest].push(...cards); check(dest); flip(); moves++; render();
    });
    render();
    const ro = new ResizeObserver(() => render()); ro.observe(t);
    return () => ro.disconnect();
  }
});
