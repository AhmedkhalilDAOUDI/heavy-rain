// Everything on screen behind the text is drawn here, in code, as gothic pixel art.
// Shapes are painted small, about 300 lines tall, then every pixel is matched to one fixed palette with a dither.
// Logical space: 720 units tall, x = 0 is the centre of the screen, width follows the window.
const Art = (() => {
  const INK = '#07060c';
  // Each material runs from its darkest shadow to its brightest light.
  const R = {
    night: ['#07060c', '#100c18', '#1c1830', '#302c50', '#5a5c8c'], stone: ['#15131f', '#262433', '#3b3a4b', '#5a5a6a', '#8a8992'],
    violet: ['#140f22', '#251a3a', '#3c2a55', '#5e4478', '#8f72a6'], blue: ['#0b1224', '#152444', '#264470', '#4574a0', '#8fc0d6'],
    blood: ['#200610', '#450a16', '#7a121e', '#b0242a', '#e25a42'], wood: ['#160a0c', '#2c1614', '#4c281c', '#7a4628', '#b07440'],
    gold: ['#3a240e', '#6e4a18', '#a67a26', '#dcae3e', '#fbe48c'], fire: ['#7a121e', '#b84a1c', '#e8862c', '#fbcf5c', '#fff6cc'],
    skin: ['#40222a', '#74443c', '#ac7058', '#dca27e', '#f8d6b4'], pale: ['#48303e', '#80586a', '#bc8c88', '#ecc6ae', '#fff0de'],
    ghost: ['#33465a', '#5c7488', '#93abb8', '#c6d8de', '#f2faf8'], bone: ['#3f3438', '#75655e', '#ab9a84', '#d8caaa', '#f8efd4'],
    moss: ['#0a1614', '#142a24', '#264638', '#487050', '#86a872'], teal: ['#08161e', '#102c36', '#1e4c56', '#3a7a7c', '#86b8a8'],
    auburn: ['#1e080c', '#451216', '#7a2418', '#b44c26', '#ee9450'], blond: ['#3a2a1c', '#6e5230', '#a88448', '#d8bc74', '#fbedb4'],
    silver: ['#35343f', '#5e5e6a', '#94949c', '#c8c8c8', '#f6f4ec'], brown: ['#0e080a', '#22120f', '#40241a', '#6a4228', '#a07042'],
    yellow: ['#4a2c0c', '#865614', '#c48a1e', '#edbc3c', '#fff08c'], olive: ['#12160f', '#262c1a', '#424a2a', '#66703e', '#98a060'],
  };
  const EXTRA = ['#d63c30', '#4a8c5c', '#8fd08c', '#101a30', '#d4ecf0', '#ffffff', '#6a86a0'];

  // What the story can change about the picture.
  const state = {
    scene: 'black', speaker: null, rain: 0.35, glasses: true, smile: 1, lisaEyes: 1,
    num: 5, lid: 1, eye: false, hold: false, place: 'bar', left: 'vicent', right: 'lisa', leftIs: '', rightIs: '', outside: '', // hold: the moment before the blow
  };
  let cv, out, cx, W = 1280, B = 1280, scale = 1, // W is the visible width, B is how far backgrounds reach each side
     now = 0, since = 0, flash = 0, shake = 0, eyeMix = 0;
  let cam = { x: 0 }, fade = 1, calm = false, rainNow = 0.35, stills = {};
  const paths = {};
  const path = d => paths[d] || (paths[d] = new Path2D(d));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const wave = (speed, seed = 0) => calm ? 0 : Math.sin(now * speed + seed);

  /* ---------- small drawing helpers ---------- */
  const fill = (d, color) => { cx.fillStyle = color; cx.fill(typeof d === 'string' ? path(d) : d); };
  const line = (d, color, w = 2) => { cx.strokeStyle = color; cx.lineWidth = w; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.stroke(typeof d === 'string' ? path(d) : d); };
  const rect = (x, y, w, h, color) => { cx.fillStyle = color; cx.fillRect(x, y, w, h); };
  const poly = (pts, color) => {
    cx.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? cx.lineTo(pts[i], pts[i + 1]) : cx.moveTo(pts[0], pts[1]);
    cx.closePath(); cx.fillStyle = color; cx.fill();
  };
  const oval = (x, y, rx, ry, color, rot = 0) => { cx.beginPath(); cx.ellipse(x, y, rx, ry, rot, 0, 7); cx.fillStyle = color; cx.fill(); };
  const ring = (x, y, rx, ry, color, w) => { cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, 0, 7); cx.strokeStyle = color; cx.lineWidth = w; cx.stroke(); };
  const at = (x, y, s, rot, fn, flip = 1) => { cx.save(); cx.translate(x, y); cx.scale(s * flip, s); cx.rotate(rot); fn(); cx.restore(); };
  const clip = (d, fn) => { cx.save(); cx.clip(typeof d === 'string' ? path(d) : d); fn(); cx.restore(); };
  const glow = (x, y, r, rgb, a) => {
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
    cx.save(); cx.globalCompositeOperation = 'screen'; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.restore();
  };
  const soft = (x, y, rx, ry, color, a = 1, rot = 0) => { // a brushed shadow or light, which the dither breaks up
    cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(rx, ry); const g = cx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, color); g.addColorStop(0.45, color + 'a0'); g.addColorStop(1, color + '00'); cx.globalAlpha *= a; cx.fillStyle = g; cx.fillRect(-1, -1, 2, 2); cx.restore();
  };
  const vgrad = (y0, y1, ...stops) => { const g = cx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const hgrad = (x0, x1, ...stops) => { const g = cx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  // On narrow screens, shrink the figures around a point so nobody is cropped out. Backgrounds stay full size.
  const fit = (mid, half, y, fn, lift = 0) => { const k = Math.min(1, W / 2 / half); cx.save(); if (k < 1) { cx.translate(0, y - lift); cx.scale(k, k); cx.translate(-mid, -y); } fn(); cx.restore(); };
  // Whatever never moves is painted once and kept.
  function still(key, fn) {
    const reach = B + 260; let c = stills[key];
    if (!c) {
      if (Object.keys(stills).length > 9) stills = {};
      c = stills[key] = document.createElement('canvas'); c.width = Math.ceil(reach * 2 * scale); c.height = Math.ceil(720 * scale);
      const main = cx; cx = c.getContext('2d'); cx.setTransform(scale, 0, 0, scale, reach * scale, 0); fn(); cx = main;
    }
    cx.drawImage(c, -reach, 0, c.width / scale, c.height / scale);
  }

  /* ---------- the title's lettering: stems, blades and spurs ---------- */
  const stem = (x, w = 2.1) => [x, 0, x + w, 0, x + w * 0.76, 0.5, x + w * 0.76, 5.5, x + w, 6, x, 6, x + w * 0.24, 5.5, x + w * 0.24, 0.5];
  const GLYPH = {
    H: [4.9, stem(0), stem(2.8), [1, 2.7, 3.6, 2.7, 3.6, 3.15, 1, 3.15], [2.45, 2.2, 2.95, 2.9, 2.45, 3.65, 1.95, 2.9]],
    E: [3.7, stem(0), [0.9, 0, 3.2, -0.15, 3.5, 1.5, 2.7, 0.6, 0.9, 0.5], [0.9, 2.72, 2.2, 2.72, 2.7, 2.1, 2.7, 3.8, 2.2, 3.15, 0.9, 3.15], [0.9, 5.5, 2.7, 5.4, 3.7, 4.3, 3.4, 6.15, 0.9, 6]],
    A: [4.8, [2, -0.35, 2.4, 0.4, 0.95, 5.55, 1.5, 6, -0.3, 6, 0.35, 5.55], [1.9, -0.5, 2.7, 0, 4.4, 5.55, 5, 6, 2.6, 6, 3.15, 5.55, 1.7, 1], [1, 3.7, 3.1, 3.7, 3.2, 4.1, 0.9, 4.1]],
    V: [4.3, [-0.3, 0, 1.9, 0, 1.4, 0.45, 2.6, 4.4, 2.15, 6.5, 0.3, 0.45], [2.15, 6.5, 2.1, 5, 3.4, 0.45, 2.9, 0, 4.6, 0, 3.95, 0.45]],
    Y: [4.2, [-0.3, 0, 1.8, 0, 1.35, 0.45, 2.6, 3.1, 1.5, 3.4, 0.25, 0.45], [2.4, 3.3, 2.1, 2.8, 3.25, 0.45, 2.75, 0, 4.4, 0, 3.75, 0.45], [1.5, 3.1, 2.6, 2.9, 2.6, 6, 2.05, 8.2, 1.5, 6]],
    R: [4.4, stem(0), [1, 0, 2.7, 0, 3.7, 0.8, 3.7, 2.3, 2.7, 3.2, 1, 3.2, 1, 2.75, 2.1, 2.7, 2.6, 2.2, 2.6, 0.95, 2.1, 0.48, 1, 0.48], [1.6, 3, 2.7, 3, 4, 5.6, 5.6, 7.4, 3.5, 6.4, 2.9, 5.5]],
    I: [2.1, stem(0)],
    N: [4.8, [0, 0, 1.5, 0, 1.05, 0.7, 1.05, 5.5, 1.5, 6, 0, 6, 0.5, 5.5, 0.5, 0.7], [0.3, 0, 1.7, 0, 4.2, 4.7, 4.2, 6.9, 3.6, 6.1], [3.65, 5.4, 3.65, 0.45, 3.1, 0, 4.8, 0, 4.2, 0.45, 4.2, 5.4]],
  };
  function word(str, x, y, u, color) {
    for (const ch of str) { const [w, ...loops] = GLYPH[ch]; for (const p of loops) poly(p.map((v, i) => i % 2 ? y + v * u : x + v * u), color); x += (w + 0.4) * u; }
  }

  /* ---------- hair: a mass, then its strands ---------- */
  // a and b are the two edges of the hair, each one bezier curve from the parting to the tips. curl: how much it waves.
  function mane(a, b, n, r, w = 4, seed = 1, sheen = 0.24, curl = 0) {
    const pt = (p, u, ph) => { const m = 1 - u, c = [m * m * m, 3 * m * m * u, 3 * m * u * u, u * u * u], q = Math.sin(u * 9 + ph) * curl * u; return [c[0] * p[0] + c[1] * p[2] + c[2] * p[4] + c[3] * p[6] + q, c[0] * p[1] + c[1] * p[3] + c[2] * p[5] + c[3] * p[7] + q * 0.25]; };
    const run = (p, u0, u1, ph, color, wd) => { cx.beginPath(); const k = Math.max(2, Math.ceil((u1 - u0) * 14)); for (let i = 0; i <= k; i++) { const q = pt(p, u0 + (u1 - u0) * i / k, ph); i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); } cx.strokeStyle = color; cx.lineWidth = wd; cx.stroke(); };
    cx.beginPath(); for (let i = 0; i <= 14; i++) cx.lineTo(...pt(a, i / 14 * 0.97, seed)); for (let i = 14; i >= 0; i--) cx.lineTo(...pt(b, i / 14 * 0.97, seed + 1)); cx.closePath(); cx.fillStyle = r[1]; cx.fill(); cx.lineCap = 'round'; cx.lineJoin = 'round';
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = rnd(seed + i * 3.7), ph = seed + t + (rnd(seed + i * 2) - 0.5) * 0.7, p = a.map((v, k) => v + (b[k] - v) * t + (k > 1 ? (rnd(seed + i * 8 + k) - 0.5) * (k > 5 ? 26 : 8) : 0)), wd = w * (0.6 + rnd(seed + i) * 0.7), c = r[q < 0.36 ? 0 : q < 0.7 ? 1 : 2];
      run(p, 0, 0.78, ph, c, wd); run(p, 0.76, 1, ph, c, wd * 0.5); if (q < 0.24) continue;
      const from = sheen + (rnd(seed + i * 5) - 0.5) * 0.07; run(p, from - 0.06, from + 0.12, ph, r[2], w * 0.6); run(p, from, from + 0.07, ph, r[q > 0.66 ? 4 : 3], w * 0.5);
      if (q > 0.5) { run(p, 0.56, 0.72, ph, r[2], w * 0.5); if (curl) run(p, 0.6, 0.66, ph, r[3], w * 0.45); }
    }
  }

  /* ---------- portraits: all drawn facing right, flipped when needed ---------- */
  const HIS = 'M8,-98 C36,-100 57,-82 60,-56 C61,-47 57,-42 58,-37 C61,-24 73,-7 83,10 C86,17 80,20 70,20 C67,22 67,25 69,28 C75,31 77,35 73,38 C70,40 70,42 73,45 C75,50 70,54 65,55 C62,59 65,65 63,72 C60,84 48,92 36,89 C18,84 2,68 -8,50 L-20,60 L-46,50 L-46,-80 Z';
  const HERS = 'M2,-94 C32,-97 52,-76 54,-50 C54,-41 50,-35 51,-29 C54,-17 66,-4 74,6 C76,11 70,14 61,15 C59,18 61,20 65,23 C70,26 70,30 65,32 C68,35 68,39 64,42 C60,45 57,47 58,52 C60,60 57,68 51,73 C42,80 28,76 16,68 C0,58 -10,48 -16,36 L-46,30 L-46,-80 Z';
  const NECK = 'M4,54 L34,84 C32,104 38,118 50,130 C42,158 16,172 -8,168 C-32,162 -48,138 -52,112 L-52,40 Z';

  function eyeball(x, y, iris, r, o = {}) {
    if (o.closed) { line(`M${x - 15},${y + 1} C${x - 7},${y + 8} ${x + 4},${y + 7} ${x + 10},${y + 1}`, INK, 4.4); line(`M${x - 10},${y + 6} l-6,6 M${x - 2},${y + 8} l-3,7 M${x + 5},${y + 6} l1,6`, INK, 2.6); return; }
    const u = o.lash ? 11 : 8.5, shape = `M${x - 17},${y + 3} C${x - 9},${y - u} ${x + 4},${y - u - 1} ${x + 11},${y - 4} L${x + 9},${y + 6} C${x + 1},${y + 9} ${x - 9},${y + 8} ${x - 17},${y + 3} Z`;
    fill(shape, '#f6f4ec'); clip(shape, () => { oval(x + 2, y - 0.5, 7.4, 9.4, INK); oval(x + 2.4, y, 6, 8, iris); oval(x + 3.6, y, 2.8, 4.6, INK); rect(x - 0.5, y - 5, 3.4, 3.4, '#ffffff'); rect(x - 20, y - 12, 34, 5.5, r[1]); });
    line(`M${x - 19},${y + 4} C${x - 9},${y - u - 2} ${x + 4},${y - u - 3} ${x + 12},${y - 4}`, INK, o.lash ? 5.4 : 4.4); if (o.lash) line(`M${x - 17},${y + 2} l-8,-5 M${x - 12},${y - 4} l-7,-6 M${x + 11},${y - 5} l5,-5`, INK, 3);
    line(`M${x - 12},${y + 10} C${x - 4},${y + 12} ${x + 4},${y + 11} ${x + 9},${y + 8}`, r[1], 2);
  }
  function face(shape, r, o = {}) {
    const her = shape === HERS;
    fill(NECK, hgrad(-40, 50, r[0], r[1], r[2])); clip(NECK, () => { soft(12, 90, 46, 26, r[0], 0.95, 0.5); line('M-12,70 C2,110 14,140 40,170', r[1], 5); soft(42, 128, 12, 34, r[3], 0.8, -0.25); });
    fill(shape, hgrad(-34, 84, r[1], r[2], r[3], r[3], r[4]));
    clip(shape, () => {
      soft(-14, 30, 36, 60, r[1], 0.8, -0.4); soft(2, -58, 26, 44, r[1], 0.6); soft(24, 84, 56, 17, r[1], 0.95, 0.42);
      if (!her) { soft(30, 34, 11, 32, r[1], 0.95, -0.42); soft(44, 66, 16, 12, r[2], 0.8); }
      soft(41, -25, 27, 15, r[her ? 2 : 1], 0.9, 0.1); soft(61, -26, 7, 13, r[1], 0.55);
      soft(her ? 37 : 40, 4, 18, 12, r[4], 0.95, 0.45); soft(38, -72, 22, 18, r[4], 0.8, 0.5);
      line(her ? 'M53,-46 C51,-22 62,-6 71,5' : 'M59,-48 C57,-26 68,-8 79,8', r[4], 4.6); soft(56, 76, 9, 9, r[4], 0.8);
      if (o.blush) soft(36, 14, 20, 12, o.blush, 0.55, 0.2);
      fill(her ? 'M53,14 C56,8 62,10 62,16 Z' : 'M57,18 C60,9 68,12 68,20 Z', r[2]); oval(her ? 64 : 71, her ? 15 : 18.5, 4.4, 2.4, r[0], -0.2); soft(her ? 58 : 60, her ? 56 : 58, 10, 5, r[1], 0.8);
    });
  }
  function ear(r, x = -20, y = 0) { soft(x - 2, y + 2, 26, 32, r[1], 0.7); fill(`M${x - 12},${y - 10} C${x - 2},${y - 24} ${x + 14},${y - 14} ${x + 11},${y + 4} C${x + 8},${y + 20} ${x - 4},${y + 24} ${x - 8},${y + 16} Z`, r[2]); line(`M${x - 5},${y - 9} C${x + 4},${y - 13} ${x + 8},${y - 4} ${x},${y + 9}`, r[1], 3); line(`M${x - 9},${y - 11} C${x},${y - 20} ${x + 10},${y - 14} ${x + 10},${y}`, r[3], 2.4); }
  const mouth = r => { fill('M51,40 C58,32 66,29 74,34 C73,38 64,40 57,41 Z', r[1]); fill('M52,40 L72,39 C74,46 66,51 56,48 Z', r[2]); line('M51,40 L72,38', r[0], 3); line('M60,44 L68,43', r[4], 2); };
  const SHOULDERS = 'M-196,440 C-192,280 -146,204 -62,174 L42,154 C104,192 156,246 166,440 Z';
  const LIFT = 46; // how far the shoulders come up to meet the chin
  const body = fn => { cx.save(); cx.translate(0, -LIFT); fn(); cx.restore(); };
  function coat(r, o = {}) {
    fill(SHOULDERS, hgrad(-190, 150, r[0], r[1], r[1], r[2], r[3]));
    clip(SHOULDERS, () => { soft(-40, 190, 120, 40, r[0], 0.9);
      for (const d of ['M-120,236 C-108,300 -112,370 -120,440', 'M-70,200 C-52,280 -58,360 -62,440', 'M84,208 C96,280 94,360 96,440', 'M-160,300 C-150,350 -152,400 -158,440']) line(d, r[0], 6);
      line('M-60,186 C-40,280 -46,360 -50,440', r[2], 4);
      line('M-196,440 C-192,280 -146,204 -62,174', o.rim || '#4574a0', 9);
    });
  }
  const trim = (d, w = 7) => { line(d, R.gold[1], w); line(d, R.gold[3], w * 0.5); };
  const gem = (x, y, c, s = 1) => { oval(x, y, 9 * s, 11 * s, R.gold[2]); oval(x, y, 6 * s, 8 * s, c[2]); oval(x - 1.5 * s, y - 2 * s, 2.4 * s, 3 * s, c[4]); };
  function lace(x, y, s = 1) { // a cravat, falling in folds
    at(x, y, s, 0, () => { fill('M-20,-14 C-6,-24 18,-24 30,-12 L40,30 C46,64 30,96 14,120 C-2,96 -26,70 -24,34 Z', R.bone[2]); fill('M-8,-14 C6,-20 20,-18 28,-10 L36,30 C38,60 24,86 14,104 C6,84 -6,60 -6,34 Z', R.bone[4]); for (const d of ['M2,-6 C0,30 4,60 12,92', 'M18,-8 C20,26 22,50 18,84', 'M-14,0 C-16,30 -10,54 -2,74']) line(d, R.bone[1], 3.4); });
  }

  function vicent(o = {}) {
    const r = o.skin || R.pale, h = R.night, tied = o.tied, c = tied ? R.violet : R.night;
    if (!tied) body(() => { fill('M-104,214 C-124,130 -100,58 -58,22 C-46,84 -14,136 40,174 L10,260 Z', R.blood[1]); fill('M-92,214 C-108,140 -92,82 -60,48 C-44,104 -8,150 34,186 L10,260 Z', R.blood[2]); line('M-104,214 C-124,130 -100,58 -58,22', R.night[3], 8); trim('M-98,212 C-116,132 -94,66 -58,34', 5); });
    body(() => coat(c, { rim: o.rim })); cx.save(); if (!tied && !o.down) mane([20, -96, -84, -156, -140, -30, -160, 226], [0, -60, -44, -30, -40, 60, -40, 200], 36, h, 7, 5, 0.24, 16); cx.restore();
    face(HIS, r);
    body(() => { if (tied) { fill('M-52,190 C-40,150 -24,130 -10,122 C0,160 24,192 52,214 L30,300 Z', c[2]); trim('M-10,122 C0,160 24,192 52,214', 5); } else { fill('M-60,220 C-56,170 -38,130 -22,112 C-8,156 18,190 48,212 L20,300 Z', h[1]); trim('M-22,112 C-8,156 18,190 48,212', 6); }
    lace(42, 176, 1); gem(48, 174, tied ? R.moss : R.blood, 1.1);
    fill(tied ? 'M50,190 C64,156 80,138 92,140 C104,180 104,220 96,268 L52,262 Z' : 'M48,196 C66,146 88,112 106,96 C116,146 116,206 104,270 L52,262 Z', tied ? c[2] : R.blood[2]); trim(tied ? 'M50,190 C64,156 80,138 92,140 C104,180 104,220 96,268' : 'M48,196 C66,146 88,112 106,96 C116,146 116,206 104,270', 6);
    for (let i = 0; i < 3; i++) line(`M${-120 + i * 26},${262 + i * 16} C${-96 + i * 22},${246 + i * 12} ${-80 + i * 20},${270 + i * 10} ${-92 + i * 24},${286 + i * 14}`, R.gold[1], 3); });
    // mouth, brow and eyes
    mouth(r); if (o.smile) line('M52,40 C46,38 43,33 42,28', r[1], 3.4);
    fill('M28,-44 C42,-54 54,-52 64,-42 L61,-37 C52,-44 42,-44 28,-38 Z', INK);
    if (!o.glasses) eyeball(47, -24, o.eye || '#4a8c5c', r, { closed: o.closed, lash: 1 });
    ear(r, -18, -2);
    if (tied) {
      mane([48, -82, -6, -146, -96, -112, -96, -14], [48, -68, 24, -60, -2, -40, -24, 4], 26, h, 5, 9, 0.3);
      mane([-84, -26, -132, 0, -150, 70, -128, 176], [-66, -4, -84, 20, -82, 70, -112, 150], 13, h, 5, 40, 0.3, 14); line('M-94,-26 L-66,2', R.blood[3], 11); line('M-94,-26 L-104,14 M-88,-20 L-92,22', R.blood[2], 6);
    } else {
      mane([47, -84, -16, -156, -122, -104, -122, 60], [48, -70, 22, -64, -8, -48, -26, 30], 32, h, 6, 3, 0.3, 5);
      mane([-74, -50, -124, 20, -96, 110, -124, 220], [-16, -58, -46, 0, -20, 90, -38, 196], 22, h, 6, 21, 0.2, 15);
      mane([18, -96, 48, -88, 16, -10, -2, 128], [30, -92, 50, -76, 18, -20, 14, 100], 5, h, 3.4, 60, 0.3, 8);
    }
    if (o.glasses) {
      line('M44,-28 L-12,-32', R.gold[1], 5); line('M44,-29 L-12,-33', R.gold[3], 2.6);
      oval(55, -22, 14, 21, INK); oval(55, -22, 11, 18, R.blue[0]); ring(55, -22, 14, 21, R.gold[1], 5); ring(55, -22, 14, 21, R.gold[3], 2.6);
      fill('M48,-36 L58,-39 L50,-12 L46,-16 Z', R.blue[3]); oval(52, -32, 2, 4, '#d4ecf0');
    }
  }

  function lisa(o = {}) {
    const r = o.skin || R.pale, h = o.hair || R.auburn, c = o.coat;
    if (o.down) mane([10, -96, -96, -150, -140, 0, -150, 222], [0, -50, -52, -20, -46, 80, -30, 210], 34, h, 7, 5, 0.24, 18);
    body(() => { coat(c || R.blood, { rim: o.rim });
    if (!c) { // blouse, laced bodice, puffed sleeves
      fill('M-62,174 L42,154 C76,176 96,206 106,250 C60,280 -40,284 -104,262 C-98,224 -84,194 -62,174 Z', R.bone[3]); fill('M-62,174 L-20,168 C-34,210 -40,240 -40,276 C-64,274 -88,270 -104,262 C-98,224 -84,194 -62,174 Z', R.bone[1]);
      for (const d of ['M-60,196 C-54,224 -58,250 -60,270', 'M-10,196 C-6,230 -8,254 -10,278', 'M60,184 C70,214 72,240 72,266']) line(d, R.bone[2], 5);
      line('M-104,262 C-40,284 60,280 106,250', R.gold[2], 6);
    } });
    face(HERS, r, { blush: o.blush === undefined ? '#e25a42' : o.blush });
    if (c) body(() => { fill('M-58,214 C-60,168 -46,128 -26,106 C-12,150 16,186 48,206 L24,290 Z', c[2]); line('M-26,106 C-12,150 16,186 48,206', c[4], 5); fill('M46,196 C60,156 78,134 92,130 C104,172 104,222 96,268 L48,262 Z', c[3]); line('M46,196 C60,156 78,134 92,130 C104,172 104,222 96,268', c[4], 4); for (let i = 0; i < 3; i++) gem(50 + i * 4, 262 + i * 46, c, 0.8); });
    else { clip(NECK, () => line('M-52,96 C-20,120 14,122 44,108', INK, 9)); gem(30, 118, R.blood, 0.9); }
    if (o.wound) { oval(10, 340, 46, 34, R.blood[2]); oval(30, 360, 30, 26, R.blood[1]); }
    const lip = o.lip || R.blood; fill('M46,33 C54,24 62,21 70,27 C68,32 62,33 57,33 Z', lip[3]); fill('M46,33 C54,34 62,33 67,37 C66,45 57,47 51,42 Z', lip[2]); line('M56,38 L63,37', lip[4], 2.4); line('M46,33 L66,32', r[0], 2.4);
    if ((o.smile ?? 1) > 0.3) line('M46,33 C41,31 38,27 36,22', r[1], 3);
    line('M18,-44 C30,-57 44,-55 54,-46', h[1], 4.4);
    eyeball(41, -21, o.iris || '#a07042', r, { closed: (o.eyes ?? 1) < 0.5, lash: 1 });
    if (o.down) {
      mane([32, -92, -40, -150, -122, -90, -120, 70], [40, -80, -2, -80, -30, -44, -38, 60], 30, h, 6, 3, 0.3, 6);
      mane([-70, -40, -120, 30, -84, 120, -124, 222], [-14, -56, -40, 10, -12, 100, -34, 206], 22, h, 6, 31, 0.2, 18);
    } else { // pinned up at the end of a long shift
      ear(r, -22, 2); oval(-20, 30, 4, 7, R.gold[3]); oval(-20, 40, 3.4, 4, R.gold[4]);
      mane([-96, -128, -150, -110, -140, -40, -92, -46], [-60, -118, -60, -100, -64, -70, -76, -54], 16, h, 6, 50, 0.3);
      mane([38, -88, -6, -142, -96, -118, -98, -44], [40, -80, 2, -80, -24, -52, -38, -4], 28, h, 5, 9, 0.3);
      mane([-46, -20, -66, 10, -40, 40, -58, 104], [-34, -10, -46, 14, -26, 44, -36, 92], 6, h, 4, 70, 0.4, 10); line('M-98,-70 L-72,-108', R.gold[3], 5); gem(-70, -112, R.blood, 0.7);
    }
    mane([18, -96, 44, -92, 20, -34, -2, 44], [32, -90, 46, -80, 24, -40, 12, 22], 6, h, 4, 62, 0.35, 9);
  }
  // The month before: her own coat, her own two eyes. Afterwards: neither.
  const girl = o => lisa({ down: 1, smile: 0, hair: R.blond, iris: '#94949c', coat: R.yellow, ...o });
  const spectre = () => { glow(0, 0, 330, '147,190,210', 0.55); lisa({ down: 1, smile: 0, eyes: 0, skin: R.ghost, lip: R.ghost, blush: '', hair: R.ghost, coat: R.ghost, rim: '#f2faf8' }); };

  function edith(o = {}) {
    const r = R.skin, h = R.silver; body(() => { coat(R.violet);
    fill('M-150,250 C-120,196 -80,176 -50,166 C-10,214 40,214 70,172 C110,196 136,232 146,270 C80,330 -60,340 -150,250 Z', R.violet[2]); for (let i = 0; i < 11; i++) line(`M${-136 + i * 27},${250 - Math.sin(i / 10 * 3.1) * -26} l-6,34 m6,-34 l8,32`, R.violet[3], 3); });
    face(HERS, r, { blush: '#e25a42' });
    body(() => { fill('M-40,150 C-16,176 20,180 50,150 L62,176 C24,212 -24,206 -54,180 Z', R.bone[3]); line('M-40,150 C-16,176 20,180 50,150', R.bone[4], 4); for (let i = 0; i < 8; i++) { oval(-38 + i * 13, 182 + Math.sin(i / 7 * 3.14) * 18, 6.4, 6.4, R.bone[2]); oval(-39 + i * 13, 180 + Math.sin(i / 7 * 3.14) * 18, 3.4, 3.4, '#ffffff'); } gem(10, 216, R.violet, 1); });
    for (const d of ['M20,-64 C32,-69 44,-65 50,-58', 'M20,-54 C34,-59 44,-56 50,-50', 'M18,-14 L6,-22', 'M18,-8 L4,-9', 'M32,20 C26,34 30,48 38,58', 'M20,28 C16,44 22,58 32,68', 'M50,48 L46,56', 'M14,84 C10,96 12,112 10,124', 'M26,90 C24,104 28,116 28,128']) line(d, r[1], 3);
    line('M46,34 C54,31 60,32 67,31', R.blood[2], 5); if (o.smile) line('M46,34 C41,32 38,28 36,24', r[1], 3);
    line('M22,-42 C34,-52 46,-50 54,-43', h[3], 6); eyeball(42, -21, '#4574a0', r, { closed: o.eyes === 0 });
    line('M30,-24 L-18,-30', R.gold[1], 4); ring(44, -19, 16, 17, R.gold[1], 5); ring(44, -19, 16, 17, R.gold[3], 2.4); line('M36,-30 L42,-34', '#ffffff', 3);
    ear(r, -24, 4); oval(-24, 32, 5, 6, R.bone[4]);
    mane([38, -86, 6, -146, -106, -132, -100, -26], [40, -78, 2, -80, -28, -50, -40, -4], 26, h, 6, 9, 0.35, 5);
    oval(-86, -104, 40, 36, h[1]); for (let i = 0; i < 9; i++) { cx.beginPath(); cx.ellipse(-86, -104, 34 - i * 3.6, 30 - i * 3.2, -0.5, i, i + 3.6); cx.strokeStyle = h[i % 3 + 1]; cx.lineWidth = 4; cx.stroke(); } line('M-126,-126 L-48,-84', R.gold[2], 4); gem(-128, -128, R.violet, 0.8);
    for (let i = 0; i < 4; i++) { ring(38 - i * 17, -86 - i * 6, 10, 10, h[3], 4); ring(-46 - i * 4, -24 + i * 14, 8, 8, h[2], 4); }
  }

  // Everyone else who shaves, or should.
  function man(o) {
    const r = o.skin || R.skin, c = o.coat, h = o.hair; cx.save(); cx.scale(o.wide || 1, 1);
    if (o.long) mane([10, -90, -90, -140, -130, -10, -130, 170], [0, -50, -44, -20, -40, 60, -40, 150], 26, h, 6, 5, 0.24, 14);
    body(() => coat(c)); face(HIS, r);
    if (o.beard) clip('M80,30 L80,140 L-40,140 L-40,-20 L-10,-20 C10,10 24,30 44,30 Z', () => { fill('M-24,-30 C-10,20 8,34 34,36 C46,30 60,28 72,30 L74,58 C78,80 70,108 40,116 C6,112 -24,70 -30,30 Z', h[1]); for (let i = 0; i < 26; i++) { const x = -20 + i * 3.6; line(`M${x},${20 + rnd(i) * 26 + (i > 14 ? 14 : 0)} l${5 + rnd(i + 3) * 6},${18 + rnd(i + 7) * 24}`, h[i % 3 ? 2 : 3], 3); } });
    body(() => { if (o.fur) { for (let i = 0; i < 42; i++) { const t = i / 41, x = -100 + t * 170, y = 196 - Math.sin(t * 3.1) * 14 + rnd(i) * 26; line(`M${x},${y} l${-10 + rnd(i + 2) * 14},${20 + rnd(i + 5) * 14}`, o.fur[1 + i % 3], 8); } }
    else if (o.scarf) { fill('M-52,150 C-30,116 30,120 58,138 C70,156 64,180 50,192 C10,212 -40,204 -58,184 Z', o.scarf[2]); line('M-50,166 C-16,186 30,182 60,160', o.scarf[1], 6); line('M-46,150 C-16,166 26,164 54,146', o.scarf[3], 5); fill('M26,186 L56,176 L66,270 L36,276 Z', o.scarf[1]); }
    else if (o.tie) { lace(42, 180, 0.94); gem(46, 176, o.tie, 1); fill('M-58,220 C-56,176 -40,140 -26,124 C-10,160 16,190 46,214 L20,300 Z', c[2]); fill('M50,196 C64,160 84,140 96,140 C108,180 108,224 100,268 L52,262 Z', c[2]); trim('M-26,124 C-10,160 16,190 46,214', o.gilt || 4); trim('M50,196 C64,160 84,140 96,140 C108,180 108,224 100,268', o.gilt || 4); }
    else { fill('M-58,220 C-56,176 -40,140 -26,124 C-10,160 16,190 46,214 L20,300 Z', c[2]); fill('M46,196 C60,160 78,146 90,146 C102,180 102,224 94,268 L48,262 Z', c[3]); } });
    mouth(r);
    if (o.tash) { fill('M80,24 C66,20 48,28 34,52 C52,44 64,42 80,36 Z', h[1]); line('M72,28 C58,28 46,36 36,50', h[3], 3); }
    if (o.old) for (const d of ['M20,-14 L8,-22', 'M20,-8 L6,-9', 'M34,-64 C44,-67 52,-63 58,-58', 'M32,-74 C42,-77 50,-73 54,-68', 'M36,22 C32,32 32,42 38,50']) line(d, r[1], 3);
    if (o.young) for (const [x, y] of [[46, 0], [54, 5], [48, 10], [61, 2], [40, 5], [55, 13]]) oval(x, y, 2.3, 2.3, r[2]);
    line(o.young ? 'M30,-44 C42,-54 54,-52 62,-45' : 'M28,-41 C42,-50 54,-47 64,-38', (o.brow || h)[1], o.young ? 6 : 9); eyeball(47, -23, o.iris || '#a07042', r); ear(r, -20, 0);
    if (!o.bare) mane([48, -82, 2, -146, -96, -116, -78, 10], [46, -70, 22, -64, -4, -44, -22, -8], 26, h, 5, 9, 0.3, 4);
    if (o.cap) { fill('M58,-62 C60,-116 -20,-140 -72,-106 C-92,-90 -90,-66 -80,-54 L20,-58 Z', o.cap[2]); fill('M-86,-70 C-60,-100 10,-110 56,-80 L58,-62 L20,-58 L-80,-54 Z', o.cap[1]); line('M-60,-108 C-20,-132 36,-118 50,-88', o.cap[3], 5); fill('M12,-66 C44,-76 86,-70 108,-50 C78,-52 48,-50 16,-52 Z', o.cap[0]); line('M20,-62 C50,-70 82,-66 100,-54', o.cap[2], 3); }
    if (o.hat) { fill('M48,-66 C54,-124 32,-164 -8,-150 C-46,-166 -76,-142 -70,-70 Z', o.hat[1]); fill('M48,-66 C54,-124 32,-164 6,-154 C24,-130 26,-100 22,-68 Z', o.hat[2]); fill('M-72,-94 L51,-90 L50,-66 L-71,-70 Z', R.blood[2]); line('M-70,-92 L50,-88', R.gold[2], 3); fill('M-134,-54 C-74,-90 64,-88 124,-54 C64,-46 -64,-40 -134,-54 Z', o.hat[0]); line('M-126,-55 C-72,-80 62,-78 116,-55', o.hat[3], 4); fill('M-60,-96 C-104,-120 -124,-156 -112,-184 C-92,-160 -66,-138 -48,-100 Z', R.blood[3]); line('M-58,-98 C-84,-124 -100,-150 -108,-172', R.blood[4], 2.4); }
    cx.restore();
  }
  function crow(x, y, s, flip = 1, fly = 0) {
    at(x, y, s, 0, () => {
      if (fly) { const w = calm ? -10 : Math.sin(now * 9 + fly) * 20; fill('M-20,0 C-8,-8 10,-8 22,-2 L32,1 L22,4 C8,8 -8,6 -36,8 Z', INK); poly([-8, -2, 8, -2, -4, -26 - w, -24, -32 - w], R.night[1]); return; }
      const peck = calm ? 0 : rnd(Math.floor(now * 1.3) + x) > 0.8 ? 5 : 0;
      fill('M-48,18 L-20,-8 C-10,-22 8,-26 16,-14 C22,0 12,16 -8,18 Z', INK); oval(18, -22 + peck, 11, 10, INK); poly([26, -27 + peck, 46, -19 + peck, 26, -16 + peck], R.stone[2]);
      line('M-2,16 L-4,28 M6,15 L6,28', INK, 3); line('M-26,2 C-14,-8 0,-12 8,-8 M-30,10 C-16,4 -4,2 6,4', R.night[3], 3); oval(21, -24 + peck, 2.6, 2.6, '#d63c30');
    }, flip);
  }
  const flame = (x, y, s = 1, a = 0.6) => {
    const k = 1 + wave(11, x) * 0.16 + wave(17, x + y) * 0.1, w = wave(7, x) * 2 * s; glow(x, y - 6 * s, 74 * s, '255,170,70', a);
    cx.beginPath(); cx.moveTo(x - 5 * s, y); cx.bezierCurveTo(x - 7 * s, y - 9 * s, x - s + w, y - 12 * s, x + w, y - 22 * s * k); cx.bezierCurveTo(x + 2 * s + w, y - 12 * s, x + 7 * s, y - 9 * s, x + 5 * s, y); cx.closePath(); cx.fillStyle = R.fire[2]; cx.fill();
    oval(x, y - 5 * s, 3.2 * s, 6 * s, R.fire[3]); oval(x, y - 3 * s, 1.8 * s, 3.4 * s, R.fire[4]);
  };
  const candle = (x, y, s = 1, lit = true) => { rect(x - 4 * s, y - 12 * s, 8 * s, 20 * s, R.bone[2]); rect(x - 1 * s, y - 12 * s, 4 * s, 20 * s, R.bone[4]); rect(x - 5 * s, y - 9 * s, 3 * s, 9 * s, R.bone[3]); if (lit) flame(x, y - 13 * s, s); else line(`M${x},${y - 12 * s} l0,${-5 * s}`, INK, 2 * s); };
  // Hatim, and one of the eleven
  const digger = () => { line('M-150,420 L-96,-60', R.wood[1], 13); line('M-148,420 L-94,-60', R.wood[3], 5); fill('M-118,-58 L-72,-52 L-64,-122 C-76,-150 -108,-152 -120,-128 Z', R.silver[1]); fill('M-96,-56 L-72,-52 L-64,-122 C-68,-136 -80,-144 -92,-146 Z', R.silver[2]); man({ coat: R.brown, hair: R.brown, beard: 1, cap: R.yellow, scarf: R.blood, iris: '#6a4228' }); crow(-126, 176, 1.35); };
  const genius = () => {
    glow(0, -20, 330, '255,206,110', 0.5); at(0, -20, 1, wave(0.05) * 3, () => { for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, q = i % 2 ? 188 : 224; poly([Math.cos(a) * 134, Math.sin(a) * 134, Math.cos(a + 0.06) * 146, Math.sin(a + 0.06) * 146, Math.cos(a) * q, Math.sin(a) * q, Math.cos(a - 0.06) * 146, Math.sin(a - 0.06) * 146], R.gold[i % 2 ? 2 : 3]); } }); ring(0, -20, 138, 138, R.gold[1], 11); ring(0, -20, 138, 138, R.gold[4], 4);
    man({ coat: R.bone, hair: R.brown, tie: R.blue, gilt: 8, bare: 1 }); mane([54, -70, 30, -152, -120, -150, -108, 50], [46, -70, 10, -76, -34, -40, -46, 56], 34, R.brown, 7, 9, 0.3); mane([30, -94, 64, -84, 58, -52, 40, -30], [44, -88, 70, -70, 62, -56, 54, -44], 5, R.brown, 5, 33, 0.3);
  };
  const blink = n => rnd(Math.floor(now * 5) + n * 77) < 0.035 ? 0 : 1;
  const PORTRAIT = {
    hatim: () => digger(), brother: () => genius(),
    vicent: s => vicent({ glasses: state.glasses, smile: s }),
    daniel: s => vicent({ tied: 1, smile: s }),
    lisa: () => lisa({ smile: state.smile, down: state.offShift, eyes: blink(1) }),
    girl: () => girl({ eyes: blink(2) }), ghost: () => spectre(),
    edith: s => edith({ smile: s, eyes: state.asleep ? 0 : blink(3) }),
    niko: () => { const b = state.place === 'bakery'; man({ young: 1, coat: b ? R.bone : R.olive, hair: R.auburn, cap: b ? R.bone : R.blood, scarf: b ? null : R.teal, iris: '#487050' }); },
    anton: () => man({ coat: R.night, hair: R.brown, tash: 1, hat: R.night, fur: R.brown, wide: 1.1 }),
    father: () => man({ coat: R.stone, hair: R.silver, old: 1, tie: R.violet, beard: 1, long: 1, iris: '#94949c', wide: 1.1 }),
  };

  /* ---------- full figures: joints in, a shaded sprite out ---------- */
  function limb(ax, ay, bx, by, wa, wb, color) {
    const a = Math.atan2(by - ay, bx - ax) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    poly([ax + c * wa, ay + s * wa, bx + c * wb, by + s * wb, bx - c * wb, by - s * wb, ax - c * wa, ay - s * wa], color);
    oval(ax, ay, wa, wa, color); oval(bx, by, wb, wb, color);
  }
  // p: { h:[x,y] head, n:[x,y] neck, p:[x,y] pelvis, a:[elbow,hand], b:[elbow,hand], l:[knee,foot], r:[knee,foot] }
  // o: what they wear, each a material from R. Every part is drawn twice: once fat and black for the outline, then in colour.
  function figure(p, o) {
    const [nx, ny] = p.n, [px, py] = p.p, hx = p.h[0] + (p.n[0] - p.h[0]) * 0.2, hy = p.h[1] + 6, f = o.face || 1;
    const top = o.coat || R.night, legs = o.legs || R.night, boots = o.boots || R.brown, skin = o.skin || R.pale, hair = o.hair || R.night, front = o.style === 'front';
    let edge = false; const E = o.edge || INK;
    const L = (a, b, wa, wb, r) => {
      if (edge) return limb(...a, ...b, wa + 2.4, wb + 2.4, E);
      limb(...a, ...b, wa, wb, r[1]); limb(a[0] + f * wa * 0.32, a[1], b[0] + f * wb * 0.32, b[1], wa * 0.6, wb * 0.55, r[2]); limb(a[0] + f * wa * 0.62, a[1] + 2, b[0] + f * wb * 0.55, b[1] - 2, wa * 0.2, wb * 0.2, r[3]);
    };
    const S = (pts, color) => { poly(pts, edge ? E : color); if (edge) { cx.strokeStyle = E; cx.lineWidth = 4.8; cx.lineJoin = 'round'; cx.stroke(); } };
    const D = (pts, color, w) => { if (edge) return; cx.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? cx.lineTo(pts[i], pts[i + 1]) : cx.moveTo(pts[0], pts[1]); cx.strokeStyle = color; cx.lineWidth = w; cx.lineCap = 'butt'; cx.stroke(); };
    const O = (x, y, rx, ry, color) => oval(x, y, edge ? rx + 2.4 : rx, edge ? ry + 2.4 : ry, edge ? E : color);
    const part = fn => { edge = true; fn(); edge = false; fn(); };
    const leg = q => part(() => { L([px, py], q[0], 14, 10, legs); L(q[0], q[1], 9.5, 7, boots); L([q[1][0], q[1][1] + 1], [q[1][0] + 17 * f, q[1][1] + 4], 6.5, 4, boots); if (o.trim) D([q[0][0] - 8, q[0][1] + 5, q[0][0] + 9, q[0][1] + 5], o.trim[3], 3); });
    const arm = q => part(() => { L([nx, ny + 15], q[0], 11, 8, top); L(q[0], q[1], 8, 6, top); if (o.cuff) L([q[0][0] * 0.3 + q[1][0] * 0.7, q[0][1] * 0.3 + q[1][1] * 0.7], [q[0][0] * 0.14 + q[1][0] * 0.86, q[0][1] * 0.14 + q[1][1] * 0.86], 8, 9, o.cuff); O(q[1][0], q[1][1], 5.6, 6, skin[2]); if (!edge) oval(q[1][0] + 1.4 * f, q[1][1] - 1.4, 3.8, 4, skin[3]); });
    const sway = wave(1.7) * 3, blow = (o.blow || 0) * (14 + wave(6) * 7);
    if (o.style === 'long') part(() => { // hair down his back, in locks
      const b = blow + sway; S([hx - 1 * f, hy - 20, hx - 16 * f, hy - 16, hx - 23 * f, hy + 4, hx - 32 * f - b, hy + 28, hx - 25 * f - b * 0.8, hy + 30, hx - 38 * f - b * 1.6, hy + 54, hx - 25 * f - b, hy + 46, hx - 27 * f - b * 1.3, hy + 68, hx - 15 * f - b * 0.5, hy + 50, hx - 11 * f, hy + 60, hx - 3 * f, hy + 22], hair[1]);
      D([hx - 12 * f, hy - 14, hx - 19 * f, hy + 6, hx - 27 * f - b, hy + 34], hair[4], 2); D([hx - 9 * f, hy - 6, hx - 17 * f, hy + 24, hx - 26 * f - b, hy + 58], hair[3], 3); D([hx - 6 * f, hy + 8, hx - 12 * f, hy + 48], hair[3], 2.4); D([hx - 18 * f, hy + 14, hx - 32 * f - b * 1.4, hy + 48], hair[2], 3);
    });
    arm(p.b);
    if (o.tails) part(() => { // the coat behind him, its lining showing
      S([nx - 16 * f, ny + 30, px + 8 * f, py, px + 12 * f, py + 40, px - 6 * f - blow, py + 66, px - 30 * f - blow * 1.6, py + 56, px - 46 * f - blow * 2, py + 70, px - 30 * f - blow, py + 10], (o.lining || top)[2]);
      S([nx - 24 * f, ny + 26, px - 14 * f, py - 6, px - 14 * f - blow * 0.6, py + 34, px - 34 * f - blow * 1.5, py + 40, px - 52 * f - blow * 2.2, py + 62, px - 40 * f - blow, py + 4], top[1]);
      D([nx - 20 * f, ny + 40, px - 30 * f - blow, py + 14, px - 42 * f - blow * 2, py + 54], top[3], 3);
    });
    leg(p.l); leg(p.r);
    if (o.dress) part(() => {
      const r = o.dress; S([px - 15, py - 24, px + 15, py - 24, px + 30, py + 24, px + 44, py + 76, px + 4, py + 82, px - 40, py + 77, px - 28, py + 20], r[1]); if (edge) return;
      poly([px + 2 * f, py - 24, px + 15 * f, py - 24, px + 30 * f, py + 24, px + 43 * f, py + 76, px + 8 * f, py + 81], r[2]); for (const k of [-24, -8, 12, 28]) D([px + k * 0.35, py - 10, px + k, py + 78], k % 3 ? r[0] : r[3], 3);
      if (o.apron) { poly([px - 6 * f, py - 24, px + 14 * f, py - 24, px + 25 * f, py + 52, px - 2 * f, py + 58], o.apron[3]); D([px + 3 * f, py - 16, px + 9 * f, py + 54], o.apron[1], 3); }
    });
    part(() => { // chest
      const w = o.dress ? 19 : 25; S([nx - w * f, ny + 14, nx - 8 * f, ny + 3, nx + 9 * f, ny + 3, nx + w * f, ny + 15, px + 15 * f, py - 26, px + 17 * f, py + 4, px - 17 * f, py + 4, px - 15 * f, py - 26], top[1]); if (edge) return;
      poly([nx + 1 * f, ny + 4, nx + w * f, ny + 15, px + 15 * f, py - 26, px + 17 * f, py + 4, px + 3 * f, py + 4], top[2]); poly([nx + (w - 8) * f, ny + 11, nx + w * f, ny + 15, px + 14 * f, py - 22, px + 9 * f, py - 24], top[3]);
      if (o.shirt) poly([nx - 1 * f, ny + 4, nx + 11 * f, ny + 4, px + 9 * f, py - 14, px + 2 * f, py - 8], o.shirt[3]); if (o.trim) { D([nx + 11 * f, ny + 4, px + 10 * f, py - 14, px + 11 * f, py + 3], o.trim[3], 2.6); D([nx - 1 * f, ny + 4, px + 2 * f, py - 10], o.trim[2], 2.6); }
      D([px - 17, py - 2, px + 17, py - 2], (o.belt || R.brown)[0], 7); D([px + 2 * f - 4, py - 2, px + 2 * f + 4, py - 2], R.gold[3], 6);
    });
    if (o.skirts) part(() => { S([px - 16 * f, py, px + 16 * f, py, px + 25 * f + blow * 0.3, py + 40, px + 12 * f, py + 36, px + 2 * f, py + 8, px - 14 * f, py + 44, px - 26 * f, py + 40], top[1]); D([px + 14 * f, py + 4, px + 22 * f + blow * 0.3, py + 37], (o.trim || top)[3], 3); D([px - 12 * f, py + 6, px - 20 * f, py + 38], top[2], 4); });
    part(() => { L([hx - 2 * f, hy + 10], [nx, ny + 6], 7, 8, skin); if (o.tails) S([nx + 4 * f, ny + 12, nx + 17 * f, ny - (front ? 18 : 12), nx + 23 * f, ny + 16], (front ? top : o.lining || top)[2]); if (o.tails) S([nx - 2 * f, ny + 13, nx - 19 * f, ny - 17, nx - 26 * f, ny + 18], top[2]); });
    part(() => { // head
      if (front) {
        S([hx - 13, hy - 14, hx + 13, hy - 14, hx + 14, hy + 3, hx + 9, hy + 15, hx + 3, hy + 21, hx - 3, hy + 21, hx - 9, hy + 15, hx - 14, hy + 3], skin[3]);
        if (!edge) { poly([hx - 13, hy - 14, hx - 4, hy - 14, hx - 7, hy + 4, hx - 2, hy + 21, hx - 3, hy + 21, hx - 9, hy + 15, hx - 14, hy + 3], skin[2]); D([hx - 1, hy - 2, hx + 2, hy + 6, hx - 2, hy + 7], skin[1], 2); D([hx - 4, hy + 12, hx + 5, hy + 12], skin[0], 2.2); if (!o.glasses) { D([hx - 9, hy - 4, hx - 3, hy - 4], INK, 3); D([hx + 3, hy - 4, hx + 9, hy - 4], INK, 3); } D([hx - 11, hy - 10, hx - 2, hy - 8], hair[1], 2.6); D([hx + 11, hy - 10, hx + 2, hy - 8], hair[1], 2.6); }
      }
      else {
        S([hx - 9 * f, hy - 16, hx + 8 * f, hy - 16, hx + 14 * f, hy - 6, hx + 14 * f, hy - 1, hx + 20 * f, hy + 6, hx + 14 * f, hy + 8, hx + 15 * f, hy + 13, hx + 11 * f, hy + 20, hx + 1 * f, hy + 18, hx - 9 * f, hy + 8], skin[3]);
        if (!edge) { poly([hx - 9 * f, hy - 16, hx - 1 * f, hy - 16, hx + 3 * f, hy + 2, hx + 7 * f, hy + 20, hx + 1 * f, hy + 18, hx - 9 * f, hy + 8], skin[2]); D([hx + 7 * f, hy - 3, hx + 13 * f, hy - 3], INK, 3.6); D([hx + 5 * f, hy - 8, hx + 14 * f, hy - 8], hair[1], 2.4); D([hx + 10 * f, hy + 12, hx + 15 * f, hy + 12], skin[0], 2.2); }
        if (o.beard) S([hx - 2 * f, hy + 6, hx + 9 * f, hy + 9, hx + 16 * f, hy + 9, hx + 14 * f, hy + 25, hx + 1 * f, hy + 22], o.beard[2]);
      }
      if (!edge && o.glasses) for (const q of front ? [-7, 7] : [10 * f]) { oval(hx + q, hy - 3, 6, 6, R.gold[3]); oval(hx + q, hy - 3, 4, 4, R.blue[0]); rect(hx + q - 2, hy - 5, 2.6, 2.6, R.blue[4]); }
    });
    part(() => { // hair and hats
      const h = hair;
      if (front) { for (const q of [-1, 1]) { const b = q > 0 ? blow * 0.3 : -blow; S([hx, hy - 23, hx + 13 * q, hy - 20, hx + 20 * q, hy - 4, hx + 22 * q, hy + 18, hx + 31 * q + b, hy + 40, hx + 22 * q + b * 0.6, hy + 38, hx + 24 * q + b, hy + 60, hx + 15 * q, hy + 44, hx + 11 * q, hy + 54, hx + 13 * q, hy + 14, hx + 14 * q, hy - 1, hx + 9 * q, hy - 12, hx, hy - 17], h[1]); D([hx + 4 * q, hy - 19, hx + 15 * q, hy - 10, hx + 18 * q, hy + 14, hx + 22 * q + b * 0.6, hy + 42], h[3], 2.6); D([hx + 12 * q, hy - 14, hx + 16 * q, hy - 4], h[4], 2.4); D([hx + 15 * q, hy + 16, hx + 14 * q, hy + 44], h[2], 2.6); } return; }
      S([hx + 11 * f, hy - 15, hx + 3 * f, hy - 23, hx - 10 * f, hy - 21, hx - 17 * f, hy - 7, hx - 14 * f, hy + 11, hx - 8 * f, hy + 13, hx - 6 * f, hy - 1, hx - 1 * f, hy - 5, hx + 3 * f, hy - 13], h[1]); D([hx - 12 * f, hy - 4, hx - 10 * f, hy + 9], h[2], 3); D([hx + 6 * f, hy - 19, hx - 8 * f, hy - 18, hx - 14 * f, hy - 6], h[3], 3.4);
      if (o.style === 'long') { S([hx - 4 * f, hy - 6, hx - 11 * f, hy + 2, hx - 13 * f - blow * 0.3, hy + 30, hx - 6 * f, hy + 22, hx - 5 * f, hy + 36, hx - 1 * f, hy + 12], h[1]); D([hx - 6 * f, hy, hx - 8 * f, hy + 24], h[3], 2.4); }
      if (o.style === 'bun') { O(hx - 18 * f, hy - 17, 10, 9, h[2]); if (!edge) oval(hx - 19 * f, hy - 20, 5, 3, h[4]); }
      if (o.cap) { S([hx + 17 * f, hy - 13, hx + 12 * f, hy - 26, hx - 12 * f, hy - 28, hx - 21 * f, hy - 12], o.cap[2]); S([hx + 8 * f, hy - 16, hx + 31 * f, hy - 10, hx + 8 * f, hy - 10], o.cap[1]); D([hx + 9 * f, hy - 23, hx - 11 * f, hy - 24], o.cap[3], 3); }
      if (o.hat) { S([hx - 15, hy - 14, hx - 13, hy - 40, hx + 13, hy - 40, hx + 15, hy - 14], o.hat[2]); S([hx - 34, hy - 10, hx - 18, hy - 17, hx + 18, hy - 17, hx + 34, hy - 10, hx, hy - 7], o.hat[1]); D([hx - 14, hy - 19, hx + 14, hy - 19], R.blood[3], 5); D([hx - 29, hy - 11, hx + 29, hy - 11], o.hat[3], 2); }
    });
    arm(p.a);
  }
  const STAND = { h: [0, -170], n: [0, -140], p: [0, -78], a: [[24, -104], [18, -66]], b: [[-24, -104], [-20, -66]], l: [[-8, -40], [-12, 0]], r: [[10, -40], [12, 0]] };
  // Wardrobe
  const HERO = { coat: R.night, lining: R.blood, tails: 1, skirts: 1, trim: R.gold, shirt: R.bone, hair: R.night, style: 'long', glasses: 1, blow: 0.6, cuff: R.violet };
  const MAID = { coat: R.bone, dress: R.blood, apron: R.bone, hair: R.auburn, style: 'bun', belt: R.blood };
  const THUG = { coat: R.brown, legs: R.stone, hair: R.brown, skin: R.skin, cap: R.blood, cuff: R.brown };
  const THUG2 = { coat: R.olive, legs: R.brown, hair: R.brown, skin: R.skin, cap: R.stone, cuff: R.brown };
  const BOSS = { coat: R.stone, legs: R.night, hair: R.brown, skin: R.skin, hat: R.night, tails: 1, skirts: 1, lining: R.violet, trim: R.silver };
  const DIGGER = { coat: R.brown, legs: R.stone, hair: R.brown, beard: R.brown, skin: R.skin, cap: R.yellow, skirts: 1 };
  const BROTHER = { coat: R.bone, legs: R.bone, hair: R.brown, skin: R.skin, trim: R.gold, tails: 1, skirts: 1, lining: R.blue };
  const REGULAR = { coat: R.violet, legs: R.stone, hair: R.silver, skin: R.skin, cap: R.stone };
  const WIDOW = { coat: R.violet, dress: R.violet, hair: R.silver, skin: R.skin, style: 'bun' };
  const MOURNER = { coat: R.night, legs: R.night, hair: R.silver, beard: R.silver, skin: R.skin, hat: R.night, tails: 1, skirts: 1, trim: R.silver };

  function gun(x, y, rot, s, flip = 1) {
    at(x, y, s, rot, () => {
      poly([-3, -12, 68, -12, 70, 9, 29, 10, 25, 18, 14, 18, 8, 42, -16, 40, -8, 6], INK); poly([0, -8, 66, -8, 66, 5, 26, 6, 0, 6], R.silver[1]); poly([0, -8, 66, -8, 66, -4, 0, -3], R.silver[3]); poly([-4, 6, 10, 6, 5, 38, -12, 36], R.wood[2]); poly([4, 6, 10, 6, 5, 38, 0, 37], R.wood[3]); poly([30, -2, 52, -2, 48, 3, 34, 3], R.gold[3]); rect(6, -2, 8, 5, R.gold[3]);
    }, flip);
  }
  const ghosts = {};
  function dianna(x, y, s, a, color = '#d5e0e6') {
    let ghost = ghosts[color]; const live = color === '#d9a02f';
    if (!ghost) { // drawn once, solid, so the see-through version doesn't show its joints
      ghost = ghosts[color] = document.createElement('canvas'); ghost.width = 300; ghost.height = 660;
      const main = cx, r = live ? R.yellow : R.ghost; cx = ghost.getContext('2d'); cx.setTransform(3, 0, 0, 3, 150, 630);
      figure({ ...STAND, a: [[21, -106], [17, -70]], b: [[-21, -106], [-17, -70]] }, { coat: r, dress: r, belt: r, legs: r, boots: live ? R.brown : r, hair: live ? R.blond : r, skin: live ? R.pale : r, style: 'front', edge: live ? INK : R.ghost[0] }); cx = main;
    }
    if (!live) glow(x, y - 120 * s, 190 * s, '150,195,215', 0.5 * a);
    cx.save(); cx.globalAlpha *= a; cx.imageSmoothingEnabled = true; cx.drawImage(ghost, x - 50 * s, y - 210 * s, 100 * s, 220 * s); cx.restore();
  }

  /* ---------- weather ---------- */
  function rainfall(x0, y0, w, h, amt, slant = 0.16, color = '150,185,210', size = 1) {
    if (amt <= 0.01) return;
    const n = Math.floor(w * h / 6400 * amt * (size > 1 ? 0.5 : 1));
    cx.save(); cx.beginPath(); cx.rect(x0, y0, w, h); cx.clip(); cx.lineCap = 'butt';
    for (let layer = 0; layer < 3; layer++) {
      cx.beginPath(); const len = (22 + layer * 20) * size, sp = (620 + layer * 330) * (calm ? 0.5 : 1);
      for (let i = layer; i < n; i += 3) {
        const y = ((rnd(i) * (h + 160) + now * sp * (0.85 + rnd(i + 9) * 0.3)) % (h + 160)) - 90, x = ((rnd(i * 1.7 + 5) * (w + 200)) - y * slant + w * 4) % (w + 200) - 60;
        cx.moveTo(x0 + x, y0 + y); cx.lineTo(x0 + x - len * slant, y0 + y + len);
      }
      cx.strokeStyle = `rgba(${color},${0.2 + layer * 0.16})`; cx.lineWidth = (1.5 + layer * 0.5) * size; cx.stroke();
    }
    cx.restore();
  }
  function splashes(y0, y1, amt, n = 60) {
    for (let i = 0; i < n * amt; i++) {
      const t = now * (1.1 + rnd(i) * 0.7) + rnd(i + 3), p = t % 1, k = Math.floor(t), x = (rnd(i * 3 + k * 7) - 0.5) * W * 1.1, y = y0 + rnd(i * 5 + k * 3) * (y1 - y0);
      if (p < 0.4) { rect(x - 5 - p * 14, y - 3 - p * 16, 3, 3, '#8fc0d6'); rect(x + 3 + p * 14, y - 3 - p * 16, 3, 3, '#8fc0d6'); } else if (p < 0.8) rect(x - 9, y, 18, 2.5, 'rgba(100,144,176,.7)');
    }
  }
  const mist = (y, h, color, seed = 1, n = 9) => { for (let i = 0; i < n; i++) { const w = 260 + rnd(seed + i) * 320, x = ((rnd(seed + i * 3) * (W + 900) + (calm ? 0 : now * (6 + rnd(i + seed) * 12))) % (W + 900)) - W / 2 - 450; oval(x, y + rnd(seed + i * 5) * h, w, 16 + rnd(seed + i * 2) * 22, color); } };

  /* ---------- masonry ---------- */
  function wall(x0, y0, x1, y1, r = R.stone, seed = 1, bw = 74, bh = 38) {
    rect(x0, y0, x1 - x0, y1 - y0, r[0]);
    for (let y = y0, j = 0; y < y1; y += bh, j++) for (let x = x0 - (j % 2) * bw / 2, i = 0; x < x1; x += bw, i++) {
      const q = rnd(seed + j * 57 + i * 3.3), a = Math.max(x0, x) + 2.5, w = Math.min(x + bw, x1) - a, h = Math.min(bh, y1 - y) - 2.5; if (w < 5 || h < 5) continue;
      rect(a, y + 2.5, w, h, r[q < 0.72 ? 1 : 2]); rect(a, y + 2.5, w, 2.8, r[q < 0.72 ? 2 : 3]); rect(a, y + h - 0.5, w, 3, r[0]);
      if (q > 0.9 && w > 50) line(`M${a + 14},${y + 4} l8,12 l-5,8 l9,10`, r[0], 2.5); if (q > 0.4 && q < 0.5) rect(a + w * 0.3, y + bh * 0.45, 12, 5, r[0]);
    }
  }
  const lancet = (x, y, w, h) => { const s = Math.min(h * 0.5, w * 0.95), m = x + w / 2; return `M${x},${y + h} L${x},${y + s} C${x},${y + s * 0.5} ${x + w * 0.22},${y + s * 0.18} ${m},${y} C${x + w * 0.78},${y + s * 0.18} ${x + w},${y + s * 0.5} ${x + w},${y + s} L${x + w},${y + h} Z`; };
  function surround(x, y, w, h, r = R.stone, t = 16) { fill(lancet(x - t - 5, y - t * 1.5 - 5, w + t * 2 + 10, h + t * 1.5 + 5), INK); fill(lancet(x - t, y - t * 1.5, w + t * 2, h + t * 1.5), r[2]); line(lancet(x - t + 3, y - t * 1.5 + 5, w + t * 2 - 6, h + t * 1.5), r[4], 3); line(lancet(x - 3, y - 4, w + 6, h + 4), r[0], 6); }
  function column(x, y0, y1, w, r = R.stone) {
    rect(x - w / 2 - 3, y0, w + 6, y1 - y0, INK); [0, 1, 2, 3, 4, 3, 2, 3, 2, 1, 1, 0].forEach((k, i) => rect(x - w / 2 + i * w / 12, y0, w / 12 + 1, y1 - y0, r[k]));
    for (const [y, f] of [[y0, 1], [y1, -1]]) { for (let i = 0; i < 3; i++) { const q = w * (0.86 - i * 0.12), a = y + f * i * 13 - (f < 0 ? 13 : 0); rect(x - q - 3, a - 1, q * 2 + 6, 14, INK); rect(x - q, a, q * 2, 11, r[2]); rect(x - q, a, q * 2, 3, r[4]); rect(x + q * 0.4, a + 3, q * 0.6, 8, r[1]); } }
  }
  function tiles(y0, a, b, vy = y0 - 150) { // a chequered floor running away from us
    rect(-B - 260, y0, B * 2 + 520, 720 - y0, a);
    let y = y0; for (let j = 0; y < 720; j++) { const n = y + 9 + j * 8; for (let i = -26; i < 26; i++) if ((i + j) % 2 === 0) { const k0 = (y - vy) / 150, k1 = (n - vy) / 150; poly([i * 62 * k0, y, (i + 1) * 62 * k0, y, (i + 1) * 62 * k1, n, i * 62 * k1, n], b); } rect(-B - 260, y, B * 2 + 520, 1.6, INK); y = n; }
    rect(-B - 260, y0, B * 2 + 520, 720 - y0, vgrad(y0, 720, 'rgba(7,6,12,.65)', 'rgba(7,6,12,.05)', 'rgba(7,6,12,.55)'));
  }
  function moon(x, y, q, r = R.bone) {
    glow(x, y, q * 3, r === R.blood ? '190,40,40' : '200,190,220', 0.6); oval(x, y, q, q, r[3]); clip(new Path2D(`M${x - q},${y} a${q},${q} 0 1,0 ${q * 2},0 a${q},${q} 0 1,0 ${-q * 2},0`), () => {
      oval(x - q * 0.2, y - q * 0.16, q * 0.86, q * 0.88, r[4]); for (const [a, b, s] of [[-0.35, -0.3, 0.24], [0.2, 0.05, 0.3], [-0.1, 0.5, 0.2], [0.5, -0.42, 0.15], [-0.6, 0.18, 0.13], [0.46, 0.55, 0.16], [0.05, -0.62, 0.1]]) { oval(x + a * q, y + b * q, s * q, s * q * 0.8, r[3]); oval(x + a * q + 2, y + b * q + 3, s * q * 0.72, s * q * 0.52, r[2]); }
    });
  }
  // A skyline of steeples. r: [shadow, body, lit edge]
  function spires(y, seed, r, win, k = 1) {
    for (let i = -14; i < 14; i++) {
      const x = i * 86 * k + rnd(seed + i) * 34, w = (46 + rnd(seed + i + 9) * 46) * k, h = (70 + rnd(seed + i * 2) * 170) * k, t = rnd(seed + i + 31), tip = w * (t > 0.55 ? 2.1 : 0.9);
      rect(x, y - h, w, h + 6, r[1]); rect(x + w * 0.62, y - h, w * 0.38, h + 6, r[0]); rect(x, y - h, 3, h + 6, r[2]);
      poly([x - 5 * k, y - h, x + w / 2, y - h - tip, x + w + 5 * k, y - h], r[0]); poly([x - 5 * k, y - h, x + w / 2, y - h - tip, x + w * 0.42, y - h], r[1]);
      if (t > 0.55) { rect(x + w / 2 - 1.5, y - h - tip - 20 * k, 3, 22 * k, r[0]); rect(x + w / 2 - 6 * k, y - h - tip - 14 * k, 12 * k, 3, r[0]); } else for (const e of [0, 1]) poly([x + e * w - 6 * k, y - h + 3, x + e * w, y - h - 34 * k, x + e * w + 6 * k, y - h + 3], r[0]);
      if (win) for (let q = 0; q < 6; q++) if (rnd(seed + i * 7 + q) > 0.6) fill(lancet(x + w * (0.16 + (q % 2) * 0.42), y - h + (16 + (q >> 1) * 40) * k, 11 * k, 24 * k), win);
    }
  }
  function castle(x, y, s, r) { // the big one, up on its rock
    at(x, y, s, 0, () => {
      fill('M-330,40 C-250,10 -220,-40 -160,-60 L170,-64 C220,-40 270,0 360,40 Z', r[0]); fill('M-330,40 C-250,10 -220,-40 -160,-60 L-20,-62 C-90,-30 -120,10 -180,40 Z', r[1]);
      const tower = (a, w, h, t) => {
        rect(a, -60 - h, w, h + 10, r[1]); rect(a + w * 0.6, -60 - h, w * 0.4, h + 10, r[0]); rect(a, -60 - h, 3, h, r[2]); rect(a - 6, -66 - h, w + 12, 9, r[1]); for (let i = 0; i <= w / 11; i++) rect(a - 6 + i * 11, -73 - h, 6, 8, r[1]);
        if (t) { poly([a - 7, -66 - h, a + w / 2, -66 - h - t, a + w + 7, -66 - h], r[0]); poly([a - 7, -66 - h, a + w / 2, -66 - h - t, a + w * 0.4, -66 - h], r[1]); rect(a + w / 2 - 1, -84 - h - t, 2.5, 20, r[0]); poly([a + w / 2 + 1, -84 - h - t, a + w / 2 + 20, -78 - h - t, a + w / 2 + 1, -72 - h - t], R.blood[2]); }
        for (let i = 0; i < h / 44; i++) if (rnd(a + i * 3) > 0.3) fill(lancet(a + w * 0.3, -44 - h + i * 44, 8, 20), i % 3 ? R.fire[2] : R.fire[3]);
      };
      tower(-20, 84, 200, 150); tower(-150, 46, 90, 80); tower(-96, 58, 140, 0); tower(72, 50, 150, 104); tower(128, 62, 84, 0); tower(-190, 30, 40, 62); tower(186, 28, 52, 84); tower(14, 26, 262, 120);
      poly([-100, -140, -20, -190, -20, -170, -100, -118], r[0]); poly([64, -160, 130, -120, 130, -104, 64, -138], r[0]);
    });
  }
  function dark(...stops) { rect(-B - 260, 0, B * 2 + 520, 720, vgrad(0, 720, ...stops)); }

  /* ---------- furniture ---------- */
  // Tall pointed windows onto the street. n lancets side by side; Dianna can stand outside at ghostX.
  function windowPane(x, y, w, h, ghostX, n = 1) {
    const gap = 40, lw = (w - gap * (n - 1)) / n, all = Array.from({ length: n }, (_, i) => lancet(x + i * (lw + gap), y, lw, h)).join(' ');
    still(`frame${x},${y},${w}`, () => { for (let i = 0; i < n; i++) surround(x + i * (lw + gap), y, lw, h); });
    clip(all, () => {
      rect(x, y, w, h, vgrad(y, y + h, '#0b1224', '#264470', '#3c2a55', '#152444')); moon(x + w * 0.24, y + h * 0.42, h * 0.075);
      cx.save(); cx.translate(x + w / 2, 0); spires(y + h * 0.92, x + 41, [R.night[0], R.night[1], R.blue[2]], R.fire[2], h / 620); cx.restore();
      const lx = x + w * 0.8; glow(lx, y + h * 0.5, h * 0.36, '255,190,100', 0.75); rect(lx - 2, y + h * 0.5, 5, h, INK); rect(lx - 8, y + h * 0.48, 17, 20, R.fire[3]); poly([lx - 12, y + h * 0.48, lx, y + h * 0.44, lx + 13, y + h * 0.48], INK);
      rect(x, y + h * 0.9, w, h * 0.12, R.night[1]); rect(x, y + h * 0.9, w, 3, R.blue[2]);
      const seen = Math.max(eyeMix * 0.85, flash > 0 ? Math.min(1, flash * 1.6) : 0);
      if (seen > 0.02) dianna(x + w * ghostX, y + h * 0.96, h / 380, seen); if (state.outside) dianna(x + w * ghostX, y + h * 0.96, h / 380, 1, state.outside);
      rainfall(x, y, w, h, rainNow < 0.03 ? 0 : 0.5 + rainNow * 3, 0.1);
      if (rainNow > 0.03) for (let i = 0; i < 12; i++) { const p = (now * (0.05 + rnd(i) * 0.12) + rnd(i + 4)) % 1, rx = x + rnd(i + 11) * w + Math.sin(p * 9 + i) * 3; rect(rx, y + p * h - 34, 2.4, 34, 'rgba(143,192,214,.35)'); rect(rx - 1, y + p * h, 4.5, 6, '#8fc0d6'); }
      if (flash > 0) rect(x, y, w, h, `rgba(212,236,240,${Math.min(0.5, flash * 0.6)})`);
    });
    for (let i = 0; i < n; i++) { // stained glass in the head, leading below
      const a = x + i * (lw + gap), s = Math.min(h * 0.5, lw * 0.95), m = a + lw / 2;
      clip(lancet(a, y, lw, h), () => {
        cx.globalAlpha = 0.82; rect(a, y, lw, s * 0.96, R.violet[1]); cx.globalAlpha = 1; const q = lw * 0.27, cy = y + s * 0.62;
        for (let k = 0; k < 12; k++) { const t = k * Math.PI / 6, u = t + 0.46; poly([m, cy, m + Math.cos(t) * q, cy + Math.sin(t) * q, m + Math.cos(u) * q, cy + Math.sin(u) * q], [R.blood[3], R.gold[3], R.blue[3], R.blood[2]][k % 4]); poly([m + Math.cos(t) * q * 1.12, cy + Math.sin(t) * q * 1.12, m + Math.cos(u) * q * 1.12, cy + Math.sin(u) * q * 1.12, m + Math.cos(u) * q * 1.9, cy + Math.sin(u) * q * 1.9, m + Math.cos(t) * q * 1.9, cy + Math.sin(t) * q * 1.9], [R.violet[2], R.blue[2], R.blood[1], R.teal[2]][k % 4]); }
        ring(m, cy, q, q, INK, 5); ring(m, cy, q * 1.12 + 2, q * 1.12 + 2, R.stone[2], 4); oval(m, cy, q * 0.26, q * 0.26, R.gold[4]); rect(a, y + s * 0.96, lw, 7, INK); rect(a, y + s * 0.96, lw, 2.5, R.stone[3]);
        rect(m - 3.5, y + s * 0.96, 7, h, INK); rect(m - 3.5, y + s * 0.96, 2.4, h, R.stone[3]); for (let k = 1; k < 4; k++) rect(a, y + s + (h - s) * k / 4, lw, 3, INK);
      });
    }
  }
  const BOTTLES = [R.fire, R.gold, R.moss, R.blood, R.teal, R.violet, R.wood];
  function shelves(x, y, w, rows, gap) {
    still(`shelf${x},${y}`, () => {
      const n = Math.max(1, Math.round(w / 240)), cw = w / n; for (let i = 0; i < n; i++) { fill(lancet(x + i * cw + 8, y - gap * 0.95, cw - 16, gap * rows + 10), INK); fill(lancet(x + i * cw + 14, y - gap * 0.86, cw - 28, gap * rows), R.wood[0]); line(lancet(x + i * cw + 8, y - gap * 0.95, cw - 16, gap * rows + 10), R.wood[3], 5); }
      for (let r = 0; r < rows; r++) {
        const base = y + r * gap; glow(x + w / 2, base - 40, w * 0.6, '235,120,40', 0.34);
        for (let bx = x + 26, i = r * 31; bx < x + w - 44; i++) {
          const bw = 18 + rnd(i) * 15, bh = gap * (0.42 + rnd(i + 5) * 0.3), c = BOTTLES[Math.floor(rnd(i + 8) * 7)], t = base - bh * 0.68; if ((bx - x) % cw < 26 || (bx - x + bw) % cw < 24) { bx += 16; continue; }
          poly([bx - 2, base, bx - 2, t, bx + bw * 0.3, base - bh * 0.84, bx + bw * 0.3, base - bh - 3, bx + bw * 0.7, base - bh - 3, bx + bw * 0.7, base - bh * 0.84, bx + bw + 2, t, bx + bw + 2, base], INK);
          rect(bx, t, bw, bh * 0.68, c[2]); poly([bx, t, bx + bw * 0.34, base - bh * 0.82, bx + bw * 0.34, base - bh, bx + bw * 0.66, base - bh, bx + bw * 0.66, base - bh * 0.82, bx + bw, t], c[2]); rect(bx + bw * 0.62, t, bw * 0.38, bh * 0.68, c[1]); rect(bx + 3, t + 3, 3, bh * 0.5, c[4]); rect(bx + bw * 0.34, base - bh, bw * 0.32, 5, R.gold[2]);
          if (rnd(i + 13) > 0.5) { rect(bx + 2, base - bh * 0.42, bw - 4, bh * 0.2, R.bone[3]); rect(bx + 5, base - bh * 0.34, bw - 10, 2.5, R.bone[1]); } else if (rnd(i + 15) > 0.7) { oval(bx + bw / 2, base - bh * 0.3, 5, 6, R.bone[3]); rect(bx + bw / 2 - 3, base - bh * 0.32, 2, 3, INK); rect(bx + bw / 2 + 1, base - bh * 0.32, 2, 3, INK); }
          bx += bw + 6 + rnd(i + 2) * 9;
        }
        rect(x + 6, base, w - 12, 13, INK); rect(x + 6, base, w - 12, 9, R.wood[2]); rect(x + 6, base, w - 12, 3, R.wood[4]);
      }
      for (let i = 0; i <= n; i++) { rect(x + i * cw - 9, y - gap * 0.9, 18, gap * rows + 60, INK); rect(x + i * cw - 6, y - gap * 0.9, 12, gap * rows + 60, R.wood[2]); rect(x + i * cw - 6, y - gap * 0.9, 4, gap * rows + 60, R.wood[4]); }
    });
  }
  function lamp(x, y, s = 1) { // an iron chandelier
    for (let i = 0; i < y / 15 + 1; i++) ring(x, i * 15 - 6, i % 2 ? 2.4 : 4.6, 7.5, R.stone[i % 2 ? 2 : 3], 2.4);
    glow(x, y + 10 * s, 300 * s, '255,160,70', 0.42);
    line(`M${x},${y} C${x - 20 * s},${y + 34 * s} ${x - 90 * s},${y + 52 * s} ${x - 96 * s},${y + 22 * s} M${x},${y} C${x + 20 * s},${y + 34 * s} ${x + 90 * s},${y + 52 * s} ${x + 96 * s},${y + 22 * s} M${x},${y} C${x - 10 * s},${y + 40 * s} ${x - 44 * s},${y + 60 * s} ${x - 48 * s},${y + 34 * s} M${x},${y} C${x + 10 * s},${y + 40 * s} ${x + 44 * s},${y + 60 * s} ${x + 48 * s},${y + 34 * s} M${x},${y} L${x},${y + 66 * s}`, INK, 9 * s);
    line(`M${x},${y} C${x - 20 * s},${y + 34 * s} ${x - 90 * s},${y + 52 * s} ${x - 96 * s},${y + 22 * s} M${x},${y} C${x + 20 * s},${y + 34 * s} ${x + 90 * s},${y + 52 * s} ${x + 96 * s},${y + 22 * s} M${x},${y} C${x - 10 * s},${y + 40 * s} ${x - 44 * s},${y + 60 * s} ${x - 48 * s},${y + 34 * s} M${x},${y} C${x + 10 * s},${y + 40 * s} ${x + 44 * s},${y + 60 * s} ${x + 48 * s},${y + 34 * s}`, R.gold[2], 3.4 * s);
    oval(x, y + 4 * s, 9 * s, 9 * s, R.gold[2]); poly([x - 6 * s, y + 62 * s, x + 6 * s, y + 62 * s, x, y + 82 * s], R.gold[2]);
    for (const [a, b] of [[-96, 16], [96, 16], [-48, 28], [48, 28], [0, -2]]) { rect(x + a * s - 9 * s, y + (b + 4) * s, 18 * s, 5 * s, R.gold[3]); candle(x + a * s, y + (b - 5) * s, 0.86 * s); }
  }
  function sconce(x, y, s = 1) { line(`M${x},${y + 46 * s} C${x - 20 * s},${y + 30 * s} ${x - 18 * s},${y + 8 * s} ${x},${y + 8 * s} M${x},${y + 46 * s} C${x + 20 * s},${y + 30 * s} ${x + 18 * s},${y + 8 * s} ${x},${y + 8 * s}`, INK, 8 * s); line(`M${x},${y + 46 * s} C${x - 20 * s},${y + 30 * s} ${x - 18 * s},${y + 8 * s} ${x},${y + 8 * s}`, R.gold[2], 3 * s); rect(x - 13 * s, y + 4 * s, 26 * s, 7 * s, R.gold[1]); rect(x - 13 * s, y + 4 * s, 26 * s, 2.4 * s, R.gold[3]); candle(x, y - 5 * s, 1.15 * s); }
  function drape(x, y, w, h, f = 1, r = R.blood) { // one side of a pair of curtains
    const d = `M${x},${y} L${x + f * w},${y} C${x + f * w * 0.96},${y + h * 0.3} ${x + f * w * 0.62},${y + h * 0.5} ${x + f * w * 0.3},${y + h * 0.62} C${x + f * w * 0.5},${y + h * 0.75} ${x + f * w * 0.5},${y + h * 0.9} ${x + f * w * 0.54},${y + h} L${x},${y + h} Z`;
    fill(d, r[1]); clip(d, () => { for (let i = 0; i < 9; i++) { const t = i / 8; line(`M${x + f * w * t},${y} C${x + f * w * t * 0.96},${y + h * 0.3} ${x + f * w * t * 0.66},${y + h * 0.5} ${x + f * w * t * 0.32},${y + h * 0.62} C${x + f * w * t * 0.5},${y + h * 0.75} ${x + f * w * t * 0.5},${y + h * 0.9} ${x + f * w * t * 0.54},${y + h}`, r[[0, 2, 3, 1][i % 4]], [9, 9, 4, 8][i % 4]); } });
    line(`M${x},${y + h * 0.6} L${x + f * w * 0.32},${y + h * 0.62}`, R.gold[3], 8); line(`M${x + f * w * 0.2},${y + h * 0.62} l0,40`, R.gold[2], 7); rect(Math.min(x, x + f * w), y - 6, w, 12, R.gold[1]); rect(Math.min(x, x + f * w), y - 6, w, 4, R.gold[3]);
  }
  function tumbler(x, y, s) {
    at(x, y, s, 0, () => {
      poly([-27, -49, 27, -49, 22, 3, -22, 3], INK); poly([-24, -46, 24, -46, 20, 0, -20, 0], R.blue[2]); poly([-22, -26, 22, -26, 19, -2, -19, -2], R.fire[1]); poly([-22, -26, 4, -26, 2, -2, -19, -2], R.fire[2]); poly([-10, -38, 6, -42, 10, -24, -6, -20], '#d4ecf0');
      line('M-14,-4 L-10,-22 M0,-4 L0,-22 M14,-4 L11,-22', R.fire[3], 2.6); line('M-24,-46 L24,-46', '#d4ecf0', 3); line('M-22,-44 L-19,-4', '#8fc0d6', 3); glow(0, -14, 70, '240,140,50', 0.5);
    });
  }
  function counter(y, r = R.wood) { // the bar top, with carved panels below
    rect(-B - 100, y, B * 2 + 200, 720 - y, r[1]); rect(-B - 100, y, B * 2 + 200, 20, r[3]); rect(-B - 100, y, B * 2 + 200, 5, r[4]); rect(-B - 100, y + 20, B * 2 + 200, 5, INK); rect(-B - 100, y + 25, B * 2 + 200, 7, R.gold[1]); rect(-B - 100, y + 25, B * 2 + 200, 2.5, R.gold[3]);
    for (let i = -9; i < 9; i++) { fill(lancet(i * 150 + 14, y + 44, 122, 220), r[0]); line(lancet(i * 150 + 14, y + 44, 122, 220), r[2], 5); }
  }

  /* ---------- the street ---------- */
  function sign(x, y, s) { // one for sorrow
    glow(x, y + 40 * s, 170 * s, '255,150,70', 0.5); const a = wave(1.1) * 0.05;
    line(`M${x - 84 * s},${y - 30 * s} L${x + 60 * s},${y - 30 * s} M${x - 84 * s},${y - 2 * s} C${x - 50 * s},${y - 6 * s} ${x - 40 * s},${y - 20 * s} ${x - 36 * s},${y - 30 * s} M${x + 60 * s},${y - 30 * s} c${14 * s},0 ${14 * s},${-18 * s} 0,${-16 * s}`, INK, 8 * s); line(`M${x - 84 * s},${y - 31 * s} L${x + 60 * s},${y - 31 * s}`, R.stone[3], 2.6 * s);
    at(x, y - 28 * s, s, a, () => {
      line('M-34,0 L-34,20 M34,0 L34,20', R.stone[3], 3.4); fill('M-56,18 L56,18 C64,50 56,92 0,122 C-56,92 -64,50 -56,18 Z', INK); fill('M-50,24 L50,24 C57,52 50,86 0,114 C-50,86 -57,52 -50,24 Z', R.wood[2]); line('M-50,24 L50,24 C57,52 50,86 0,114 C-50,86 -57,52 -50,24 Z', R.gold[3], 4);
      fill('M-24,52 C-14,38 6,38 12,50 C26,58 38,76 50,100 C30,92 14,84 4,76 C-10,80 -24,70 -24,52 Z', INK); fill('M-8,56 C2,52 12,58 20,70 C8,72 -4,68 -8,56 Z', R.bone[4]); poly([-22, 48, -40, 54, -22, 58], R.gold[3]); rect(-18, 48, 4, 4, R.bone[4]); line('M-4,76 L-8,92 M6,78 L4,94', INK, 3);
    });
  }
  function tavern(x, y, s, folk = true) { // the Magpie, from outside. x is its left edge, y the pavement
    at(x, y, s, 0, () => {
      poly([-26, -250, 250, -424, 526, -250], INK); poly([-10, -254, 250, -412, 510, -254], R.violet[1]); for (let i = 0; i < 7; i++) line(`M${20 + i * 24},${-262 - i * 21} L${480 - i * 24},${-262 - i * 21}`, R.violet[i % 2 ? 0 : 2], 5); poly([-10, -254, 250, -412, 250, -400, 16, -254], R.violet[3]);
      rect(376, -420, 34, 90, INK); rect(380, -416, 26, 90, R.stone[2]); rect(370, -424, 46, 9, R.stone[3]); wall(0, -254, 500, 0, R.stone, 7, 50, 28);
      fill(lancet(214, -372, 72, 100), INK); fill(lancet(220, -364, 60, 92), R.fire[1]); rect(248, -364, 4, 92, INK); rect(220, -320, 60, 4, INK);
      glow(150, -100, 230, '245,150,60', 0.6);
      for (let i = 0; i < 3; i++) { const a = 26 + i * 86; surround(a, -194, 66, 150, R.stone, 7); fill(lancet(a, -194, 66, 150), vgrad(-194, -44, '#b84a1c', '#e8862c', '#fbcf5c')); if (folk) clip(lancet(a, -194, 66, 150), () => { const d = i * 9 % 14; oval(a + 33, -104 + d, 13, 16, R.wood[1]); poly([a + 8, -44, a + 12, -76 + d, a + 54, -76 + d, a + 60, -44], R.wood[1]); if (i === 1) poly([a + 14, -112 + d, a + 20, -132 + d, a + 46, -132 + d, a + 52, -112 + d], R.wood[1]); }); line(lancet(a, -194, 66, 150), INK, 4); rect(a + 31, -194, 4, 150, INK); rect(a, -136, 66, 4, INK); }
      surround(330, -186, 90, 186, R.stone, 12); fill(lancet(330, -186, 90, 186), R.wood[1]); for (let i = 0; i < 4; i++) rect(334 + i * 22, -150 + Math.abs(i - 1.5) * 16, 18, 180, R.wood[2]); rect(330, -112, 90, 8, INK); rect(330, -42, 90, 8, INK); oval(402, -76, 5, 5, R.gold[3]); fill(lancet(362, -146, 26, 44), R.fire[2]);
      rect(-8, -8, 516, 10, R.stone[2]); rect(-8, -8, 516, 3, R.stone[4]);
    });
  }
  function streetlight(x, y, s = 1) {
    glow(x, y - 372 * s, 210 * s, '255,190,110', 0.85); cx.save(); cx.globalCompositeOperation = 'screen'; poly([x - 16 * s, y - 356 * s, x + 16 * s, y - 356 * s, x + 170 * s, y + 20, x - 170 * s, y + 20], vgrad(y - 356 * s, y + 20, 'rgba(232,150,70,.34)', 'rgba(232,150,70,.02)')); cx.restore();
    rect(x - 6 * s, y - 344 * s, 12 * s, 344 * s, INK); rect(x - 3 * s, y - 344 * s, 3 * s, 344 * s, R.stone[2]); for (const q of [0, 60, 250, 320]) { rect(x - 11 * s, y - (q + 14) * s, 22 * s, 11 * s, INK); rect(x - 8 * s, y - (q + 12) * s, 16 * s, 3 * s, R.stone[3]); }
    line(`M${x - 30 * s},${y - 322 * s} C${x - 34 * s},${y - 350 * s} ${x - 10 * s},${y - 346 * s} ${x},${y - 330 * s} C${x + 10 * s},${y - 346 * s} ${x + 34 * s},${y - 350 * s} ${x + 30 * s},${y - 322 * s}`, INK, 5 * s);
    poly([x - 17 * s, y - 346 * s, x + 17 * s, y - 346 * s, x + 26 * s, y - 396 * s, x - 26 * s, y - 396 * s], INK); poly([x - 13 * s, y - 350 * s, x + 13 * s, y - 350 * s, x + 21 * s, y - 392 * s, x - 21 * s, y - 392 * s], R.fire[3]); poly([x - 31 * s, y - 396 * s, x, y - 428 * s, x + 31 * s, y - 396 * s], INK); rect(x - 2 * s, y - 442 * s, 4 * s, 18 * s, INK); flame(x, y - 354 * s, 1.2 * s, 0.3); rect(x - 2 * s, y - 394 * s, 4 * s, 46 * s, INK);
  }
  function road(y, lights) { // wet cobbles, and what shines in them
    still(`road${y}`, () => { let q = y; rect(-B - 260, y, B * 2 + 520, 720 - y, R.night[0]); for (let j = 0; q < 720; j++) { const h = 8 + j * 2.6; for (let i = -40; i < 40; i++) { const w = 30 + j * 7, a = i * w + (j % 2) * w / 2; if (Math.abs(a) > B + 260) continue; rect(a + 1.5, q + 1.5, w - 3, h - 2.5, rnd(i * 3 + j * 31) > 0.7 ? R.blue[1] : R.night[1]); rect(a + 3, q + 1.5, w - 7, 2, rnd(i + j * 17) > 0.5 ? R.night[2] : R.blue[1]); } q += h; } rect(-B - 260, y, B * 2 + 520, 5, R.stone[2]); });
    cx.save(); cx.globalCompositeOperation = 'screen'; for (const [x, c] of lights) for (let i = 0; i < 17; i++) { const ry = y + 8 + i * i * 0.5 + i * 2, w = 40 + rnd(i) * 110, j = wave(1.6, i) * 6; rect(x - w / 2 + j, ry, w, 3, `rgba(${c},${0.34 - i * 0.014})`); } cx.restore();
  }
  const FIRE = '232,134,44', RED = '214,60,48';
  function night(key, sky = ['#07060c', '#152444', '#3c2a55', '#5e4478'], y = 540, red = false) { // sky, moon and rooftops
    still('night' + key, () => { dark(sky[0], sky[1], sky[2], sky[3]); moon(red ? 230 : 300, 150, red ? 96 : 70, red ? R.blood : R.bone); for (let i = 0; i < 16; i++) oval((rnd(i + 3) - 0.5) * B * 2, 70 + rnd(i + 8) * 250, 130 + rnd(i) * 190, 7 + rnd(i + 5) * 14, i % 2 ? 'rgba(37,26,58,.85)' : 'rgba(21,36,68,.8)'); spires(y - 14, 3, [R.violet[0], R.violet[1], R.violet[2]], null, 1.1); spires(y + 4, 21, [INK, R.night[1], R.night[2]], R.fire[2], 0.82); });
  }

  // One human eye, close up. lid: 1 open, 0 closed.
  function bigEye(x, y, s, iris, darkest, lid, seed) {
    at(x, y, s, 0, () => {
      const up = -58 * lid + 14, lo = 40 * lid + 6, shape = new Path2D(`M-130,8 C-80,${up * 1.25} 50,${up * 1.35} 128,-10 C70,${lo * 1.05} -60,${lo * 1.25} -130,8 Z`);
      fill('M-170,20 C-110,-108 80,-112 170,-14 C90,84 -90,92 -170,20 Z', 'rgba(7,6,12,.4)');
      if (lid > 0.04) clip(shape, () => {
        rect(-140, -90, 280, 180, R.silver[3]); rect(-140, -90, 90, 180, R.silver[2]); line('M-128,10 l26,-8 l12,6 M-120,18 l30,2 M120,-6 l-26,2 l-10,8', R.blood[3], 2.4); oval(-4, -4, 59, 59, INK); oval(-4, -4, 55, 55, darkest);
        for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, r = 24 + rnd(i + seed) * 12, q = 40 + rnd(i + seed + 70) * 14; cx.beginPath(); cx.moveTo(-4 + Math.cos(a) * r, -4 + Math.sin(a) * r); cx.lineTo(-4 + Math.cos(a) * q, -4 + Math.sin(a) * q); cx.strokeStyle = iris; cx.globalAlpha = 0.35 + rnd(i + seed + 9) * 0.65; cx.lineWidth = 3.4; cx.stroke(); }
        cx.globalAlpha = 1; const pr = 21 + wave(0.9, seed) * 1.6; oval(-4, -4, pr, pr, INK); fill(lancet(-36, -44, 24, 30), '#ffffff'); rect(-25, -44, 2.6, 30, darkest); oval(22, 20, 6, 5, 'rgba(255,255,255,.5)'); rect(-140, -90, 280, 100, vgrad(-70, 10, 'rgba(7,6,12,.8)', 'rgba(7,6,12,0)'));
      });
      cx.lineCap = 'round'; cx.strokeStyle = INK; cx.lineWidth = 11; cx.stroke(new Path2D(`M-134,10 C-80,${up * 1.25} 50,${up * 1.35} 132,-12`)); cx.lineWidth = 4; cx.stroke(new Path2D(`M-124,12 C-60,${lo * 1.25} 70,${lo * 1.05} 124,-8`));
      for (let i = 0; i < 15; i++) { const u = i / 14, bx = -116 + u * 242, by = 10 + (up * 1.02) * Math.sin(Math.PI * clamp(u * 0.94 + 0.03, 0, 1)) - 4; cx.lineWidth = 5 - u; cx.beginPath(); cx.moveTo(bx, by); cx.quadraticCurveTo(bx + (u - 0.4) * 30, by - 18 * lid + (1 - lid) * 10, bx + (u - 0.4) * 62, by - 27 * lid + (1 - lid) * 26); cx.stroke(); }
    });
  }

  /* ---------- places two people can talk ---------- */
  function loaf(x, y, s) { at(x, y, s, 0, () => { fill('M-39,3 C-46,-36 -24,-46 0,-46 C24,-46 46,-36 39,3 Z', INK); fill('M-35,0 C-41,-33 -22,-42 0,-42 C22,-42 41,-33 35,0 Z', R.fire[1]); fill('M-30,-14 C-28,-32 -14,-38 0,-38 C16,-38 28,-32 31,-16 C10,-24 -10,-24 -30,-14 Z', R.gold[3]); for (let i = -1; i < 2; i++) line(`M${i * 16 - 6},-34 L${i * 16 + 6},-20`, R.gold[4], 4); }); }
  const stone = (x, y, q, r = R.stone, kind = 0) => at(x, y, q, 0, () => { // graves: a slab, a cross, or a spire
    if (kind === 1) { poly([-9, 0, -9, -56, -30, -56, -30, -72, -9, -72, -9, -98, 9, -98, 9, -72, 30, -72, 30, -56, 9, -56, 9, 0], INK); poly([-6, 0, -6, -59, -27, -59, -27, -69, -6, -69, -6, -95, 6, -95, 6, -69, 27, -69, 27, -59, 6, -59, 6, 0], r[2]); rect(-6, -95, 4, 95, r[3]); rect(-27, -69, 54, 3, r[4]); ring(0, -64, 17, 17, r[2], 4); }
    else { fill(lancet(-30, -96 - kind * 20, 60, 96 + kind * 20), INK); fill(lancet(-26, -90 - kind * 20, 52, 90 + kind * 20), r[2]); fill(lancet(-26, -90 - kind * 20, 18, 90 + kind * 20), r[3]); line(lancet(-17, -76 - kind * 20, 34, 64 + kind * 20), r[1], 3); rect(-2, -62, 4, 26, r[1]); rect(-9, -54, 18, 4, r[1]); }
    rect(-36, -8, 72, 11, INK); rect(-33, -7, 66, 8, r[2]); rect(-33, -7, 66, 2.5, r[4]);
  });
  function railings(y, x0, x1, h = 74) { for (let x = x0; x < x1; x += 22) { rect(x, y - h, 5, h, INK); rect(x, y - h, 2, h, R.stone[2]); poly([x - 4, y - h + 2, x + 2.5, y - h - 16, x + 9, y - h + 2], INK); } rect(x0, y - h + 14, x1 - x0, 5, INK); rect(x0, y - 14, x1 - x0, 5, INK); }
  function hillside() { // Hatim's cemetery at dusk
    still('hill' + (state.scene === 'duo'), () => {
      dark('#140f22', '#3c2a55', '#7a4628', '#e8862c'); rect(-B - 260, 0, B * 2 + 520, 520, vgrad(0, 520, '#140f22', '#251a3a', '#5e4478', '#b84a1c', '#fbcf5c')); moon(state.scene === 'duo' ? 60 : 250, 150, 62);
      for (let i = 0; i < 18; i++) oval((rnd(i + 3) - 0.5) * B * 2, 190 + rnd(i + 8) * 230, 120 + rnd(i) * 220, 5 + rnd(i + 5) * 11, i % 3 ? 'rgba(60,42,85,.9)' : 'rgba(226,90,66,.75)');
      castle(-430, 470, 0.86, ['#1c1830', '#302c50', '#5e4478']); spires(500, 8, ['#140f22', '#251a3a', '#5e4478'], R.fire[3], 0.6);
      poly([-B - 260, 496, -420, 440, 0, 470, 460, 425, B + 260, 500, B + 260, 760, -B - 260, 760], R.moss[1]); for (let i = 0; i < 260; i++) { const x = (rnd(i) - 0.5) * (B * 2 + 500), y = 486 + rnd(i + 5) * 230; line(`M${x.toFixed()},${y.toFixed()} l${(rnd(i + 2) * 8 - 4).toFixed()},-13`, R.moss[i % 3 ? 2 : 0], 3); }
      for (let i = 0; i < 17; i++) stone(-860 + i * 106 + rnd(i) * 40, 500 + rnd(i + 9) * 40, 0.55 + rnd(i + 4) * 0.35, i % 4 ? R.stone : R.silver, i % 3);
    });
  }
  function bareTree(x, y, s) {
    at(x, y, s, 0, () => {
      const arms = [[0, -190, -120, -300, 12], [0, -230, 110, -330, 11], [-2, -300, -70, -410, 9], [2, -310, 60, -420, 9], [-70, -258, -140, -250, 7], [60, -290, 130, -270, 6], [-120, -300, -190, -330, 5], [-120, -300, -128, -372, 4], [110, -330, 176, -372, 4], [-70, -410, -110, -450, 4], [60, -420, 96, -470, 4], [-36, -355, -8, -440, 5]];
      poly([-26, 4, -9, -90, -8, -330, 8, -330, 14, -80, 34, 4], INK); for (const [a, b, c, d, w] of arms) limb(a, b, c, d, w, 2.4, INK); poly([-6, -10, -1, -90, -3, -300, 2, -300, 5, -80, 6, -10], R.brown[2]); line('M-8,-20 L-4,-110 M10,-20 L7,-120 M-20,-218 L-100,-286 M20,-252 L96,-318', R.brown[3], 3); oval(-1, -150, 6, 13, INK);
    });
    [[-120, -318, 1], [-68, -428, -1], [58, -438, 1], [108, -348, -1], [-138, -268, 1]].forEach(([a, b, f], i) => crow(x + a * s, y + b * s, 0.8 * s, f));
  }
  function limo(x, y, s) { // his favourite car, carved like a cathedral
    at(x, y, s, 0, () => {
      oval(0, 10, 336, 15, 'rgba(7,6,12,.7)'); fill('M-306,-14 L-306,-98 C-304,-152 -280,-166 -240,-166 L64,-166 C102,-164 122,-122 138,-104 L264,-94 C300,-90 310,-64 310,-14 Z', INK);
      fill('M-300,-20 L-300,-96 C-298,-146 -276,-158 -240,-158 L60,-158 C96,-156 118,-118 134,-98 L262,-88 C296,-84 304,-62 304,-20 Z', R.night[1]); fill('M-296,-88 L128,-90 L262,-82 C290,-78 300,-64 302,-54 L-298,-54 Z', R.night[2]); line('M-292,-86 L128,-88 L262,-79', R.night[4], 4);
      const glass = ['M-272,-102 L-268,-136 C-264,-146 -256,-150 -244,-150 L-60,-150 L-60,-102 Z', 'M-40,-102 L-40,-150 L52,-150 C80,-146 96,-118 106,-102 Z']; fill(glass[0], R.fire[1]); clip(glass[0], () => { glow(-166, -126, 110, '255,190,90', 0.9); for (const [a, f] of [[-274, 1], [-58, -1]]) for (let i = 0; i < 5; i++) line(`M${a + f * i * 11},-152 C${a + f * i * 10},-130 ${a + f * i * 4},-120 ${a + f * i * 5},-100`, R.blood[i % 2 ? 3 : 2], 8); }); fill(glass[1], R.blue[2]); line('M-30,-108 L6,-146 M-12,-108 L20,-142', R.blue[4], 4);
      if (state.place === 'hill') { poly([-236, -102, -236, -122, -100, -122, -88, -112, -100, -102], R.wood[3]); rect(-236, -122, 136, 4, R.wood[4]); for (let i = 0; i < 6; i++) oval(-216 + i * 22, -127, 9, 7, i % 2 ? R.bone[4] : R.blood[3]); }
      line(glass[0], R.gold[2], 6); line(glass[0], R.gold[4], 2.4); for (const a of [-206, -128]) { rect(a - 4, -152, 8, 52, INK); rect(a - 2, -152, 4, 52, R.gold[3]); } line(glass[1], R.gold[2], 4);
      for (const a of [-284, -168, -50]) { rect(a - 3, -176, 6, 12, R.gold[2]); oval(a, -182, 8, 7, R.gold[3]); poly([a - 4, -186, a, -202, a + 4, -186], R.gold[4]); } for (let i = 0; i < 9; i++) line(`M${-270 + i * 25},-164 q6,-14 13,0`, R.gold[3], 3.4);
      line('M-296,-50 L302,-50', R.gold[1], 5); line('M-296,-51 L302,-51', R.gold[3], 2.4); line('M-110,-76 C-90,-88 -80,-60 -60,-72 M-150,-72 C-170,-88 -180,-60 -200,-72 M-130,-62 l0,-24 M-138,-78 l16,0', R.gold[3], 3);
      for (const w of [-196, 206]) { oval(w, -14, 43, 43, INK); oval(w, -14, 34, 34, R.stone[1]); oval(w, -14, 25, 25, R.silver[1]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(`M${w},-14 l${(Math.cos(a) * 24).toFixed(1)},${(Math.sin(a) * 24).toFixed(1)}`, R.silver[3], 3.4); } oval(w, -14, 7, 7, R.gold[3]); }
      rect(286, -96, 14, 26, INK); rect(289, -92, 9, 18, R.fire[4]); glow(300, -70, 160, '255,215,130', 0.8); poly([300, -78, 640, -140, 640, 10, 300, -66], 'rgba(251,207,92,.13)'); rect(-309, -76, 9, 22, R.blood[4]);
      oval(30, -124, 11, 13, INK); poly([12, -130, 18, -142, 42, -142, 54, -130], INK);
    });
  }
  const PLACE = {
    hill() { hillside(); bareTree(-10, 560, 0.86); if (state.candles) for (let i = 0; i < 7; i++) candle(-105 + i * 34, 505 + (i % 2) * 12, 0.8); mist(520, 90, 'rgba(94,68,120,.28)', 4); rainfall(-W / 2 - 220, 0, W + 440, 720, rainNow * 2.6, 0.16); },
    bar() {
      still('barwall', () => { wall(-B - 260, 0, B + 260, 720, R.stone, 4); dark('rgba(7,6,12,.55)', 'rgba(69,10,22,.28)', 'rgba(7,6,12,.5)'); });
      windowPane(-600, 40, 390, 480, 0.4, 2); shelves(80, 170, 700, 3, 148); still('barcol', () => { column(-130, 0, 640, 54); column(-690, 0, 640, 60); drape(-660, 0, 90, 560, 1); }); sconce(-130, 230, 1); lamp(26, 70, 0.92);
    },
    window() {
      still('winwall', () => { wall(-B - 260, 0, B + 260, 720, R.stone, 9); dark('rgba(7,6,12,.5)', 'rgba(8,22,30,.2)', 'rgba(7,6,12,.5)'); });
      windowPane(-330, 34, 660, 490, 0.5, 3); still('wincol', () => { for (const x of [-410, 410]) column(x, 0, 640, 60); drape(-376, 0, 92, 600, 1); drape(376, 0, 92, 600, -1); drape(-B - 200, 0, B - 260, 600, 1, R.violet); drape(B + 200, 0, B - 260, 600, -1, R.violet); }); sconce(-410, 210, 1.1); sconce(410, 210, 1.1);
    },
    street() {
      night('near', ['#07060c', '#0b1224', '#152444', '#3c2a55'], 560); still('nearhouses', () => { tavern(170, 640, 1.18); wall(-B - 260, 60, -330, 640, R.stone, 15); for (const x of [-430, -610, -790]) { surround(x, 180, 84, 200, R.stone, 10); fill(lancet(x, 180, 84, 200), x === -610 ? R.fire[1] : R.blue[1]); rect(x + 39, 180, 6, 200, INK); rect(x, 290, 84, 5, INK); } rect(-352, 40, 34, 600, INK); rect(-346, 40, 22, 600, R.stone[2]); dark('rgba(7,6,12,.1)', 'rgba(7,6,12,.3)'); });
      road(636, [[-60, FIRE], [260, FIRE]]); streetlight(-40, 650, 1.36); mist(560, 90, 'rgba(38,68,112,.26)', 7); rainfall(-W / 2 - 220, 0, W + 440, 720, rainNow * 3, 0.2);
    },
    van() {
      dark('#07060c', '#100c18', '#1c1830'); const p = 'M-440,50 L440,50 L540,474 L-540,474 Z';
      clip(p, () => { night('van', undefined, 470); still('vantavern', () => tavern(-90, 470, 0.86)); sign(-128, 270, 0.7); if (state.outside || flash > 0) dianna(-175, 468, 0.86, state.outside ? 1 : Math.min(1, flash * 1.5), state.outside || undefined); rainfall(-600, 0, 1200, 500, 0.4 + rainNow * 3, 0.12); });
      line(p, INK, 26); line(p, R.stone[2], 8); const a = calm ? -0.7 : -0.75 + Math.sin(now * 2.2) * 0.62; for (const x of [-230, 200]) at(x, 474, 1, a, () => { rect(-5, -300, 10, 300, INK); rect(-1, -296, 3, 290, R.stone[3]); });
      rect(-74, 44, 148, 48, INK); rect(-62, 54, 124, 28, R.blue[1]); rect(-62, 54, 124, 4, R.blue[3]); line('M0,92 L0,150 M-9,112 L9,112', R.gold[3], 4); oval(0, 126, 4, 4, R.gold[4]);
      rect(-B, 474, B * 2, 250, R.wood[0]); rect(-B, 474, B * 2, 14, R.wood[2]); rect(-B, 474, B * 2, 4, R.wood[4]); for (const [x, c] of [[-330, '100,200,150'], [0, '232,134,44']]) { oval(x, 540, 36, 36, INK); ring(x, 540, 33, 33, R.gold[2], 5); line(`M${x},540 l16,-20`, R.gold[4], 4); glow(x, 540, 120, c, 0.45); }
    },
    bakery() {
      still('bakery', () => {
        wall(-B - 260, 0, B + 260, 720, R.wood, 12, 60, 30); dark('rgba(7,6,12,.35)', 'rgba(184,74,28,.25)', 'rgba(7,6,12,.4)'); surround(-600, 170, 190, 330, R.stone, 18); fill(lancet(-600, 170, 190, 330), INK); fill(lancet(-584, 250, 158, 250), vgrad(250, 500, '#200610', '#b84a1c', '#fbcf5c')); glow(-505, 440, 300, '255,150,60', 0.8);
        for (let r = 0; r < 3; r++) { rect(20, 190 + r * 130, 780, 18, INK); rect(20, 190 + r * 130, 780, 12, R.wood[3]); rect(20, 190 + r * 130, 780, 4, R.wood[4]); for (let i = 0; i < 9; i++) loaf(70 + i * 76, 189 + r * 130, 0.85 + rnd(r * 9 + i) * 0.15); } column(-370, 0, 640, 50); column(-10, 0, 640, 46);
      });
      windowPane(-320, 60, 270, 400, 0.6); for (let i = 0; i < 5; i++) flame(-570 + i * 32, 494, 2.1, 0.14); lamp(-190, 20, 0.6);
    },
  };

  /* ---------- the fight ---------- */
  const wide = () => W > 900;
  const act = (mid, half, y, fn) => fit(mid, half, y, () => { if (wide()) cx.translate(0, -95); fn(); }, 190); // the fighters, standing clear of the text box
  function hall(r, light, f = wide() ? 471 : 381) { // f: where the floor begins // the bar's great room, with everything pushed back
    const rose = f - 270;
    still('hall' + r[2] + light + f, () => {
      wall(-B - 260, 0, B + 260, f + 34, r, 6, 84, 42); dark('rgba(7,6,12,.7)', 'rgba(7,6,12,.2)', 'rgba(7,6,12,.1)');
      for (let i = -4; i <= 4; i++) { if (!i) continue; const x = i * 250 + (i > 0 ? -76 : -20); const y = f - 390; surround(x, y, 96, 284, r, 16); fill(lancet(x, y, 96, 284), vgrad(y, y + 284, R.night[1], light)); rect(x + 44, y, 8, 284, INK); for (let k = 0; k < 4; k++) rect(x, y + 74 + k * 54, 96, 4, INK); }
      const q = 128; oval(0, rose, q + 26, q + 26, INK); oval(0, rose, q + 20, q + 20, r[3]); oval(0, rose, q + 7, q + 7, INK); // the rose window
      for (const [n, a, b, c] of [[24, 0.72, 1, [R.blood[3], R.violet[3], R.blue[3], R.gold[3]]], [12, 0.36, 0.68, [R.gold[3], R.blood[2], R.blue[2]]], [8, 0, 0.32, [R.gold[4], R.blood[3]]]]) for (let i = 0; i < n; i++) { const t = i / n * 6.283 + 0.03, u = (i + 1) / n * 6.283 - 0.03; poly([Math.cos(t) * a * q, rose + Math.sin(t) * a * q, Math.cos(t) * b * q, rose + Math.sin(t) * b * q, Math.cos((t + u) / 2) * b * q * 1.06, rose + Math.sin((t + u) / 2) * b * q * 1.06, Math.cos(u) * b * q, rose + Math.sin(u) * b * q, Math.cos(u) * a * q, rose + Math.sin(u) * a * q], c[i % c.length]); }
      glow(0, rose, 420, light === '#264470' ? '110,170,230' : '230,110,80', 0.5); for (let i = -4; i < 5; i++) column(i * 250 + (i >= 0 ? 125 : 125), 0, f, 58, r); tiles(f, r[1], r[2]);
      cx.save(); cx.globalCompositeOperation = 'screen'; poly([-120, rose + 10, 120, rose + 10, 420, 720, -420, 720], vgrad(rose + 10, 720, light === '#264470' ? 'rgba(100,150,220,.26)' : 'rgba(230,100,60,.24)', 'rgba(0,0,0,0)')); cx.restore();
    });
    for (let i = -4; i < 5; i++) sconce(i * 250 + 125, f - 230, 1.05);
  }
  function tally() { // a candle for every man still standing
    const s = W > 900 ? 1.25 : 0.8, x = -W / 2 + (W > 900 ? 74 : 34), gap = 42 * s; cx.save(); cx.translate(0, (1 - ease(since / 0.35)) * -60);
    line(`M${x - 18 * s},${96 * s + 10} L${x + gap * 4 + 18 * s},${96 * s + 10}`, INK, 13 * s); line(`M${x - 18 * s},${96 * s + 9} L${x + gap * 4 + 18 * s},${96 * s + 9}`, R.gold[2], 6 * s); line(`M${x - 18 * s},${96 * s + 7} L${x + gap * 4 + 18 * s},${96 * s + 7}`, R.gold[4], 2 * s);
    for (let i = 0; i < 5; i++) { const y = 84 * s + 10, lit = i < state.num; rect(x + i * gap - 9 * s, y - 3 * s, 18 * s, 6 * s, R.gold[3]); candle(x + i * gap, y - 10 * s, 1.5 * s, lit); if (!lit && !calm) for (let k = 0; k < 3; k++) { const t = (now * 0.5 + k / 3) % 1; oval(x + i * gap + Math.sin(t * 7 + i) * 5 * s, y - (30 + t * 44) * s, 3.5 * s, 4.5 * s, `rgba(138,137,146,${0.6 * (1 - t)})`); } } cx.restore();
  }
  function slash(x, y, r, a0, a1, k, c = ['#4574a0', '#8fc0d6', '#ffffff']) { // the arc a blow leaves behind it
    if (k <= 0 || k >= 1 && !calm) return; const e = calm ? 1 : ease(k * 1.6), t = a0 + (a1 - a0) * e; [1, 0.93, 0.84].forEach((q, i) => { cx.beginPath(); cx.arc(x, y, r * q, a0 + (t - a0) * k * 0.6, t, a1 < a0); cx.arc(x + r * 0.1 * (1 + i), y + r * 0.06, r * (q - 0.2 + i * 0.05), t, a0 + (t - a0) * k * 0.6, a1 > a0); cx.closePath(); cx.fillStyle = c[i]; cx.fill(); });
  }
  const bang = (x, y, r, seed = 1) => { for (const [q, c] of [[1.12, R.blood[3]], [0.94, R.fire[2]], [0.7, R.fire[3]], [0.42, '#ffffff']]) { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, d = r * q * (i % 2 ? 0.42 : 0.8 + rnd(seed + i) * 0.5); p.push(x + Math.cos(a) * d, y + Math.sin(a) * d); } poly(p, c); } };
  const blood = (x, y, t, n = 16, seed = 1) => { if (t > 0) for (let i = 0; i < n; i++) { const a = rnd(seed + i) * 3.6 - 2.9, v = 120 + rnd(seed + i + 4) * 260, q = 4 + rnd(seed + i + 8) * 8, u = Math.min(t, 0.9); rect(x + Math.cos(a) * v * u, y + Math.sin(a) * v * u + 420 * u * u, q, q, R.blood[2 + i % 3]); } };
  const splinters = (x, y, t, n = 14) => { if (t > 0 && t < 1.4) for (let i = 0; i < n; i++) at(x + Math.cos(i * 0.7 - 1.4) * (60 + t * 460 * (0.3 + rnd(i))), y + Math.sin(i * 0.7 - 1.4) * (40 + t * 460 * rnd(i + 5)) + t * t * 420, 1, i + t * 7, () => { poly([-24, -7, 24, -6, 20, 6, -22, 7], INK); poly([-20, -4, 20, -4, 18, 3, -19, 4], R.wood[3]); }); };
  function chair() { for (const [r, w] of [[INK, 15], [R.wood[2], 8], [R.wood[4], 2.6]]) { line('M0,-2 L78,-6 M46,-44 L50,34 M80,-52 L84,32 M46,-42 L84,-48 M50,28 L118,19 M50,0 L116,-12', r, w); } }

  /* ---------- scenes ---------- */
  const scenes = {
    black() { rect(-B, 0, B * 2, 720, INK); rainfall(-W / 2, 0, W, 720, rainNow * 1.6, 0.16, '70,100,140'); },

    title() {
      const wide = W > 900, mx = wide ? W * 0.17 : 30, bx = wide ? W * 0.17 - 60 : -210, base = 600;
      still('title', () => {
        dark('#07060c', '#200610', '#450a16', '#3c2a55', '#251a3a'); moon(mx, wide ? 210 : 330, wide ? 178 : 124, R.blood); for (let i = 0; i < 20; i++) oval((rnd(i + 3) - 0.5) * B * 2, 90 + rnd(i + 8) * 330, 130 + rnd(i) * 220, 6 + rnd(i + 5) * 13, i % 2 ? 'rgba(32,6,16,.85)' : 'rgba(37,26,58,.8)');
        castle(mx + (wide ? 40 : 10), wide ? 440 : 470, wide ? 1.05 : 0.66, [INK, R.night[1], R.blood[2]]); spires(base - 10, 3, [R.violet[0], R.violet[1], R.violet[2]], R.blood[3], 0.9); spires(base, 21, [INK, R.night[1], R.night[2]], R.fire[2], 0.6);
        tavern(bx + (wide ? 90 : 60), base, wide ? 0.72 : 0.62);
      });
      for (let i = 0; i < 9; i++) { const t = calm ? i : now * (0.5 + rnd(i) * 0.3) + i * 2, x = mx + Math.sin(t * 0.7 + i) * (130 + i * 24), y = (wide ? 190 : 320) + Math.cos(t * 0.9 + i * 2) * 90 - i * 6, w = Math.sin(t * 13) * 7, q = 0.7 + rnd(i + 3) * 0.8; poly([x, y - 3 * q, x + 7 * q, y - (4 + w) * q, x + 18 * q, y - w * 1.4 * q, x + 10 * q, y + 3 * q, x, y + 6 * q, x - 10 * q, y + 3 * q, x - 18 * q, y - w * 1.4 * q, x - 7 * q, y - (4 + w) * q], INK); }
      sign(bx + (wide ? 60 : 32), wide ? 430 : 454, wide ? 0.72 : 0.6); road(base - 4, [[bx + 170, FIRE], [bx - 90, RED]]); streetlight(wide ? bx - 150 : -W / 2 + 20, base + 12, 0.92); mist(base - 30, 60, 'rgba(94,68,120,.3)', 3);
      at(wide ? W * 0.235 : 70, 664, wide ? 1.25 : 1.1, 0, () => figure({ h: [6, -172 + wave(1.1) * 1.5], n: [2, -142 + wave(1.1) * 1.5], p: [-2, -78], a: [[18, -112], [8, -78]], b: [[-20, -108], [-8, -76]], l: [[-14, -40], [-26, 0]], r: [[12, -42], [16, 0]] }, { ...HERO, blow: 1.5 }));
      splashes(base + 14, 715, 0.4 + rainNow); rainfall(-W / 2, 0, W, 720, 0.5 + rainNow * 1.6);
      const u = wide ? Math.min(27, W / 50) : (W - 40) / 24, tx = wide ? -W / 2 + Math.max(60, W * 0.055) : -W / 2 + 22, ty = wide ? 84 : 62;
      for (const [str, y, x] of [['HEAVY', ty, tx], ['RAIN', ty + u * 7.7, tx + u * 2.4]]) {
        for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [6, 6], [3, 6], [6, 3]]) word(str, x + a, y + b, u, a > 4 ? R.blood[1] : INK); word(str, x, y, u, vgrad(y - u * 0.5, y + u * 6.8, '#fff6cc', '#fbe48c', '#dcae3e', '#6e4a18', '#b0242a', '#7a121e')); cx.save(); cx.beginPath(); cx.rect(-W, y - u, W * 2, u * 3.2); cx.clip(); word(str, x - 1.6, y - 1.6, u, 'rgba(255,255,255,.28)'); cx.restore();
      }
    },

    door() { // he walks in
      still('door', () => { wall(-B - 260, 0, B + 260, 600, R.stone, 5); dark('rgba(7,6,12,.5)', 'rgba(69,10,22,.2)', 'rgba(7,6,12,.3)'); surround(-126, 70, 252, 520, R.stone, 30); fill(lancet(-126, 70, 252, 520), INK); column(-250, 0, 590, 66); column(250, 0, 590, 66); tiles(586, R.stone[1], R.stone[2]); });
      const open = ease(since / 0.5), d = lancet(-112, 88, 224, 500);
      clip(d, () => { night('door', ['#152444', '#264470', '#4574a0', '#8fc0d6'], 590); rainfall(-112, 88, 224, 500, 1.6 + rainNow * 3); if (flash > 0) dianna(70, 585, 0.8, Math.min(0.9, flash * 1.5)); });
      cx.save(); cx.globalCompositeOperation = 'screen'; poly([-112, 588, 112, 588, 380, 720, -380, 720], `rgba(69,116,160,${0.5 * open})`); cx.restore();
      for (const f of [-1, 1]) { const w = f * (20 + 86 * open); poly([f * 112, 150, f * 112 + w, 118, f * 112 + w, 636, f * 112, 588], INK); poly([f * 115, 158, f * 112 + w * 0.94, 128, f * 112 + w * 0.94, 626, f * 115, 584], R.wood[2]); for (let i = 1; i < 4; i++) line(`M${(f * 112 + w * i / 4).toFixed()},150 L${(f * 112 + w * i / 4).toFixed()},600`, R.wood[1], 4); for (const y of [230, 480]) line(`M${f * 114},${y} L${(f * 112 + w * 0.9).toFixed()},${y - 4}`, R.stone[3], 7); }
      at(0, 612, 2.15 + ease(since / 3) * 0.12, 0, () => figure({ h: [0, -172], n: [0, -142], p: [0, -78], a: [[27, -108], [24, -66]], b: [[-27, -108], [-32, -72]], l: [[-10, -40], [-16, 0]], r: [[12, -40], [18, 0]] }, { ...HERO, style: 'front', blow: 1.3 }));
      sconce(-250, 210, 1.3); sconce(250, 210, 1.3); lamp(W > 900 ? -480 : -900, 90, 1); lamp(W > 900 ? 480 : 900, 90, 1);
      at(-450, 730, 2, 0, () => figure(STAND, REGULAR)); at(460, 730, 1.8, 0, () => figure({ ...STAND, h: [-4, -168] }, { ...WIDOW, face: -1 }));
    },

    room() { // the whole bar turns to look
      if (W < 900) cx.translate(-150, 0);
      still('room', () => { wall(-B - 260, 0, B + 260, 720, R.stone, 8, 62, 32); dark('rgba(7,6,12,.55)', 'rgba(122,70,40,.2)', 'rgba(7,6,12,.4)'); }); windowPane(-630, 110, 250, 310, 0.42);
      still('roomcol', () => { column(-340, 0, 600, 48); column(80, 0, 480, 44); column(660, 0, 480, 48); }); shelves(120, 220, 500, 3, 98); sconce(-340, 210, 0.9); lamp(-60, 40, 0.7); lamp(370, 40, 0.8);
      // television, in the only frame they had
      rect(-272, 104, 206, 146, INK); rect(-266, 110, 194, 134, R.gold[1]); rect(-266, 110, 194, 5, R.gold[3]); rect(-256, 120, 174, 114, R.gold[3]); rect(-251, 125, 164, 104, INK); for (const [x, y] of [[-268, 108], [-70, 108], [-268, 246], [-70, 246]]) { oval(x, y, 13, 13, INK); oval(x, y, 9, 9, R.gold[3]); oval(x - 2, y - 2, 3.4, 3.4, R.gold[4]); } rect(-240, 126, 150, 92, R.blue[3]); glow(-165, 172, 190, '120,185,215', 0.55);
      cx.save(); cx.beginPath(); cx.rect(-248, 128, 158, 98); cx.clip(); rect(-250, 126, 164, 104, R.blue[3]); at(-178, 178, 0.44, 0, () => vicent({ glasses: true })); rect(-250, 204, 164, 24, R.blood[3]); print('WANTED', -168, 211, '#ffffff'); for (let i = 0; i < 27; i++) rect(-250, 126 + i * 4 + (calm ? 0 : (now * 14) % 4), 164, 1.2, 'rgba(7,6,12,.3)'); cx.restore();
      at(265, 560, 1.55, 0, () => figure({ ...STAND, h: [-6, -170], a: [[-24, -110], [-44, -90]] }, { ...MAID, face: -1 }));
      rect(20, 474, 1100, 26, INK); rect(24, 474, 1100, 22, R.wood[3]); rect(24, 474, 1100, 5, R.wood[4]); rect(40, 500, 1100, 230, R.wood[1]); rect(40, 502, 1100, 6, R.gold[2]); for (let i = 0; i < 9; i++) { fill(lancet(66 + i * 112, 522, 88, 170), R.wood[0]); line(lancet(66 + i * 112, 522, 88, 170), R.wood[3], 4); } tumbler(118, 474, 0.72);
      const sit = (x, y, s, o, f = 1) => { rect(x - 24 * s / 1.5, y - 70 * s / 1.5, 48 * s / 1.5, 10, INK); rect(x - 22 * s / 1.5, y - 69 * s / 1.5, 44 * s / 1.5, 7, R.wood[3]); rect(x - 5, y - 66, 10, 80, INK); rect(x - 2, y - 60, 4, 72, R.wood[3]); at(x, y, s, 0, () => figure({ h: [6 * f, -170], n: [0, -140], p: [-4 * f, -78], a: [[22 * f, -112], [46 * f, -100]], b: [[16 * f, -110], [42 * f, -98]], l: [[34 * f, -76], [32 * f, -28]], r: [[30 * f, -70], [22 * f, -22]] }, { ...o, face: f })); };
      sit(70, 646, 1.72, { ...HERO, tails: 0, skirts: 0, blow: 0 }); sit(-200, 660, 1.5, REGULAR); sit(-500, 690, 1.65, { ...WIDOW, dress: null, legs: R.violet }); sit(-330, 668, 1.45, THUG2, -1);
    },

    talk() { // the two-shot most of the game lives in
      cx.save(); cx.translate(-cam.x * 0.35, 0); PLACE.bar(); cx.restore();
      cx.save(); cx.translate(-cam.x * 0.1, 0); const lean = state.speaker === 'LISA' ? 1 : 0;
      at(240, 268 + wave(0.9) * 2, 1.18, -0.02 - lean * 0.02, () => lisa({ smile: state.smile, eyes: blink(0) }), -1);
      at(-235, 262 + wave(0.7, 2) * 2, 1.24, state.speaker === 'VICENT' ? 0.015 : -0.01, () => vicent({ glasses: state.glasses, smile: state.speaker === 'VICENT' }));
      still('counter', () => counter(592)); tumbler(-10, 600, 1.12);
      if (state.syrup) at(-112, 600, 1, 0, () => { poly([-17, -48, -10, -52, -10, -66, 10, -66, 10, -52, 17, -48, 17, 3, -17, 3], INK); rect(-13, -46, 26, 46, R.wood[2]); rect(6, -46, 7, 46, R.wood[1]); rect(-7, -62, 14, 14, R.bone[3]); rect(-12, -34, 24, 22, R.bone[3]); rect(-9, -29, 18, 3, R.blood[3]); rect(-9, -22, 13, 2.6, R.bone[1]); });
      cx.restore();
    },

    duo() { // any two people, anywhere
      rect(-B, 0, B * 2, 720, INK); cx.save(); cx.translate(-cam.x * 0.35, 0); PLACE[state.place](); cx.restore();
      cx.save(); cx.translate(-cam.x * 0.1, 0);
      if (state.right) at(240, (state.right === 'edith' ? 300 : 266) + wave(0.9) * 2, 1.18, 0, () => PORTRAIT[state.right](side() === 1), -1);
      if (state.left) at(-235, (state.left === 'edith' ? 300 : 266) + wave(0.7, 2) * 2, 1.2, 0, () => PORTRAIT[state.left](side() === -1));
      if (state.place === 'bar' || state.place === 'window' || state.place === 'bakery') { still('counter', () => counter(592)); if (state.place === 'bakery') for (let i = 0; i < 4; i++) loaf(-70 + i * 66, 594, 0.95); else tumbler(-10, 600, 1); }
      cx.restore();
    },

    legs() { // the fight from under a table
      still('legs', () => { wall(-B - 260, 0, B + 260, 470, R.stone, 3); dark('rgba(7,6,12,.6)', 'rgba(7,6,12,.1)'); tiles(wide() ? 350 : 420, R.stone[1], R.stone[3], wide() ? 210 : 280); });
      const boot = (x, r, b, s, t = 0) => at(x, 610, s, t, () => { poly([-34, -1700, 38, -1700, 25, -84, -22, -84], INK); poly([-29, -1700, 33, -1700, 21, -84, -18, -84], r[1]); poly([2, -1700, 33, -1700, 21, -84, 4, -84], r[2]); poly([-26, -92, 28, -92, 31, -24, 70, -13, 74, 8, -28, 8], INK); poly([-21, -87, 23, -87, 26, -20, 65, -9, 69, 3, -23, 3], b[1]); poly([4, -87, 23, -87, 26, -20, 65, -9, 40, -8, 8, -14], b[2]); rect(-21, -87, 44, 9, b[3]); rect(8, -50, 14, 11, R.gold[3]); rect(-23, 0, 92, 4, b[0]); });
      const j = wave(5) * 5;
      fit(20, 420, 600, () => {
        if (wide()) cx.translate(0, -135);
        boot(-330 + j, R.violet, R.brown, 1); boot(-262 + j, R.violet, R.brown, 1); boot(300 - j, R.olive, R.wood, 0.95); boot(364 - j, R.olive, R.wood, 0.95); boot(-70 + j * 2, R.night, R.night, 1.05, 0.02); boot(44 + j, R.night, R.night, 1.05, -0.06);
        at(180, 622, 1, 0.4, () => { for (const [c, w] of [[INK, 16], [R.wood[3], 8], [R.wood[4], 2.6]]) line('M-50,-4 L50,-9 M35,-40 L39,20', c, w); });
        for (let i = 0; i < 12; i++) at(-380 + i * 70 + rnd(i) * 40, 612 + rnd(i + 5) * 46, 0.4 + rnd(i) * 0.4, i, () => { poly([-20, -6, 14, -16, 24, 8, -8, 14], '#8fc0d6'); poly([-12, -4, 12, -12, 8, 2], '#ffffff'); });
      }, 70);
      rect(-B, 0, B * 2, 96, R.wood[1]); rect(-B, 80, B * 2, 22, INK); rect(-B, 80, B * 2, 15, R.wood[3]); rect(-B, 80, B * 2, 4, R.wood[4]); for (let i = -14; i < 14; i++) { const x = i * 74; fill(`M${x},98 L${x + 74},98 C${x + 70},140 ${x + 46},142 ${x + 37},160 C${x + 28},142 ${x + 4},140 ${x},98 Z`, R.blood[2]); line(`M${x},98 C${x + 4},140 ${x + 28},142 ${x + 37},160 C${x + 46},142 ${x + 70},140 ${x + 74},98`, R.gold[3], 5); }
    },

    phone() { // a box somebody forgot to take away
      night('phone'); road(552, [[60, FIRE], [60, RED]]); glow(60, 330, 420, '255,170,90', 0.55);
      poly([-62, 124, 60, 6, 182, 124], INK); poly([-46, 118, 60, 18, 166, 118], R.blood[2]); poly([-46, 118, 60, 18, 60, 118], R.blood[3]); rect(57, -20, 6, 40, INK); rect(46, -8, 28, 6, INK); oval(60, 84, 13, 13, INK); oval(60, 84, 9, 9, R.gold[3]);
      rect(-54, 112, 228, 484, INK); rect(-46, 118, 212, 472, R.blood[2]); rect(-46, 118, 10, 472, R.blood[4]); rect(146, 118, 20, 472, R.blood[1]); rect(-34, 126, 188, 28, R.bone[4]); print('TELEPHONE', 60, 135, INK);
      const d = lancet(-26, 164, 172, 400); fill(d, INK); clip(lancet(-20, 172, 160, 392), () => { rect(-24, 160, 168, 410, vgrad(160, 560, '#fbcf5c', '#e8862c', '#b84a1c')); rect(94, 250, 40, 70, INK); rect(100, 256, 28, 58, R.stone[2]); at(46, 560, 1.72, 0, () => figure({ ...STAND, h: [6, -168], a: [[26, -120], [20, -158]] }, { coat: R.olive, legs: R.stone, hair: R.auburn, cap: R.blood, skin: R.skin })); for (let i = 1; i < 5; i++) rect(-24, 160 + i * 80, 168, 5, R.blood[1]); for (let i = 1; i < 3; i++) rect(-24 + i * 56, 160, 5, 400, R.blood[1]); }); line(d, R.gold[2], 4);
      if (state.outside) dianna(-108, 590, 1.35, 0.95, state.outside); mist(540, 60, 'rgba(38,68,112,.3)', 5); splashes(566, 712, rainNow * 1.5); rainfall(-W / 2, 0, W, 720, rainNow * 3.2, 0.2);
    },

    hill() { // the whole of Hatim's kingdom
      hillside(); bareTree(-330, 600, 1.05);
      fit(40, 250, 640, () => {
        cx.translate(0, !wide() ? -30 : state.ball ? -120 : -100); // clear of the text
        still('chapel', () => { wall(130, 330, 300, 566, R.stone, 2, 34, 20); rect(126, 326, 5, 240, INK); rect(299, 326, 5, 240, INK); poly([106, 340, 215, 226, 324, 340], INK); poly([118, 334, 215, 236, 312, 334], R.violet[1]); poly([118, 334, 215, 236, 215, 334], R.violet[2]); rect(212, 196, 6, 34, INK); rect(203, 206, 24, 5, INK); surround(196, 462, 44, 104, R.stone, 7); fill(lancet(196, 462, 44, 104), R.fire[1]); rect(216, 462, 4, 104, INK); });
        rect(168, 350, 94, 66, INK); rect(172, 354, 86, 58, R.bone[3]); cx.strokeStyle = R.blood[3]; cx.lineWidth = 4; cx.strokeRect(200, 376, 30, 24); ring(215, 416, 26, 7, INK, 8); ring(215, 416, 26, 7, R.blood[4], 4.4); for (let i = 0; i < 6; i++) line(`M${191 + i * 9.6},419 L${199 + i * 6.4},448`, R.bone[4], 2);
        crow(290, 292, 0.8, -1); crow(140, 296, 0.7);
        if (state.ball) { const t = calm ? 0.5 : (now * 0.55) % 1.6, p = Math.min(1, t), x = 34 + 181 * p, y = 440 - 26 * p - 420 * p * (1 - p) + (t > 1 ? (t - 1) * 330 : 0); oval(x, y, 20, 20, INK); oval(x, y, 17, 17, R.fire[1]); oval(x - 3, y - 3, 12, 12, R.fire[2]); cx.save(); cx.translate(x, y); cx.rotate(t * 5); line('M-17,0 L17,0 M0,-17 L0,17 M-12,-12 C-4,-4 -4,4 -12,12 M12,-12 C4,-4 4,4 12,12', INK, 2.4); cx.restore(); }
        if (state.open) { stone(-128, 610, 1.15, R.silver, 1); stone(10, 610, 1.15, R.silver, 0); poly([-46, 622, 66, 622, 84, 664, -58, 664], INK); line('M-46,622 L66,622', R.moss[3], 4); fill('M84,664 C92,622 130,610 160,640 L176,664 Z', INK); fill('M90,662 C98,628 130,616 156,642 L168,662 Z', R.brown[2]); line('M104,640 C120,624 136,626 150,642', R.brown[4], 4); }
        if (state.gate) {
          railings(622, -330, -110); at(-60, 640, 1.4, 0, () => figure({ ...STAND, h: [4, -168], a: [[26, -112], [36, -84]] }, MOURNER));
          at(34, 640, 1.4, 0, () => figure({ ...STAND, h: [-3, -170], a: [[-24, -106], [-30, -80]] }, { ...BROTHER, face: -1 })); for (let i = 0; i < 6; i++) candle(120 + i * 30, 612 + (i % 2) * 14);
        } else at(state.open ? 190 : 20, 640, 1.42, 0, () => {
          const up = state.ball; figure({ ...STAND, h: [3, -168], a: up ? [[24, -150], [22, -186]] : [[26, -112], [34, -92]], b: up ? [[8, -160], [16, -190]] : [[-22, -106], [-18, -70]] }, DIGGER);
          if (!up) { limb(36, -176, 34, -20, 5, 5, INK); limb(36, -176, 34, -20, 2.4, 2.4, R.wood[4]); fill('M18,-30 L50,-30 L49,4 C42,16 26,16 19,4 Z', INK); fill('M22,-26 L46,-26 L45,2 C40,12 28,12 23,2 Z', R.silver[2]); line('M27,-22 L28,2', R.silver[4], 3); }
        });
      }, 110);
      for (let i = 1; i < 4; i++) crow(((i * 330 + (calm ? 0 : now * 46)) % (W + 300)) - W / 2 - 150, 120 + i * 38, 0.7, 1, i);
      mist(560, 110, 'rgba(94,68,120,.26)', 4); rainfall(-W / 2, 0, W, 720, rainNow * 2.6, 0.16);
    },

    hearse() { // nobody looks at it for long
      const o = wide() ? -95 : 0;
      if (state.place === 'bar') {
        night('hearse', undefined, 540 + o); still('hearsebar', () => tavern(-170, 540 + o, 1)); sign(-196, 296 + o, 0.76); for (let i = 0; i < 11; i++) { const x = -176 + i * 49; crow(x, 282 + o - (250 - Math.abs(x - 80)) * 0.62 - 14, 0.5, i % 2 ? 1 : -1); }
        road(540 + o, [[-90, FIRE], [250, RED]]); streetlight(-400, 580 + o, 0.95); if (flash > 0) dianna(-280, 566 + o, 1, Math.min(0.8, flash * 1.4));
      } else { hillside(); bareTree(-360, 590 + o, 1); still('track', () => { poly([-B - 260, 545 + o, B + 260, 530 + o, B + 260, 760, -B - 260, 760], R.brown[1]); for (let i = 0; i < 120; i++) rect((rnd(i) - 0.5) * B * 2, 552 + o + rnd(i + 4) * (160 - o), 10 + rnd(i + 2) * 16, 4, R.brown[i % 2 ? 2 : 0]); }); railings(546 + o, 200, 900, 60); crow(420, 470 + o, 0.9, -1); crow(500, 470 + o, 0.8); }
      fit(20, 330, 640, () => { cx.translate(0, o); limo(0, 598, 1); crow(170, 482, 0.8, -1); }, 60);
      splashes(600 + o, 712, rainNow * 1.4); rainfall(-W / 2, 0, W, 720, rainNow * 3.1, 0.2);
    },

    supper() { // two slices, two forks
      still('supper', () => { wall(-B - 260, 0, B + 260, 400, R.wood, 14, 66, 32); dark('rgba(7,6,12,.4)', 'rgba(7,6,12,.1)'); }); windowPane(-130, 20, 260, 300, 0.5); still('suppercol', () => { drape(-230, 0, 110, 380, 1); drape(230, 0, 110, 380, -1); });
      still('cloth', () => { rect(-B - 260, 364, B * 2 + 520, 400, R.wood[1]); rect(-B - 260, 364, B * 2 + 520, 6, R.wood[4]); fill('M-420,372 L420,372 L560,760 L-560,760 Z', R.blood[1]); fill('M-396,372 L396,372 L520,760 L-520,760 Z', R.blood[2]); line('M-396,372 L-520,760 M396,372 L520,760', R.gold[3], 6); for (let i = -4; i < 5; i++) for (let j = 0; j < 4; j++) poly([i * 100, 410 + j * 90, i * 100 + 9, 424 + j * 90, i * 100, 438 + j * 90, i * 100 - 9, 424 + j * 90], R.blood[3]); });
      const slice = x => at(x, 560, 1, 0, () => {
        oval(0, 36, 92, 25, INK); oval(0, 34, 87, 21, R.bone[3]); ring(0, 33, 76, 16, R.gold[3], 3); oval(0, 31, 66, 13, R.bone[4]); poly([-56, 30, 56, 30, 56, -36, 43, -52, -43, -52, -56, -36], INK); rect(-52, -34, 104, 60, R.bone[4]); rect(22, -34, 30, 60, R.bone[3]);
        rect(-52, 6, 104, 13, R.wood[3]); rect(-52, -19, 104, 12, R.wood[3]); rect(-52, 6, 104, 4, R.wood[4]); rect(-52, -19, 104, 4, R.wood[4]); poly([-52, -34, 52, -34, 40, -48, -40, -48], R.wood[2]); for (let i = 0; i < 20; i++) rect(-44 + rnd(i + x) * 86, -46 + rnd(i + 30) * 10, 4, 3, R.wood[i % 2 ? 0 : 3]);
      });
      const fork = (x, f) => at(x, 572, 1, f * 0.12, () => { for (const [c, w] of [[INK, 10], [R.silver[3], 5]]) line('M0,-20 L0,54 M-9,-52 L-8,-26 C-6,-18 6,-18 8,-26 L9,-52 M0,-52 L0,-20', c, w); });
      fit(0, 235, 560, () => { cx.translate(0, -105); slice(-100); slice(100); fork(-208, -1); fork(208, 1); for (const [x, h] of [[-14, 0], [14, 12]]) { rect(x - 8, 486 + h, 16, 6, R.gold[3]); candle(x, 474 + h, 1.7); } }, 90);
    },

    grave() { // two on the same hill
      still('grave', () => {
        dark('#5e5e6a', '#94949c', '#c8c8c8', '#94949c'); for (let i = 0; i < 22; i++) oval((rnd(i + 3) - 0.5) * B * 2, 60 + rnd(i + 8) * 300, 140 + rnd(i) * 220, 9 + rnd(i + 5) * 18, i % 2 ? 'rgba(138,137,146,.6)' : 'rgba(216,212,206,.6)'); castle(430, 440, 0.7, [R.stone[3], R.stone[4], R.silver[3]]); spires(470, 6, [R.stone[2], R.stone[3], R.stone[4]], null, 0.62);
        poly([-B - 260, 520, -400, 440, 60, 400, 500, 450, B + 260, 520, B + 260, 760, -B - 260, 760], R.moss[2]); poly([-B - 260, 600, -200, 520, 300, 530, B + 260, 610, B + 260, 760, -B - 260, 760], R.moss[1]); for (let i = 0; i < 240; i++) line(`M${((rnd(i) - 0.5) * B * 2.2).toFixed()},${(540 + rnd(i + 5) * 180).toFixed()} l${(rnd(i + 2) * 8 - 4).toFixed()},-12`, R.moss[i % 3 ? 2 : 3], 3);
        for (const [x, y, q, k] of [[-250, 455, 0.7, 1], [330, 470, 0.8, 0], [440, 480, 0.6, 1], [-330, 500, 0.8, 0], [-520, 490, 0.9, 1], [560, 510, 0.9, 2], [-640, 510, 0.7, 2]]) stone(x, y, q, R.stone, k);
      }); bareTree(-420, 560, 1); railings(560, 380, 900, 70);
      fit(70, 215, 640, () => {
        for (const [x, k] of [[-95, 1], [120, 0]]) { stone(x, 545, 1.2, R.silver, k); at(x, 545, 1.15, 0, () => { fill('M-64,8 C-40,-16 40,-16 64,8 L68,24 L-68,24 Z', INK); fill('M-58,8 C-38,-10 38,-10 58,8 L62,20 L-62,20 Z', R.brown[2]); for (let i = 0; i < 6; i++) oval(-30 + i * 12, -2 + Math.abs(i - 2.5) * 2, 6, 5, R.blood[3 + i % 2]); }); }
        const mourn = (x, o, u) => at(x, 640, 1.5, 0, () => { if (u) { rect(14, -252, 7, 186, INK); fill('M-56,-222 C-44,-292 78,-292 90,-222 C72,-234 56,-234 45,-222 C31,-234 5,-234 -9,-222 C-20,-234 -42,-234 -56,-222 Z', INK); fill('M-50,-228 C-38,-284 72,-284 84,-228 C70,-238 54,-238 44,-228 C30,-238 6,-238 -8,-228 C-20,-238 -40,-238 -50,-228 Z', R.blood[2]); fill('M18,-270 C50,-270 76,-256 84,-228 C70,-238 54,-238 44,-228 C40,-250 32,-262 18,-270 Z', R.blood[3]); line('M18,-270 C-2,-262 -8,-246 -8,-230 M18,-270 C34,-262 42,-246 44,-230', R.blood[1], 3); } figure({ ...STAND, h: [3, -166], a: u ? [[22, -120], [18, -116]] : STAND.a }, o); });
        mourn(10, WIDOW, 1); mourn(210, MOURNER);
      });
      mist(505, 40, 'rgba(200,200,200,.22)', 8); rainfall(-W / 2, 0, W, 720, rainNow * 2, 0.12, '246,244,236');
    },

    break() { // five men in a doorway
      const o = wide() ? -95 : 0; hall(R.stone, '#7a121e', 566 + o); cx.translate(0, o); const d = lancet(-215, 60, 430, 570); still('breakdoor', () => { surround(-215, 60, 430, 560, R.stone, 26); }); clip(d, () => { night('break', undefined, 640, true); rainfall(-215, 60, 430, 570, 2.4); });
      cx.save(); cx.globalCompositeOperation = 'screen'; poly([-215, 620, 215, 620, 760, 820, -760, 820], 'rgba(176,36,42,.4)'); cx.restore(); const inn = ease(since / 0.4);
      [[-150, 1.6, THUG], [150, 1.62, THUG2], [-78, 1.82, THUG2], [84, 1.78, { ...THUG, cap: R.teal }], [0, 2.1, BOSS]].forEach(([x, s, o], i) => at(x * inn, 652 + i * 5, s, 0, () => { figure({ ...STAND, a: [[34, -118], [58, -128]], b: [[-26, -106], [-24, -70]] }, o); gun(60, -130, 0, 0.55); }));
      for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, r = (120 + rnd(i + 4) * 420) * Math.min(1.6, inn + since * 0.12); at(Math.cos(a) * r, 340 + Math.sin(a) * r * 0.8 + since * since * 26, 0.6 + rnd(i + 2) * 0.7, a + since * 2, () => { poly([-24, -5, 26, -9, 20, 7, -18, 8], [R.blue[3], R.blood[3], R.gold[3], R.violet[3]][i % 4]); poly([-14, -3, 18, -6, 10, 2], '#ffffff'); }); }
    },

    chair() {
      hall(R.stone, '#7a121e');
      act(100, 345, 600, () => {
      if (state.hold) {
        at(-120, 640, 2.35, 0, () => figure({ ...STAND, h: [6, -171], n: [2, -141], a: [[24, -112], [30, -74]], b: [[-24, -108], [-26, -70]], l: [[-14, -40], [-24, 0]], r: [[14, -42], [22, 0]] }, HERO));
        at(330 - ease(since / 4) * 90, 640, 2.3, 0, () => figure({ h: [-22, -160], n: [-10, -136], p: [6, -78], a: [[-34, -148], [-52, -178]], b: [[-36, -120], [-62, -124]], l: [[-22, -50], [-34, -6]], r: [[24, -44], [54, -14]] }, { ...THUG, face: -1 })); return;
      }
      const k = ease(since / 0.28), sw = -1.5 + k * 1.75;
      at(300 + k * 30, 640, 2.3, k * 0.32, () => figure({ h: [16, -164], n: [4, -138], p: [0, -78], a: [[34, -150], [52, -178]], b: [[-26, -148], [-34, -182]], l: [[-22, -42], [-46, -8]], r: [[24, -48], [50, -20]] }, { ...THUG, face: -1 }));
      at(-60, 640, 2.35, 0, () => { at(62 + k * 8, -170 + k * 48, 1, sw, chair); figure({ h: [16, -166], n: [6, -138], p: [-8, -78], a: [[36, -148], [58 + k * 10, -176 + k * 50]], b: [[30, -140], [52 + k * 10, -164 + k * 46]], l: [[-34, -46], [-58, 0]], r: [[20, -46], [32, 0]] }, { ...HERO, blow: 2 }); });
      slash(20, 330, 300, -2.1, 0.5, since / 0.55); if (since > 0.18 && since < 0.55) bang(232, 268, 100, 3); splinters(232, 268, since - 0.18); blood(250, 260, since - 0.2, 9, 4);
      }); tally();
    },

    knife() {
      hall(R.blue, '#264470'); const k = ease((since - 0.05) / 0.22);
      act(190, 275, 600, () => {
        at(300, 650, 2.4, 0, () => { figure({ h: [-14, -160], n: [-2, -138], p: [8, -78], a: [[-24, -156], [-44, -190]], b: [[28, -150], [40, -190]], l: [[-6, -40], [-14, 0]], r: [[30, -44], [48, 0]] }, { ...THUG2, face: -1 }); gun(-44, -192, -2.2, 0.6); });
        at(20 + k * 60, 650, 2.3, 0, () => { poly([66, -121, 118, -118, 134, -108, 68, -103], INK); poly([72, -117, 116, -114, 126, -109, 72, -107], R.silver[3]); poly([72, -117, 116, -114, 120, -112, 72, -114], '#ffffff'); rect(58, -118, 14, 13, R.wood[3]); figure({ h: [20, -160], n: [10, -132], p: [-6, -76], a: [[42, -128], [66, -112]], b: [[-18, -112], [-30, -82]], l: [[-34, -42], [-60, 0]], r: [[22, -44], [32, 0]] }, MAID); });
        slash(150, 390, 220, 2.6, 0.1, (since - 0.05) / 0.5, ['#7a121e', '#e25a42', '#ffffff']); blood(344, 384, since - 0.2, 22, 2);
      }); tally();
    },

    run() {
      hall(R.violet, '#264470');
      act(20, 370, 560, () => {
        const d = lancet(140, 60, 220, 516); still('rundoor', () => surround(140, 60, 220, 516, R.stone, 20)); clip(d, () => { night('run', undefined, 580); rainfall(140, 60, 220, 516, 2); });
        const x = -20 + Math.min(since * 120, 270), s = 1.15 - Math.min(since * 0.12, 0.3), j = calm ? 0.5 : Math.sin(since * 16);
        at(x, 592 - s * 6, s, 0.1, () => figure({ h: [14, -166], n: [6, -138], p: [-6, -80], a: [[30, -118], [44 - j * 24, -140]], b: [[-20, -118], [-36 + j * 20, -96]], l: [[14 + j * 22, -48], [-8 + j * 34, -10]], r: [[-8 - j * 22, -44], [-30 - j * 30, -14]] }, { ...THUG, coat: R.olive, hair: R.auburn }));
        at(-250, 668, 2, 0, () => figure({ ...STAND, h: [4, -172], a: [[24, -108], [34, -66]] }, HERO)); at(-120, 672, 1.85, 0, () => figure({ ...STAND, h: [4, -170] }, MAID));
      }); tally();
    },

    guns() { // the long second before the shot
      still('guns', () => { cx.save(); cx.beginPath(); cx.moveTo(-B - 260, 0); cx.lineTo(70, 0); cx.lineTo(-70, 720); cx.lineTo(-B - 260, 720); cx.clip(); wall(-B - 260, 0, 100, 720, R.blood, 5); dark('rgba(7,6,12,.6)', 'rgba(7,6,12,0)', 'rgba(7,6,12,.6)'); cx.restore(); cx.save(); cx.beginPath(); cx.moveTo(70, 0); cx.lineTo(B + 260, 0); cx.lineTo(B + 260, 720); cx.lineTo(-70, 720); cx.clip(); wall(-100, 0, B + 260, 720, R.blue, 5); dark('rgba(7,6,12,.6)', 'rgba(7,6,12,0)', 'rgba(7,6,12,.6)'); cx.restore(); line('M70,0 L-70,720', INK, 22); line('M70,0 L-70,720', R.gold[2], 9); line('M70,0 L-70,720', R.gold[4], 3); });
      const d = Math.min(since * 5, 24), k = W > 900 ? 1 : 0.62;
      const hand = (c, cuff, skin) => {
        poly([-900, 0, -76, -28, -46, 44, -900, 136], INK); poly([-900, 6, -78, -20, -52, 38, -900, 128], c[1]); poly([-900, 6, -78, -20, -70, 0, -900, 40], c[2]); poly([-900, 8, -80, -18, -78, -12, -900, 20], c[3]); for (let i = 0; i < 4; i++) line(`M${-200 - i * 90},0 l24,${96 + i * 6}`, c[0], 7);
        poly([-112, -34, -58, -36, -34, 48, -90, 58], INK); poly([-106, -28, -62, -30, -41, 43, -86, 51], cuff[2]); poly([-106, -28, -62, -30, -59, -20, -103, -17], cuff[4]); line('M-90,-6 L-74,44', cuff[1], 4);
        gun(-10, -14, 0, 2.7); poly([-62, -26, -12, -22, 14, 2, 8, 50, -34, 62, -62, 44], INK); poly([-58, -21, -14, -17, 8, 5, 3, 45, -33, 56, -58, 40], skin[2]); poly([-58, -21, -14, -17, 8, 5, 6, 14, -56, -6], skin[3]); for (const y of [10, 24, 38]) { line(`M-22,${y} L8,${y + 2}`, skin[0], 3.4); line(`M-20,${y - 7} L4,${y - 5}`, skin[4], 3); } poly([0, 6, 36, 10, 38, 24, 4, 26], INK); poly([4, 10, 33, 13, 34, 20, 6, 22], skin[3]);
      };
      at((-210 + d) * k, 320, 1.05 * k, 0.02, () => hand(R.night, R.bone, R.pale)); at((210 - d) * k, 344, 1.05 * k, 0.02, () => hand(R.stone, R.brown, R.skin), -1); tally();
    },

    shatter() {
      dark('#07060c', '#1c1830', '#07060c'); const k = ease(since / 1.6); glow(0, 330, 460, '110,150,200', 0.5);
      for (const x of [-120, 120]) { const y = 320 + since * 4; ring(x, y, 92, 92, INK, 18); ring(x, y, 92, 92, R.gold[1], 12); ring(x, y, 92, 92, R.gold[3], 6); ring(x - 1, y - 2, 92, 92, R.gold[4], 2); }
      for (const [c, w] of [[INK, 17], [R.gold[1], 11], [R.gold[3], 5]]) line('M-28,310 C-14,292 14,292 28,310 M-212,306 L-330,280 M212,306 L330,280', c, w);
      for (const [cx0, seed] of [[120, 3], [-120, 60]]) for (let i = 0; i < 19; i++) {
        const a = i / 19 * 6.283 + rnd(seed + i) * 0.3, r = 20 + rnd(seed + i + 6) * 58, go = (cx0 > 0 ? 1 : 0.35) * k;
        at(cx0 + Math.cos(a) * (r + go * 260 * (0.4 + rnd(i + seed))), 320 + Math.sin(a) * (r + go * 190) + go * since * 26, 1, a + go * 3 * (rnd(i) - 0.5), () => { const e = 26 + rnd(i) * 14; poly([-e, -8, 12, -22, 26, 6, -6, 20], i % 3 ? R.blue[2] : R.blue[3]); poly([-e + 6, -6, 10, -18, 14, -4, -4, 4], i % 3 ? R.blue[3] : R.blue[4]); line(`M${-e},-8 L12,-22 L26,6`, '#d4ecf0', 3); });
      }
      if (since < 0.16) bang(120, 320, 150, 5);
    },

    eyes() { // one green, one grey
      dark('#07060c', '#100c18', '#07060c'); const o = ease((since - 0.4) / 1.1), k = Math.min(1, W / 900), r = R.pale;
      cx.save(); cx.translate(0, 330); cx.scale(k, k);
      rect(-480, -180, 960, 350, hgrad(-470, 470, r[2], r[3], r[3], r[2], r[1], r[0])); soft(-215, 14, 210, 92, r[1], 0.85); soft(-215, 92, 150, 40, r[4], 0.9); soft(-250, -140, 200, 40, r[4], 0.7); soft(215, 14, 220, 100, r[0], 0.9); soft(236, 96, 130, 30, r[2], 0.6); soft(-22, 20, 34, 260, r[4], 1); soft(44, 40, 44, 250, r[0], 0.9); soft(-86, -30, 40, 90, r[1], 0.7);
      bigEye(-215, 18, 1.08, '#8fd08c', '#264638', o, 3); bigEye(215, 18, 1.08, '#f6f4ec', '#5e5e6a', o, 31);
      for (const f of [-1, 1]) { poly([f * 380, -58, f * 240, -106, f * 120, -118, f * 66, -76, f * 110, -84, f * 250, -76, f * 372, -40], INK); for (let i = 0; i < 12; i++) line(`M${f * (90 + i * 23)},${-84 - Math.sin(i / 11 * 3) * 12 + (i > 7 ? (i - 7) * 7 : 0)} l${f * 20},-18`, R.night[3], 3); }
      for (const [f, s0] of [[-1, 0], [1, 30]]) for (let i = 0; i < 22; i++) { const x = f * (310 + rnd(s0 + i) * 190); line(`M${x.toFixed()},-190 C${(x + f * 14).toFixed()},-60 ${(x - f * (30 - rnd(i) * 60)).toFixed()},60 ${(x + f * 10).toFixed()},190`, [INK, R.night[1], INK, R.night[2]][i % 4], 15 - i % 5); } line('M52,-190 C84,-100 46,-20 88,60', INK, 15); line('M46,-190 C70,-110 40,-60 58,-8', R.night[1], 8); line('M57,-180 C86,-96 50,-24 88,44', R.night[3], 3);
      rect(-B, -400, B * 2, 226, INK); rect(-B, 164, B * 2, 400, INK); for (const y of [-178, 160]) { rect(-480, y, 960, 11, R.gold[1]); rect(-480, y, 960, 4, R.gold[3]); }
      cx.restore(); glow(215 * k, 345, 260, '147,190,210', 0.4 * o);
    },

    table() {
      hall(R.stone, '#7a121e'); const k = state.hold ? 0 : ease(since / 0.3), hit = state.hold ? -1 : since;
      act(90, 400, 620, () => {
      [[440, 1.9, THUG2], [300, 2.1, BOSS]].forEach(([x, s, o], j) => { const i = 1 - j, q = ease((hit - 0.45 - i * 0.35) / 0.4); at(x + q * 30, 690, s, q * 0.5, () => { figure({ ...STAND, h: [-3, -170], a: [[-32, -120], [-56, -126]], b: [[26, -106], [30, -70]] }, { ...o, face: -1 }); gun(-58, -128, 0, 0.55, -1); }); blood(x, 420, hit - 0.45 - i * 0.35, 12, i * 9); });
      at(-190, 700, 2.15, 0, () => { gun(74, -128, 0, 0.66); figure({ h: [16, -150], n: [4, -122], p: [-18, -66], a: [[36, -124], [74, -126]], b: [[30, -118], [68, -122]], l: [[24, -56], [4, -4]], r: [[-26, -20], [-62, 0]] }, { ...HERO, glasses: 0, blow: 1.4 }); rect(28, -154, 4, 4, '#d4ecf0'); });
      at(-20 + k * 20, 690, 1, (1 - k) * 1.45, () => { for (const [c, w] of [[INK, 20], [R.wood[2], 12], [R.wood[4], 3]]) line('M4,-168 L-88,-172 M8,-26 L-88,-30', c, w); poly([-7, -217, 52, -229, 63, 12, 4, 17], INK); poly([0, -210, 46, -222, 56, 6, 10, 10], R.wood[2]); poly([0, -210, 14, -214, 24, 9, 10, 10], R.wood[4]); fill('M28,-150 L40,-120 L32,-84 L22,-116 Z', R.wood[1]); });
      if (hit > 0.35 && hit < 0.6 || hit > 0.72 && hit < 0.9) bang(20, 420, 74, 8);
      }); tally();
    },

    street() { // outside, wide
      const y = wide() ? 450 : 500; night('street', undefined, y); still('streetbar', () => { tavern(170, y, 1.04); }); sign(142, y - 254, 0.8); road(y - 2, [[-220, FIRE], [320, FIRE]]); streetlight(-220, y + 30, 0.98); mist(y - 20, 60, 'rgba(38,68,112,.3)', 6);
      if (eyeMix > 0.05 || flash > 0) dianna(-430, y + 26, 1, Math.max(eyeMix * 0.8, Math.min(0.8, flash * 1.4)));
      if (state.pair) at(-40, y + 68, 1.4, 0, () => {
        const c = (a, b, d, e, w0, w1, r) => { limb(a, b, d, e, w0 + 3, w1 + 3, INK); limb(a, b, d, e, w0, w1, r[2]); limb(a, b - 3, d, e - 3, w0 * 0.5, w1 * 0.5, r[3]); };
        figure({ h: [10, -118], n: [0, -92], p: [-10, -34], a: [[32, -58], [44, -34]], b: [[20, -52], [10, -26]], l: [[28, -30], [18, 0]], r: [[-30, -8], [-60, 0]] }, { ...HERO, glasses: 0, skirts: 0 });
        c(0, -22, -34, -34, 13, 9, R.blood); c(-34, -34, -62, -6, 8, 6, R.pale); c(-62, -6, -76, -4, 5, 4, R.brown); c(48, -46, 4, -26, 14, 14, R.bone); oval(24, -32, 12, 8, R.blood[3]); // she lies across his knees, her head back, her hair hanging
        poly([62, -72, 80, -76, 92, -64, 96, -40, 104, -14, 92, -20, 90, -2, 80, -18, 74, -6, 72, -34], INK); poly([66, -70, 79, -73, 89, -62, 92, -40, 98, -20, 90, -26, 87, -9, 80, -24, 76, -14, 75, -40], R.auburn[2]); line('M80,-68 L86,-32 M74,-62 L79,-30', R.auburn[4], 2.6);
        poly([54, -48, 56, -62, 60, -68, 62, -76, 67, -72, 76, -68, 80, -56, 74, -46, 62, -40], INK); poly([57, -50, 59, -61, 62, -66, 64, -72, 67, -69, 74, -66, 77, -56, 72, -48, 62, -43], R.pale[3]); line('M68,-65 L72,-62', INK, 2.4); line('M61,-62 L63,-60', R.blood[3], 2.6); c(44, -40, 56, -6, 6, 4, R.pale);
      });
      if (state.relic) at(20, y + 54, 1.5, 0, () => { oval(20, 6, 90, 12, 'rgba(143,192,214,.3)'); for (const [c, w] of [[INK, 9], [R.gold[1], 6], [R.gold[4], 2.6]]) { for (const x of [-16, 24]) ring(x, 0, 17, 8, c, w); line('M1,-1 L7,-1 M41,0 L74,8 M-33,0 L-58,-10', c, w); } poly([-24, -3, -12, -7, -12, 5], '#d4ecf0'); glow(-14, 0, 60, '150,200,230', 0.5 + wave(2) * 0.2); });
      splashes(y + 16, 712, rainNow * 1.5); rainfall(-W / 2, 0, W, 720, rainNow * 3.2, 0.2);
    },

    embrace() { // outside, close
      cx.save(); cx.translate(-cam.x * 0.4, 0); night('near', ['#07060c', '#0b1224', '#152444', '#3c2a55'], 560); still('embraceback', () => { tavern(-620, 640, 1.3); dark('rgba(7,6,12,.45)', 'rgba(21,36,68,.45)', 'rgba(7,6,12,.6)'); }); cx.restore();
      if (eyeMix > 0.05 || flash > 0) dianna(-420, 560, 1.7, Math.max(eyeMix * 0.45, Math.min(0.7, flash * 1.3))); rainfall(-W / 2 - 90, 0, W + 180, 720, rainNow * 1.6, 0.2);
      const br = wave(0.8) * 2, kiss = state.kiss ? ease(since / 2) : 0;
      fit(40, 330, 330, () => {
        at(180 - kiss * 150, 226 + br + kiss * 106, 1.2, 0.42 + kiss * 0.1, () => vicent({ glasses: false, eye: '#c8c8c8', closed: state.kiss, down: 1, rim: '#e25a42' }), -1);
        at(-148, 446 + br, 1.1, -0.98, () => lisa({ down: 1, smile: state.smile, eyes: state.lisaEyes, blush: '' }));
        fill('M-900,1600 L-900,724 C-300,690 -120,668 40,640 C140,610 240,574 340,560 L1200,600 L1200,1600 Z', R.night[1]); line('M-900,724 C-300,690 -120,668 40,640 C140,610 240,574 340,560 L1200,600', R.night[3], 6);
      });
      rainfall(-W / 2 - 90, 0, W + 180, 720, rainNow * 1.6, 0.2, '170,205,225', 1.4);
    },

    eye() { // whoever has been telling you this
      dark('#07060c', '#1c1830', '#07060c'); glow(0, 330, 620, '110,140,180', 0.45); const s = clamp(W / 400, 1.1, 2.5);
      bigEye(0, 330, s + since * 0.004, '#f6f4ec', '#5e5e6a', state.lid, 31); if (rainNow > 0.05) rainfall(-W / 2, 0, W, 720, rainNow, 0.16);
    },
  };

  /* ---------- frame ---------- */
  let last = 0, target = 0, pixels, look, lut;
  // Which side of the picture the current speaker is on: -1 left, 1 right, 0 nobody.
  function side() {
    const w = state.speaker; if (!w) return 0;
    if (state.scene === 'talk') return w === 'LISA' ? 1 : w === 'VICENT' ? -1 : 0;
    if (state.scene === 'embrace') return w === 'LISA' ? -1 : w === 'VICENT' ? 1 : 0;
    return w === (state.leftIs || String(state.left).toUpperCase()) ? -1 : w === (state.rightIs || String(state.right).toUpperCase()) ? 1 : 0;
  }
  // Signs painted into the picture, one screen pixel per letter pixel. x is the middle.
  function print(text, x, y, color) { const m = cx.getTransform(), p = m.transformPoint(new DOMPoint(x, y)); cx.save(); cx.setTransform(1, 0, 0, 1, Math.round(p.x), Math.round(p.y)); cx.font = '12px "Heavy Rain"'; cx.textAlign = 'center'; cx.textBaseline = 'top'; cx.fillStyle = color; cx.fillText(text, 0, -3); cx.restore(); }
  function makePalette() { // for every colour there could be, the nearest one there is
    const all = [...new Set([...Object.values(R).flat(), ...EXTRA])].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); lut = new Uint32Array(32768);
    for (let i = 0; i < 32768; i++) {
      const r = (i >> 10) * 8.226, g = (i >> 5 & 31) * 8.226, b = (i & 31) * 8.226; let best = 1e9, c;
      for (const q of all) { const dr = r - q[0], dg = g - q[1], db = b - q[2], d = 3 * dr * dr + 5 * dg * dg + 2 * db * db; if (d < best) { best = d; c = q; } }
      lut[i] = 0xff000000 | c[2] << 16 | c[1] << 8 | c[0];
    }
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v - 7.5) * 1.5);
  function develop() { // the painted frame, in the palette and dithered
    const w = cv.width, h = cv.height, d = cx.getImageData(0, 0, w, h).data, o = pixels;
    const q = v => (v < 0 ? 0 : v > 255 ? 255 : v) >> 3;
    for (let y = 0, i = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4, p++) { const t = BAYER[(y & 3) * 4 + (x & 3)]; o[p] = lut[q(d[i] + t) << 10 | q(d[i + 1] + t) << 5 | q(d[i + 2] + t)]; }
    out.putImageData(look, 0, 0);
  }
  function resize() { // whole screen pixels per picture pixel, so every one is the same size
    const dpr = window.devicePixelRatio || 1, n = Math.max(1, Math.round(innerHeight * dpr / 300)), work = cx.canvas;
    cv.width = work.width = Math.ceil(innerWidth * dpr / n); cv.height = work.height = Math.ceil(innerHeight * dpr / n); cv.style.width = cv.width * n / dpr + 'px'; cv.style.height = cv.height * n / dpr + 'px';
    look = out.createImageData(cv.width, cv.height); pixels = new Uint32Array(look.data.buffer); scale = cv.height / 720; W = cv.width / scale; B = Math.max(W, 1000); stills = {};
  }
  function frame(ms) {
    requestAnimationFrame(frame); const t = ms / 1000; if (t - last < 0.03) return; // thirty a second is plenty for pixels
    const dt = Math.min(0.05, t - last || 0); last = t; now += dt; since += dt;
    flash = Math.max(0, flash - dt * 1.1); shake = Math.max(0, shake - dt * 2.4); fade = Math.min(1, fade + dt * 2.2);
    eyeMix += ((state.eye ? 1 : 0) - eyeMix) * Math.min(1, dt * 4); rainNow += (state.rain - rainNow) * Math.min(1, dt * 0.9);
    const narrow = W < 900, pair = state.scene === 'talk' || state.scene === 'duo', two = pair || state.scene === 'embrace';
    let dir = two ? side() : 0; if (dir) cam.side = dir; else if (pair && narrow) dir = cam.side || (state.scene === 'duo' && !state.left ? 1 : -1);
    if (narrow && pair && state.outside) dir = 0; // somebody is out there: look between the two of them
    target = dir * (narrow ? (pair ? 205 : 0) : 34); cam.x += (target - cam.x) * Math.min(1, dt * 3);
    cx.setTransform(scale, 0, 0, scale, cv.width / 2, 0); cx.imageSmoothingEnabled = false;
    if (shake > 0 && !calm) cx.translate((Math.random() - 0.5) * shake * 22, (Math.random() - 0.5) * shake * 22);
    cx.save(); if (two) cx.translate(-cam.x, 0); (scenes[state.scene] || scenes.black)(); cx.restore();
    if (eyeMix > 0.01) { cx.save(); cx.globalCompositeOperation = 'saturation'; cx.globalAlpha = eyeMix * 0.82; rect(-B, 0, B * 2, 720, '#808080'); cx.restore(); }
    if (flash > 0) rect(-B, 0, B * 2, 720, `rgba(200,220,235,${flash * 0.16})`);
    const v = cx.createRadialGradient(0, 330, 280, 0, 360, Math.max(W * 0.62, 540)); v.addColorStop(0, 'rgba(7,6,12,0)'); v.addColorStop(1, 'rgba(7,6,12,.6)'); rect(-B, 0, B * 2, 720, v);
    if (fade < 1) rect(-B, 0, B * 2, 720, `rgba(7,6,12,${1 - Math.ceil(fade * 5) / 5})`); // in steps, like an old palette fade
    develop();
  }

  return {
    state,
    init(canvas) { cv = canvas; out = cv.getContext('2d'); cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); calm = matchMedia('(prefers-reduced-motion: reduce)').matches; makePalette(); resize(); addEventListener('resize', resize); document.fonts.load('12px "Heavy Rain"'); requestAnimationFrame(frame); },
    scene(name, props = {}) {
      if (!scenes[name]) throw new Error('No scene ' + name);
      const moved = name === 'duo' && ['place', 'left', 'right'].some(k => k in props && props[k] !== state[k]);
      Object.assign(state, { outside: '', candles: false, ball: false, open: false, gate: false, asleep: false, offShift: false, leftIs: '', rightIs: '' }, props); if (moved || name !== state.scene || props.cut) { state.scene = name; since = 0; fade = props.cut ? 1 : 0; cam.x = 0; cam.side = 0; } },
    set(props) { if ('kiss' in props) since = 0; Object.assign(state, props); },
    lightning() { flash = 1; }, shake(a = 1) { shake = a; },
    names: Object.keys(scenes), places: Object.keys(PLACE), people: Object.keys(PORTRAIT),
  };
})();
if (typeof module !== 'undefined') module.exports = Art;
