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
    ctx.button('💡', hint); ctx.button('↶', undo);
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
    function hint() {
      let best = null, bs = -1;
      tab.forEach((col, i) => {
        let k = col.length - 1; if (k < 0) return; while (k > 0 && col[k - 1].up && col[k - 1].s === col[k].s && col[k - 1].r === col[k].r + 1) k--;
        for (let j = k; j < col.length; j++) { const c = col[j];
          tab.forEach((d, x) => { if (x === i || !d.length) return; const tp = d[d.length - 1]; if (tp.r !== c.r + 1) return;
            let s = (tp.s === c.s ? 3 : 1) + (j === k && j > 0 && !col[j - 1].up ? 2 : 0) + (j === 0 ? 1 : 0);
            if (j > k && tp.s !== c.s) s = 0; if (j === k && j > 0 && col[j - 1].up && col[j - 1].r === c.r + 1 && tp.s !== c.s) s = 0;
            if (s > bs) { bs = s; best = `[data-p="t"][data-i="${i}"][data-k="${j}"]`; } }); }
      });
      if (!best && tab.some(c => !c.length)) { U.toast('Move a run into the empty column'); return; }
      if (!best) { if (stock.length) { U.toast('Deal new cards'); best = '[data-p="stock"]'; } else { U.toast('No moves left — try ↶ or ↻'); return; } }
      const el = t.querySelector(best); if (el) { el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 1500); }
    }
    function deal() {
      if (!stock.length) return;
      if (tab.some(c => !c.length)) { U.toast('Fill every empty column before dealing'); return; }
      save(); tab.forEach(col => { const c = stock.pop(); c.up = true; col.push(c); }); tab.forEach((_, i) => check(i)); moves++; render();
    }
    Cards.interact(t, {
      render,
      pick(el) { if (el.dataset.p !== 't' || el.classList.contains('slot')) return null; const i = +el.dataset.i, k = +el.dataset.k; const cards = tab[i].slice(k); return runOK(cards) ? { cards, from: { i, k } } : null; },
      elsOf: s => [...t.querySelectorAll(`.card[data-p="t"][data-i="${s.from.i}"]`)].filter(e => +e.dataset.k >= s.from.k),
      same: (a, b) => a.from.i === b.from.i && a.from.k === b.from.k,
      targetOfEl: el => el.dataset.p === 't' ? { i: +el.dataset.i } : null,
      targetAt: (x, y) => ({ i: Math.max(0, Math.min(9, Math.floor(x / (cw + gap)))) }),
      canTo(s, d) { if (d.i === s.from.i) return false; const col = tab[d.i]; return col.length ? col[col.length - 1].r === s.cards[0].r + 1 : true; },
      moveTo(s, d) { save(); tab[s.from.i].splice(s.from.k); tab[d.i].push(...s.cards); check(d.i); flip(); moves++; render(); },
      auto(s) {
        const c = s.cards[0], opts = [...tab.keys()].filter(j => j !== s.from.i);
        let d = opts.find(j => tab[j].length && tab[j][tab[j].length - 1].r === c.r + 1 && tab[j][tab[j].length - 1].s === c.s);
        if (d == null) d = opts.find(j => tab[j].length && tab[j][tab[j].length - 1].r === c.r + 1);
        if (d == null && s.from.k > 0) d = opts.find(j => !tab[j].length);
        if (d == null) return false; this.moveTo(s, { i: d }); return true;
      },
      dests(s) { return [...tab.keys()].filter(i => this.canTo(s, { i })).map(i => tab[i].length ? t.querySelector(`.card[data-p="t"][data-i="${i}"][data-k="${tab[i].length - 1}"]`) : t.querySelector(`.slot[data-p="t"][data-i="${i}"]`)).filter(Boolean); },
      other(el) { if (el.dataset.p !== 'stock') return false; deal(); return true; },
    });
    render();
    const ro = new ResizeObserver(() => render()); ro.observe(t);
    return () => ro.disconnect();
  }
});
