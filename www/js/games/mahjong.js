App.register({
  id: 'mahjong', name: 'Mahjong', icon: '🀄', cat: 'Puzzle', modes: ['solo'],
  start(ctx) {
    // Layout: positions [layer,row,col]
    const pos = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) pos.push([0, r, c]);
    for (let r = 1; r < 7; r++) for (let c = 1; c < 5; c++) pos.push([1, r, c]);
    for (let r = 2; r < 6; r++) for (let c = 2; c < 4; c++) pos.push([2, r, c]);
    pos.push([3, 3, 2], [3, 3, 3]);
    const FACES = [];
    const SUITS = [['●', '#c0392b'], ['▮', '#1e8449'], ['萬', '#1f4e9c']];
    SUITS.forEach(([s, col]) => { for (let n = 1; n <= 9; n++) FACES.push({ t: n + s, col }); });
    ['東', '南', '西', '北', '中', '發', '白', '🌸', '🍁', '🎋'].forEach((t, k) => FACES.push({ t, col: k < 4 ? '#333' : ['#c0392b', '#1e8449', '#555', '#d35400', '#a04000', '#117a65'][k - 4] }));
    const key = p => p.join(',');
    let tiles; // map key -> face index
    const has = (set, l, r, c) => set.has(l + ',' + r + ',' + c);
    const freeIn = (set, [l, r, c]) => !has(set, l + 1, r, c) && (!has(set, l, r, c - 1) || !has(set, l, r, c + 1));
    function deal(list) { // reverse-build a solvable assignment for positions in list
      for (let tries = 0; tries < 200; tries++) {
        const set = new Set(list.map(key)), out = {}, faces = [];
        const pairs = list.length / 2; for (let k = 0; k < pairs; k++) faces.push(k % FACES.length);
        U.shuffle(faces); let ok = true;
        for (let k = 0; k < pairs; k++) {
          const free = list.filter(p => set.has(key(p)) && freeIn(set, p));
          if (free.length < 2) { ok = false; break; }
          U.shuffle(free); const a = free[0]; set.delete(key(a));
          const free2 = free.slice(1).filter(p => freeIn(set, p)); if (!free2.length) { ok = false; break; }
          const b = free2[0]; set.delete(key(b));
          out[key(a)] = out[key(b)] = faces[k];
        }
        if (ok) return out;
      }
      return null;
    }
    tiles = deal(pos);
    let sel = null, hint = [];
    const W = Math.min(ctx.stage.clientWidth - 20, 460), tw = W / 6.3, th = Math.min(tw * 1.3, (ctx.stage.clientHeight - 30) / 8.3), off = 4;
    const board = U.el('div', { style: { position: 'relative', width: W + 'px', height: th * 8 + 20 + 'px' } });
    const bar = U.el('div', { class: 'row', style: { marginTop: '8px' } }, [
      U.el('button', { class: 'ib', text: '💡 Hint', onclick: () => { hint = findPair() || []; render(); } }),
      U.el('button', { class: 'ib', text: '🔀 Shuffle', onclick: shuffle }),
    ]);
    ctx.stage.append(board, bar);
    const set = () => new Set(Object.keys(tiles));
    const isFree = k => freeIn(set(), k.split(',').map(Number));
    function findPair() { const s = set(), free = [...s].filter(k => freeIn(s, k.split(',').map(Number)));
      for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) if (tiles[free[i]] === tiles[free[j]]) return [free[i], free[j]]; return null; }
    function shuffle() { const ks = Object.keys(tiles).map(k => k.split(',').map(Number)); const t2 = deal(ks); if (t2) { tiles = t2; sel = null; hint = []; render(); } }
    function render() {
      board.innerHTML = '';
      const ks = Object.keys(tiles).map(k => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      for (const p of ks) {
        const k = key(p), f = FACES[tiles[k]], free = isFree(k), [l, r, c] = p;
        board.append(U.el('div', { style: {
          position: 'absolute', left: c * tw + 10 - l * off + 'px', top: r * th + 10 - l * off + 'px', width: tw - 2 + 'px', height: th - 2 + 'px',
          background: k === sel ? '#ffe28a' : hint.includes(k) ? '#b6f0c2' : free ? '#fffaf0' : '#d9d2c0', color: f.col, borderRadius: '6px',
          border: '1px solid #8a7f66', boxShadow: `${2 + l}px ${2 + l}px 0 #6d634d`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: Math.min(tw, th) * 0.42 + 'px', fontWeight: 700 }, text: f.t, onclick: () => tap(k) }));
      }
      const n = Object.keys(tiles).length;
      ctx.status(`Tiles left: ${n}`);
      if (!n) { ctx.over('Cleared! 🎉'); return; }
      if (!findPair()) { U.toast('No moves — shuffling'); setTimeout(() => ctx.alive && shuffle(), 900); }
    }
    function tap(k) {
      if (!isFree(k)) return;
      if (sel === k) { sel = null; } else if (sel && tiles[sel] === tiles[k]) { delete tiles[sel]; delete tiles[k]; sel = null; hint = []; } else sel = k;
      render();
    }
    render();
  }
});
