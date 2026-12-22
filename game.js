// The engine: shows lines, waits for the player, keeps score, saves. The words live in story.js and tales.js.
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const store = { // private windows can refuse storage, and the game should still run
    get(k, d) { try { return JSON.parse(localStorage.getItem('heavyrain.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('heavyrain.' + k, JSON.stringify(v)); } catch { /* not saved */ } },
  };
  const PACE = { normal: ['Timed choices: normal', 1], slow: ['Timed choices: twice as long', 2], off: ['Timed choices: no clock', 0] };
  let pace = store.get('pace', 'normal'), muted = store.get('muted', false), seen = store.get('seen', []);
  if (!PACE[pace]) pace = 'normal';
  let S, night, tale, named = false, advance = null, picking = null; // night: whose it is, by its key in Story.tales
  const unlocked = () => Object.keys(Story.tales.vicent.endings).some(e => seen.includes(e));

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Clock that only runs while the page is visible, so nothing times out behind another tab.
  const ticker = fn => { let last = null; const f = t => { const dt = last === null ? 0 : Math.min(0.1, (t - last) / 1000); last = t; if (fn(dt) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const wait = ms => new Promise(done => { let t = 0; ticker(dt => { t += dt * 1000; if (t < ms) return; done(); return false; }); });

  function setEye(on) { document.body.classList.toggle('eye', on); $('eyeBtn').setAttribute('aria-pressed', on); Art.set({ eye: on }); if (on) named = true; }
  function weather(inside) {
    const level = S.sky !== null ? S.sky : Math.max(0.16, Math.min(1, 0.4 + S.lies * 0.11 - S.truths * 0.07));
    Art.set({ rain: level }); Sound.rain(level, inside);
  }

  // One file of recordings per chapter, so nobody waits long for the next one.
  function voices(who, i) { const ch = Story.tales[who].chapters[i]; if (ch) Sound.load(`voices/${who}-${ch.id}.js`); if (who === 'hatim') Sound.load('voices/hatim-sounds.js'); }
  const clip = (as, text) => `${night}|${as}|${text}`; // how the recordings are named
  function show(who, text, note, as = who) {
    const panel = $('panel'), line = $('line'); panel.hidden = false; panel.classList.remove('ready');
    $('choices').replaceChildren(); $('who').textContent = who || ''; $('who').dataset.who = who || '';
    Sound.voice([clip(as, text), ...(note && document.body.classList.contains('eye') ? [clip('eye', note)] : [])]);
    Art.set({ speaker: who }); $('note').textContent = note || '';
    $('spoken').textContent = (who ? who + ': ' : '') + text + (note && document.body.classList.contains('eye') ? ' Dianna: ' + note : '');
    const done = el('span'), rest = el('span', 'rest', text); line.replaceChildren(done, rest);
    return new Promise(next => {
      let n = 0, full = false;
      const finish = () => { full = true; done.textContent = text; rest.textContent = ''; panel.classList.add('ready'); };
      if (calm) finish(); else ticker(dt => { if (full) return false; n += dt * 58; if (n >= text.length) { finish(); return false; } done.textContent = text.slice(0, n); rest.textContent = text.slice(n); });
      advance = () => { if (!full) return finish(); advance = null; Sound.hush(); panel.classList.remove('ready'); next(); };
    });
  }

  function options(list, seconds) {
    const box = $('choices'); box.replaceChildren(); $('panel').hidden = false; $('panel').classList.remove('ready');
    return new Promise(resolve => {
      let over = false; const armed = performance.now() + 350; // a tap meant for the last line shouldn't pick an answer
      const settle = opt => {
        if (over) return; over = true; picking = null; $('iris').hidden = true;
        const buttons = [...box.children]; if (opt) Sound.sfx('choose');
        // whatever he doesn't say falls like rain
        const rects = buttons.map(b => b.getBoundingClientRect());
        buttons.forEach((b, i) => { if (list[i] === opt) return; const f = b.cloneNode(true), r = rects[i]; f.className = 'cut unsaid'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;--spin:${(i - 1) * 9 + 4}deg`; document.body.append(f); setTimeout(() => f.remove(), 1600); });
        box.replaceChildren(); resolve(opt);
      };
      list.forEach((opt, i) => { const b = el('button', 'cut'); b.style.setProperty('--i', i); b.append(el('b', '', String(i + 1)), opt.t); b.onclick = e => { e.stopPropagation(); if (performance.now() > armed) settle(opt); }; box.append(b); });
      picking = i => { if (list[i] && performance.now() > armed) settle(list[i]); };
      const limit = seconds * PACE[pace][1];
      if (limit) { const iris = $('iris'), pupil = iris.firstElementChild; iris.hidden = false; let t = 0; ticker(dt => { if (over) return false; t += dt; pupil.style.transform = `scale(${0.25 + 0.75 * Math.min(1, t / limit)})`; if (t >= limit) { settle(null); return false; } }); }
    });
  }

  // The choice is said out loud before the night moves on. A click skips it.
  async function pick(list, opt) {
    const id = Story.record(S, list, opt); weather(); if (!opt || muted || !Sound.has(clip('choice', opt.t))) return id;
    const says = opt.t.startsWith('“'); $('who').textContent = $('who').dataset.who = says ? tale.name.toUpperCase() : ''; $('note').textContent = ''; $('line').textContent = $('spoken').textContent = opt.t; if (says) Art.set({ speaker: tale.name.toUpperCase() });
    advance = Sound.hush; await Sound.voice([clip('choice', opt.t)]); advance = null; return id;
  }

  const g = {
    get s() { return S; },
    n: (text, note) => show(named ? 'DIANNA' : '', text, note, ''),
    say: (who, text, note) => show(who, text, note),
    choose: async list => pick(list, await options(list, 0)),
    timed: async (seconds, list) => pick(list, await options(list, seconds)),
    scene: (name, props) => Art.scene(name, props), art: props => Art.set(props),
    music: Sound.music, sfx: Sound.sfx, lightning: Art.lightning, shake: Art.shake, wait,
    rain(level, inside) { S.sky = level; weather(inside); }, // null: back to following the lies
    reveal() { named = true; },
    async card(text) { $('panel').hidden = true; $('card').firstElementChild.textContent = text; $('spoken').textContent = text; $('card').hidden = false;
      let up = true; wait(3000).then(() => $('card').classList.toggle('slow', up && !muted)); // online, the voices may still be downloading
      await Promise.all([wait(1900), muted ? 0 : Promise.race([Sound.voice([clip('card', text)]), wait(20000)])]); up = false; $('card').classList.remove('slow'); $('card').hidden = true; },
    letter: () => new Promise(done => {
      $('panel').hidden = true; $('paper').replaceChildren(...Story.letter.map(t => el('p', '', t))); $('letter').hidden = false; $('letter').scrollTop = 0; $('fold').focus({ preventScroll: true }); Sound.voice(Story.letter.map(t => clip('letter', t)));
      $('fold').onclick = e => { e.stopPropagation(); Sound.hush(); $('letter').hidden = true; done(); };
    }),
    lids: (from, to, secs) => { $('panel').hidden = true; let t = 0; return new Promise(done => ticker(dt => { t += dt; const p = Math.min(1, t / secs); Art.set({ lid: from + (to - from) * p * p * (3 - 2 * p) }); if (p === 1) { done(); return false; } })); },
    async openEye() { await wait(1100); await g.lids(0, 1, 2.6); await wait(500); },
    async closeEye() { await g.lids(1, 0, 4); await wait(900); },
    async end(id) {
      if (!seen.includes(id)) { seen.push(id); store.set('seen', seen); } store.set('save', null);
      $('panel').hidden = true; const box = $('end'), E = tale.endings[id], R = tale.recap(id);
      const list = el('ul'); S[R.from].forEach(w => { const li = el('li'); w.said ? li.append(el('s', '', w.said), w.truth) : li.append(w); list.append(li); });
      const found = el('ul', 'found'); Object.entries(tale.endings).forEach(([k, e]) => found.append(el('li', (seen.includes(k) ? 'got' : '') + (k === id ? ' now' : ''), seen.includes(k) ? e.title : 'Not seen yet')));
      const next = el('div', 'nights'); nights(next, () => { box.hidden = true; });
      const help = el('small', '', 'If any of this is close to home, there are people to talk to in most countries at '); const a = el('a', '', 'findahelpline.com'); a.href = 'https://findahelpline.com'; a.target = '_blank'; a.rel = 'noopener noreferrer'; help.append(a, '.');
      const h = el('h2', '', E.title); h.tabIndex = -1;
      box.replaceChildren(h, el('p', '', E.line), el('h3', '', R.head), S[R.from].length ? list : el('p', '', R.empty), el('h3', '', 'Endings'), found, el('h3', '', 'The same night, as'), next, help);
      box.hidden = false; box.scrollTop = 0; h.focus({ preventScroll: true });
      const page = [E.title, E.line, R.head, ...(S[R.from].length ? S[R.from] : [R.empty])].flatMap(w => w.said ? [clip('choice', w.said), clip('end', w.truth)] : [clip('end', w)]);
      if (page.every(Sound.has)) Sound.voice(page); // half a page read aloud makes no sense
    },
  };

  async function play(who, from, state) {
    S = state; night = who; tale = Story.tales[who]; named = false; $('title').hidden = true; $('choices').setAttribute('aria-label', tale.asks); Sound.start(); Sound.mute(muted);
    const hers = who === 'vicent' && unlocked(); $('eyeBtn').hidden = !hers; setEye(hers && S.again); // only Vicent carries her eye
    for (let i = from; i < tale.chapters.length; i++) {
      const ch = tale.chapters[i]; voices(who, i); if (i) store.set('save', { who, chapter: ch.id, state: S });
      if (!ch.ownCard) { Art.scene('black'); await g.card(ch.title); } // that chapter brings its own
      voices(who, i + 1); await ch.run(g);
    }
  }

  // One button for each person who was there. Everyone but Vicent has to wait until his night is over.
  function nights(box, before) {
    for (const [who, t] of Object.entries(Story.tales)) {
      const again = who === 'vicent' && unlocked(), b = el('button', 'cut', t.name); b.append(el('span', '', again ? 'again, through her eye' : t.tag));
      b.onclick = e => { e.stopPropagation(); before(); play(who, 0, Story.fresh(again)); }; box.append(b);
    }
  }

  function title() {
    const menu = $('menu'), save = store.get('save', null), old = save && Story.tales[save.who], at = old ? old.chapters.findIndex(c => c.id === save.chapter) : -1;
    const add = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = e => { e.stopPropagation(); fn(b); }; menu.append(b); return b; };
    if (at > 0 || !unlocked()) at > 0 ? voices(save.who, at) : voices('vicent', 0); // the likeliest start, so its voices are ready
    menu.replaceChildren(); Art.scene('title', { rain: 0.5, cut: true });
    const back = at > 0 && add('cut', 'Continue', () => play(save.who, at, save.state)); if (back) back.append(el('span', '', `${old.name}, “${old.chapters[at].title}”`));
    if (unlocked()) { const box = el('div', 'nights'); if (back) box.append(back); nights(box, () => {}); menu.append(box); }
    else { add('cut', at > 0 ? 'Start again' : 'Walk in', () => play('vicent', 0, Story.fresh(false))); menu.append(el('p', 'hint', 'Four other people saw what happened. Finish Vicent’s night to play theirs.')); }
    add('plain', PACE[pace][0], b => { const k = Object.keys(PACE); pace = k[(k.indexOf(pace) + 1) % k.length]; store.set('pace', pace); b.textContent = PACE[pace][0]; });
  }

  const sound = () => { $('soundBtn').textContent = muted ? 'Sound off' : 'Sound on'; $('soundBtn').setAttribute('aria-pressed', !muted); Sound.mute(muted); };
  $('soundBtn').onclick = e => { e.stopPropagation(); muted = !muted; store.set('muted', muted); sound(); };
  $('eyeBtn').onclick = e => { e.stopPropagation(); setEye(!document.body.classList.contains('eye')); };
  document.addEventListener('click', e => { if (advance && !e.target.closest('button, a')) advance(); });
  document.addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (picking && /^[1-9]$/.test(e.key)) return picking(+e.key - 1);
    if (advance && (e.key === ' ' || e.key === 'Enter') && !e.target.closest('button, a')) { e.preventDefault(); advance(); }
  });

  Art.init($('scene')); sound(); title();
})();
