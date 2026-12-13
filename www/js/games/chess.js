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
    // UI — drawn on a canvas so phone fonts can't change square sizes
    let S = init(), sel = -1, moves = [], last = null, busy = false, over = false, hintSq = -1;
    const sz = Math.floor(Math.min(U.fit(ctx.stage), 520) / 8) * 8, cs = sz / 8;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px', borderRadius: '8px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    cv.addEventListener('pointerdown', e => { const { x, y } = U.pos(e, cv); const c = Math.floor(x / cs), r = Math.floor(y / cs); if (c >= 0 && c < 8 && r >= 0 && r < 8) tap(r * 8 + c); });
    const PATH = {
      p: [[.32, .8], [.42, .54], [.58, .54], [.68, .8]],
      r: [[.32, .8], [.34, .42], [.27, .42], [.27, .22], [.36, .22], [.36, .3], [.45, .3], [.45, .22], [.55, .22], [.55, .3], [.64, .3], [.64, .22], [.73, .22], [.73, .42], [.66, .42], [.68, .8]],
      n: [[.3, .8], [.72, .8], [.7, .56], [.64, .42], [.67, .3], [.6, .2], [.5, .14], [.46, .2], [.35, .27], [.22, .44], [.28, .52], [.4, .46], [.36, .58], [.3, .68]],
      b: [[.36, .8], [.44, .6], [.56, .6], [.64, .8]],
      q: [[.34, .8], [.4, .58], [.28, .58], [.22, .26], [.37, .44], [.41, .18], [.5, .4], [.59, .18], [.63, .44], [.78, .26], [.72, .58], [.6, .58], [.66, .8]],
      k: [[.34, .8], [.4, .58], [.3, .58], [.27, .32], [.73, .32], [.7, .58], [.6, .58], [.66, .8]],
    };
    function piece(p, x, y) {
      const t = p.toLowerCase(), wh = W(p), fill = wh ? '#fbfbfb' : '#262626', line = wh ? '#1b1b1b' : '#e9e9e9';
      g.save(); g.translate(x, y); g.scale(cs, cs); g.lineWidth = 0.035; g.lineJoin = 'round'; g.fillStyle = fill; g.strokeStyle = wh ? '#1b1b1b' : '#000';
      const poly = pts => { g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); g.stroke(); };
      const circ = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.stroke(); };
      g.beginPath(); g.roundRect(.2, .79, .6, .1, .03); g.fill(); g.stroke();
      poly(PATH[t]);
      if (t === 'p') { g.beginPath(); g.ellipse(.5, .54, .15, .04, 0, 0, 7); g.fill(); g.stroke(); circ(.5, .38, .13); }
      if (t === 'b') { g.beginPath(); g.ellipse(.5, .42, .14, .2, 0, 0, 7); g.fill(); g.stroke(); circ(.5, .18, .05); g.strokeStyle = line; g.beginPath(); g.moveTo(.47, .36); g.lineTo(.57, .46); g.stroke(); }
      if (t === 'q') { [[.22, .26], [.41, .18], [.59, .18], [.78, .26]].forEach(([a, b]) => circ(a, b, .045)); circ(.5, .36, .045); }
      if (t === 'k') { g.fillRect(.465, .08, .07, .24); g.strokeRect(.465, .08, .07, .24); g.fillRect(.39, .14, .22, .065); g.strokeRect(.39, .14, .22, .065); }
      if (t === 'n') { g.fillStyle = line; g.beginPath(); g.arc(.5, .27, .03, 0, 7); g.fill(); }
      if (t !== 'n' && t !== 'p') { g.strokeStyle = line; g.lineWidth = .025; g.beginPath(); g.moveTo(.36, .7); g.lineTo(.64, .7); g.stroke(); }
      g.restore();
    }
    function draw() {
      const chk = inCheck(S, S.w) ? kingSq(S.b, S.w) : -1;
      for (let i = 0; i < 64; i++) {
        const r = i >> 3, c = i & 7, light = (r + c) % 2 === 0;
        let bg = light ? '#ecd9b9' : '#ae8a68';
        if (last && (i === last.f || i === last.t)) bg = light ? '#f5f08a' : '#d7c25a';
        if (i === sel) bg = '#7fc97f'; if (i === hintSq) bg = '#ffd43b'; if (i === chk) bg = '#ff6b6b';
        g.fillStyle = bg; g.fillRect(c * cs, r * cs, cs, cs);
        if (c === 0) { g.fillStyle = light ? '#ae8a68' : '#ecd9b9'; g.font = `bold ${cs * .2}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(8 - r, c * cs + 2, r * cs + 2); }
        if (r === 7) { g.fillStyle = light ? '#ae8a68' : '#ecd9b9'; g.font = `bold ${cs * .2}px sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText('abcdefgh'[c], c * cs + cs - 2, r * cs + cs - 1); }
        if (S.b[i]) piece(S.b[i], c * cs, r * cs);
        if (moves.some(m => m.t === i)) { g.fillStyle = '#0005'; g.beginPath();
          if (S.b[i]) { g.lineWidth = cs * .08; g.strokeStyle = '#0005'; g.arc(c * cs + cs / 2, r * cs + cs / 2, cs * .44, 0, 7); g.stroke(); }
          else { g.arc(c * cs + cs / 2, r * cs + cs / 2, cs * .15, 0, 7); g.fill(); } }
      }
      const side = S.w ? 'White' : 'Black';
      ctx.status(ctx.mode === 'bot' ? (S.w ? 'Your move (White)' + (chk >= 0 ? ' — check!' : '') : 'Bot thinking…') : side + ' to move' + (chk >= 0 ? ' — check!' : ''));
    }
    function doMove(m) {
      S = apply(S, m); last = m; sel = -1; moves = []; hintSq = -1; draw();
      const lm = legal(S);
      if (!lm.length) { over = true; const chk = inCheck(S, S.w);
        ctx.over(chk ? (ctx.mode === 'bot' ? (S.w ? 'Bot wins — checkmate' : 'Checkmate — you win!') : 'Checkmate! ' + (S.w ? 'Black' : 'White') + ' wins') : 'Stalemate — draw');
        return; }
      if (!S.b.some(p => p && !'Kk'.includes(p))) { over = true; ctx.over('Draw', 'Only kings left'); return; }
      if (ctx.mode === 'bot' && !S.w) { busy = true; setTimeout(() => { if (!ctx.alive) return; const bm = bestMove(S); busy = false; doMove(bm); }, 60); }
    }
    function tap(i) {
      if (over || busy || (ctx.mode === 'bot' && !S.w)) return; hintSq = -1;
      const m = moves.find(m => m.t === i);
      if (m) return doMove(m);
      if (S.b[i] && W(S.b[i]) === S.w) { sel = i; moves = legal(S).filter(m => m.f === i); } else { sel = -1; moves = []; }
      draw();
    }
    ctx.button('💡', () => { if (over || busy || (ctx.mode === 'bot' && !S.w)) return; const m = bestMove(S); sel = m.f; moves = legal(S).filter(x => x.f === m.f); hintSq = m.t; draw(); });
    draw();
  }
});
