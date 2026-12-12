// Game Box core: registry, menu, screens, helpers. Nothing is ever saved.
const U = {
  el(tag, props = {}, kids = []) {
    const e = document.createElement(tag);
    for (const k in props) {
      if (k === 'style' && typeof props[k] === 'object') Object.assign(e.style, props[k]);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
      else if (k === 'html') e.innerHTML = props[k];
      else if (k === 'text') e.textContent = props[k];
      else e.setAttribute(k, props[k]);
    }
    for (const c of [].concat(kids)) if (c != null) e.append(c);
    return e;
  },
  rand: n => Math.floor(Math.random() * n),
  pick: a => a[Math.floor(Math.random() * a.length)],
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  sleep: ms => new Promise(r => setTimeout(r, ms)),
  toast(msg, ms = 1500) {
    const t = U.el('div', { class: 'toast', text: msg });
    document.body.append(t); setTimeout(() => t.remove(), ms);
  },
  modal(title, text, buttons) {
    return new Promise(res => {
      const box = U.el('div', { class: 'box' }, [U.el('h2', { text: title }), text ? U.el('div', { text }) : null]);
      const btns = U.el('div', { class: 'btns' });
      const m = U.el('div', { class: 'modal' }, box);
      buttons.forEach((b, i) => btns.append(U.el('button', { class: 'btn' + (i ? ' alt' : ''), text: b, onclick: () => { m.remove(); res(i); } })));
      box.append(btns); document.body.append(m);
    });
  },
  // size helper: largest square that fits the stage
  fit(stage, ratio = 1, margin = 8) {
    const w = stage.clientWidth - margin * 2, h = stage.clientHeight - margin * 2;
    return Math.max(120, Math.min(w, h / ratio));
  },
  // touch/mouse unified pointer coords relative to element
  pos(ev, elm) { const r = elm.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; },
};

// swipe helper
U.swipe = (elm, fn) => {
  let s = null;
  elm.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY }; });
  elm.addEventListener('pointerup', e => { if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; s = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; Math.abs(dx) > Math.abs(dy) ? fn(dx > 0 ? 'R' : 'L') : fn(dy > 0 ? 'D' : 'U'); });
};

const MODES = {
  solo: '▶ Play',
  bot: '🤖 vs Bot',
  pass: '👥 2 Players (same phone)',
  bots3: '🤖 vs 3 Bots',
  pass4: '👥 4 Players (same phone)',
  s1: '♠ 1 Suit (easy)', s2: '♠♥ 2 Suits', s4: '♠♥♦♣ 4 Suits (hard)',
  easy: 'Easy', medium: 'Medium', hard: 'Hard',
  jeep: '🚙 Jeep', bike: '🏍️ Dirt bike', monster: '🛻 Monster truck',
};

const App = {
  games: [],
  cats: ['Board', 'Cards', 'Puzzle', 'Arcade'],
  register(g) { this.games.push(g); },
  root: null, cleanup: null, inGame: false,

  boot() {
    this.root = document.getElementById('app');
    window.addEventListener('popstate', () => { if (this.inGame) this.menu(true); });
    document.addEventListener('contextmenu', e => e.preventDefault());
    this.menu();
  },

  clear() {
    if (this.cleanup) { try { this.cleanup(); } catch (e) { } this.cleanup = null; }
    document.querySelectorAll('.modal,.toast').forEach(m => m.remove());
    this.root.innerHTML = '';
  },

  menu(fromPop) {
    if (this.inGame && !fromPop) { history.back(); return; }
    this.inGame = false;
    this.clear();
    const sc = U.el('div', { class: 'scroll' });
    for (const c of this.cats) {
      const list = this.games.filter(g => g.cat === c);
      if (!list.length) continue;
      sc.append(U.el('div', { class: 'cat', text: c }));
      const grid = U.el('div', { class: 'grid' });
      list.forEach(g => grid.append(U.el('button', { class: 'tile', onclick: () => this.choose(g) },
        [U.el('div', { class: 'em', text: g.icon }), U.el('div', { class: 'nm', text: g.name })])));
      sc.append(grid);
    }
    this.root.append(U.el('div', { class: 'top' }, [U.el('h1', { text: '🎮 Game Box' })]), sc);
  },

  async choose(g) {
    const modes = g.modes || ['solo'];
    let mode = modes[0];
    if (modes.length > 1) {
      const i = await U.modal(g.name, '', [...modes.map(m => MODES[m]), 'Cancel']);
      if (i === modes.length) return;
      mode = modes[i];
    }
    this.play(g, mode);
  },

  play(g, mode) {
    if (!this.inGame) { history.pushState({ g: g.id }, ''); this.inGame = true; }
    this.clear();
    const status = U.el('div', { class: 'status' });
    const stage = U.el('div', { class: 'stage' });
    const top = U.el('div', { class: 'top' }, [
      U.el('button', { class: 'ib', text: '←', onclick: () => this.menu() }),
      U.el('h1', { text: g.icon + ' ' + g.name }),
      U.el('button', { class: 'ib', text: '↻', onclick: () => this.play(g, mode) }),
    ]);
    this.root.append(top, status, stage);
    const ctx = {
      stage, mode, top,
      status: t => { status.textContent = t; },
      restart: () => this.play(g, mode),
      over: async (title, text) => {
        const i = await U.modal(title, text || '', ['Play again', 'Menu']);
        if (!ctx.alive) return;
        i === 0 ? this.play(g, mode) : this.menu();
      },
      alive: true,
      button: (label, fn) => { const b = U.el('button', { class: 'ib', text: label, onclick: fn }); top.insertBefore(b, top.lastChild); return b; },
    };
    requestAnimationFrame(() => {
      const c = g.start(ctx);
      this.cleanup = () => { ctx.alive = false; if (typeof c === 'function') c(); };
    });
  },
};
