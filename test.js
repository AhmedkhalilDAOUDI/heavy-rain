// Plays every story thousands of times with random choices and checks nothing breaks.  Run: node test.js
const assert = require('assert');
const Story = require('./tales.js'), Art = require('./art.js'), Sound = require('./audio.js');
const PLAYS = 8000; // of each story

async function playOnce(who, tale, again, log) {
  const S = Story.fresh(again); let revealed = false, ended = null, words = 0, chapter, said = '';
  const text = (t, note, as = '') => {
    log.spoken.add(`${who}|${as}|${t}`); if (note) log.spoken.add(`${who}|eye|${note}`);
    assert(typeof t === 'string' && t.length && !/undefined|null|\[object/.test(t), 'Bad line: ' + t); assert(note === undefined || typeof note === 'string', 'Bad note on: ' + t);
    if (who === 'vicent') {
      if (!revealed && !again) assert(!/Daniel|woman in the letter|left eye and make it his/.test(t) || S.flags.met || chapter === 'after', 'Gives the secret away early: ' + t);
      assert(!(S.flags.other && /She was lucky|dead. He didn’t tell her/.test(t)), 'Forgets what he just confessed: ' + t);
    }
    log.lines.add(t); said += t + '\n'; words += t.split(' ').length;
  };
  const choice = timed => async (a, b) => {
    const list = timed ? b : a, where = list.map(o => o.id).join();
    assert(list.length >= 2 && list.length <= 9 && new Set(list.map(o => o.id)).size === list.length);
    list.forEach(o => { assert(o.t && [undefined, 'truth', 'lie', 'silent'].includes(o.k), 'Bad option ' + o.id); log.offered.add(where + ':' + o.id); log.spoken.add(`${who}|choice|${o.t}`); });
    if (timed) { assert(a >= 4, 'Too fast'); log.offered.add(where + ':late'); }
    const opt = list[Math.floor(Math.random() * (list.length + (timed ? 1 : 0)))] || null;
    log.picked.add(where + ':' + (opt ? opt.id : 'late')); return Story.record(S, list, opt);
  };
  const g = { get s() { return S; }, n: async (t, e) => text(t, e), say: async (w, t, e) => { assert(w); text(t, e, w); }, choose: choice(false), timed: choice(true),
    scene(n, p = {}) { assert(Art.names.includes(n), 'No scene ' + n); if (n === 'duo') { assert(Art.places.includes(p.place), 'No place ' + p.place); for (const q of [p.left, p.right]) assert(q === null || Art.people.includes(q), 'No portrait ' + q); } },
    rain(l) { assert(l === null || l >= 0); S.sky = l; }, music(n) { assert(n === null || Sound.tunes.includes(n), 'No tune ' + n); }, sfx(n) { assert(Sound.effects.includes(n), 'No sound ' + n); },
    art() {}, wait: async () => {}, lightning() {}, shake() {}, reveal() { revealed = true; }, card: async t => { assert(t); log.spoken.add(`${who}|card|${t}`); }, letter: async () => Story.letter.forEach(p => log.spoken.add(`${who}|letter|${p}`)), openEye: async () => {}, closeEye: async () => {},
    end: async id => { assert(tale.endings[id] && !ended, 'Bad ending ' + id); ended = id; } };
  // JSON round trip: a save made at the start of any chapter has to be enough to carry on from
  for (const ch of tale.chapters) { chapter = ch.id; if (!ch.ownCard) log.spoken.add(`${who}|card|${ch.title}`); assert(!ended, 'Carried on after ending'); assert.deepEqual(JSON.parse(JSON.stringify(S)), S); await ch.run(g); }
  assert(ended, 'Never ended');
  const F = S.flags;
  if (who === 'vicent') { assert(revealed); assert.equal(ended === 'truth', !!F.met); assert.equal(ended === 'lie', !F.met && !F.dianna && !F.fiancee); assert.equal(ended === 'truth', S.sky === 0, 'Rain is wrong for ' + ended); }
  if (who === 'lisa' && ended !== 'almost') assert(S.notes.length >= 2, 'Knew without noticing anything');
  if (who === 'niko') assert.equal(ended === 'ran', !F.call);
  if (who === 'hatim') { assert.equal(ended === 'whole', S.sky === 0); HATIM.forEach(f => assert(f.test(said), 'Never mentions ' + f)); }
  const R = tale.recap(ended); assert(Array.isArray(S[R.from]) && R.head && R.empty);
  [tale.endings[ended].title, tale.endings[ended].line, R.head, R.empty, ...S[R.from].map(w => w.truth || w)].forEach(t => log.spoken.add(`${who}|end|${t}`));
  log.ends[ended] = (log.ends[ended] || 0) + 1; log.words.push(words);
}

// Hatim's favourites have to come up however his night is played
const HATIM = [/crows/, /favourite car/, /Yakuza 0/, /tiramisu/, /basketball/, /Frieren/, /The Day I Die/, /science/, /I love my wife/, /smartest human being in history/, /women worship him/];
global.Sound = Sound; require('./voices/hatim-sounds.js');
Object.entries(Story.tales).forEach(([who, t]) => t.chapters.forEach(c => require(`./voices/${who}-${c.id}.js`)));

(async () => {
  const ids = Object.values(Story.tales).flatMap(t => Object.keys(t.endings)); assert.equal(new Set(ids).size, ids.length, 'Two endings share an id');
  for (const [who, tale] of Object.entries(Story.tales)) {
    const log = { offered: new Set(), picked: new Set(), lines: new Set(), spoken: new Set(), ends: {}, words: [] };
    for (let i = 0; i < PLAYS; i++) await playOnce(who, tale, who === 'vicent' && i % 2 === 1, log);
    const mute = [...log.spoken].filter(k => !Sound.has(k)); if (mute.length) console.log(`   ${who}: ${mute.length} of ${log.spoken.size} have no recording yet`);
    const never = [...log.offered].filter(o => !log.picked.has(o)); assert.deepEqual(never, [], 'Never tried: ' + never);
    assert.deepEqual(Object.keys(log.ends).sort(), Object.keys(tale.endings).sort(), who + ': some endings cannot be reached');
    console.log(`ok ${who}: ${PLAYS} plays, ${log.offered.size} outcomes all tried, ${log.lines.size} lines, ${Math.min(...log.words)}-${Math.max(...log.words)} words a play`, log.ends);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
