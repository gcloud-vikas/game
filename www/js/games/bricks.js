App.register({
  id: 'bricks', name: 'Brick Breaker', icon: '🧱', cat: 'Arcade', modes: ['solo'],
  start(ctx) {
    const W = Math.min(ctx.stage.clientWidth - 8, 480), H = Math.min(ctx.stage.clientHeight - 8, W * 1.7);
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px', background: '#0d1020', borderRadius: '10px' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    const COLS = 8, bw = W / COLS, bh = bw * 0.42, R = W * 0.018, HUE = [350, 25, 50, 140, 200, 260];
    let level = 1, lives = 3, score = 0, bricks, balls, drops, pw, px, wideT = 0, raf, last = 0, stuck = true;
    function build() {
      bricks = []; const rows = Math.min(5 + level, 10), pat = level % 4;
      for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
        if (pat === 2 && (r + c) % 2) continue; if (pat === 3 && (c === 0 || c === COLS - 1) && r % 2) continue; if (pat === 0 && r === 2 && c % 3 === 1) continue;
        bricks.push({ x: c * bw + 2, y: 60 + r * bh + 2, w: bw - 4, h: bh - 4, hp: r < level / 2 ? 2 : 1, hue: HUE[r % 6] });
      }
      pw = W * 0.22; px = W / 2; drops = []; resetBall();
    }
    function resetBall() { stuck = true; balls = [{ x: px, y: H - 40 - R, vx: 0, vy: 0 }]; }
    function launch() { if (!stuck) return; stuck = false; const sp = W * (0.55 + level * 0.03); balls[0].vx = sp * 0.35; balls[0].vy = -sp; }
    const move = e => { const { x } = U.pos(e, cv); px = Math.max(pw / 2, Math.min(W - pw / 2, x)); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); move(e); });
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', launch);
    function step(t) {
      if (!ctx.alive) return;
      const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
      const PW = wideT > 0 ? pw * 1.6 : pw; wideT -= dt;
      const py = H - 40;
      if (stuck) { balls[0].x = px; balls[0].y = py - R - 1; }
      for (const b of balls) {
        if (stuck) break;
        const n = Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / (R * 0.8));
        for (let k = 0; k < n; k++) {
          b.x += b.vx * dt / n; b.y += b.vy * dt / n;
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
          if (b.vy > 0 && b.y + R >= py && b.y + R <= py + 14 && Math.abs(b.x - px) < PW / 2 + R) {
            const sp = Math.hypot(b.vx, b.vy), off = (b.x - px) / (PW / 2), a = off * 1.05; b.vx = sp * Math.sin(a); b.vy = -sp * Math.cos(a); b.y = py - R;
          }
          for (const br of bricks) {
            if (br.hp <= 0 || b.x + R < br.x || b.x - R > br.x + br.w || b.y + R < br.y || b.y - R > br.y + br.h) continue;
            const ox = Math.min(b.x + R - br.x, br.x + br.w - (b.x - R)), oy = Math.min(b.y + R - br.y, br.y + br.h - (b.y - R));
            if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy;
            br.hp--; score += 10;
            if (br.hp <= 0 && Math.random() < 0.12) drops.push({ x: br.x + br.w / 2, y: br.y, t: Math.random() < 0.5 ? 'wide' : 'multi' });
            break;
          }
        }
      }
      balls = balls.filter(b => b.y < H + R);
      for (const d of drops) { d.y += 140 * dt; if (d.y > py && d.y < py + 16 && Math.abs(d.x - px) < PW / 2) { d.got = true;
        if (d.t === 'wide') wideT = 12; else { const b0 = balls[0] || { x: px, y: py - 20, vx: 0, vy: -W }; const sp = Math.hypot(b0.vx, b0.vy) || W * 0.6;
          balls.push({ x: b0.x, y: b0.y, vx: sp * 0.6, vy: -sp * 0.8 }, { x: b0.x, y: b0.y, vx: -sp * 0.6, vy: -sp * 0.8 }); } } }
      drops = drops.filter(d => !d.got && d.y < H);
      if (!balls.length) { lives--; if (lives <= 0) { draw(PW); ctx.over('Game over', `Level ${level} · Score ${score}`); return; } wideT = 0; resetBall(); }
      if (bricks.every(b => b.hp <= 0)) { level++; U.toast(`Level ${level}!`); build(); }
      draw(PW); raf = requestAnimationFrame(step);
    }
    function draw(PW) {
      g.clearRect(0, 0, W, H);
      for (const b of bricks) if (b.hp > 0) { g.fillStyle = `hsl(${b.hue},70%,${b.hp > 1 ? 38 : 58}%)`; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 4); g.fill(); if (b.hp > 1) { g.strokeStyle = '#fff8'; g.lineWidth = 2; g.stroke(); } }
      g.fillStyle = '#e9ecef'; g.beginPath(); g.roundRect(px - PW / 2, H - 40, PW, 12, 6); g.fill();
      g.fillStyle = '#fff'; for (const b of balls) { g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fill(); }
      for (const d of drops) { g.fillStyle = d.t === 'wide' ? '#4dabf7' : '#ffd43b'; g.beginPath(); g.arc(d.x, d.y, R * 1.4, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = `bold ${R * 1.6}px sans-serif`; g.textAlign = 'center'; g.fillText(d.t === 'wide' ? '↔' : '×3', d.x, d.y + R * 0.55); }
      if (stuck) { g.fillStyle = '#fff9'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('Drag to move · release to launch', W / 2, H - 70); }
      ctx.status(`Level ${level}   Score ${score}   ${'❤️'.repeat(lives)}`);
    }
    build(); raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }
});
