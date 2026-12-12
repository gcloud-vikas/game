App.register({
  id: 'snake', name: 'Snake', icon: '🐛', cat: 'Arcade', modes: ['solo'],
  start(ctx) {
    const C = 16, R = 22, u = Math.floor(Math.min((ctx.stage.clientWidth - 8) / C, (ctx.stage.clientHeight - 8) / R));
    const W = C * u, H = R * u;
    const cv = U.el('canvas', { width: W * 2, height: H * 2, style: { width: W + 'px', height: H + 'px', borderRadius: '8px', touchAction: 'none' } });
    const g = cv.getContext('2d'); g.scale(2, 2); ctx.stage.append(cv);
    let body = [[10, 8], [11, 8], [12, 8]], dir = [-1, 0], q = [], food, score = 0, speed = 160, timer, dead = false;
    const place = () => { do { food = [U.rand(R), U.rand(C)]; } while (body.some(([r, c]) => r === food[0] && c === food[1])); };
    place();
    U.swipe(cv, d => { const v = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[d]; const last = q.length ? q[q.length - 1] : dir; if (v[0] !== -last[0] || v[1] !== -last[1]) q.push(v); });
    const kd = e => { const m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (m) { const last = q.length ? q[q.length - 1] : dir; if (m[0] !== -last[0] || m[1] !== -last[1]) q.push(m); } };
    window.addEventListener('keydown', kd);
    function draw() {
      g.fillStyle = '#1a2a1a'; g.fillRect(0, 0, W, H);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if ((r + c) % 2) { g.fillStyle = '#1f321f'; g.fillRect(c * u, r * u, u, u); }
      g.font = `${u * 0.9}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍎', food[1] * u + u / 2, food[0] * u + u / 2 + 1);
      body.forEach(([r, c], k) => { g.fillStyle = k ? `hsl(110,60%,${45 - Math.min(20, k)}%)` : '#94d82d'; g.beginPath(); g.roundRect(c * u + 1, r * u + 1, u - 2, u - 2, u * 0.3); g.fill(); });
      ctx.status(`Score: ${score}   (swipe to turn)`);
    }
    function tick() {
      if (!ctx.alive || dead) return;
      if (q.length) dir = q.shift();
      const h = [body[0][0] + dir[0], body[0][1] + dir[1]];
      if (h[0] < 0 || h[0] >= R || h[1] < 0 || h[1] >= C || body.slice(0, -1).some(([r, c]) => r === h[0] && c === h[1])) { dead = true; navigator.vibrate && navigator.vibrate(150); ctx.over('Game over', `Score: ${score}`); return; }
      body.unshift(h);
      if (h[0] === food[0] && h[1] === food[1]) { score++; place(); speed = Math.max(70, speed - 4); } else body.pop();
      draw(); timer = setTimeout(tick, speed);
    }
    draw(); timer = setTimeout(tick, 600);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', kd); };
  }
});
