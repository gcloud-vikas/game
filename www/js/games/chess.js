App.register({
  id: 'chess', name: 'Chess', icon: '♟️', cat: 'Board', modes: ['bot', 'pass'],
  start(ctx) {
    const W = p => p && p === p.toUpperCase();
    const init = () => {
      const r = 'rnbqkbnr'.split(''), b = Array(64).fill('');
      for (let i = 0; i < 8; i++) { b[i] = r[i]; b[8 + i] = 'p'; b[48 + i] = 'P'; b[56 + i] = r[i].toUpperCase(); }
      return { b, w: true, c: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1 };
    };
    const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    const DI = [[-1,-1],[-1,1],[1,-1],[1,1]], OR = [[-1,0],[1,0],[0,-1],[0,1]];
    const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
    function attacked(b, sq, byW) {
      const r = sq >> 3, c = sq & 7, own = p => p && W(p) === byW;
      const pr = byW ? r + 1 : r - 1;
      for (const dc of [-1, 1]) if (on(pr, c + dc)) { const p = b[pr * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'p') return true; }
      for (const [dr, dc] of KN) if (on(r + dr, c + dc)) { const p = b[(r + dr) * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'n') return true; }
      for (const [dr, dc] of KG) if (on(r + dr, c + dc)) { const p = b[(r + dr) * 8 + c + dc]; if (own(p) && p.toLowerCase() === 'k') return true; }
      for (const [dirs, ty] of [[DI, 'bq'], [OR, 'rq']]) for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (own(p) && ty.includes(p.toLowerCase())) return true; break; } rr += dr; cc += dc; }
      }
      return false;
    }
    const kingSq = (b, w) => b.indexOf(w ? 'K' : 'k');
    const inCheck = (s, w) => { const k = kingSq(s.b, w); return k < 0 || attacked(s.b, k, !w); };
    function gen(s) {
      const b = s.b, w = s.w, mv = [];
      const add = (f, t, x = {}) => mv.push(Object.assign({ f, t, cap: b[t] }, x));
      for (let f = 0; f < 64; f++) {
        const p = b[f]; if (!p || W(p) !== w) continue;
        const r = f >> 3, c = f & 7, t = p.toLowerCase();
        const enemy = q => q && W(q) !== w;
        if (t === 'p') {
          const d = w ? -1 : 1, start = w ? 6 : 1, last = w ? 0 : 7;
          const push = (to, x = {}) => (to >> 3) === last ? add(f, to, Object.assign(x, { pr: w ? 'Q' : 'q' })) : add(f, to, x);
          if (on(r + d, c) && !b[(r + d) * 8 + c]) {
            push((r + d) * 8 + c);
            if (r === start && !b[(r + 2 * d) * 8 + c]) add(f, (r + 2 * d) * 8 + c, { dbl: 1 });
          }
          for (const dc of [-1, 1]) if (on(r + d, c + dc)) {
            const to = (r + d) * 8 + c + dc;
            if (enemy(b[to])) push(to);
            else if (to === s.ep) add(f, to, { epc: 1, cap: w ? 'p' : 'P' });
          }
        } else if (t === 'n' || t === 'k') {
          for (const [dr, dc] of (t === 'n' ? KN : KG)) if (on(r + dr, c + dc)) { const to = (r + dr) * 8 + c + dc; if (!b[to] || enemy(b[to])) add(f, to); }
          if (t === 'k') {
            const row = w ? 56 : 0, K = w ? 'K' : 'k', Q = w ? 'Q' : 'q';
            if (f === row + 4 && !attacked(b, f, !w)) {
              if (s.c[K] && !b[row + 5] && !b[row + 6] && b[row + 7] === (w ? 'R' : 'r') && !attacked(b, row + 5, !w) && !attacked(b, row + 6, !w)) add(f, row + 6, { cs: 1 });
              if (s.c[Q] && !b[row + 3] && !b[row + 2] && !b[row + 1] && b[row] === (w ? 'R' : 'r') && !attacked(b, row + 3, !w) && !attacked(b, row + 2, !w)) add(f, row + 2, { cs: 1 });
            }
          }
        } else {
          const dirs = t === 'b' ? DI : t === 'r' ? OR : DI.concat(OR);
          for (const [dr, dc] of dirs) { let rr = r + dr, cc = c + dc;
            while (on(rr, cc)) { const to = rr * 8 + cc; if (b[to]) { if (enemy(b[to])) add(f, to); break; } add(f, to); rr += dr; cc += dc; } }
        }
      }
      return mv;
    }
    function apply(s, m) {
      const b = s.b.slice(), c = Object.assign({}, s.c), p = b[m.f];
      b[m.t] = m.pr || p; b[m.f] = '';
      if (m.epc) b[m.t + (s.w ? 8 : -8)] = '';
      if (m.cs) { const row = m.t & 56; if ((m.t & 7) === 6) { b[row + 5] = b[row + 7]; b[row + 7] = ''; } else { b[row + 3] = b[row]; b[row] = ''; } }
      if (p === 'K') c.K = c.Q = 0; if (p === 'k') c.k = c.q = 0;
      for (const [sq, k] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.f === sq || m.t === sq) c[k] = 0;
      return { b, w: !s.w, c, ep: m.dbl ? (m.f + m.t) / 2 : -1 };
    }
    const legal = s => gen(s).filter(m => !inCheck(apply(s, m), s.w));
    const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    function evalB(b) { // from white's view
      let v = 0;
      for (let i = 0; i < 64; i++) { const p = b[i]; if (!p) continue; const t = p.toLowerCase(), r = i >> 3, c = i & 7;
        let x = VAL[t]; const cen = 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - c));
        if (t === 'n' || t === 'b') x += cen * 8; if (t === 'p') x += (W(p) ? 6 - r : r - 1) * 6 + cen * 3; if (t === 'q') x += cen * 2;
        v += W(p) ? x : -x; }
      return v;
    }
    function search(s, d, a, be) {
      if (d === 0) return (s.w ? 1 : -1) * evalB(s.b);
      const ms = gen(s).sort((x, y) => (VAL[(y.cap || ' ').toLowerCase()] || 0) - (VAL[(x.cap || ' ').toLowerCase()] || 0));
      for (const m of ms) {
        if (m.cap && m.cap.toLowerCase() === 'k') return 50000;
        const v = -search(apply(s, m), d - 1, -be, -a);
        if (v > a) a = v; if (a >= be) break;
      }
      return a;
    }
    function bestMove(s) {
      const ms = U.shuffle(legal(s)); let best = ms[0], bv = -1e9;
      for (const m of ms) { const v = -search(apply(s, m), 2, -1e9, -bv); if (v > bv) { bv = v; best = m; } }
      return best;
    }
    // UI
    let S = init(), sel = -1, moves = [], last = null, busy = false, over = false;
    const sz = Math.min(U.fit(ctx.stage), 520), cs = sz / 8;
    const board = U.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(8,${cs}px)`, gridTemplateRows: `repeat(8,${cs}px)`, width: sz + 'px', height: sz + 'px', borderRadius: '8px', overflow: 'hidden' } });
    const cells = [];
    for (let i = 0; i < 64; i++) { const d = U.el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: cs * 0.78 + 'px', position: 'relative', lineHeight: 1, overflow: 'hidden' }, onclick: () => tap(i) }); cells.push(d); board.append(d); }
    ctx.stage.append(board);
    const GL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
    function draw() {
      const chk = inCheck(S, S.w) ? kingSq(S.b, S.w) : -1;
      for (let i = 0; i < 64; i++) {
        const d = cells[i], p = S.b[i], light = ((i >> 3) + (i & 7)) % 2 === 0;
        let bg = light ? '#ecd9b9' : '#ae8a68';
        if (last && (i === last.f || i === last.t)) bg = light ? '#f5f08a' : '#d7c25a';
        if (i === sel) bg = '#7fc97f'; if (i === chk) bg = '#ff6b6b';
        d.style.background = bg;
        d.innerHTML = p ? `<span style="pointer-events:none;line-height:1;color:${W(p) ? '#fff' : '#111'};text-shadow:0 0 2px ${W(p) ? '#000' : '#fff8'},0 0 1px #000">${GL[p.toLowerCase()]}︎</span>` : '';
        if (moves.some(m => m.t === i)) d.append(U.el('div', { style: { position: 'absolute', width: '30%', height: '30%', borderRadius: '50%', background: '#0006', pointerEvents: 'none' } }));
      }
      const side = S.w ? 'White' : 'Black';
      ctx.status(ctx.mode === 'bot' ? (S.w ? 'Your move (White)' : 'Bot thinking…') : side + ' to move' + (chk >= 0 ? ' — check!' : ''));
    }
    function doMove(m) {
      S = apply(S, m); last = m; sel = -1; moves = []; draw();
      const lm = legal(S);
      if (!lm.length) { over = true; const chk = inCheck(S, S.w);
        ctx.over(chk ? (ctx.mode === 'bot' ? (S.w ? 'Bot wins — checkmate' : 'Checkmate — you win!') : 'Checkmate! ' + (S.w ? 'Black' : 'White') + ' wins') : 'Stalemate — draw');
        return; }
      if (!S.b.some(p => p && !'Kk'.includes(p))) { over = true; ctx.over('Draw', 'Only kings left'); return; }
      if (ctx.mode === 'bot' && !S.w) { busy = true; setTimeout(() => { if (!ctx.alive) return; const bm = bestMove(S); busy = false; doMove(bm); }, 60); }
    }
    function tap(i) {
      if (over || busy || (ctx.mode === 'bot' && !S.w)) return;
      const m = moves.find(m => m.t === i);
      if (m) return doMove(m);
      if (S.b[i] && W(S.b[i]) === S.w) { sel = i; moves = legal(S).filter(m => m.f === i); } else { sel = -1; moves = []; }
      draw();
    }
    ctx.button('💡', () => { if (over || busy || (ctx.mode === 'bot' && !S.w)) return; const m = bestMove(S); sel = m.f; moves = legal(S).filter(x => x.f === m.f); draw();
      cells[m.t].style.background = '#ffd43b'; });
    draw();
  }
});
