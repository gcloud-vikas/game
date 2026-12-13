App.register({
  id: 'klondike', name: 'Solitaire', icon: '🃏', cat: 'Cards', modes: ['solo'],
  start(ctx) {
    const d = Cards.deck(), tab = [];
    for (let i = 0; i < 7; i++) { tab.push(d.splice(0, i + 1)); tab[i][i].up = true; }
    const stock = d, waste = [], found = [[], [], [], []];
    let moves = 0, hist = [], won = false;
    const { w, cw, ch, gap } = Cards.size(ctx.stage, 7);
    const t = Cards.table(ctx.stage, cw, ch, w);
    const X = i => gap + i * (cw + gap);
    ctx.button('💡', hint); ctx.button('↶', undo);
    const snap = () => JSON.stringify({ tab, stock, waste, found, moves });
    function save() { hist.push(snap()); if (hist.length > 60) hist.shift(); }
    function undo() { if (!hist.length) return; const s = JSON.parse(hist.pop());
      tab.splice(0, 7, ...s.tab); stock.splice(0, stock.length, ...s.stock); waste.splice(0, waste.length, ...s.waste); found.splice(0, 4, ...s.found); moves = s.moves; render(); }
    function render() {
      t.innerHTML = '';
      const top = 8;
      t.append(Cards.slot(X(0), top, { p: 'stock' }, '↻'));
      if (stock.length) t.append(Cards.el({ up: false }, X(0), top, { p: 'stock' }));
      waste.slice(-3).forEach((c, k, a) => t.append(Cards.el(c, X(1) + k * cw * 0.22, top, k === a.length - 1 ? { p: 'waste' } : {})));
      found.forEach((f, i) => { t.append(Cards.slot(X(3 + i), top, { p: 'f', i }, Cards.SUIT[i]));
        if (f.length) t.append(Cards.el(f[f.length - 1], X(3 + i), top, { p: 'f', i })); });
      const y0 = top + ch + 12, avail = t.clientHeight - y0 - ch - 8;
      tab.forEach((col, i) => {
        t.append(Cards.slot(X(i), y0, { p: 't', i, k: -1 }));
        const nUp = col.filter(c => c.up).length, nDn = col.length - nUp;
        let dUp = ch * 0.28, dDn = ch * 0.12; const need = nDn * dDn + Math.max(0, nUp - 1) * dUp;
        if (need > avail && need > 0) { const f = avail / need; dUp *= f; dDn *= f; }
        let y = y0; col.forEach((c, k) => { t.append(Cards.el(c, X(i), y, c.up ? { p: 't', i, k } : {})); y += c.up ? dUp : dDn; });
      });
      ctx.status(`Moves: ${moves}   Stock: ${stock.length}   (tap a card, then where it goes)`);
      if (!won && found.every(f => f.length === 13) && (won = true)) ctx.over('You win! 🎉', `Solved in ${moves} moves`);
    }
    const canTab = (c, col) => col.length ? (col[col.length - 1].up && col[col.length - 1].r === c.r + 1 && Cards.red(col[col.length - 1].s) !== Cards.red(c.s)) : c.r === 13;
    const canF = c => { const f = found[c.s]; return f.length ? f[f.length - 1].r === c.r - 1 : c.r === 1; };
    function flip() { tab.forEach(col => { if (col.length && !col[col.length - 1].up) col[col.length - 1].up = true; }); }
    function tryMove(cards, from) { // returns true if moved
      const c = cards[0];
      if (cards.length === 1 && canF(c) && from.p !== 'f') { save(); remove(from, 1); found[c.s].push(c); return true; }
      const order = [...tab.keys()].filter(i => !(from.p === 't' && from.i === i)).sort((a, b) => (tab[a].length ? 0 : 1) - (tab[b].length ? 0 : 1));
      for (const i of order) if (canTab(c, tab[i])) { save(); remove(from, cards.length); tab[i].push(...cards); return true; }
      return false;
    }
    function remove(from, n) { if (from.p === 'waste') waste.pop(); else if (from.p === 'f') found[from.i].pop(); else tab[from.i].splice(-n, n); }
    function hint() {
      const cand = [];
      if (waste.length) cand.push({ cards: [waste[waste.length - 1]], from: { p: 'waste' }, sel: '[data-p="waste"]', free: true });
      tab.forEach((col, i) => { const k = col.findIndex(c => c.up); if (k < 0) return;
        for (let j = k; j < col.length; j++) cand.push({ cards: col.slice(j), from: { p: 't', i }, sel: `[data-p="t"][data-i="${i}"][data-k="${j}"]`, free: j === k, hidden: k > 0 }); });
      let h = cand.find(c => c.cards.length === 1 && canF(c.cards[0]));
      if (!h) h = cand.find(c => c.free && tab.some((col, i) => !(c.from.p === 't' && c.from.i === i) && col.length && canTab(c.cards[0], col)));
      if (!h) h = cand.find(c => c.free && c.cards[0].r === 13 && (c.hidden || c.from.p === 'waste') && tab.some(col => !col.length));
      const el = t.querySelector(h ? h.sel : '[data-p="stock"]:last-of-type');
      if (!h && !stock.length && !waste.length) { U.toast('No moves left — try ↻'); return; }
      if (!h) U.toast('Draw from the stock');
      if (el) { el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 1500); }
    }
    const TOP = 8;
    const ui = Cards.interact(t, {
      render,
      pick(el) {
        if (el.classList.contains('slot')) return null;
        const p = el.dataset.p, i = +el.dataset.i;
        if (p === 'waste' && waste.length) return { cards: [waste[waste.length - 1]], from: { p } };
        if (p === 'f' && found[i].length) return { cards: [found[i][found[i].length - 1]], from: { p, i } };
        if (p === 't' && +el.dataset.k >= 0) { const k = +el.dataset.k; return { cards: tab[i].slice(k), from: { p, i, k } }; }
        return null;
      },
      elsOf(s) {
        if (s.from.p === 'waste') return [t.querySelector('.card[data-p="waste"]')].filter(Boolean);
        if (s.from.p === 'f') return [t.querySelector(`.card[data-p="f"][data-i="${s.from.i}"]`)].filter(Boolean);
        return [...t.querySelectorAll(`.card[data-p="t"][data-i="${s.from.i}"]`)].filter(e => +e.dataset.k >= s.from.k);
      },
      same: (a, b) => a.from.p === b.from.p && a.from.i === b.from.i && a.from.k === b.from.k,
      targetOfEl(el) { const p = el.dataset.p; if (p === 't') return { p, i: +el.dataset.i }; if (p === 'f') return { p }; return null; },
      targetAt(x, y) { const col = Math.max(0, Math.min(6, Math.floor(x / (cw + gap)))); if (y < TOP + ch + 6) return col >= 3 ? { p: 'f' } : null; return { p: 't', i: col }; },
      canTo(s, d) { const c = s.cards[0];
        if (d.p === 'f') return s.cards.length === 1 && s.from.p !== 'f' && canF(c);
        return !(s.from.p === 't' && s.from.i === d.i) && canTab(c, tab[d.i]); },
      moveTo(s, d) { save(); remove(s.from, s.cards.length); if (d.p === 'f') found[s.cards[0].s].push(s.cards[0]); else tab[d.i].push(...s.cards); flip(); moves++; render(); },
      auto(s) { if (tryMove(s.cards, s.from)) { flip(); moves++; render(); return true; } return false; },
      dests(s) { const out = [];
        if (this.canTo(s, { p: 'f' })) { const f = found[s.cards[0].s]; out.push(f.length ? t.querySelector(`.card[data-p="f"][data-i="${s.cards[0].s}"]`) : t.querySelector(`.slot[data-p="f"][data-i="${s.cards[0].s}"]`)); }
        tab.forEach((col, i) => { if (this.canTo(s, { p: 't', i })) out.push(col.length ? t.querySelector(`.card[data-p="t"][data-i="${i}"][data-k="${col.length - 1}"]`) : t.querySelector(`.slot[data-p="t"][data-i="${i}"]`)); });
        return out.filter(Boolean); },
      other(el) { if (el.dataset.p !== 'stock') return false; save(); if (stock.length) { const c = stock.pop(); c.up = true; waste.push(c); } else { while (waste.length) { const c = waste.pop(); c.up = false; stock.push(c); } } moves++; render(); return true; },
    });
    render();
    const ro = new ResizeObserver(() => render()); ro.observe(t);
    return () => ro.disconnect();
  }
});
