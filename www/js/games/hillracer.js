// Hill Racer: drive as far as you can over the hills. Gas/brake pedals; tilt in the air with them.
App.register({
  id: 'hillracer', name: 'Hill Racer', icon: '🚙', cat: 'Arcade', modes: ['jeep', 'bike', 'monster'],
  start(ctx) {
    const V = { jeep: { wb: 62, r: 15, head: 40, acc: 520, max: 15, col: '#e8590c' }, bike: { wb: 48, r: 14, head: 46, acc: 620, max: 17, col: '#1c7ed6' },
      monster: { wb: 70, r: 22, head: 44, acc: 460, max: 13, col: '#2f9e44' } }[ctx.mode];
    const W = Math.min(ctx.stage.clientWidth - 4, 520), H = Math.min(ctx.stage.clientHeight - 90, W * 1.5);
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px', borderRadius: '10px' } });
    const g = cv.getContext('2d'); g.scale(2, 2);
    const pedal = (txt, col) => U.el('button', { class: 'btn', text: txt, style: { flex: 1, background: col, fontSize: '22px', padding: '18px 0', touchAction: 'none' } });
    const brake = pedal('◀ Brake', '#c92a2a'), gas = pedal('Gas ▶', '#2b8a3e');
    ctx.stage.append(cv, U.el('div', { style: { display: 'flex', gap: '12px', width: W + 'px', marginTop: '8px' } }, [brake, gas]));
    let G = false, B = false;
    const hold = (el, set) => { el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); set(true); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, () => set(false))); };
    hold(gas, v => G = v); hold(brake, v => B = v);
    const kd = e => { if (e.key === 'ArrowRight') G = true; if (e.key === 'ArrowLeft') B = true; }, ku = e => { if (e.key === 'ArrowRight') G = false; if (e.key === 'ArrowLeft') B = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    // terrain
    const P = [Math.random() * 9, Math.random() * 9, Math.random() * 9];
    const ground = x => { if (x < 300) return 0; const k = x - 300, amp = Math.min(170, 25 + k * 0.012);
      const f = q => 0.55 * Math.sin(q * 0.0045 + P[0]) + 0.3 * Math.sin(q * 0.0107 + P[1]) + 0.15 * Math.sin(q * 0.031 + P[2]);
      return -amp * (f(k) - f(0)) * Math.min(1, k / 250); };
    const slope = x => (ground(x + 1) - ground(x - 1)) / 2;
    const pt = (x, y) => ({ x, y, px: x, py: y });
    const y0 = -V.r - 2, A = pt(100, y0), Bw = pt(100 + V.wb, y0), C = pt(100 + V.wb * 0.4, y0 - V.head);
    const LAB = V.wb, LAC = Math.hypot(V.wb * 0.4, V.head), LBC = Math.hypot(V.wb * 0.6, V.head);
    let fuel = 100, coins = 0, best = 0, spin = 0, still = 0, dead = false, raf, last = 0, camY = 0;
    const items = []; // fuel cans & coins
    for (let x = 700; x < 200000; x += 900 + U.rand(500)) items.push({ x, t: 'fuel' });
    for (let x = 450; x < 200000; x += 160 + U.rand(260)) { if (items.some(i => Math.abs(i.x - x) < 60)) continue; for (let k = 0; k < 4; k++) items.push({ x: x + k * 26, t: 'coin' }); }
    const DT = 1 / 240;
    function con(p, q, L) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = (d - L) / d / 2; p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f; }
    function wheel(w) {
      const s = slope(w.x), len = Math.hypot(1, s), nx = s / len, ny = -1 / len, dist = (ground(w.x) - w.y) / len;
      if (dist >= V.r + 0.5) return false;
      let vx = w.x - w.px, vy = w.y - w.py; const tx = 1 / len, ty = s / len;
      const pen = V.r - dist; w.x += nx * pen; w.y += ny * pen;
      let vn = vx * nx + vy * ny, vt = vx * tx + vy * ty;
      vn = vn < 0 ? 0 : vn * 0.5;
      const a = V.acc * DT * DT;
      if (G && fuel > 0) vt += a; else if (B) vt -= vt > 0.2 ? a * 2 : a * 0.7;
      vt *= 0.9995; const mx = V.max * 60 * DT; vt = Math.max(-mx * 0.5, Math.min(mx, vt));
      vx = tx * vt + nx * vn; vy = ty * vt + ny * vn; w.px = w.x - vx; w.py = w.y - vy;
      return true;
    }
    function step(t) {
      if (!ctx.alive) return;
      const frame = Math.min(0.05, (t - last) / 1000 || 1 / 60); last = t;
      for (let s = 0; s < Math.round(frame / DT); s++) {
        for (const p of [A, Bw, C]) { const vx = p.x - p.px, vy = p.y - p.py; p.px = p.x; p.py = p.y; p.x += vx * 0.9998; p.y += vy * 0.9998 + 900 * DT * DT; }
        for (let k = 0; k < 4; k++) { con(A, Bw, LAB); con(A, C, LAC); con(Bw, C, LBC); }
        const ga = wheel(A), gb = wheel(Bw);
        if (!ga && !gb && (G || B)) { // air control: rotate around centre
          const cx = (A.x + Bw.x + C.x) / 3, cy = (A.y + Bw.y + C.y) / 3, an = (G ? -1 : 1) * 0.0016, cs = Math.cos(an), sn = Math.sin(an);
          for (const p of [A, Bw, C]) { const dx = p.x - cx, dy = p.y - cy; p.x = cx + dx * cs - dy * sn; p.y = cy + dx * sn + dy * cs; }
        }
        if (ground(C.x) - C.y < 7) { crash('You flipped over!'); return; }
      }
      fuel -= frame * (G ? 4 : 1.2); if (fuel < 0) fuel = 0;
      const sp = Math.hypot(A.x - A.px, A.y - A.py) / DT;
      spin += (A.x - A.px) / V.r * (frame / DT);
      for (const it of items) if (!it.got && Math.abs(it.x - (A.x + Bw.x) / 2) < 30 && Math.abs(ground(it.x) - 30 - (A.y + Bw.y) / 2) < 50) { it.got = true; if (it.t === 'fuel') { fuel = 100; U.toast('⛽ Refuelled', 700); } else coins++; }
      best = Math.max(best, (A.x - 100) / 10 | 0);
      if (fuel <= 0 && sp < 15) { if ((still += frame) > 2) { crash('Out of fuel'); return; } } else still = 0;
      draw(); raf = requestAnimationFrame(step);
    }
    function crash(msg) { if (dead) return; dead = true; draw(); navigator.vibrate && navigator.vibrate(200); ctx.over(msg, `Distance ${best} m · Coins ${coins}`); }
    function draw() {
      const camX = A.x - W * 0.3; camY += ((A.y - H * 0.55) - camY) * 0.1;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#74c0fc'); sky.addColorStop(1, '#d0ebff'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#a5d8ff'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.55 + 40 * Math.sin((x + camX * 0.2) * 0.01) - camY * 0.1); g.lineTo(W, H); g.fill();
      g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, ground(x + camX) - camY); g.lineTo(W, H); g.closePath();
      g.fillStyle = '#8c5a2b'; g.fill(); g.strokeStyle = '#5c940d'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, ground(x + camX) - camY); g.stroke();
      for (const it of items) { if (it.got || it.x < camX - 20 || it.x > camX + W + 20) continue; const x = it.x - camX, y = ground(it.x) - camY - 26;
        if (it.t === 'coin') { g.fillStyle = '#fcc419'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.strokeStyle = '#e67700'; g.lineWidth = 2; g.stroke(); }
        else { g.fillStyle = '#e03131'; g.fillRect(x - 10, y - 12, 20, 26); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('F', x, y + 5); } }
      const ax = A.x - camX, ay = A.y - camY, bx = Bw.x - camX, by = Bw.y - camY, cx = C.x - camX, cy = C.y - camY, ang = Math.atan2(by - ay, bx - ax);
      g.save(); g.translate(ax, ay); g.rotate(ang);
      g.fillStyle = V.col;
      if (ctx.mode === 'bike') { g.strokeStyle = V.col; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(V.wb * 0.45, -V.r * 1.2); g.lineTo(V.wb, 0); g.stroke(); g.fillRect(V.wb * 0.2, -V.r * 1.6, V.wb * 0.45, 9); }
      else { g.beginPath(); g.roundRect(-V.r * 0.6, -V.r * 1.9, V.wb + V.r * 1.2, V.r * 1.1, 6); g.fill(); g.fillStyle = '#ffffffaa'; g.fillRect(V.wb * 0.25, -V.r * 1.75, V.wb * 0.35, V.r * 0.6); }
      g.restore();
      g.strokeStyle = '#343a40'; g.lineWidth = 5; g.beginPath(); g.moveTo((ax + bx) / 2, (ay + by) / 2 - V.r * 1.2); g.lineTo(cx, cy + 10); g.stroke();
      g.fillStyle = '#ffd8a8'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); g.fillStyle = '#e03131'; g.beginPath(); g.arc(cx, cy - 3, 9, Math.PI, 0); g.fill();
      for (const [x, y] of [[ax, ay], [bx, by]]) { g.fillStyle = '#212529'; g.beginPath(); g.arc(x, y, V.r, 0, 7); g.fill(); g.strokeStyle = '#adb5bd'; g.lineWidth = 3;
        for (let k = 0; k < 3; k++) { const a = spin + k * 2.09; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * V.r * 0.7, y + Math.sin(a) * V.r * 0.7); g.stroke(); } }
      // HUD
      g.fillStyle = '#0008'; g.fillRect(10, 10, 124, 16); g.fillStyle = fuel > 25 ? '#40c057' : '#fa5252'; g.fillRect(12, 12, 120 * fuel / 100, 12);
      g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'left'; g.fillText('FUEL', 14, 22);
      ctx.status(`📏 ${best} m   🪙 ${coins}`);
    }
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }
});
