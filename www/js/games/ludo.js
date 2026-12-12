App.register({
  id: 'ludo', name: 'Ludo', icon: '🎲', cat: 'Board', modes: ['bots3', 'pass', 'pass4'],
  start(ctx) {
    const T = [];
    const seg = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) T.push([r + dr * i, c + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); T.push([0, 7]); seg(0, 8, 1, 0, 6); seg(6, 9, 0, 1, 6); T.push([7, 14]);
    seg(8, 14, 0, -1, 6); seg(9, 8, 1, 0, 6); T.push([14, 7]); seg(14, 6, -1, 0, 6); seg(8, 5, 0, -1, 6); T.push([7, 0]); T.push([6, 0]);
    const COL = ['#e5484d', '#30a46c', '#f5c400', '#3e8ef7'], NAME = ['Red', 'Green', 'Yellow', 'Blue'];
    const START = [0, 13, 26, 39], SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
    const CORNER = [[0, 0], [0, 9], [9, 9], [9, 0]];
    const HOMECOL = [k => [7, 1 + k], k => [1 + k, 7], k => [7, 13 - k], k => [13 - k, 7]];
    const CENTER = [[7, 6.3], [6.3, 7], [7, 7.7], [7.7, 7]];
    const active = ctx.mode === 'pass' ? [0, 2] : [0, 1, 2, 3];
    const human = p => ctx.mode !== 'bots3' || p === 0;
    const tok = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]);
    let cur = 0, dice = 0, rolled = false, sixes = 0, over = false, busy = false;
    const finished = [];

    const sz = Math.min(U.fit(ctx.stage, 1.18), 560), u = sz / 15;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2 * u, 2 * u); g.lineWidth = 0.04;
    const diceBtn = U.el('button', { class: 'btn', style: { marginTop: '10px', fontSize: '28px', minWidth: '120px' }, onclick: () => roll(true) });
    ctx.stage.append(cv, diceBtn);

    const cellOf = (p, i) => {
      const v = tok[p][i];
      if (v < 0) { const [r, c] = CORNER[p]; return [r + 1.5 + (i >> 1) * 3 - 0.5, c + 1.5 + (i & 1) * 3 - 0.5]; }
      if (v <= 50) return T[(START[p] + v) % 52];
      if (v <= 55) return HOMECOL[p](v - 51);
      return CENTER[p];
    };
    function draw() {
      g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 15, 15);
      for (let p = 0; p < 4; p++) { const [r, c] = CORNER[p]; g.fillStyle = COL[p]; g.fillRect(c, r, 6, 6); g.fillStyle = '#fff'; g.fillRect(c + 1, r + 1, 4, 4); }
      T.forEach(([r, c], i) => {
        g.fillStyle = '#fff'; for (let p = 0; p < 4; p++) if (i === START[p]) g.fillStyle = COL[p];
        g.fillRect(c, r, 1, 1); g.strokeStyle = '#999'; g.strokeRect(c, r, 1, 1);
        if (SAFE.includes(i) && !START.includes(i)) { g.fillStyle = '#bbb'; g.font = '0.7px sans-serif'; g.textAlign = 'center'; g.fillText('★', c + 0.5, r + 0.75); }
      });
      for (let p = 0; p < 4; p++) for (let k = 0; k < 5; k++) { const [r, c] = HOMECOL[p](k); g.fillStyle = COL[p]; g.fillRect(c, r, 1, 1); g.strokeStyle = '#999'; g.strokeRect(c, r, 1, 1); }
      const tri = (p, pts) => { g.fillStyle = COL[p]; g.beginPath(); g.moveTo(7.5, 7.5); pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
      tri(0, [[6, 6], [6, 9]]); tri(1, [[6, 6], [9, 6]]); tri(2, [[9, 6], [9, 9]]); tri(3, [[6, 9], [9, 9]]);
      // tokens
      const occ = {};
      for (const p of active) for (let i = 0; i < 4; i++) { const k = cellOf(p, i).join(); (occ[k] = occ[k] || []).push([p, i]); }
      for (const k in occ) occ[k].forEach(([p, i], j, arr) => {
        const [r, c] = cellOf(p, i), n = arr.length, off = n > 1 ? (j - (n - 1) / 2) * 0.22 : 0;
        const x = c + 0.5 + off, y = r + 0.5;
        const mv = !over && rolled && p === cur && human(p) && canMove(p, i);
        g.beginPath(); g.arc(x, y, mv ? 0.42 : 0.36, 0, 7); g.fillStyle = COL[p]; g.fill();
        g.lineWidth = mv ? 0.1 : 0.06; g.strokeStyle = mv ? '#000' : '#fff'; g.stroke(); g.lineWidth = 0.04;
      });
      diceBtn.textContent = dice ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][dice - 1] + ' ' : '🎲 Roll';
      diceBtn.style.background = COL[cur]; diceBtn.style.color = cur === 2 ? '#000' : '#fff';
      diceBtn.disabled = rolled || !human(cur) || over;
      ctx.status(over ? '' : `${NAME[cur]}${human(cur) ? (ctx.mode === 'bots3' ? ' (you)' : '') : ' (bot)'}: ${rolled ? 'tap a token' : 'roll the dice'}`);
    }
    const canMove = (p, i) => { const v = tok[p][i]; if (v < 0) return dice === 6; if (v >= 56) return false; return v + dice <= 56; };
    function roll(byHuman) {
      if (over || rolled || busy || (byHuman && !human(cur))) return;
      dice = 1 + U.rand(6); rolled = true;
      if (dice === 6 && ++sixes === 3) { U.toast('Three sixes — turn lost'); sixes = 0; draw(); return setTimeout(next, 700); }
      const opts = [0, 1, 2, 3].filter(i => canMove(cur, i));
      draw();
      if (!opts.length) { setTimeout(() => { if (ctx.alive) next(); }, 800); return; }
      if (!human(cur)) setTimeout(() => { if (ctx.alive) move(botPick(opts)); }, 600);
      else if (opts.length === 1 || opts.every(i => tok[cur][i] === tok[cur][opts[0]])) setTimeout(() => { if (ctx.alive && rolled) move(opts[0]); }, 400);
    }
    function absPos(p, v) { return v >= 0 && v <= 50 ? (START[p] + v) % 52 : -1; }
    function botPick(opts) {
      let best = opts[0], bs = -1e9;
      for (const i of opts) {
        const v = tok[cur][i], nv = v < 0 ? 0 : v + dice, a = absPos(cur, nv); let s = nv;
        if (v < 0) s += 40; if (nv === 56) s += 60; if (nv > 50 && v <= 50) s += 30;
        if (a >= 0 && !SAFE.includes(a)) for (const q of active) if (q !== cur) for (const x of tok[q]) if (absPos(q, x) === a) s += 80;
        if (a >= 0 && SAFE.includes(a)) s += 15;
        if (v >= 0 && v <= 50 && !SAFE.includes(absPos(cur, v))) s += 10;
        s += Math.random() * 5; if (s > bs) { bs = s; best = i; }
      }
      return best;
    }
    function move(i) {
      if (!rolled || !canMove(cur, i)) return;
      const v = tok[cur][i]; tok[cur][i] = v < 0 ? 0 : v + dice;
      let extra = dice === 6, nv = tok[cur][i];
      const a = absPos(cur, nv);
      if (a >= 0 && !SAFE.includes(a)) for (const q of active) if (q !== cur) tok[q].forEach((x, j) => { if (absPos(q, x) === a) { tok[q][j] = -1; extra = true; U.toast(`${NAME[cur]} captured ${NAME[q]}!`); } });
      if (nv === 56) extra = true;
      rolled = false;
      if (tok[cur].every(x => x === 56) && !finished.includes(cur)) {
        finished.push(cur); U.toast(`${NAME[cur]} finished #${finished.length}!`);
        if (finished.length >= active.length - 1) { over = true; draw(); ctx.over(`${NAME[finished[0]]} wins!`, finished.map((p, k) => `${k + 1}. ${NAME[p]}`).join('  ')); return; }
        extra = false;
      }
      draw();
      if (extra) { dice = 0; if (!human(cur)) setTimeout(() => { if (ctx.alive) roll(false); }, 600); draw(); }
      else setTimeout(() => { if (ctx.alive) next(); }, 300);
    }
    function next() {
      rolled = false; dice = 0; sixes = 0;
      let k = active.indexOf(cur);
      do { k = (k + 1) % active.length; } while (finished.includes(active[k]));
      cur = active[k]; draw();
      if (!human(cur)) setTimeout(() => { if (ctx.alive) roll(false); }, 600);
    }
    cv.addEventListener('pointerdown', e => {
      if (!rolled || !human(cur) || over) return;
      const { x, y } = U.pos(e, cv), c = x / u, r = y / u;
      let best = -1, bd = 0.8;
      for (let i = 0; i < 4; i++) if (canMove(cur, i)) { const [tr, tc] = cellOf(cur, i), d = Math.hypot(tr + 0.5 - r, tc + 0.5 - c); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) move(best);
    });
    draw();
  }
});
