App.register({
  id: 'blocks', name: 'Block Master', icon: '🟦', cat: 'Puzzle', modes: ['solo'],
  start(ctx) {
    const N = 8, SH = ['1', '11', '111', '1111', '11111', '1/1', '1/1/1', '1/1/1/1', '1/1/1/1/1', '11/11', '111/111/111', '10/11', '01/11', '11/10', '11/01',
      '100/111', '001/111', '111/100', '111/001', '010/111', '111/010', '110/011', '011/110', '10/11/01', '01/11/10', '111/101', '11/11/11', '1/11', '100/100/111'];
    const COL = ['#e5484d', '#3e8ef7', '#30a46c', '#f5c400', '#cc5de8', '#ff922b', '#22b8cf'];
    const parse = s => s.split('/').map(r => r.split('').map(Number));
    const b = Array(N * N).fill(-1); let tray = [], score = 0, drag = null, over = false;
    const W = Math.min(ctx.stage.clientWidth - 16, (ctx.stage.clientHeight - 16) / 1.45, 440), u = W / N, H = W * 1.45, tu = u * 0.5;
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const newTray = () => { tray = [0, 1, 2].map(() => ({ s: parse(U.pick(SH)), c: U.rand(COL.length) })); };
    const fits = (s, r, c) => s.every((row, y) => row.every((v, x) => !v || (r + y >= 0 && r + y < N && c + x >= 0 && c + x < N && b[(r + y) * N + c + x] < 0)));
    const anyFit = s => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(s, r, c)) return true; return false; };
    const slotX = k => W / 6 + k * W / 3, slotY = W + (H - W) / 2;
    function cellRect(x, y, sz, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x + 1, y + 1, sz - 2, sz - 2, sz * 0.18); g.fill(); g.fillStyle = '#ffffff30'; g.fillRect(x + 3, y + 3, sz - 6, sz * 0.22); }
    function target() { if (!drag) return null; const p = tray[drag.k]; const r = Math.round((drag.y - drag.oy) / u), c = Math.round((drag.x - drag.ox) / u); return fits(p.s, r, c) ? [r, c] : null; }
    function draw() {
      g.fillStyle = '#14161f'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < N * N; i++) { const x = (i % N) * u, y = (i / N | 0) * u; if (b[i] >= 0) cellRect(x, y, u, COL[b[i]]); else { g.fillStyle = '#232738'; g.fillRect(x + 1, y + 1, u - 2, u - 2); } }
      const t = target();
      if (t) { const p = tray[drag.k]; p.s.forEach((row, y) => row.forEach((v, x) => { if (v) { g.fillStyle = COL[p.c] + '66'; g.fillRect((t[1] + x) * u + 1, (t[0] + y) * u + 1, u - 2, u - 2); } })); }
      tray.forEach((p, k) => { if (!p || (drag && drag.k === k)) return; const h = p.s.length, w = p.s[0].length, ok = anyFit(p.s);
        p.s.forEach((row, y) => row.forEach((v, x) => { if (v) cellRect(slotX(k) - w * tu / 2 + x * tu, slotY - h * tu / 2 + y * tu, tu, ok ? COL[p.c] : '#555'); })); });
      if (drag) { const p = tray[drag.k]; p.s.forEach((row, y) => row.forEach((v, x) => { if (v) cellRect(drag.x - drag.ox + x * u, drag.y - drag.oy + y * u, u, COL[p.c]); })); }
      ctx.status(`Score: ${score}`);
    }
    cv.addEventListener('pointerdown', e => {
      if (over) return; const { x, y } = U.pos(e, cv); if (y < W) return;
      const k = Math.max(0, Math.min(2, Math.floor(x / (W / 3)))); const p = tray[k]; if (!p) return;
      cv.setPointerCapture(e.pointerId);
      const w = p.s[0].length, h = p.s.length;
      drag = { k, x, y, ox: w * u / 2, oy: h * u + u * 0.8 }; draw();
    });
    cv.addEventListener('pointermove', e => { if (!drag) return; const { x, y } = U.pos(e, cv); drag.x = x; drag.y = y; draw(); });
    cv.addEventListener('pointerup', () => {
      if (!drag) return; const t = target(), k = drag.k; drag = null;
      if (t) {
        const p = tray[k]; let cells = 0;
        p.s.forEach((row, y) => row.forEach((v, x) => { if (v) { b[(t[0] + y) * N + t[1] + x] = p.c; cells++; } }));
        tray[k] = null; score += cells;
        const rows = [], cols = [];
        for (let i = 0; i < N; i++) { if ([...Array(N).keys()].every(j => b[i * N + j] >= 0)) rows.push(i); if ([...Array(N).keys()].every(j => b[j * N + i] >= 0)) cols.push(i); }
        rows.forEach(r => { for (let j = 0; j < N; j++) b[r * N + j] = -1; }); cols.forEach(c => { for (let j = 0; j < N; j++) b[j * N + c] = -1; });
        const lines = rows.length + cols.length; if (lines) { score += lines * 10 * lines; U.toast(lines > 1 ? `Combo x${lines}!` : 'Line!', 700); }
        if (tray.every(x => !x)) newTray();
        if (!tray.some(p => p && anyFit(p.s))) { over = true; draw(); ctx.over('No more moves', `Score: ${score}`); return; }
      }
      draw();
    });
    newTray(); draw();
  }
});
