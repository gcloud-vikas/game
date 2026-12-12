App.register({
  id: 'snakeladder', name: 'Snake & Ladder', icon: '🐍', cat: 'Board', modes: ['bot', 'bots3', 'pass', 'pass4'],
  start(ctx) {
    const JUMP = { 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 };
    const COL = ['#e5484d', '#3e8ef7', '#30a46c', '#f5c400'];
    const n = ctx.mode === 'bot' || ctx.mode === 'pass' ? 2 : 4;
    const human = p => ctx.mode.startsWith('pass') || p === 0;
    const names = [...Array(n)].map((_, p) => ctx.mode.startsWith('pass') ? `Player ${p + 1}` : p ? `Bot ${n > 2 ? p : ''}`.trim() : 'You');
    const pos = Array(n).fill(0);
    let cur = 0, busy = false, over = false, dice = 0;
    const sz = Math.min(U.fit(ctx.stage, 1.2), 520), u = sz / 10;
    const cv = U.el('canvas', { width: sz * 2, height: sz * 2, style: { width: sz + 'px', height: sz + 'px' } });
    const g = cv.getContext('2d'); g.scale(2, 2);
    const btn = U.el('button', { class: 'btn', style: { marginTop: '12px', minWidth: '150px', fontSize: '26px' }, onclick: () => human(cur) && roll() });
    ctx.stage.append(cv, btn);
    const xy = s => { const k = s - 1, r = k / 10 | 0, c = r % 2 ? 9 - k % 10 : k % 10; return [c * u + u / 2, (9 - r) * u + u / 2]; };
    function draw() {
      for (let s = 1; s <= 100; s++) { const [x, y] = xy(s); g.fillStyle = (Math.floor((s - 1) / 10) + s) % 2 ? '#fff4d6' : '#ffe0a3'; g.fillRect(x - u / 2, y - u / 2, u, u);
        g.fillStyle = '#9a7b4f'; g.font = `${u * 0.26}px sans-serif`; g.textAlign = 'left'; g.fillText(s, x - u / 2 + 3, y - u / 2 + u * 0.28); }
      for (const a in JUMP) { const b = JUMP[a], [x1, y1] = xy(+a), [x2, y2] = xy(b);
        if (b > a) { // ladder
          const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * u * 0.18, ny = dx / L * u * 0.18;
          g.strokeStyle = '#8b5a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x1 + nx, y1 + ny); g.lineTo(x2 + nx, y2 + ny); g.moveTo(x1 - nx, y1 - ny); g.lineTo(x2 - nx, y2 - ny); g.stroke();
          g.lineWidth = 3; for (let t = 0.1; t < 1; t += 0.6 * u / L) { g.beginPath(); g.moveTo(x1 + dx * t + nx, y1 + dy * t + ny); g.lineTo(x1 + dx * t - nx, y1 + dy * t - ny); g.stroke(); }
        } else { // snake
          g.strokeStyle = '#2f9e44'; g.lineWidth = u * 0.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1);
          const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
          for (let t = 0; t <= 1.001; t += 0.05) g.lineTo(x1 + dx * t + nx * Math.sin(t * Math.PI * 3) * u * 0.35, y1 + dy * t + ny * Math.sin(t * Math.PI * 3) * u * 0.35);
          g.stroke(); g.fillStyle = '#2b8a3e'; g.beginPath(); g.arc(x1, y1, u * 0.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x1 - 3, y1 - 3, 2.5, 0, 7); g.arc(x1 + 3, y1 - 3, 2.5, 0, 7); g.fill();
        } }
      pos.forEach((s, p) => { const [x, y] = s ? xy(s) : [u * 0.3 + p * u * 0.3, sz - u * 0.3]; const o = s ? (p - (n - 1) / 2) * u * 0.18 : 0;
        g.beginPath(); g.arc(x + o, y + o * 0.5, u * 0.22, 0, 7); g.fillStyle = COL[p]; g.fill(); g.lineWidth = 2; g.strokeStyle = p === cur ? '#000' : '#fff'; g.stroke(); });
      btn.textContent = dice ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][dice - 1] : '🎲 Roll'; btn.style.background = COL[cur]; btn.style.color = cur === 3 ? '#000' : '#fff';
      btn.disabled = busy || !human(cur) || over;
      ctx.status(over ? '' : `${names[cur] === 'You' ? 'Your' : names[cur] + "'s"} turn` + pos.map((s, p) => `  ${['🔴', '🔵', '🟢', '🟡'][p]}${s}`).join(''));
    }
    async function roll() {
      if (busy || over) return; busy = true; dice = 1 + U.rand(6); draw();
      await U.sleep(350);
      if (pos[cur] + dice <= 100) for (let k = 0; k < dice; k++) { pos[cur]++; draw(); await U.sleep(140); if (!ctx.alive) return; }
      else U.toast('Need exact roll to finish');
      const j = JUMP[pos[cur]]; if (j) { await U.sleep(250); U.toast(j > pos[cur] ? 'Ladder! ⬆' : 'Snake! ⬇', 800); pos[cur] = j; draw(); await U.sleep(400); }
      if (pos[cur] === 100) { over = true; draw(); ctx.over(names[cur] === 'You' ? 'You win! 🎉' : `${names[cur]} wins!`); return; }
      if (dice !== 6) cur = (cur + 1) % n; else U.toast('Six — roll again!', 800);
      busy = false; dice = 0; draw();
      if (!human(cur)) setTimeout(() => ctx.alive && roll(), 600);
    }
    draw();
  }
});
