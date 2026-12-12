function sortGame(kind) {
  return {
    id: kind, name: kind === 'water' ? 'Water Sort' : 'Nut Sort', icon: kind === 'water' ? '🧪' : '🔩', cat: 'Puzzle', modes: ['easy', 'medium', 'hard'],
    start(ctx) {
      const n = { easy: 5, medium: 7, hard: 9 }[ctx.mode], CAP = 4;
      const COL = ['#e5484d', '#3e8ef7', '#30a46c', '#f5c400', '#cc5de8', '#ff922b', '#22b8cf', '#f06595', '#8d6e63', '#adb5bd'];
      const key = t => t.map(x => x.join('')).sort().join('|');
      const can = (t, a, b) => a !== b && t[a].length && t[b].length < CAP && (!t[b].length || t[b][t[b].length - 1] === t[a][t[a].length - 1]);
      const pour = (t, a, b) => { const c = t[a][t[a].length - 1]; while (can(t, a, b) && t[a][t[a].length - 1] === c) t[b].push(t[a].pop()); };
      const solved = t => t.every(x => !x.length || (x.length === CAP && x.every(y => y === x[0])));
      // returns a move list, [] if already solved, 'unknown' if search budget ran out, null if unsolvable
      function solve(t0) { const seen = new Set(); let budget = 30000, path = [];
        const r = (function dfs(t) { if (solved(t)) return true; if (--budget < 0) return 'unknown'; const k = key(t); if (seen.has(k)) return false; seen.add(k);
          for (let a = 0; a < t.length; a++) for (let b = 0; b < t.length; b++) if (can(t, a, b)) {
            if (!t[b].length && t[a].every(x => x === t[a][0])) continue;
            const t2 = t.map(x => x.slice()); pour(t2, a, b); path.push([a, b]); const v = dfs(t2); if (v) return v; path.pop(); }
          return false; })(t0);
        return r === true ? path : r === 'unknown' ? 'unknown' : null; }
      const solvable = t => solve(t) !== null;
      let tubes;
      do { const balls = U.shuffle([].concat(...[...Array(n).keys()].map(c => Array(CAP).fill(c))));
        tubes = [...Array(n)].map((_, i) => balls.slice(i * CAP, i * CAP + CAP)).concat([[], []]);
      } while (solved(tubes) || !solvable(tubes.map(x => x.slice())));
      let sel = -1, moves = 0, hist = [], extra = false;
      const wrap = U.el('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '14px 10px', maxWidth: '460px' } });
      const tools = U.el('div', { class: 'row', style: { marginTop: '16px' } }, [
        U.el('button', { class: 'ib', text: '↶ Undo', onclick: () => { if (hist.length) { tubes = hist.pop(); sel = -1; draw(); } } }),
        U.el('button', { class: 'ib', text: '＋ Extra ' + (kind === 'water' ? 'tube' : 'bolt'), onclick: () => { if (extra) return U.toast('Only one extra'); extra = true; tubes.push([]); draw(); } })]);
      ctx.stage.append(wrap, tools);
      let hintMv = null;
      tools.append(U.el('button', { class: 'ib', text: '💡 Hint', onclick: () => {
        const s = solve(tubes.map(x => x.slice()));
        if (s === null) { U.toast('Stuck — undo or add an extra ' + (kind === 'water' ? 'tube' : 'bolt')); return; }
        if (s === 'unknown' || !s.length) { U.toast('Try any move'); return; }
        hintMv = s[0]; sel = -1; draw(); setTimeout(() => { hintMv = null; ctx.alive && draw(); }, 1800); } }));
      const per = Math.ceil((n + 3) / 2), tw = Math.min(54, (Math.min(ctx.stage.clientWidth, 460) - 10 * per) / per);
      function draw() {
        wrap.innerHTML = '';
        tubes.forEach((t, i) => {
          const up = i === sel ? -16 : 0;
          const hl = hintMv && hintMv.includes(i) ? (hintMv[0] === i ? '0 0 0 4px #ffd43b' : '0 0 0 4px #8ce99a') : 'none';
          const el = U.el('div', { onclick: () => tap(i), style: { width: tw + 'px', height: tw * 3.6 + 'px', position: 'relative', transform: `translateY(${up}px)`, transition: 'transform .12s', boxShadow: hl, borderRadius: '8px' } });
          if (kind === 'water') {
            el.style.border = '3px solid #cfd6ea'; el.style.borderTop = 'none'; el.style.borderRadius = '0 0 ' + tw / 2 + 'px ' + tw / 2 + 'px'; el.style.overflow = 'hidden';
            t.forEach((c, k) => el.append(U.el('div', { style: { position: 'absolute', left: 0, right: 0, bottom: k * 25 + '%', height: '25%', background: COL[c] } })));
          } else {
            el.append(U.el('div', { style: { position: 'absolute', left: '42%', width: '16%', top: '4%', bottom: '6%', background: 'repeating-linear-gradient(0deg,#9aa3b5 0 4px,#6c7488 4px 7px)', borderRadius: '4px' } }),
              U.el('div', { style: { position: 'absolute', left: '-6%', right: '-6%', bottom: 0, height: '7%', background: '#556', borderRadius: '4px' } }));
            t.forEach((c, k) => el.append(U.el('div', { style: { position: 'absolute', left: '2%', right: '2%', bottom: 7 + k * 22 + '%', height: '20%', background: COL[c],
              clipPath: 'polygon(12% 0,88% 0,100% 50%,88% 100%,12% 100%,0 50%)', boxShadow: 'inset 0 -6px 0 #0003' } })));
          }
          wrap.append(el);
        });
        ctx.status(`Moves: ${moves}   Tap a ${kind === 'water' ? 'tube' : 'bolt'}, then where to ${kind === 'water' ? 'pour' : 'move'}`);
      }
      function tap(i) {
        if (sel < 0) { if (tubes[i].length) sel = i; draw(); return; }
        if (can(tubes, sel, i)) { hist.push(tubes.map(x => x.slice())); pour(tubes, sel, i); moves++; sel = -1; draw();
          if (solved(tubes)) ctx.over('Sorted! 🎉', `${moves} moves`); return; }
        sel = tubes[i].length && i !== sel ? i : -1; draw();
      }
      draw();
    }
  };
}
App.register(sortGame('water'));
App.register(sortGame('nut'));
