App.register({
  id: 'minigolf', name: 'Mini Golf', icon: '⛳', cat: 'Arcade', modes: ['solo'],
  start(ctx) {
    // course units: width 1, height 1.5. walls [x,y,w,h], bumpers [x,y,r], sand/water [x,y,w,h]
    const HOLES = [
      { par: 2, tee: [0.5, 1.35], cup: [0.5, 0.2], walls: [], bump: [] },
      { par: 3, tee: [0.5, 1.35], cup: [0.5, 0.2], walls: [[0.2, 0.72, 0.6, 0.05]], bump: [] },
      { par: 3, tee: [0.2, 1.3], cup: [0.8, 0.2], walls: [[0, 0, 0.6, 0.95]], bump: [] },
      { par: 4, tee: [0.15, 1.35], cup: [0.15, 0.15], walls: [[0, 0.45, 0.72, 0.05], [0.28, 0.95, 0.72, 0.05]], bump: [] },
      { par: 3, tee: [0.5, 1.35], cup: [0.22, 0.17], walls: [], bump: [], sand: [[0.2, 0.62, 0.6, 0.24]], water: [[0, 0.33, 0.42, 0.14]] },
      { par: 3, tee: [0.5, 1.35], cup: [0.5, 0.15], walls: [], bump: [[0.5, 0.78, 0.08], [0.28, 0.52, 0.06], [0.72, 0.52, 0.06], [0.5, 0.35, 0.05]] },
      { par: 3, tee: [0.5, 1.35], cup: [0.5, 0.2], walls: [[0, 0.7, 0.42, 0.06], [0.58, 0.7, 0.42, 0.06]], bump: [[0.5, 0.45, 0.07]] },
      { par: 4, tee: [0.85, 1.35], cup: [0.12, 0.12], walls: [[0.7, 0.3, 0.06, 1.0], [0.25, 0, 0.06, 0.6]], bump: [[0.45, 0.9, 0.05]], water: [[0.3, 1.2, 0.4, 0.12]] },
      { par: 4, tee: [0.5, 1.38], cup: [0.5, 0.12], walls: [[0.15, 1.0, 0.3, 0.05], [0.55, 1.0, 0.3, 0.05], [0.35, 0.62, 0.3, 0.05]], bump: [[0.2, 0.35, 0.06], [0.8, 0.35, 0.06]], sand: [[0.35, 0.2, 0.3, 0.1]] },
    ];
    const W = Math.min(ctx.stage.clientWidth - 8, (ctx.stage.clientHeight - 8) / 1.5, 460), S = W, H = W * 1.5;
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px', borderRadius: '12px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const BR = 0.022, CR = 0.038;
    let h = 0, hole, ball, vel, strokes = 0, total = 0, card = [], aim = null, moving = false, safe, raf, last = 0, sunk = false;
    function load() { hole = HOLES[h]; ball = hole.tee.slice(); safe = ball.slice(); vel = [0, 0]; strokes = 0; sunk = false; draw(); }
    const inR = (p, [x, y, w, hh]) => p[0] > x && p[0] < x + w && p[1] > y && p[1] < y + hh;
    function collideRect([x, y, w, hh]) {
      const cx = Math.max(x, Math.min(ball[0], x + w)), cy = Math.max(y, Math.min(ball[1], y + hh)), dx = ball[0] - cx, dy = ball[1] - cy, d = Math.hypot(dx, dy);
      if (d >= BR || d === 0) return; const nx = dx / d, ny = dy / d; ball[0] = cx + nx * BR; ball[1] = cy + ny * BR; bounce(nx, ny);
    }
    function bounce(nx, ny) { const vn = vel[0] * nx + vel[1] * ny; if (vn < 0) { vel[0] -= 1.75 * vn * nx; vel[1] -= 1.75 * vn * ny; } }
    function step(t) {
      if (!ctx.alive) return;
      const dt = Math.min(0.03, (t - last) / 1000 || 0.016); last = t;
      for (let s = 0; s < 4; s++) {
        const d = dt / 4; ball[0] += vel[0] * d; ball[1] += vel[1] * d;
        if (ball[0] < BR) { ball[0] = BR; bounce(1, 0); } if (ball[0] > 1 - BR) { ball[0] = 1 - BR; bounce(-1, 0); }
        if (ball[1] < BR) { ball[1] = BR; bounce(0, 1); } if (ball[1] > 1.5 - BR) { ball[1] = 1.5 - BR; bounce(0, -1); }
        hole.walls.forEach(collideRect);
        hole.bump.forEach(([x, y, r]) => { const dx = ball[0] - x, dy = ball[1] - y, dd = Math.hypot(dx, dy); if (dd < r + BR) { const nx = dx / dd, ny = dy / dd; ball[0] = x + nx * (r + BR); ball[1] = y + ny * (r + BR); bounce(nx, ny); vel[0] *= 1.05; vel[1] *= 1.05; } });
        const sp = Math.hypot(vel[0], vel[1]), sand = (hole.sand || []).some(r => inR(ball, r));
        const dec = (sand ? 2.4 : 0.55) * d + sp * (sand ? 2.5 : 0.6) * d; const k = sp > dec ? (sp - dec) / sp : 0; vel[0] *= k; vel[1] *= k;
        const dc = Math.hypot(ball[0] - hole.cup[0], ball[1] - hole.cup[1]);
        if (dc < CR && sp < 1.3) { sunk = true; break; }
        if (dc < CR * 1.6 && sp < 1.3) { vel[0] += (hole.cup[0] - ball[0]) * 6 * d; vel[1] += (hole.cup[1] - ball[1]) * 6 * d; }
      }
      if ((hole.water || []).some(r => inR(ball, r))) { U.toast('Splash! +1 stroke', 900); strokes++; ball = safe.slice(); vel = [0, 0]; }
      if (sunk) { moving = false; draw(); finish(); return; }
      if (Math.hypot(vel[0], vel[1]) < 0.01) { vel = [0, 0]; moving = false; draw(); return; }
      draw(); raf = requestAnimationFrame(step);
    }
    async function finish() {
      total += strokes; card.push(strokes); const d = strokes - hole.par;
      const word = strokes === 1 ? 'Hole in one! 🎉' : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : `+${d}`;
      await U.sleep(400); if (!ctx.alive) return;
      if (h === HOLES.length - 1) { const par = HOLES.reduce((a, x) => a + x.par, 0); ctx.over('Course complete', `Strokes ${total} (par ${par}) · ${total - par >= 0 ? '+' : ''}${total - par}`); return; }
      await U.modal(word, `Hole ${h + 1}: ${strokes} strokes (par ${hole.par})`, ['Next hole']); if (!ctx.alive) return;
      h++; load();
    }
    const toW = e => { const { x, y } = U.pos(e, cv); return [x / S, y / S]; };
    cv.addEventListener('pointerdown', e => { if (moving || sunk) return; cv.setPointerCapture(e.pointerId); aim = { s: toW(e), c: toW(e) }; });
    cv.addEventListener('pointermove', e => { if (!aim) return; aim.c = toW(e); draw(); });
    cv.addEventListener('pointerup', () => {
      if (!aim) return; const dx = aim.s[0] - aim.c[0], dy = aim.s[1] - aim.c[1], p = Math.min(1, Math.hypot(dx, dy) / 0.45); aim = null;
      if (p < 0.04) { draw(); return; }
      const l = Math.hypot(dx, dy); safe = ball.slice(); vel = [dx / l * p * 3.2, dy / l * p * 3.2]; strokes++; moving = true; raf = requestAnimationFrame(t => { last = t; step(t); });
    });
    function draw() {
      g.fillStyle = '#2f9e44'; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 15; k++) if (k % 2) { g.fillStyle = '#37b24d'; g.fillRect(0, k * H / 15, W, H / 15); }
      (hole.sand || []).forEach(([x, y, w, hh]) => { g.fillStyle = '#f2d398'; g.beginPath(); g.roundRect(x * S, y * S, w * S, hh * S, 18); g.fill(); });
      (hole.water || []).forEach(([x, y, w, hh]) => { g.fillStyle = '#339af0'; g.beginPath(); g.roundRect(x * S, y * S, w * S, hh * S, 14); g.fill(); });
      g.fillStyle = '#7c4a1e'; hole.walls.forEach(([x, y, w, hh]) => { g.fillRect(x * S, y * S, w * S, hh * S); });
      hole.bump.forEach(([x, y, r]) => { g.fillStyle = '#e8590c'; g.beginPath(); g.arc(x * S, y * S, r * S, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); });
      g.strokeStyle = '#7c4a1e'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
      const [cx, cy] = hole.cup; g.fillStyle = '#111'; g.beginPath(); g.arc(cx * S, cy * S, CR * S, 0, 7); g.fill();
      g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx * S, cy * S); g.lineTo(cx * S, cy * S - 40); g.stroke(); g.fillStyle = '#fa5252'; g.beginPath(); g.moveTo(cx * S, cy * S - 40); g.lineTo(cx * S + 22, cy * S - 33); g.lineTo(cx * S, cy * S - 26); g.fill();
      if (aim) { const dx = aim.s[0] - aim.c[0], dy = aim.s[1] - aim.c[1], p = Math.min(1, Math.hypot(dx, dy) / 0.45), l = Math.hypot(dx, dy) || 1;
        g.strokeStyle = `hsl(${120 - p * 120},90%,55%)`; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(ball[0] * S, ball[1] * S);
        g.lineTo((ball[0] + dx / l * p * 0.5) * S, (ball[1] + dy / l * p * 0.5) * S); g.stroke(); g.setLineDash([]); }
      if (!sunk) { g.fillStyle = '#0003'; g.beginPath(); g.arc(ball[0] * S + 2, ball[1] * S + 3, BR * S, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ball[0] * S, ball[1] * S, BR * S, 0, 7); g.fill(); }
      ctx.status(`Hole ${h + 1}/${HOLES.length}  Par ${hole.par}  Strokes ${strokes}  Total ${total}   (drag back to shoot)`);
    }
    load();
    return () => cancelAnimationFrame(raf);
  }
});
