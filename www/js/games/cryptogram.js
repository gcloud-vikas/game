App.register({
  id: 'crypto', name: 'Cryptogram', icon: '🔤', cat: 'Puzzle', modes: ['solo'],
  start(ctx) {
    const Q = ['ACTIONS SPEAK LOUDER THAN WORDS', 'A JOURNEY OF A THOUSAND MILES BEGINS WITH A SINGLE STEP', 'THE EARLY BIRD CATCHES THE WORM',
      'WHERE THERE IS A WILL THERE IS A WAY', 'PRACTICE MAKES PERFECT', 'KNOWLEDGE IS POWER', 'TIME AND TIDE WAIT FOR NO MAN',
      'BETTER LATE THAN NEVER', 'EVERY CLOUD HAS A SILVER LINING', 'DO NOT COUNT YOUR CHICKENS BEFORE THEY HATCH', 'HONESTY IS THE BEST POLICY',
      'ROME WAS NOT BUILT IN A DAY', 'SLOW AND STEADY WINS THE RACE', 'THE PEN IS MIGHTIER THAN THE SWORD', 'TWO HEADS ARE BETTER THAN ONE',
      'WHEN IN ROME DO AS THE ROMANS DO', 'A PICTURE IS WORTH A THOUSAND WORDS', 'FORTUNE FAVORS THE BOLD', 'LOOK BEFORE YOU LEAP',
      'ALL THAT GLITTERS IS NOT GOLD', 'NECESSITY IS THE MOTHER OF INVENTION', 'PATIENCE IS A VIRTUE', 'EASY COME EASY GO',
      'LEARN FROM YESTERDAY LIVE FOR TODAY HOPE FOR TOMORROW', 'THE BEST THINGS IN LIFE ARE FREE', 'A FRIEND IN NEED IS A FRIEND INDEED'];
    const text = U.pick(Q), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    let perm; do { perm = U.shuffle(A.slice()); } while (perm.some((x, i) => x === A[i]));
    const enc = {}, dec = {}; A.forEach((a, i) => { enc[a] = perm[i]; dec[perm[i]] = a; });
    const used = [...new Set(text.replace(/ /g, '').split(''))];
    const guess = {}; // cipher -> guessed plain
    U.shuffle(used.slice()).slice(0, Math.max(2, used.length / 6 | 0)).forEach(p => guess[enc[p]] = p);
    const fixed = new Set(Object.keys(guess));
    let sel = null;
    const area = U.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px 10px', justifyContent: 'center', maxWidth: '100%', padding: '6px', overflowY: 'auto', flex: '1' } });
    const kb = U.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', justifyContent: 'center', maxWidth: '420px', margin: '8px 0' } });
    ctx.stage.style.justifyContent = 'flex-start';
    ctx.stage.append(area, kb);
    A.forEach(a => kb.append(U.el('button', { class: 'ib', style: { width: '30px', padding: '9px 0' }, text: a, onclick: () => set(a) })));
    kb.append(U.el('button', { class: 'ib', text: '⌫', onclick: () => set(null) }), U.el('button', { class: 'ib', text: '💡', onclick: hint }));
    function set(p) {
      if (!sel || fixed.has(sel)) return;
      for (const k in guess) if (guess[k] === p && !fixed.has(k)) delete guess[k];
      if (p) guess[sel] = p; else delete guess[sel];
      const order = text.split('').filter(ch => ch !== ' ').map(ch => enc[ch]), next = order.find(c => !guess[c]);
      if (p && next) sel = next;
      draw();
      if (used.every(pl => guess[enc[pl]] === pl)) ctx.over('Solved! 🎉', text);
    }
    function hint() { const miss = used.filter(pl => guess[enc[pl]] !== pl); if (!miss.length) return; const pl = U.pick(miss); sel = enc[pl]; set(pl); fixed.add(enc[pl]); draw(); }
    function draw() {
      area.innerHTML = '';
      const usedG = new Set(Object.values(guess));
      text.split(' ').forEach(word => {
        const w = U.el('div', { style: { display: 'flex', gap: '3px' } });
        word.split('').forEach(ch => { const c = enc[ch];
          const wrong = guess[c] && [...Object.entries(guess)].filter(([, v]) => v === guess[c]).length > 1;
          w.append(U.el('button', { onclick: () => { sel = c; draw(); }, style: { width: '26px', background: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 0 } }, [
            U.el('div', { text: guess[c] || '', style: { height: '26px', width: '24px', borderBottom: '2px solid ' + (c === sel ? '#ffd43b' : '#889'), fontSize: '20px', fontWeight: 700, color: fixed.has(c) ? '#8ce99a' : wrong ? '#ff6b6b' : '#fff', background: c === sel ? '#4a6cf744' : 'none' } }),
            U.el('div', { text: c, style: { fontSize: '12px', color: '#8a90a8', marginTop: '2px' } })]));
        });
        area.append(w);
      });
      [...kb.children].slice(0, 26).forEach((k, i) => k.style.opacity = usedG.has(A[i]) ? '.4' : '1');
      ctx.status('Tap a blank, then a letter. Each code letter stands for one real letter.');
    }
    sel = text.split('').filter(ch => ch !== ' ').map(ch => enc[ch]).find(c => !guess[c]);
    draw();
  }
});
