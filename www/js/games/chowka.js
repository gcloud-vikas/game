App.register({
  id: 'chowka', name: 'Chowka Bhara', icon: '🐚', cat: 'Board', modes: ['bots3', 'pass', 'pass4'],
  start(ctx) {
    const base = [[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[0,4],[0,3],[0,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],
      [3,1],[2,1],[1,1],[1,2],[1,3],[2,3],[3,3],[3,2],[2,2]];
    const rot = ([r, c]) => [4 - c, r];
    const PATH = [base]; for (let k = 1; k < 4; k++) PATH.push(PATH[k - 1].map(rot));
    const END = 24, SAFE = ['4,2', '2,4', '0,2', '2,0', '2,2'];
    const COL = ['#e5484d', '#30a46c', '#f5c400', '#3e8ef7'], NAME = ['Red', 'Green', 'Yellow', 'Blue'];
    const active = ctx.mode === 'pass' ? [0, 2] : [0, 1, 2, 3];
    const human = p => ctx.mode !== 'bots3' || p === 0;
    const tok = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), killed = [false, false, false, false], finished = [];
    let cur = 0, val = 0, rolled = false, over = false, shells = [];
    const sz = Math.min(U.fit(ctx.stage, 1.25), 480), u = sz / 5;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2);
    const btn = U.el('button', { class: 'btn', style: { marginTop: '10px', fontSize: '20px', minWidth: '160px' }, onclick: () => roll(true) });
    ctx.stage.append(cv, btn);
    const cell = (p, i) => PATH[p][tok[p][i]];
    const canMove = (p, i) => { const v = tok[p][i], n = v + val; if (v >= END || n > END) return false; if (n > 15 && !killed[p]) return false; return true; };
    function draw() {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        g.fillStyle = (r === 0 || r === 4 || c === 0 || c === 4) ? '#f2e6cf' : (r === 2 && c === 2 ? '#d7b88a' : '#e9d6b2');
        g.fillRect(c * u, r * u, u, u); g.strokeStyle = '#6b4c22'; g.lineWidth = 2; g.strokeRect(c * u, r * u, u, u);
        if (SAFE.includes(r + ',' + c)) { g.strokeStyle = '#6b4c22'; g.beginPath(); g.moveTo(c * u + 6, r * u + 6); g.lineTo(c * u + u - 6, r * u + u - 6); g.moveTo(c * u + u - 6, r * u + 6); g.lineTo(c * u + 6, r * u + u - 6); g.stroke(); }
      }
      const occ = {};
      for (const p of active) for (let i = 0; i < 4; i++) { const k = cell(p, i).join(); (occ[k] = occ[k] || []).push([p, i]); }
      for (const k in occ) occ[k].forEach(([p, i], j, arr) => {
        const [r, c] = cell(p, i), n = arr.length, cols = Math.ceil(Math.sqrt(n));
        const ox = n > 1 ? ((j % cols) - (cols - 1) / 2) * u * 0.28 : 0, oy = n > 1 ? (Math.floor(j / cols) - (Math.ceil(n / cols) - 1) / 2) * u * 0.28 : 0;
        const mv = !over && rolled && p === cur && human(p) && canMove(p, i);
        g.beginPath(); g.arc(c * u + u / 2 + ox, r * u + u / 2 + oy, n > 1 ? u * 0.15 : u * 0.28, 0, 7); g.fillStyle = COL[p]; g.fill();
        g.lineWidth = mv ? 4 : 2; g.strokeStyle = mv ? '#000' : '#fff'; g.stroke();
      });
      btn.textContent = rolled ? shells.map(s => s ? '🟡' : '⚫').join('') + '  = ' + val : '🐚 Throw';
      btn.style.background = COL[cur]; btn.style.color = cur === 2 ? '#000' : '#fff';
      btn.disabled = rolled || !human(cur) || over;
      ctx.status(over ? '' : `${NAME[cur]}${human(cur) ? '' : ' (bot)'}${killed[cur] ? ' ⚔' : ''}: ${rolled ? 'tap a pawn' : 'throw the shells'}`);
    }
    function roll(byHuman) {
      if (over || rolled || (byHuman && !human(cur))) return;
      shells = [0, 0, 0, 0].map(() => Math.random() < 0.5 ? 1 : 0); const up = shells.reduce((a, b) => a + b, 0);
      val = up || 8; rolled = true; draw();
      const opts = [0, 1, 2, 3].filter(i => canMove(cur, i));
      if (!opts.length) { setTimeout(() => { if (ctx.alive) { if (val === 4 || val === 8) { rolled = false; draw(); if (!human(cur)) setTimeout(() => ctx.alive && roll(false), 500); } else next(); } }, 900); return; }
      if (!human(cur)) setTimeout(() => { if (ctx.alive) move(bot(opts)); }, 700);
      else if (opts.every(i => tok[cur][i] === tok[cur][opts[0]])) setTimeout(() => { if (ctx.alive && rolled) move(opts[0]); }, 400);
    }
    function victims(p, i) { const [r, c] = PATH[p][tok[p][i] + val]; if (SAFE.includes(r + ',' + c)) return [];
      const out = []; for (const q of active) if (q !== p) tok[q].forEach((v, j) => { const [a, b] = PATH[q][v]; if (a === r && b === c) out.push([q, j]); }); return out; }
    function bot(opts) {
      let best = opts[0], bs = -1e9;
      for (const i of opts) { let s = tok[cur][i] + val; s += victims(cur, i).length * 60; if (tok[cur][i] + val === END) s += 50;
        const [r, c] = PATH[cur][tok[cur][i] + val]; if (SAFE.includes(r + ',' + c)) s += 10; s += Math.random() * 3; if (s > bs) { bs = s; best = i; } }
      return best;
    }
    function move(i) {
      if (!rolled || !canMove(cur, i)) return;
      const vs = victims(cur, i); tok[cur][i] += val;
      let extra = val === 4 || val === 8;
      vs.forEach(([q, j]) => { tok[q][j] = 0; }); if (vs.length) { killed[cur] = true; extra = true; U.toast(`${NAME[cur]} captured!`); }
      if (tok[cur][i] === END) extra = true;
      rolled = false;
      if (tok[cur].every(v => v === END) && !finished.includes(cur)) {
        finished.push(cur); U.toast(`${NAME[cur]} finished!`); extra = false;
        if (finished.length >= active.length - 1) { over = true; draw(); ctx.over(`${NAME[finished[0]]} wins!`); return; }
      }
      draw();
      if (extra) { if (!human(cur)) setTimeout(() => ctx.alive && roll(false), 600); }
      else setTimeout(() => ctx.alive && next(), 300);
    }
    function next() {
      rolled = false; let k = active.indexOf(cur);
      do { k = (k + 1) % active.length; } while (finished.includes(active[k]));
      cur = active[k]; draw();
      if (!human(cur)) setTimeout(() => ctx.alive && roll(false), 600);
    }
    cv.addEventListener('pointerdown', e => {
      if (!rolled || !human(cur) || over) return;
      const { x, y } = U.pos(e, cv), c = Math.floor(x / u), r = Math.floor(y / u);
      const i = [0, 1, 2, 3].find(i => canMove(cur, i) && cell(cur, i)[0] === r && cell(cur, i)[1] === c);
      if (i != null) move(i);
    });
    draw();
  }
});
