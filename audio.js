// Music, rain and effects are synthesised here. The voices, and Hatim's music and effects, are recordings in voice-*.js.
const Sound = (() => {
  let ac, out, music, rainGain, rainLow, dripGain, verb, noise, muted = false;
  let track = null, timer = null, rainLevel = 0.35, indoor = true, rainOn = false;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function build(ctx) {
    ac = ctx;
    out = ac.createGain(); const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.8; music.connect(out);
    const n = ac.sampleRate * 3; noise = ac.createBuffer(1, n, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 2, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.3; verb.connect(wet); wet.connect(out);
    // rain: a wide hiss for the street and a low rumble for the roof
    rainGain = ac.createGain(); rainGain.gain.value = 0; rainGain.connect(out);
    rainLow = ac.createBiquadFilter(); rainLow.type = 'lowpass'; rainLow.frequency.value = 900; rainLow.connect(rainGain);
    for (const [rate, g] of [[1, 0.5], [0.37, 0.7]]) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; const v = ac.createGain(); v.gain.value = g; s.connect(v); v.connect(rainLow); s.start(); }
  }

  /* ---------- recordings: base64 in a script, because a page opened by double-click can't fetch files ---------- */
  const clips = {}, buffers = {}, loads = {}; let speaking = null;
  function load(src) {
    return loads[src] || (loads[src] = new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = () => { delete loads[src]; done(); }; document.head.append(s); }));
  }
  async function buffer(name) { // null when there is no such recording: the game carries on without it
    if (!clips[name]) await Promise.all(Object.values(loads)); if (!clips[name]) return null;
    try { return await ac.decodeAudioData(Uint8Array.from(atob(clips[name]), c => c.charCodeAt(0)).buffer); } catch { return null; }
  }
  const kept = name => buffers[name] || (buffers[name] = buffer(name)); // music and effects repeat; spoken lines aren't worth the memory
  function hush() {
    const v = speaking; if (!v) return; speaking = null; music.gain.setTargetAtTime(0.8, ac.currentTime, 0.4);
    if (v.src) { v.gain.gain.setTargetAtTime(0, ac.currentTime, 0.03); v.src.stop(ac.currentTime + 0.2); } if (v.done) v.done();
  }
  // Speaks recordings one after another. Settles when the last one ends or something hushes it.
  async function voice(names) {
    if (!ac) return; hush(); const v = speaking = {};
    for (const name of names) {
      const b = await buffer(name); if (speaking !== v) return; if (!b) continue;
      music.gain.setTargetAtTime(0.4, ac.currentTime, 0.15); v.src = ac.createBufferSource(); v.gain = ac.createGain(); v.src.buffer = b; v.src.connect(v.gain); v.gain.connect(out);
      await new Promise(done => { v.done = v.src.onended = done; v.src.start(); }); if (speaking !== v) return; v.src = null;
    }
    hush();
  }

  /* ---------- instruments: t is absolute time, bus is where it goes ---------- */
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function osc(bus, type, f, t, a, peak, d, cut, wet) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); env(g, t, a, peak, d);
    let last = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(80, cut * 0.35), t + a + d); o.connect(l); last = l; }
    last.connect(g); g.connect(bus); if (wet) g.connect(verb); o.start(t); o.stop(t + a + d + 0.05); return o;
  }
  function hiss(bus, t, a, peak, d, type, f, q = 0.7, wet) {
    const s = ac.createBufferSource(); s.buffer = noise; const l = ac.createBiquadFilter(), g = ac.createGain(); l.type = type; l.frequency.value = f; l.Q.value = q;
    env(g, t, a, peak, d); s.connect(l); l.connect(g); g.connect(bus); if (wet) g.connect(verb); s.start(t, Math.random() * 2); s.stop(t + a + d + 0.05);
  }
  const I = {
    bass(b, t, m, d = 0.5, v = 0.42) { osc(b, 'triangle', hz(m), t, 0.008, v, d, 900); osc(b, 'sine', hz(m), t, 0.01, v * 0.7, d * 1.1); hiss(b, t, 0.001, v * 0.12, 0.03, 'bandpass', 1400); },
    keys(b, t, ms, d = 1.6, v = 0.07) { ms.forEach((m, i) => { const at = t + i * 0.012; osc(b, 'sine', hz(m), at, 0.008, v, d, 0, 1); osc(b, 'sine', hz(m) * 2, at, 0.004, v * 0.25, d * 0.4); osc(b, 'triangle', hz(m), at, 0.006, v * 0.35, d * 0.7, 1500); }); },
    vibes(b, t, m, v = 0.07) { osc(b, 'sine', hz(m), t, 0.004, v, 1.8, 0, 1); osc(b, 'sine', hz(m) * 4, t, 0.002, v * 0.18, 0.4, 0, 1); },
    organ(b, t, ms, d = 0.12, v = 0.055) { ms.forEach(m => [1, 2, 3].forEach((h, i) => osc(b, 'sine', hz(m) * h, t, 0.006, v / (i + 1), d, 0, 1))); },
    flute(b, t, m, d = 0.2, v = 0.12) { const o = osc(b, 'triangle', hz(m), t, 0.02, v, d, 3200, 1); o.frequency.setValueAtTime(hz(m) * 0.97, t); o.frequency.linearRampToValueAtTime(hz(m), t + 0.03); hiss(b, t, 0.01, v * 0.22, d * 0.6, 'bandpass', hz(m) * 2, 3, 1); },
    sax(b, t, m, d = 1, v = 0.1) {
      const f = hz(m), o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; l.type = 'lowpass'; l.Q.value = 2.5; l.frequency.setValueAtTime(500, t); l.frequency.linearRampToValueAtTime(1700, t + 0.12); l.frequency.linearRampToValueAtTime(800, t + d);
      for (const q of [o, o2]) { q.frequency.setValueAtTime(f * 0.965, t); q.frequency.linearRampToValueAtTime(f, t + 0.09); }
      vib.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.6, d * 0.7)); vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      const h = ac.createGain(); h.gain.value = 0.25; o2.connect(h); h.connect(l); o.connect(l); l.connect(g); g.connect(b); g.connect(verb);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.07); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
      for (const q of [o, o2, vib]) { q.start(t); q.stop(t + d + 0.05); }
    },
    ride(b, t, v = 0.05) { hiss(b, t, 0.001, v, 0.22, 'highpass', 7600); osc(b, 'square', 5230, t, 0.001, v * 0.05, 0.12); },
    hat(b, t, v = 0.05) { hiss(b, t, 0.001, v, 0.035, 'highpass', 8500); },
    brush(b, t, v = 0.05, d = 0.24) { hiss(b, t, d * 0.45, v, d, 'bandpass', 3400, 0.6); },
    kick(b, t, v = 0.5) { const o = osc(b, 'sine', 120, t, 0.002, v, 0.2); o.frequency.exponentialRampToValueAtTime(42, t + 0.1); },
    snare(b, t, v = 0.2) { hiss(b, t, 0.001, v, 0.13, 'bandpass', 2100, 0.5, 1); osc(b, 'triangle', 190, t, 0.001, v * 0.7, 0.08); },
    snap(b, t, v = 0.3) { hiss(b, t, 0.001, v, 0.045, 'bandpass', 2300, 3, 1); hiss(b, t + 0.012, 0.001, v * 0.6, 0.03, 'bandpass', 1500, 4, 1); },
  };

  /* ---------- the tunes: play(step, time) is called for every eighth note ---------- */
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const TUNES = {
    // A quiet trio in D minor, half asleep
    bar: { bpm: 74, swing: 0.62, len: 64, play(b, s, t, q) {
      const bar = s >> 3, e = s & 7, R = [38, 43, 40, 45, 38, 46, 43, 45][bar], CH = [[53,57,60,64],[53,58,62,65],[52,55,58,62],[49,55,58,64],[53,57,60,64],[53,57,62,65],[55,58,62,65],[49,55,59,64]][bar];
      if (e === 0) I.bass(b, t, R, q * 2.6); if (e === 4) I.bass(b, t, R + (bar % 2 ? 7 : 3), q * 1.8, 0.36); if (e === 7 && bar % 2) I.bass(b, t, [38,43,40,45,38,46,43,45][(bar + 1) % 8] + 1, q * 0.8, 0.28);
      if (e === 0 || (e === 5 && bar % 2)) I.keys(b, t + 0.02, CH, e ? 0.8 : 2.4, e ? 0.035 : 0.055);
      if (e % 2 === 0) I.brush(b, t, e % 4 === 2 ? 0.06 : 0.035); if (e % 4 === 2) I.hat(b, t, 0.03);
      if (Math.random() < (bar % 4 > 1 ? 0.26 : 0.1)) I.vibes(b, t, pick([74, 77, 79, 81, 84, 86]), 0.045);
    } },
    // Fast, rude and minor. For chairs.
    fight: { bpm: 172, swing: 0.6, len: 96, play(b, s, t, q) {
      const bar = s >> 3, e = s & 7, deg = [0,0,0,0,5,5,0,0,7,5,0,7][bar], R = 41 + deg;
      const walk = [0, null, 3, 5, null, 7, 10, 6][e]; if (walk !== null) I.bass(b, t, R + walk, q * 0.95, 0.44);
      if (e === 0 || e === 5) I.kick(b, t, 0.42); if (e === 2 || e === 6) I.snare(b, t, 0.17); if (e === 7 && bar % 4 === 3) I.snare(b, t, 0.12); if (e % 2 === 0 || e === 3 || e === 7) I.ride(b, t, 0.05);
      if (e === 3 || (e === 6 && bar % 2)) I.organ(b, t, [R + 15, R + 19, R + 22, R + 26], 0.1, 0.045);
      const L = { 0: [[0,72],[1,75],[3,72],[4,77]], 1: [[2,75],[3,72],[5,70]], 2: [[0,68],[1,72],[3,75],[4,78],[5,77]], 3: [[1,75],[3,72]] }[bar % 4];
      for (const [k, m] of L) if (k === e) I.flute(b, t, m + (deg === 5 ? 5 : deg === 7 ? 2 : 0), q * 1.3, 0.1);
    } },
    // Bass and fingers, nobody else left in the room
    rain: { bpm: 88, swing: 0.6, len: 32, play(b, s, t, q) {
      const bar = s >> 3, e = s & 7, L = [[45,null,null,45,null,48,47,null],[43,null,null,43,null,41,null,40],[45,null,52,null,50,null,48,null],[41,null,null,40,null,null,null,44]][bar];
      if (L[e] !== null) I.bass(b, t, L[e], q * 1.5, 0.46); if (e === 2 || e === 6) I.snap(b, t, 0.2);
      if (bar === 3 && e === 4) I.keys(b, t, [56, 62, 65, 71], 2.6, 0.03); if (bar === 1 && e === 4) I.keys(b, t, [57, 60, 64], 2.4, 0.024);
    } },
    // A saxophone two streets away
    after: { bpm: 58, swing: 0.55, len: 64, play(b, s, t, q) {
      const bar = s >> 3, e = s & 7, R = [41,40,38,43,41,40,45,40][bar], CH = [[57,60,64,67],[55,59,62,66],[53,57,60,64],[53,57,59,64],[57,60,64,67],[56,59,62,64],[55,60,64,69],[56,59,62,65]][bar];
      if (e === 0) { I.bass(b, t, R, q * 5, 0.32); I.keys(b, t, CH, 3.6, 0.05); } if (e === 5) I.bass(b, t, R + 7, q * 2, 0.2); if (e % 4 === 2) I.brush(b, t, 0.04, 0.4);
      const M = [[[1,64,1],[2,67,1],[3,72,3]],[[0,71,2],[3,66,1],[4,67,3]],[[1,65,1],[2,69,2],[5,72,1],[6,74,2]],[[0,71,4]],[[1,69,1],[2,72,1],[3,76,3]],[[0,74,2],[3,71,1],[4,68,3]],[[0,72,2],[2,69,3],[6,67,1]],[[0,68,5]]][bar];
      for (const [k, m, d] of M) if (k === e) I.sax(b, t, m, d * q * 1.05, 0.075);
    } },
    // Her: four notes and a lot of room
    her: { bpm: 50, swing: 0.5, len: 32, play(b, s, t) {
      const N = { 0: 69, 3: 76, 6: 72, 9: 71, 16: 67, 19: 74, 22: 71, 25: 64 }; if (N[s]) I.vibes(b, t, N[s], 0.13);
      if (s === 0) I.keys(b, t, [45, 52, 60], 6, 0.045); if (s === 16) I.keys(b, t, [43, 50, 59], 6, 0.045);
    } },
    hill: { clip: 'hill' }, // Hatim's, recorded
  };

  // A small pump that schedules a little ahead of the clock. Used live and by the offline check.
  function schedule(tr, until) {
    while (tr.next < until) { const q = 30 / tr.t.bpm, off = tr.step % 2 ? (tr.t.swing - 0.5) * 2 * q : 0; tr.t.play(tr.bus, tr.step % tr.t.len, tr.next + off, q); tr.next += q; tr.step++; }
  }
  function playMusic(name, fadeTime = 1.6) {
    if (!ac || (track && track.name === name)) return;
    if (track) { const b = track.bus; b.gain.cancelScheduledValues(ac.currentTime); b.gain.setValueAtTime(b.gain.value, ac.currentTime); b.gain.linearRampToValueAtTime(0, ac.currentTime + fadeTime); const s = track.src; setTimeout(() => { if (s) s.stop(); b.disconnect(); }, fadeTime * 1000 + 3500); track = null; }
    if (!name) return;
    const bus = ac.createGain(); bus.connect(music); bus.gain.setValueAtTime(0, ac.currentTime); bus.gain.linearRampToValueAtTime(1, ac.currentTime + Math.min(fadeTime, name === 'fight' ? 0.05 : fadeTime));
    const mine = track = { name, t: TUNES[name], bus, step: 0, next: ac.currentTime + 0.1 };
    if (mine.t.clip) kept(mine.t.clip).then(b => { if (!b || track !== mine) return; const s = mine.src = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(bus); s.start(); });
  }

  const SFX = {
    shot(t) { hiss(out, t, 0.001, 0.9, 0.16, 'lowpass', 3800, 0.5, 1); hiss(out, t, 0.001, 0.5, 0.6, 'lowpass', 700, 0.5, 1); const o = osc(out, 'sine', 160, t, 0.001, 0.8, 0.28); o.frequency.exponentialRampToValueAtTime(34, t + 0.2); },
    farshot(t) { [0, 0.28, 0.41, 0.95].forEach(d => { hiss(out, t + d, 0.002, 0.28, 0.2, 'lowpass', 800, 0.5, 1); osc(out, 'sine', 80, t + d, 0.002, 0.25, 0.18); }); },
    glass(t) { hiss(out, t, 0.001, 0.4, 0.1, 'highpass', 4200, 0.7, 1); for (let i = 0; i < 16; i++) osc(out, 'sine', 2100 + Math.random() * 5200, t + Math.random() * 0.35, 0.001, 0.055, 0.12 + Math.random() * 0.4, 0, 1); },
    door(t) { hiss(out, t, 0.001, 0.5, 0.18, 'lowpass', 420, 0.6, 1); osc(out, 'sine', 70, t, 0.002, 0.6, 0.25); hiss(out, t + 0.1, 0.3, 0.16, 1.2, 'bandpass', 700, 0.5); },
    hit(t) { hiss(out, t, 0.001, 0.6, 0.09, 'lowpass', 1400); const o = osc(out, 'triangle', 170, t, 0.001, 0.6, 0.14); o.frequency.exponentialRampToValueAtTime(60, t + 0.1); hiss(out, t + 0.04, 0.001, 0.3, 0.12, 'bandpass', 900, 2, 1); },
    knife(t) { osc(out, 'triangle', 3100, t, 0.001, 0.09, 0.5, 0, 1); hiss(out, t, 0.02, 0.2, 0.09, 'highpass', 3000); hiss(out, t + 0.1, 0.001, 0.4, 0.1, 'lowpass', 600); },
    thunder(t) { hiss(out, t, 0.05, 1.5, 2.8, 'lowpass', 260, 0.6, 1); hiss(out, t + 0.5, 0.3, 1.3, 2.6, 'lowpass', 150, 0.6, 1); },
    glassdown(t) { osc(out, 'sine', 1250, t, 0.001, 0.09, 0.18, 0, 1); hiss(out, t, 0.001, 0.12, 0.03, 'bandpass', 1700); },
    heart(t) { osc(out, 'sine', 54, t, 0.01, 0.6, 0.16); osc(out, 'sine', 48, t + 0.24, 0.01, 0.42, 0.18); },
    choose(t) { osc(out, 'sine', 330, t, 0.004, 0.07, 0.25, 0, 1); osc(out, 'sine', 495, t + 0.03, 0.004, 0.035, 0.3, 0, 1); },
    lights(t) { osc(out, 'sawtooth', 100, t, 0.01, 0.07, 0.3, 700); hiss(out, t, 0.001, 0.12, 0.05, 'highpass', 5000); },
    drip(t) { const o = osc(out, 'sine', 900, t, 0.002, 0.06, 0.1, 0, 1); o.frequency.exponentialRampToValueAtTime(1500, t + 0.07); },
  };

  for (const name of ['crows', 'hoop', 'engine', 'horn', 'shovel']) SFX[name] = () => kept(name).then(b => { if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(out); s.start(); });

  function applyRain(time = 1.5) {
    if (!ac) return; const t = ac.currentTime, v = rainOn ? (indoor ? 0.05 + rainLevel * 0.24 : 0.06 + rainLevel * 0.34) : 0;
    rainGain.gain.setTargetAtTime(rainLevel <= 0 ? 0 : v, t, time / 3); rainLow.frequency.setTargetAtTime(indoor ? 480 + rainLevel * 420 : 2400 + rainLevel * 3200, t, 0.3);
  }

  return {
    start() {
      if (ac) return; build(new (window.AudioContext || window.webkitAudioContext)()); rainOn = true; out.gain.value = muted ? 0 : 0.9; applyRain();
      timer = setInterval(() => { if (track && track.t.play && ac.state === 'running') schedule(track, ac.currentTime + 0.25); if (rainLevel <= 0 && rainOn && Math.random() < 0.03) SFX.drip(ac.currentTime); }, 60);
      document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
    },
    music: playMusic, load, voice, hush, clips: c => Object.assign(clips, c), has: name => name in clips,
    sfx(name) { if (!SFX[name]) throw new Error('No sound ' + name); if (ac && ac.state === 'running') SFX[name](ac.currentTime + 0.01); },
    rain(level, inside) { rainLevel = level; if (inside !== undefined) indoor = inside; applyRain(level <= 0 ? 5 : 1.5); },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.05); },
    // Renders a tune or effect to a buffer so it can be measured without speakers.
    async measure(name, seconds) {
      const ctx = new OfflineAudioContext(1, 44100 * seconds, 44100); build(ctx); out.gain.value = 0.9;
      if (TUNES[name]) { const bus = ac.createGain(); bus.connect(music); schedule({ t: TUNES[name], bus, step: 0, next: 0.05 }, seconds); } else if (name === 'rain-full') { rainGain.gain.value = 0.4; rainLow.frequency.value = 5600; } else SFX[name](0.05);
      const d = (await ctx.startRendering()).getChannelData(0); let peak = 0, sum = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; } ac = null;
      return { name, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4) };
    },
    tunes: Object.keys(TUNES), effects: Object.keys(SFX),
  };
})();
if (typeof module !== 'undefined') module.exports = Sound;
