// Everything on screen behind the text is drawn here, in code, in a cut-paper style.
// Logical space: 720 units tall, x = 0 is the centre of the screen, width follows the window.
const Art = (() => {
  const C = {
    ink: '#0a0c12', night: '#111a28', slate: '#1d2b3d', rain: '#8fb0c8', cold: '#35536b',
    amber: '#e8a13c', ember: '#a8541d', wood: '#2c1712', red: '#bf3126', maroon: '#3b0d0f',
    ochre: '#dc9a2a', teal: '#1d5a63', cream: '#efe4cb', green: '#4fae7a', silver: '#c6d2da',
    skin: '#e2b189', skinDark: '#4a2a2a',
  };

  // What the story can change about the picture.
  const state = {
    scene: 'black', speaker: null, rain: 0.35, glasses: true, smile: 1, lisaEyes: 1,
    num: 5, lid: 1, eye: false, hold: false, place: 'bar', left: 'vicent', right: 'lisa', leftIs: '', rightIs: '', outside: '', reflect: 0, reflect2: 0, // hold: the moment before the blow
  };
  let cv, cx, W = 1280, B = 1280, scale = 1, // W is the visible width, B is how far backgrounds reach each side
     now = 0, since = 0, flash = 0, shake = 0, eyeMix = 0;
  let cam = { x: 0 }, fade = 1, calm = false, rainNow = 0.35;
  const paths = {};
  const path = d => paths[d] || (paths[d] = new Path2D(d));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // Cut-paper "boil": shapes twitch a few times a second instead of moving smoothly.
  const boil = (n, amt = 2) => calm ? 0 : (rnd(n + Math.floor(now * 7) * 13.7) - 0.5) * amt;

  /* ---------- small drawing helpers ---------- */
  const fill = (d, color) => { cx.fillStyle = color; cx.fill(typeof d === 'string' ? path(d) : d); };
  const line = (d, color, w = 2) => {
    cx.strokeStyle = color; cx.lineWidth = w; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.stroke(path(d));
  };
  const rect = (x, y, w, h, color) => { cx.fillStyle = color; cx.fillRect(x, y, w, h); };
  const poly = (pts, color) => {
    cx.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? cx.lineTo(pts[i], pts[i + 1]) : cx.moveTo(pts[0], pts[1]);
    cx.closePath(); cx.fillStyle = color; cx.fill();
  };
  const oval = (x, y, rx, ry, color, rot = 0) => {
    cx.beginPath(); cx.ellipse(x, y, rx, ry, rot, 0, 7); cx.fillStyle = color; cx.fill();
  };
  const at = (x, y, s, rot, fn, flip = 1) => {
    cx.save(); cx.translate(x, y); cx.scale(s * flip, s); cx.rotate(rot); fn(); cx.restore();
  };
  const clip = (d, fn) => { cx.save(); cx.clip(typeof d === 'string' ? path(d) : d); fn(); cx.restore(); };
  const glow = (x, y, r, rgb, a) => {
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`);
    cx.save(); cx.globalCompositeOperation = 'screen'; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.restore();
  };
  const vgrad = (y0, y1, ...stops) => {
    const g = cx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g;
  };

  // On narrow screens, shrink the figures around a point so nobody is cropped out. Backgrounds stay full size.
  const fit = (mid, half, y, fn, lift = 0) => { const k = Math.min(1, W / 2 / half); cx.save(); if (k < 1) { cx.translate(0, y - lift); cx.scale(k, k); cx.translate(-mid, -y); } fn(); cx.restore(); };

  /* ---------- hand-cut lettering: straight cuts only ---------- */
  const GLYPH = {
    H: [3.5, [0,0,1.1,0,1.1,2.4,2.4,2.4,2.4,0,3.5,0,3.5,6,2.4,6,2.4,3.5,1.1,3.5,1.1,6,0,6]],
    E: [3, [0,0,3,0,3,1.1,1.1,1.1,1.1,2.4,2.6,2.4,2.6,3.5,1.1,3.5,1.1,4.9,3,4.9,3,6,0,6]],
    A: [3.9, [1.2,0,2.7,0,3.9,6,2.75,6,2.5,4.7,1.4,4.7,1.15,6,0,6], [1.6,3.7,2.3,3.7,1.95,1.7]],
    V: [3.9, [0,0,1.15,0,1.95,4,2.75,0,3.9,0,2.6,6,1.3,6]],
    Y: [3.9, [0,0,1.2,0,1.95,2,2.7,0,3.9,0,2.5,3.4,2.5,6,1.4,6,1.4,3.4]],
    R: [3.6, [0,0,2.5,0,3.4,.8,3.4,2.6,2.6,3.5,3.6,6,2.4,6,1.6,3.8,1.1,3.8,1.1,6,0,6], [1.1,1.1,2,1.1,2.3,1.4,2.3,2.3,2,2.6,1.1,2.6]],
    I: [1.1, [0,0,1.1,0,1.1,6,0,6]],
    N: [3.5, [0,0,1.1,0,2.4,3.3,2.4,0,3.5,0,3.5,6,2.4,6,1.1,2.7,1.1,6,0,6]],
    5: [3.4, [0,0,3.2,0,3.2,1.1,1.1,1.1,1.1,2.2,2.5,2.2,3.4,3,3.4,5.2,2.6,6,0,6,0,4.9,2,4.9,2.3,4.6,2.3,3.6,2,3.3,0,3.3]],
    4: [3.5, [1.7,0,2.9,0,2.9,3.4,3.5,3.4,3.5,4.5,2.9,4.5,2.9,6,1.8,6,1.8,4.5,0,4.5,0,3.5], [1.8,1.8,1.1,3.4,1.8,3.4]],
    3: [3.4, [0,0,2.6,0,3.3,.7,3.3,2.4,2.7,3,3.4,3.6,3.4,5.2,2.6,6,0,6,0,4.9,2,4.9,2.3,4.6,2.3,3.9,2,3.5,.8,3.5,.8,2.5,2,2.5,2.2,2.2,2.2,1.4,1.9,1.1,0,1.1]],
    2: [3.4, [0,0,2.6,0,3.4,.8,3.4,2.6,1.3,4.9,3.4,4.9,3.4,6,0,6,0,4.7,2.3,2.2,2.3,1.4,2,1.1,0,1.1]],
    1: [2.1, [0,.8,1.2,0,2.1,0,2.1,6,1,6,1,1.6,0,1.9]],
    0: [3.4, [.8,0,2.6,0,3.4,.9,3.4,5.1,2.6,6,.8,6,0,5.1,0,.9], [1.3,1.1,2.1,1.1,2.3,1.4,2.3,4.6,2.1,4.9,1.3,4.9,1.1,4.6,1.1,1.4]],
  };
  function word(str, x, y, u, color, seed = 1) {
    cx.fillStyle = color;
    [...str].forEach((ch, i) => {
      const [w, ...loops] = GLYPH[ch];
      cx.save();
      cx.translate(x + w * u / 2, y + 3 * u + (rnd(seed + i) - 0.5) * u * 0.35);
      cx.rotate((rnd(seed * 3 + i) - 0.5) * 0.07 + boil(seed + i, 0.006));
      cx.translate(-w * u / 2, -3 * u);
      cx.beginPath();
      loops.forEach((p, l) => {
        for (let k = 0; k < p.length; k += 2) {
          const px = (p[k] + (rnd(seed + i * 9 + k + l * 40) - 0.5) * 0.16) * u;
          const py = (p[k + 1] + (rnd(seed + i * 7 + k + l * 50 + 3) - 0.5) * 0.16) * u;
          k ? cx.lineTo(px, py) : cx.moveTo(px, py);
        }
        cx.closePath();
      });
      cx.fill('evenodd'); cx.restore();
      x += (w + 0.45) * u;
    });
  }

  /* ---------- portraits: both drawn facing right, flipped when needed ---------- */
  const V_FACE = 'M10,-92 C40,-92 60,-72 62,-44 C62,-36 57,-33 58,-27 C64,-10 79,2 88,15 C90,21 82,25 70,25 C68,29 74,32 75,36 C76,40 68,41 64,42 C70,44 73,48 71,53 C69,57 62,58 62,63 C66,70 69,78 62,86 C54,96 38,94 26,88 C6,80 -8,66 -16,48 L-44,40 L-44,-80 Z';
  const V_HAIR = 'M34,-84 C28,-122 -40,-132 -78,-98 C-114,-62 -100,0 -106,60 C-110,110 -128,150 -128,188 L-108,176 L-104,206 L-84,180 L-74,212 L-56,182 L-40,204 L-30,176 L-18,190 C-8,150 -16,112 -20,80 C-22,52 -10,34 -8,8 C-4,-30 14,-58 44,-72 C42,-80 38,-84 34,-84 Z';

  function vicent(o = {}) {
    const lit = o.light || C.skin, shade = o.shade || C.skinDark, rim = o.rim || C.cold;
    cx.save(); cx.translate(0, -26);
    // coat
    fill('M-190,420 C-186,270 -140,200 -60,172 L40,150 C100,190 150,240 160,420 Z', '#0b0d14');
    fill('M8,60 L34,92 C34,120 40,140 52,160 L-30,190 L-46,60 Z', shade);
    clip('M8,60 L34,92 C34,120 40,140 52,160 L-30,190 L-46,60 Z', () => fill('M20,92 L60,90 L60,180 L34,170 C36,140 30,110 20,92 Z', lit));
    // raised collar
    fill('M-70,210 C-74,160 -52,116 -26,104 C-22,140 0,176 40,214 L30,300 Z', '#151a26');
    fill('M44,148 C60,136 74,132 82,134 C86,160 70,200 46,232 Z', '#151a26');
    line('M82,134 C86,160 70,200 46,232', lit, 2.5);
    line('M-190,420 C-186,270 -140,200 -74,176', rim, 3);
    cx.restore();
    // face
    fill(V_FACE, shade);
    clip(V_FACE, () => {
      fill('M36,-96 C44,-60 30,-46 34,-22 C38,-6 52,6 44,24 C34,40 30,58 40,76 C44,88 60,100 90,96 L110,-96 Z', lit);
      if (!o.clean) fill('M58,66 C46,60 34,70 30,92 L70,100 Z', shade); // stubbled jaw
      fill('M62,42 L46,43 L44,40 L64,39 Z', shade);            // mouth
      fill('M60,24 C70,27 80,25 88,18 L74,34 L62,34 Z', shade); // under the nose
    });
    if (o.smile) line('M48,42 C42,40 38,36 36,31', shade, 3);
    // brow and eye
    fill('M34,-44 C46,-52 56,-50 62,-44 L60,-38 C52,-43 44,-42 35,-38 Z', '#0d0b10');
    if (!o.glasses) {
      if (o.closed) line('M36,-22 C44,-17 52,-18 57,-21', '#1a0f12', 3.5);
      else {
        fill('M36,-22 C42,-31 52,-31 57,-25 L56,-17 C48,-14 41,-16 36,-22 Z', '#e9ecec');
        oval(49.5, -22, 6, 7.5, o.eye || C.green); oval(51.5, -22, 2, 3, '#07090c'); oval(52.5, -25, 1.3, 1.6, '#fff');
        line('M34,-22 C42,-32 52,-32 58,-26', '#120a0d', 3.5);
      }
    }
    if (o.tied) {
      fill('M42,-76 C40,-116 -34,-126 -68,-88 C-92,-54 -84,-10 -60,18 L-26,24 C-20,4 -24,-14 -14,-34 C-2,-54 20,-64 44,-70 Z', '#07080d');
      fill('M-70,-26 C-100,-18 -112,20 -108,60 C-112,92 -124,112 -118,134 C-98,120 -84,90 -84,56 C-82,30 -74,12 -62,2 Z', '#07080d'); line('M-76,-20 L-66,2', '#8d1f1a', 7);
      line('M24,-98 C-16,-108 -52,-88 -64,-50', rim, 2.5); line('M14,-84 C-18,-84 -42,-62 -50,-28', 'rgba(110,140,170,.35)', 2);
      fill('M-30,-8 C-18,-20 -2,-10 -6,8 C-8,22 -22,26 -28,16 Z', shade); return;
    }
    // hair
    fill(V_HAIR, '#07080d');
    line('M20,-104 C-30,-116 -70,-90 -82,-48 C-90,-10 -84,60 -92,120', rim, 2.5);
    line('M8,-90 C-34,-94 -58,-66 -62,-20 C-66,40 -62,90 -72,150', 'rgba(110,140,170,.35)', 2);
    line('M10,-76 C-20,-66 -38,-30 -38,10 C-40,60 -34,110 -46,170', 'rgba(110,140,170,.28)', 2);
    fill('M40,-82 C52,-60 40,-30 30,-4 C22,20 26,40 18,62 C8,40 14,14 18,-8 C22,-36 24,-60 20,-80 Z', '#07080d');
    if (o.glasses) {
      line('M46,-26 L-6,-30', '#c9a24a', 3.5);
      oval(56, -20, 13, 21, '#0c0f16'); cx.strokeStyle = '#d6ad52'; cx.lineWidth = 3.5;
      cx.beginPath(); cx.ellipse(56, -20, 13, 21, 0, 0, 7); cx.stroke();
      fill('M50,-32 L62,-36 L52,-10 Z', 'rgba(255,225,170,.6)');
    }
  }

  const L_FACE = 'M4,-88 C34,-90 53,-68 54,-42 C54,-35 50,-31 51,-25 C56,-14 69,-3 76,6 C78,12 70,15 59,16 C59,20 67,24 68,29 C68,33 61,34 57,35 C63,37 66,41 64,46 C62,50 55,51 55,56 C59,62 59,70 53,76 C45,84 30,81 20,75 C2,65 -8,54 -14,40 L-40,34 L-40,-76 Z';
  function lisa(o = {}) {
    const lit = o.light || '#f0c49c', shade = o.shade || '#8c4a3a', hair = o.hair || '#7a2a1c', hairD = o.hairD || '#3d1213', hairL = o.hairL || '#b14a2c';
    const smile = o.smile ?? 1;
    cx.save(); cx.translate(0, -34);
    if (o.coat) { fill('M-160,420 C-156,290 -116,220 -44,190 L30,176 C92,200 124,270 130,420 Z', o.coat); fill('M-160,420 C-156,290 -116,220 -76,204 C-66,280 -64,350 -70,420 Z', o.coatD); } else {
    fill('M-150,420 C-148,290 -110,220 -44,190 L30,176 C88,200 116,270 120,420 Z', '#e6dcc8');       // blouse
    fill('M-150,420 C-148,290 -110,220 -70,204 C-60,280 -60,350 -64,420 Z', '#8f8a86');
    fill('M-44,420 L-36,268 L74,262 L92,420 Z', '#20161a');                                           // apron
    fill('M-36,268 L-44,192 L-30,186 L-20,268 Z', '#20161a'); fill('M56,264 L36,180 L48,184 L74,262 Z', '#20161a'); }
    fill('M0,56 L24,78 C22,120 26,150 40,178 C20,204 -20,206 -46,190 L-38,40 Z', shade);               // neck
    clip('M0,56 L24,78 C22,120 26,150 40,178 C20,204 -20,206 -46,190 L-38,40 Z', () => fill('M12,84 C8,120 4,160 20,206 L70,206 L40,70 Z', lit));
    fill('M-46,190 C-36,180 -34,172 -30,164 C-14,184 8,196 24,214 L-14,240 Z', o.coatD || '#fbf4e4');            // collar
    fill('M40,178 C42,170 40,164 42,160 C56,172 60,190 54,216 L26,212 Z', o.coatD || '#fbf4e4');
    if (o.wound) { oval(10, 372, 46, 34, '#8d1319'); oval(30, 392, 30, 26, '#6b0b12'); }
    cx.restore(); fill(L_FACE, lit);
    clip(L_FACE, () => {
      fill('M-60,-100 L4,-100 C16,-60 -2,-30 6,0 C12,26 2,44 24,66 C34,78 44,84 50,92 L-60,92 Z', shade);
      oval(36, 14, 15, 9, o.blush || 'rgba(214,92,70,.35)');
      fill('M52,16 C60,18 68,15 76,8 L64,22 Z', shade);
    });
    // lips
    fill('M46,35 C54,27 62,23 69,28 C68,33 62,34 57,35 Z', o.lip || '#c2202a');
    fill('M46,35 C53,36 60,35 64,40 C66,46 58,50 52,46 Z', o.lipD || '#a3161f');
    if (smile > 0.3) { line('M46,35 C41,33 37,29 35,24', '#6d2a26', 2.6); line('M31,28 C29,22 30,17 33,13', 'rgba(110,42,38,.5)', 2); }
    // eye
    line('M22,-42 C32,-51 43,-50 50,-43', '#4a1a14', 4);
    if ((o.eyes ?? 1) < 0.5) line('M24,-20 C32,-14 41,-15 47,-19', '#241012', 4);
    else {
      fill('M26,-20 C32,-28 42,-28 48,-23 L47,-16 C40,-13 32,-14 26,-20 Z', '#f3ece0');
      clip('M26,-20 C32,-28 42,-28 48,-23 L47,-16 C40,-13 32,-14 26,-20 Z', () => { oval(42.5, -20.5, 5.4, 7, o.iris || '#6a4526'); oval(44, -20.5, 2.6, 4, '#0c0808'); });
      oval(44.5, -23, 1.2, 1.4, '#fff');
      line('M19,-18 C30,-30 42,-31 50,-24', '#1c0c0e', 5); line('M19,-18 L12,-22', '#1c0c0e', 3);
    }
    // hair, pinned up at the end of a long shift
    if (o.down) {
      fill('M30,-80 C24,-120 -44,-126 -78,-92 C-112,-50 -92,10 -112,60 C-126,110 -100,150 -112,200 C-70,214 -40,190 -30,150 C-22,110 -34,70 -20,40 C-14,10 -14,-34 8,-58 C20,-68 32,-70 36,-72 Z', hair);
      line('M4,-100 C-50,-104 -84,-60 -80,-6 C-78,50 -96,90 -88,150', hairL, 3); line('M0,-84 C-40,-80 -60,-40 -56,10 C-54,60 -66,100 -60,160', hairD, 4);
    } else {
      oval(-86, -92, 46, 40, hairD, -0.5); oval(-82, -96, 40, 34, hair, -0.5);
      line('M-108,-104 C-96,-124 -66,-124 -54,-104', hairL, 3); line('M-104,-84 C-90,-100 -70,-98 -58,-84', hairD, 3);
      fill('M34,-78 C26,-122 -40,-130 -74,-96 C-104,-60 -78,-4 -56,24 C-46,34 -34,30 -30,16 C-20,-20 0,-50 36,-70 Z', hair);
      line('M18,-104 C-20,-116 -58,-98 -72,-62', hairL, 3.5); line('M10,-88 C-24,-90 -48,-66 -54,-30', hairD, 3.5); line('M2,-74 C-20,-66 -34,-44 -40,-10', hairD, 3);
      line('M-32,10 C-24,36 -38,56 -28,84', hair, 5); line('M-40,22 C-46,50 -36,64 -46,88', hair, 4);
      oval(-20, 34, 4, 6, C.amber);
    }
    line('M28,-82 C42,-72 40,-52 32,-36', hair, 5);
  }

  // The month before: her own coat, her own two eyes. Afterwards: neither.
  const girl = o => lisa({ down: 1, smile: 0, hair: '#9a7a45', hairD: '#5f4726', hairL: '#cfae6d', iris: '#8fa9b8', coat: '#d9a02f', coatD: '#8f6418', light: '#efd0b0', shade: '#7d5a52', ...o });
  const spectre = () => lisa({ down: 1, smile: 0, eyes: 0, lip: '#93a6b3', lipD: '#7d909d', blush: 'rgba(0,0,0,0)', hair: '#a9b9c4', hairD: '#7d909d', hairL: '#e8f1f6', coat: '#c3d1da', coatD: '#8ea2af', light: '#eef4f7', shade: '#9fb2be' });

  function edith(o = {}) {
    const lit = o.light || '#eec3a2', shade = '#9a5f50';
    cx.save(); cx.translate(0, -30);
    fill('M-170,420 C-172,280 -140,196 -60,168 L30,170 C84,196 108,270 112,420 Z', '#6b4a74'); fill('M-170,420 C-172,280 -140,196 -84,180 C-84,260 -78,340 -84,420 Z', '#46304f');
    for (let i = 0; i < 5; i++) line(`M${-60 + i * 34},${200 - (i % 2) * 6} L${-66 + i * 38},420`, 'rgba(255,235,255,.13)', 5);
    fill('M-6,60 L26,80 C26,120 28,140 38,172 C16,198 -22,196 -46,176 L-40,40 Z', shade); fill('M-46,168 C-20,190 14,196 42,166 L50,190 C16,220 -28,212 -56,192 Z', '#e9dcc4');
    for (let i = 0; i < 7; i++) oval(-34 + i * 12, 184 + Math.sin(i / 6 * 3.14) * 14, 6, 6, '#f7f1e2');
    cx.restore(); fill(L_FACE, lit);
    clip(L_FACE, () => { fill('M-60,-100 L-2,-100 C6,-60 -10,-30 -2,0 C6,26 -4,44 20,66 C30,78 40,84 50,92 L-60,92 Z', shade); oval(34, 16, 15, 10, 'rgba(214,92,70,.32)'); fill('M50,18 C60,20 70,16 77,8 L64,24 Z', shade); });
    for (const d of ['M20,-62 C32,-66 44,-62 50,-56', 'M22,-52 C34,-56 44,-53 50,-48', 'M16,-14 L6,-20', 'M16,-9 L5,-9', 'M32,24 C28,36 30,48 36,56', 'M22,30 C18,44 22,58 30,66', 'M18,84 C14,96 16,112 14,122']) line(d, 'rgba(110,50,42,.62)', 2.2);
    line('M46,37 C54,34 60,35 66,33', '#9c2f35', 5); if (o.smile) line('M46,37 C41,35 38,31 36,27', '#6d2a26', 2.4);
    line('M24,-38 C34,-45 44,-43 50,-38', '#d9d2c6', 5);
    if (o.eyes === 0) line('M26,-20 C34,-15 42,-16 47,-19', '#2b1714', 4);
    else { fill('M27,-19 C32,-26 42,-26 48,-22 L47,-15 C40,-13 32,-14 27,-19 Z', '#f3ece0'); oval(43, -19.5, 4.6, 5.8, '#4a7396'); oval(44.2, -19.5, 2.2, 3, '#0c0808'); line('M22,-18 C32,-28 42,-28 49,-23', '#2b1714', 3.6); }
    line('M36,-20 L-16,-26', '#8b6a3d', 3); cx.strokeStyle = '#a57f49'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(44, -14, 13, 14, 0, 0, 7); cx.stroke();
    [[-70, -40, 34], [-78, -4, 30], [-64, 26, 26], [-62, -74, 36], [-30, -100, 36], [6, -100, 28], [24, -84, 20], [-34, -60, 38], [-40, -14, 30], [-38, 14, 22]].forEach(([x, y, q], i) => oval(x, y, q, q, i % 3 ? '#ece7de' : '#d8d1c6'));
    [[-70, -44, 20], [-60, -78, 22], [-28, -102, 22], [6, -102, 16], [-36, -58, 22], [-44, -10, 17]].forEach(([x, y, q]) => { cx.strokeStyle = 'rgba(140,130,125,.5)'; cx.lineWidth = 2.4; cx.beginPath(); cx.arc(x, y, q, 2.6, 5.6); cx.stroke(); });
  }

  // Niko, Anton and Dianna's father
  function man(o) {
    const lit = o.light || C.skin, shade = o.shade || C.skinDark, col = o.coat, hair = o.hair;
    cx.save(); cx.translate(0, -26); const w = o.wide || 1; cx.scale(w, 1);
    fill('M-180,420 C-176,270 -134,200 -60,172 L40,150 C98,190 144,240 152,420 Z', col); fill('M-180,420 C-176,270 -134,200 -80,180 C-76,260 -70,340 -80,420 Z', o.coatD);
    fill('M8,60 L34,92 C34,120 40,140 52,160 L-30,190 L-46,60 Z', shade); fill('M-66,206 C-68,166 -50,132 -28,122 C-22,148 2,176 40,206 L28,280 Z', o.coatD); fill('M44,152 C58,142 70,140 76,142 C80,164 66,200 44,228 Z', o.coatD);
    if (o.tie) { fill('M20,186 L48,172 L58,236 L34,420 L14,420 Z', '#d9d2c4'); fill('M34,196 L46,192 L50,214 L46,330 L32,344 L30,214 Z', '#111'); }
    cx.restore(); fill(V_FACE, shade);
    clip(V_FACE, () => {
      fill('M30,-96 C40,-60 24,-46 28,-22 C32,-6 46,6 38,24 C28,40 24,58 34,76 C42,90 60,100 90,96 L110,-96 Z', lit);
      if (o.beard) fill('M58,56 C46,54 30,60 22,40 L-20,20 L-20,110 L80,110 L70,62 Z', hair);
      fill('M62,42 L46,43 L44,40 L64,39 Z', shade); fill('M60,24 C70,27 80,25 88,18 L74,34 L62,34 Z', shade);
      if (o.young) for (const [x, y] of [[46, 2], [54, 6], [48, 11], [60, 2], [40, 6]]) oval(x, y, 1.7, 1.7, 'rgba(140,70,40,.6)');
    });
    if (o.tash) fill('M76,26 C66,22 50,28 38,46 C52,42 62,40 76,36 Z', hair);
    if (o.old) for (const d of ['M22,-16 L10,-22', 'M22,-10 L9,-10', 'M34,-60 C44,-62 52,-58 58,-54', 'M38,24 C34,34 34,44 40,52']) line(d, 'rgba(60,25,22,.6)', 2.4);
    line(o.young ? 'M34,-46 C44,-54 54,-51 60,-46' : 'M32,-42 C44,-48 54,-44 62,-36', o.brow || hair, o.young ? 6 : 9);
    fill('M36,-22 C42,-31 52,-31 57,-25 L56,-17 C48,-14 41,-16 36,-22 Z', '#e9ecec'); oval(50.5, -22, 5, 6.6, o.iris || '#5c4a32'); oval(52, -22, 2.2, 3.2, '#07090c'); oval(53, -25, 1.2, 1.4, '#fff'); line('M34,-22 C42,-32 52,-32 58,-26', '#120a0d', 3.5);
    fill('M44,-74 C44,-112 -30,-124 -62,-84 C-84,-50 -70,0 -50,36 L-24,30 C-18,14 -26,0 -20,-14 C-12,-34 -6,-50 14,-58 C30,-60 42,-62 44,-74 Z', hair);
    fill('M-30,-8 C-18,-20 -2,-10 -6,8 C-8,22 -22,26 -28,16 Z', shade); line('M-22,-4 C-14,-8 -8,-2 -12,8', lit, 2.5);
    if (o.cap) { fill('M58,-66 C54,-112 -20,-132 -66,-100 C-84,-86 -84,-66 -74,-58 L20,-62 Z', o.cap); fill('M14,-68 C44,-76 84,-70 104,-54 C78,-54 48,-54 18,-56 Z', o.capD); line('M-72,-62 L22,-66', o.capD, 5); }
    if (o.hat) { fill('M46,-68 C50,-120 30,-152 -6,-140 C-40,-154 -70,-136 -66,-72 Z', o.hat); fill('M-68,-90 L48,-86 L47,-66 L-68,-70 Z', '#7a1f1b'); fill('M-124,-60 C-70,-86 60,-84 112,-58 C60,-50 -60,-46 -124,-60 Z', o.hat); line('M-118,-60 C-70,-76 60,-74 106,-58', 'rgba(255,220,170,.25)', 2.5); }
  }
  function crow(x, y, s, flip = 1, fly = 0) {
    at(x, y, s, 0, () => {
      if (fly) { const w = calm ? -10 : Math.sin(now * 9 + fly) * 20; fill('M-20,0 C-8,-8 10,-8 22,-2 L30,1 L22,4 C8,8 -8,6 -34,8 Z', '#07080c'); poly([-8, -2, 8, -2, -4, -26 - w, -22, -30 - w], '#07080c'); return; }
      const peck = calm ? 0 : rnd(Math.floor(now * 1.3) + x) > 0.8 ? 5 : 0;
      fill('M-44,16 L-20,-8 C-10,-22 8,-26 16,-14 C22,0 12,16 -8,18 Z', '#07080c'); oval(18, -22 + peck, 11, 10, '#07080c'); poly([26, -27 + peck, 44, -20 + peck, 26, -16 + peck], '#15171e');
      line('M-2,16 L-4,28 M6,15 L6,28', '#07080c', 2.5); line('M-26,2 C-14,-8 0,-12 8,-8', 'rgba(120,150,190,.35)', 2); oval(21, -24 + peck, 2, 2, '#c9d8e1');
    }, flip);
  }
  const candle = (x, y, s = 1) => { glow(x, y - 16 * s, 60 * s, '255,190,90', 0.6); rect(x - 3 * s, y - 10 * s, 6 * s, 16 * s, '#efe4cb'); oval(x, y - 16 * s, 3 * s, (6 + boil(x, 2)) * s, '#ffd27a'); };
  // Hatim, and one of the eleven
  const digger = () => { man({ coat: '#5b4632', coatD: '#3a2b1f', hair: '#17110f', beard: 1, cap: '#c08a2e', capD: '#7d561a', iris: '#5c3d22', light: '#d3a077', shade: '#4d2d27' }); crow(-112, 150, 1.35); };
  const genius = () => {
    cx.save(); cx.globalAlpha = 0.16; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + (calm ? 0 : now * 0.05); poly([0, -20, Math.cos(a) * 420, -20 + Math.sin(a) * 420, Math.cos(a + 0.18) * 420, -20 + Math.sin(a + 0.18) * 420], '#ffd98a'); } cx.restore(); glow(0, -20, 260, '255,214,140', 0.4);
    man({ coat: '#efe6d3', coatD: '#c9bb9f', hair: '#17110f', iris: '#6b4a24', light: '#d9a77d', shade: '#5a352c', tie: 1 });
    fill('M50,-66 C58,-112 8,-138 -34,-122 C-84,-108 -96,-50 -78,0 C-74,22 -84,36 -96,44 C-70,52 -48,40 -46,14 C-44,-24 -24,-52 14,-60 C30,-62 42,-58 50,-66 Z', '#17110f'); line('M34,-92 C-10,-112 -56,-90 -66,-34', '#5e463a', 3); line('M20,-78 C-14,-86 -44,-66 -52,-24', '#5e463a', 2.4);
  };
  const PORTRAIT = {
    hatim: () => digger(), brother: () => genius(),
    vicent: s => vicent({ glasses: state.glasses, smile: s }),
    daniel: s => vicent({ tied: 1, clean: 1, smile: s }),
    lisa: () => lisa({ smile: state.smile, down: state.offShift, eyes: blink(1) }),
    girl: () => girl({ eyes: blink(2) }), ghost: () => spectre(),
    edith: s => edith({ smile: s, eyes: state.asleep ? 0 : blink(3) }),
    niko: () => man({ young: 1, coat: '#4a5a3a', coatD: '#2f3b27', hair: '#4b2c1a', cap: state.place === 'bakery' ? '#f1eadb' : '#5a1f1d', capD: state.place === 'bakery' ? '#cfc4ae' : '#36100f', iris: '#6b8a5c' }),
    anton: () => man({ coat: '#2b2a30', coatD: '#17171c', hair: '#201a18', tash: 1, hat: '#141318', wide: 1.12 }),
    father: () => man({ coat: '#22252d', coatD: '#12141a', hair: '#a9a6a2', brow: '#8b8884', old: 1, tie: 1, beard: 1, iris: '#8fa9b8', wide: 1.12 }),
  };
  const blink = n => rnd(Math.floor(now * 5) + n * 77) < 0.035 ? 0 : 1;

  /* ---------- full figures: joints in, paper silhouette out ---------- */
  function limb(ax, ay, bx, by, wa, wb, color) {
    const a = Math.atan2(by - ay, bx - ax) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    poly([ax + c * wa, ay + s * wa, bx + c * wb, by + s * wb, bx - c * wb, by - s * wb, ax - c * wa, ay - s * wa], color);
    oval(ax, ay, wa, wa, color); oval(bx, by, wb, wb, color);
  }
  // p: { h:[x,y] head, n:[x,y] neck, p:[x,y] pelvis, a:[elbow,hand], b:[elbow,hand], l:[knee,foot], r:[knee,foot] }
  function figure(p, color, o = {}) {
    const [nx, ny] = p.n, [px, py] = p.p;
    const f = o.face || 1;
    const leg = q => { limb(px, py, ...q[0], 17, 11, color); limb(...q[0], ...q[1], 11, 7, color); limb(q[1][0], q[1][1], q[1][0] + 20 * f, q[1][1] + 3, 7, 4, color); };
    const arm = q => { limb(nx, ny + 16, ...q[0], 12, 8, color); limb(...q[0], ...q[1], 8, 5, color); oval(...q[1], 7, 7, color); };
    leg(p.l); leg(p.r); arm(p.b);
    limb(nx, ny + 20, px, py, 27, 19, color);
    if (o.coat) {
      poly([nx - 25 * f, ny + 14, nx + 27 * f, ny + 14, px + 20 * f, py - 4, px + 27 * f, py + 40, px + 8 * f, py + 34, px - 2 * f, py + 8, px - 16 * f, py + 52, px - 44 * f, py + 62, px - 25 * f, py - 6], color);
      poly([nx + 4 * f, ny + 14, nx + 14 * f, ny - 12, nx + 24 * f, ny + 16], color); poly([nx - 4 * f, ny + 14, nx - 16 * f, ny - 14, nx - 26 * f, ny + 18], color);
    }
    if (o.dress) poly([px - 19, py - 26, px + 19, py - 26, px + 44, py + 74, px - 40, py + 78], color);
    limb(...p.h, nx, ny + 6, 9, 10, color);
    const [hx, hy] = p.h;
    oval(hx, hy, 16.5, 21, color);
    if (o.hair !== 'front' && o.hair !== 'loose') { poly([hx + 13 * f, hy - 7, hx + 23 * f, hy + 5, hx + 12 * f, hy + 8], color); poly([hx + 13 * f, hy + 8, hx + 15 * f, hy + 21, hx + 2 * f, hy + 22], color); }
    if (o.hair === 'long') {
      const sway = calm ? 0 : Math.sin(now * 1.7) * 2;
      cx.beginPath(); cx.moveTo(hx + 13 * f, hy - 19); cx.quadraticCurveTo(hx - 4 * f, hy - 32, hx - 19 * f, hy - 14);
      cx.quadraticCurveTo(hx - 26 * f, hy + 6, hx - (31 + sway) * f, hy + 38); cx.lineTo(hx - 22 * f, hy + 28); cx.lineTo(hx - (21 + sway) * f, hy + 47); cx.lineTo(hx - 13 * f, hy + 30); cx.lineTo(hx - 7 * f, hy + 40); cx.lineTo(hx - 3 * f, hy); cx.closePath(); cx.fillStyle = color; cx.fill();
      poly([hx + 9 * f, hy - 20, hx + 16 * f, hy - 2, hx + (19 + sway) * f, hy + 20, hx + 9 * f, hy + 4], color);
    }
    if (o.hair === 'front') {
      cx.beginPath(); cx.moveTo(hx, hy - 25); cx.quadraticCurveTo(hx + 25, hy - 24, hx + 23, hy + 8); cx.lineTo(hx + 30, hy + 42); cx.lineTo(hx + 20, hy + 32); cx.lineTo(hx + 15, hy + 46); cx.lineTo(hx + 8, hy + 20); cx.lineTo(hx - 8, hy + 20); cx.lineTo(hx - 13, hy + 44); cx.lineTo(hx - 20, hy + 30); cx.lineTo(hx - 31, hy + 40); cx.lineTo(hx - 23, hy + 8); cx.quadraticCurveTo(hx - 25, hy - 24, hx, hy - 25); cx.fillStyle = color; cx.fill();
      for (const q of [-8, 8]) { oval(hx + q, hy - 3, 6.5, 6.5, o.glint); oval(hx + q, hy - 3, 4.6, 4.6, color); }
    } else
    if (o.hair === 'bun') oval(hx - 17 * f, hy - 16, 12, 11, color);
    if (o.hair === 'loose') { oval(hx, hy - 4, 20, 22, color); poly([hx + 20, hy - 6, hx - 20, hy - 6, hx - 23, hy + 36, hx - 10, hy + 28, hx + 8, hy + 28, hx + 22, hy + 38], color); }
    if (o.hair === 'cap') { poly([hx - 20, hy - 8, hx - 14, hy - 25, hx + 14, hy - 25, hx + 20, hy - 8], color); poly([hx + 10 * f, hy - 13, hx + 34 * f, hy - 7, hx + 10 * f, hy - 6], color); }
    if (o.hair === 'hat') { poly([hx - 15, hy - 14, hx - 12, hy - 36, hx + 12, hy - 36, hx + 15, hy - 14], color); oval(hx, hy - 13, 31, 5, color); }
    if (o.glint && o.hair !== 'front') { oval(hx + 10 * f, hy - 3, 5.5, 5.5, o.glint); oval(hx + 10 * f, hy - 3, 3.4, 3.4, color); }
    arm(p.a);
  }
  const STAND = { h: [0, -170], n: [0, -140], p: [0, -78], a: [[24, -104], [18, -66]], b: [[-24, -104], [-20, -66]], l: [[-8, -40], [-12, 0]], r: [[10, -40], [12, 0]] };
  function gun(x, y, rot, s, color, flip = 1) {
    at(x, y, s, rot, () => poly([0, -8, 62, -8, 62, 6, 26, 6, 22, 14, 12, 14, 6, 38, -12, 36, -4, 4], color), flip);
  }
  const ghosts = {};
  function dianna(x, y, s, a, color = '#d5e0e6') {
    let ghost = ghosts[color];
    if (!ghost) { // drawn once, solid, so the see-through version doesn't show its joints
      ghost = ghosts[color] = document.createElement('canvas'); ghost.width = 300; ghost.height = 660;
      const main = cx; cx = ghost.getContext('2d'); cx.setTransform(3, 0, 0, 3, 150, 630);
      figure({ ...STAND, a: [[21, -106], [17, -70]], b: [[-21, -106], [-17, -70]] }, color, { hair: 'loose', dress: 1 }); cx = main;
    }
    cx.save(); cx.globalAlpha *= a; cx.drawImage(ghost, x - 50 * s, y - 210 * s, 100 * s, 220 * s); cx.restore();
  }

  /* ---------- weather ---------- */
  function rainfall(x0, y0, w, h, amt, slant = 0.16, color = '170,200,220', size = 1) {
    if (amt <= 0.01) return;
    const n = Math.floor(w * h / 5200 * amt * (size > 1 ? 0.5 : 1));
    cx.save(); cx.beginPath(); cx.rect(x0, y0, w, h); cx.clip(); cx.lineCap = 'butt';
    for (let layer = 0; layer < 3; layer++) {
      cx.beginPath();
      const len = (26 + layer * 22) * size, sp = (620 + layer * 330) * (calm ? 0.5 : 1);
      for (let i = layer; i < n; i += 3) {
        const y = ((rnd(i) * (h + 160) + now * sp * (0.85 + rnd(i + 9) * 0.3)) % (h + 160)) - 90;
        const x = ((rnd(i * 1.7 + 5) * (w + 200)) - y * slant + w * 4) % (w + 200) - 60;
        cx.moveTo(x0 + x, y0 + y); cx.lineTo(x0 + x - len * slant, y0 + y + len);
      }
      cx.strokeStyle = `rgba(${color},${0.13 + layer * 0.1})`; cx.lineWidth = (0.9 + layer * 0.55) * size; cx.stroke();
    }
    cx.restore();
  }
  function splashes(y0, y1, amt, n = 60) {
    cx.strokeStyle = 'rgba(175,205,225,.35)'; cx.lineWidth = 1.2;
    for (let i = 0; i < n * amt; i++) {
      const p = (now * (1.1 + rnd(i) * 0.7) + rnd(i + 3)) % 1, k = Math.floor(now * (1.1 + rnd(i) * 0.7) + rnd(i + 3));
      const x = (rnd(i * 3 + k * 7) - 0.5) * W * 1.1, y = y0 + rnd(i * 5 + k * 3) * (y1 - y0), r = 3 + p * 15;
      cx.globalAlpha = 1 - p; cx.beginPath(); cx.ellipse(x, y, r, r * 0.28, 0, 0, 7); cx.stroke();
    }
    cx.globalAlpha = 1;
  }

  /* ---------- the bar ---------- */
  function windowPane(x, y, w, h, ghostX) {
    rect(x - 14, y - 14, w + 28, h + 28, '#0b0a10');
    cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
    rect(x, y, w, h, vgrad(y, y + h, '#1b3346', '#2f5168', '#1a2c3b'));
    for (let i = 0; i < 6; i++) rect(x + w * (i / 6) - 6, y + h * (0.24 + rnd(i + 2) * 0.24), w / 6 + 8, h, i % 2 ? '#152536' : '#101d2b');
    for (let i = 0; i < 12; i++) if (rnd(i + 40) > 0.45) rect(x + w * rnd(i + 70), y + h * (0.5 + rnd(i + 90) * 0.24), 7, 10, 'rgba(240,190,100,.55)');
    glow(x + w * 0.76, y + h * 0.36, h * 0.42, '250,205,140', 0.75);
    rect(x + w * 0.76 - 2, y + h * 0.36, 4, h, '#0b131d');
    rect(x, y + h * 0.84, w, h * 0.2, '#0e1823');
    const seen = Math.max(eyeMix * 0.85, flash > 0 ? Math.min(1, flash * 1.6) : 0);
    if (seen > 0.02) dianna(x + w * ghostX, y + h * 0.92, h / 360, seen);
    if (state.outside) dianna(x + w * ghostX, y + h * 0.92, h / 360, 1, state.outside);
    rainfall(x, y, w, h, rainNow < 0.03 ? 0 : 0.5 + rainNow * 3, 0.1);
    if (rainNow > 0.03) for (let i = 0; i < 14; i++) { // water running down the glass
      const rx = x + rnd(i + 11) * w, p = (now * (0.05 + rnd(i) * 0.12) + rnd(i + 4)) % 1;
      cx.fillStyle = 'rgba(190,220,235,.24)'; cx.fillRect(rx + Math.sin(p * 9 + i) * 3, y, 1.6, p * h); oval(rx + Math.sin(p * 9 + i) * 3 + 0.8, y + p * h, 2.2, 3.6, 'rgba(210,232,244,.55)');
    }
    if (flash > 0) rect(x, y, w, h, `rgba(205,225,240,${Math.min(0.32, flash * 0.4)})`);
    cx.restore();
    rect(x + w / 2 - 5, y, 10, h, '#0b0a10'); rect(x, y + h * 0.3, w, 8, '#0b0a10');
  }
  const BOTTLES = ['#8a3b16', '#c47a21', '#2d5c40', '#6e1c1c', '#d9a440', '#3c4a2c', '#93531d', '#245058'];
  function shelves(x, y, w, rows, gap) {
    for (let r = 0; r < rows; r++) {
      const base = y + r * gap;
      glow(x + w / 2, base - 40, w * 0.6, '235,140,50', 0.3);
      for (let bx = x + 8, i = r * 31; bx < x + w - 24; i++) {
        const bw = 17 + rnd(i) * 15, bh = gap * (0.42 + rnd(i + 5) * 0.33), col = BOTTLES[Math.floor(rnd(i + 8) * 8)];
        rect(bx, base - bh * 0.7, bw, bh * 0.7, col); poly([bx, base - bh * 0.7, bx + bw * 0.34, base - bh * 0.84, bx + bw * 0.34, base - bh, bx + bw * 0.66, base - bh, bx + bw * 0.66, base - bh * 0.84, bx + bw, base - bh * 0.7], col);
        rect(bx + 3, base - bh * 0.66, 2.5, bh * 0.56, 'rgba(255,225,160,.5)');
        if (rnd(i + 13) > 0.4) rect(bx, base - bh * 0.45, bw, bh * 0.2, 'rgba(240,226,196,.75)');
        bx += bw + 5 + rnd(i + 2) * 9;
      }
      rect(x, base, w, 9, '#1a0b09'); rect(x, base, w, 2, '#c0702b');
    }
  }
  function lamp(x, y, s = 1) {
    rect(x - 1.5, -20, 3, y + 20, '#050508');
    cx.save(); cx.globalCompositeOperation = 'screen'; const g = cx.createLinearGradient(0, y, 0, y + 430 * s);
    g.addColorStop(0, 'rgba(255,190,95,.30)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    poly([x - 40 * s, y + 24 * s, x + 40 * s, y + 24 * s, x + 220 * s, y + 430 * s, x - 220 * s, y + 430 * s], g); cx.restore();
    poly([x - 14 * s, y - 16 * s, x + 14 * s, y - 16 * s, x + 50 * s, y + 24 * s, x - 50 * s, y + 24 * s], '#14523f');
    poly([x - 50 * s, y + 24 * s, x + 50 * s, y + 24 * s, x + 44 * s, y + 30 * s, x - 44 * s, y + 30 * s], '#ffe0a0');
    glow(x, y + 30 * s, 130 * s, '255,200,110', 0.8);
  }
  function tumbler(x, y, s) {
    at(x, y, s, 0, () => {
      poly([-24, -46, 24, -46, 20, 0, -20, 0], 'rgba(210,225,230,.2)'); poly([-22, -24, 22, -24, 19, -2, -19, -2], '#d98324');
      poly([-10, -36, 6, -40, 10, -22, -6, -18], 'rgba(250,240,220,.5)'); line('M-24,-46 L-20,0 L20,0 L24,-46', 'rgba(255,240,210,.7)', 2); glow(0, -14, 60, '240,150,50', 0.5);
    });
  }

  /* ---------- hunters and hero in the cut-paper fight ---------- */
  const bang = (x, y, r, color, seed = 1) => {
    const p = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, q = r * (i % 2 ? 0.42 : 0.8 + rnd(seed + i) * 0.5); p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    poly(p, color);
  };
  function bigNumber(x, color) {
    const s = String(state.num), u = W > 900 ? 62 : 22, inn = ease(since / 0.35);
    cx.save(); cx.translate(0, (1 - inn) * -80); cx.globalAlpha = inn; word(s, x, 96, u, color, 40 + state.num); cx.restore();
  }
  const slab = (color, off, seed) => { // a torn sheet of coloured paper
    const p = []; for (let i = 0; i <= 12; i++) p.push(-B, off - 40 + i * 70, off + (rnd(seed + i) - 0.5) * 34 + i * 12, off - 40 + i * 70);
    const q = [-B, -40]; for (let i = 0; i <= 12; i++) q.push(off + (rnd(seed + i) - 0.5) * 34 - i * 14, i * 64 - 20); q.push(-B, 760); poly(q, color);
  };

  const cityEdge = (y, seed, color, win) => {
    for (let i = -12; i < 12; i++) {
      const w = 92, h = 110 + rnd(seed + i) * 190, x = i * w;
      rect(x, y - h, w + 1, h + 4, color); if (rnd(seed + i + 50) > 0.5) rect(x + 20, y - h - 24, 16, 26, color);
      if (win) for (let k = 0; k < 5; k++) if (rnd(seed + i * 7 + k) > 0.68) rect(x + 14 + (k % 3) * 25, y - h + 26 + k * 30, 10, 15, win);
    }
  };
  function streetlight(x, y, s = 1) {
    rect(x - 4 * s, y - 380 * s, 8 * s, 380 * s, '#05070b'); poly([x - 4 * s, y - 380 * s, x + 74 * s, y - 398 * s, x + 74 * s, y - 388 * s, x + 4 * s, y - 366 * s], '#05070b');
    cx.save(); cx.globalCompositeOperation = 'screen'; const g = cx.createLinearGradient(0, y - 388 * s, 0, y + 20);
    g.addColorStop(0, 'rgba(255,214,150,.42)'); g.addColorStop(1, 'rgba(255,200,130,.04)');
    poly([x + 52 * s, y - 384 * s, x + 90 * s, y - 384 * s, x + 260 * s, y + 20, x - 110 * s, y + 20], g); cx.restore();
    oval(x + 71 * s, y - 384 * s, 19 * s, 6 * s, '#ffe9bd'); glow(x + 71 * s, y - 384 * s, 150 * s, '255,214,150', 0.9);
  }
  function neon(x, y, s) { // a magpie, one for sorrow
    const on = calm || rnd(Math.floor(now * 9)) > 0.06 ? 1 : 0.35;
    glow(x + 40 * s, y, 230 * s, '255,70,60', 0.55 * on);
    cx.save(); cx.globalAlpha = on; at(x, y, s, 0, () => {
      for (const [c, w] of [['rgba(255,60,50,.4)', 9], ['#ffb9a8', 3]]) {
        line('M-56,-10 L-34,-20 C-20,-34 4,-30 14,-14 C34,-6 56,10 112,44 M14,-14 C6,16 -14,22 -30,10 C-40,2 -38,-10 -34,-20 M-10,18 L-14,40 M4,14 L4,38', c, w);
      }
      cx.font = '600 32px "Avenir Next Condensed","Arial Narrow",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#ffd0c2'; cx.shadowColor = '#ff3b30'; cx.shadowBlur = 16; cx.fillText('T H E   M A G P I E', 28, 86);
    }); cx.restore();
  }
  function road(y) {
    rect(-B, y, B * 2, 720 - y, vgrad(y, 720, '#0f1a26', '#0a1019', '#06080d'));
    cx.save(); cx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 26; i++) {
      const ry = y + 8 + i * i * 0.36 + i * 2, w = 50 + rnd(i) * 120, j = Math.sin(now * 1.6 + i) * 6;
      rect(state.reflect - w / 2 + j, ry, w, 2.5 + i * 0.12, `rgba(255,200,130,${0.16 - i * 0.004})`);
      rect(state.reflect2 - w / 2 - j, ry, w, 2.5 + i * 0.12, `rgba(255,70,60,${0.15 - i * 0.004})`);
    } cx.restore();
  }

  // One human eye, close up. lid: 1 open, 0 closed.
  function bigEye(x, y, s, iris, dark, lid, seed) {
    at(x, y, s, 0, () => {
      const up = -58 * lid + 14, lo = 40 * lid + 6;
      const shape = new Path2D(`M-130,8 C-80,${up * 1.25} 50,${up * 1.35} 128,-10 C70,${lo * 1.05} -60,${lo * 1.25} -130,8 Z`);
      fill('M-170,20 C-110,-108 80,-112 170,-14 C90,84 -90,92 -170,20 Z', 'rgba(0,0,0,.28)');
      if (lid > 0.04) clip(shape, () => {
        rect(-140, -90, 280, 180, '#dfe3e2'); oval(-4, -4, 57, 57, dark);
        for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, r = 24 + rnd(i + seed) * 12, R = 40 + rnd(i + seed + 70) * 14; cx.beginPath(); cx.moveTo(-4 + Math.cos(a) * r, -4 + Math.sin(a) * r); cx.lineTo(-4 + Math.cos(a) * R, -4 + Math.sin(a) * R); cx.strokeStyle = iris; cx.globalAlpha = 0.35 + rnd(i + seed + 9) * 0.65; cx.lineWidth = 3.4; cx.stroke(); }
        cx.globalAlpha = 1; const pr = 21 + Math.sin(now * 0.9 + seed) * 1.6; oval(-4, -4, pr, pr, '#040507');
        poly([-34, -36, -12, -40, -14, -20, -32, -18], 'rgba(255,255,255,.88)'); rect(-26, -40, 2, 24, dark); oval(22, 20, 6, 5, 'rgba(255,255,255,.4)');
        const g = cx.createLinearGradient(0, -70, 0, 10); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); rect(-140, -90, 280, 100, g);
      });
      cx.lineCap = 'round'; cx.strokeStyle = '#08070a'; cx.lineWidth = 10; cx.stroke(new Path2D(`M-134,10 C-80,${up * 1.25} 50,${up * 1.35} 132,-12`));
      cx.lineWidth = 3.5; cx.stroke(new Path2D(`M-124,12 C-60,${lo * 1.25} 70,${lo * 1.05} 124,-8`));
      for (let i = 0; i < 13; i++) { const u = i / 12, bx = -112 + u * 236, by = 10 + (up * 1.02) * Math.sin(Math.PI * clamp(u * 0.94 + 0.03, 0, 1)) - 4; cx.lineWidth = 4 - u; cx.beginPath(); cx.moveTo(bx, by); cx.quadraticCurveTo(bx + (u - 0.4) * 24, by - 14 * lid + (1 - lid) * 10, bx + (u - 0.4) * 48, by - 20 * lid + (1 - lid) * 24); cx.stroke(); }
    });
  }

  /* ---------- places two people can talk ---------- */
  function loaf(x, y, s) { at(x, y, s, 0, () => { fill('M-36,0 C-42,-34 -22,-42 0,-42 C22,-42 42,-34 36,0 Z', '#b56a26'); fill('M-30,-14 C-28,-32 -14,-37 0,-37 C16,-37 28,-32 31,-16 C10,-24 -10,-24 -30,-14 Z', '#dd9a4a'); for (let i = -1; i < 2; i++) line(`M${i * 16 - 6},-32 L${i * 16 + 6},-20`, '#f6d79c', 3.5); }); }
  const stone = (x, y, q, c = '#6f7b80') => at(x, y, q, 0, () => { fill('M-26,0 L-26,-60 C-26,-92 26,-92 26,-60 L26,0 Z', c); fill('M-26,0 L-26,-60 C-26,-84 -8,-86 -6,-82 C-16,-76 -16,-60 -16,0 Z', 'rgba(255,255,255,.12)'); });
  function hillside() { // Hatim's cemetery at dusk
    rect(-B - 100, 0, B * 2 + 200, 720, vgrad(0, 540, '#141d33', '#3b4562', '#8a6a6c', '#c98d62')); cityEdge(505, 8, '#2a2f45', 'rgba(255,200,120,.4)');
    poly([-B - 100, 500, -420, 440, 0, 470, 460, 425, B + 100, 500, B + 100, 760, -B - 100, 760], '#26332f');
    for (let i = 0; i < 13; i++) stone(-760 + i * 122 + rnd(i) * 40, 500 + rnd(i + 9) * 34, 0.55 + rnd(i + 4) * 0.3);
  }
  function bareTree(x, y, s) {
    at(x, y, s, 0, () => { poly([-16, 0, -7, -330, 6, -330, 18, 0], '#0c1012'); for (const [ax, ay, bx, by] of [[0, -200, -120, -300], [0, -240, 110, -330], [-2, -300, -70, -410], [2, -310, 60, -420], [-70, -258, -140, -250], [60, -290, 130, -270]]) limb(ax, ay, bx, by, 7, 2, '#0c1012'); });
    [[-120, -318, 1], [-68, -428, -1], [58, -438, 1], [108, -348, -1], [-138, -268, 1]].forEach(([a, b, f], i) => crow(x + a * s, y + b * s, 0.8 * s, f));
  }
  function limo(x, y, s) { // his favourite car
    at(x, y, s, 0, () => {
      oval(0, 8, 330, 14, 'rgba(0,0,0,.5)');
      fill('M-300,-20 L-300,-96 C-298,-146 -276,-158 -240,-158 L60,-158 C96,-156 118,-118 134,-98 L262,-88 C296,-84 304,-62 304,-20 Z', '#07080d');
      fill('M-272,-104 L-268,-136 C-264,-144 -256,-146 -244,-146 L-60,-146 L-60,-104 Z', '#d9b27a'); fill('M-40,-104 L-40,-146 L52,-146 C80,-142 96,-118 106,-104 Z', '#4b6377');
      if (state.place === 'hill') { poly([-250, -104, -250, -122, -90, -122, -78, -112, -90, -104], '#5a2c17'); for (let i = 0; i < 6; i++) oval(-226 + i * 24, -126, 10, 7, i % 2 ? '#efe4cb' : '#bf3126'); }
      line('M-290,-92 L128,-92', '#8d97a3', 2.5); line('M-296,-52 L300,-52', '#39404c', 2); line('M-232,-150 C-150,-156 -20,-156 56,-150', 'rgba(170,200,230,.55)', 2.5);
      for (const w of [-196, 206]) { oval(w, -14, 40, 40, '#020305'); oval(w, -14, 21, 21, '#9aa4ae'); oval(w, -14, 9, 9, '#2b3038'); }
      oval(296, -66, 8, 12, '#fff0c4'); glow(300, -66, 150, '255,225,160', 0.75); poly([300, -70, 620, -130, 620, 10, 300, -58], 'rgba(255,230,170,.10)'); rect(-304, -72, 8, 20, '#bf3126');
      oval(30, -122, 12, 14, '#0d0f15'); poly([14, -128, 18, -138, 40, -138, 54, -128], '#0d0f15');
    });
  }
  const PLACE = {
    hill() { hillside(); bareTree(-10, 560, 0.86); if (state.candles) for (let i = 0; i < 7; i++) candle(-105 + i * 34, 505 + (i % 2) * 12, 0.8); rainfall(-W / 2 - 220, 0, W + 440, 720, rainNow * 2.6, 0.16); },
    bar() { rect(-B, 0, B * 2, 720, vgrad(0, 640, '#150a0d', '#3c1a10', '#1d0c0c')); windowPane(-640, 60, 470, 460, 0.32); rect(-B - 400, 0, B - 254, 720, '#120b10'); shelves(70, 180, 700, 3, 148); lamp(-20, 66, 1.05); },
    window() { rect(-B - 100, 0, B * 2 + 200, 720, vgrad(0, 640, '#131c1a', '#21342c', '#150f0d')); for (let i = -14; i < 14; i++) rect(i * 80, 0, 2, 720, 'rgba(0,0,0,.25)'); windowPane(-330, 44, 660, 470, 0.5); lamp(-470, 90, 0.9); lamp(470, 90, 0.9); },
    street() {
      rect(-B - 100, 0, B * 2 + 200, 720, vgrad(0, 720, '#0c1826', '#1c3648', '#0b131c')); cityEdge(560, 8, 'rgba(10,20,30,.55)');
      for (let i = 0; i < 22; i++) { const x = (rnd(i + 5) - 0.5) * 1500, y = 60 + rnd(i + 25) * 320, q = 18 + rnd(i + 45) * 40; oval(x, y, q, q, i % 3 ? 'rgba(236,170,90,.13)' : 'rgba(220,60,50,.17)'); }
      streetlight(-60, 640, 1.3); rainfall(-W / 2 - 220, 0, W + 440, 720, rainNow * 3, 0.2);
    },
    van() {
      rect(-B - 100, 0, B * 2 + 200, 720, '#0c0d12'); const p = new Path2D('M-420,60 L420,60 L520,470 L-520,470 Z');
      clip(p, () => { rect(-600, 0, 1200, 500, vgrad(40, 480, '#12202e', '#29485b')); cityEdge(470, 31, '#0e1a26', 'rgba(240,190,100,.3)'); rect(-80, 220, 330, 260, '#0a0d14'); rect(-50, 330, 150, 120, '#c9752a'); glow(30, 390, 170, '245,160,60', 0.6); neon(50, 260, 0.6); if (state.outside || flash > 0) dianna(-85, 470, 0.8, state.outside ? 1 : Math.min(1, flash * 1.5), state.outside || undefined); rainfall(-600, 0, 1200, 500, 0.4 + rainNow * 3, 0.12); });
      const a = calm ? -0.7 : -0.75 + Math.sin(now * 2.2) * 0.62; for (const x of [-230, 200]) at(x, 474, 1, a, () => rect(-3, -300, 6, 300, '#05060a'));
      rect(-70, 60, 140, 40, '#07080c'); rect(-60, 66, 120, 28, '#33424e'); poly([-B, 470, B, 470, B, 760, -B, 760], '#15161d'); rect(-B, 470, B * 2, 5, '#3a3c48'); glow(-330, 540, 150, '120,220,160', 0.3); glow(0, 540, 120, '255,150,70', 0.3);
    },
    bakery() {
      rect(-B - 100, 0, B * 2 + 200, 720, vgrad(0, 640, '#5a3a22', '#a8733c', '#6e4525')); for (let y = 0; y < 9; y++) for (let x = -14; x < 14; x++) rect(x * 86 + (y % 2) * 43, y * 46, 82, 42, 'rgba(255,225,170,.06)');
      windowPane(-330, 70, 320, 360, 0.72);
      for (let r = 0; r < 3; r++) { for (let i = 0; i < 9; i++) loaf(70 + i * 76, 190 + r * 130, 0.85 + rnd(r * 9 + i) * 0.15); rect(20, 190 + r * 130, 760, 12, '#3b2110'); } lamp(-430, 70, 1.05);
    },
  };

  /* ---------- scenes ---------- */
  const scenes = {
    black() { rect(-B, 0, B * 2, 720, '#05070b'); rainfall(-W / 2, 0, W, 720, rainNow * 1.6, 0.16, '120,150,175'); },

    title() {
      rect(-B, 0, B * 2, 720, vgrad(0, 560, '#0d1826', '#1f3a50', '#35586e'));
      const wide = W > 900, bx = wide ? W * 0.17 : -60;
      cityEdge(560, 3, '#15283a'); cityEdge(575, 21, '#0c1824', 'rgba(240,190,100,.35)');
      state.reflect = wide ? bx - 150 : -150; state.reflect2 = bx + 215;
      rect(bx, 250, 480, 330, '#0a0d14'); poly([bx - 16, 250, bx + 496, 250, bx + 480, 228, bx, 228], '#06080c');
      rect(bx + 34, 356, 236, 168, '#c9752a'); glow(bx + 150, 440, 260, '245,160,60', 0.7);
      for (let i = 0; i < 4; i++) { const px = bx + 68 + i * 54; const d = (i % 2) * 8; oval(px + 2, 442 - d, 10, 13, '#2a120b'); poly([px - 3, 450 - d, px + 7, 450 - d, px + 24, 470 - d, px + 26, 526, px - 22, 526, px - 20, 470 - d], '#2a120b'); }
      rect(bx + 148, 356, 7, 168, '#0a0d14'); rect(bx + 34, 412, 236, 5, '#0a0d14');
      rect(bx + 318, 366, 92, 214, '#160c0b'); rect(bx + 334, 386, 60, 82, '#a65a20'); rect(bx + 362, 386, 4, 82, '#160c0b'); neon(bx + 186, 268, 0.92);
      road(578); streetlight(wide ? bx - 230 : -170, 600, 1.05);
      const step = calm ? 0 : Math.sin(now * 1.1) * 1.5;
      at(wide ? bx - 128 : 70, 640, 1.18, 0, () => { figure({ h: [6, -172 + step], n: [2, -142 + step], p: [-2, -78], a: [[18, -112], [8, -78]], b: [[-20, -108], [-8, -76]], l: [[-14, -40], [-26, 0]], r: [[12, -42], [16, 0]] }, '#05070b', { hair: 'long', coat: 1, glint: '#e9c26c' }); });
      splashes(600, 715, 0.4 + rainNow); rainfall(-W / 2, 0, W, 720, 0.7 + rainNow * 1.8);
      const u = wide ? Math.min(29, W / 46) : (W - 44) / 20.4, tx = wide ? -W / 2 + Math.max(60, W * 0.06) : -W / 2 + 22, ty = wide ? 92 : 60;
      for (const [d, col] of [[5, '#8d1f1a'], [0, C.cream]]) { word('HEAVY', tx + d, ty + d, u, col, 5); word('RAIN', tx + d, ty + u * 7 + d, u, col, 15); }
    },

    door() { // he walks in
      rect(-B, 0, B * 2, 720, '#1a0d0d'); rect(-B, 0, B * 2, 560, vgrad(0, 560, '#1c0e10', '#3a1a14'));
      for (let i = -10; i < 10; i++) rect(i * 90, 300, 3, 260, 'rgba(0,0,0,.35)'); rect(-B, 296, B * 2, 7, '#120707');
      const open = ease(since / 0.5);
      rect(-120, 110, 240, 470, '#07070a'); rect(-100, 130, 200, 450, vgrad(130, 580, '#4d7690', '#8fb4c8', '#5b8299'));
      rainfall(-100, 130, 200, 450, 1.6 + rainNow * 3); if (flash > 0) dianna(64, 565, 0.75, Math.min(0.9, flash * 1.5));
      cx.save(); cx.globalCompositeOperation = 'screen'; poly([-100, 580, 100, 580, 340, 720, -340, 720], `rgba(120,165,190,${0.35 * open})`); cx.restore();
      poly([100, 130, 100 + 96 * open, 96, 100 + 96 * open, 622, 100, 580], '#241012');
      rect(-B, 580, B * 2, 140, 'rgba(10,5,6,.45)');
      at(0, 612, 2.15 + ease(since / 3) * 0.12, 0, () => figure({ h: [0, -172], n: [0, -142], p: [0, -78], a: [[27, -108], [24, -66]], b: [[-27, -108], [-32, -72]], l: [[-10, -40], [-16, 0]], r: [[12, -40], [18, 0]] }, '#050609', { hair: 'front', coat: 1, glint: '#f0c566' }));
      lamp(-300, 90, 0.9); lamp(300, 90, 0.9);
      const pat = (x, s, h) => at(x, 730, s, 0, () => figure({ ...STAND, h: [4, -168] }, '#080506', { hair: h })); pat(-430, 2, 'cap'); pat(440, 1.8, 'bun');
    },

    room() { // the whole bar turns to look
      if (W < 900) cx.translate(-150, 0);
      rect(-B, 0, B * 2, 720, vgrad(0, 620, '#170b0d', '#46200f', '#2a1210'));
      windowPane(-610, 130, 250, 270, 0.42);
      shelves(130, 230, 480, 3, 98); lamp(-300, 84, 0.8); lamp(0, 70, 0.9); lamp(330, 84, 0.8);
      // television
      rect(-250, 116, 170, 112, '#07070a'); rect(-240, 126, 150, 92, '#5e8ea6'); glow(-165, 172, 190, '120,185,215', 0.55);
      cx.save(); cx.beginPath(); cx.rect(-240, 126, 150, 92); cx.clip(); at(-178, 176, 0.42, 0, () => vicent({ glasses: true, light: '#a8c4cf', shade: '#23343f', rim: '#a8c4cf' }));
      rect(-240, 198, 150, 20, C.red); cx.fillStyle = '#fff'; cx.font = '700 13px "Avenir Next Condensed","Arial Narrow",sans-serif'; cx.textAlign = 'center'; cx.fillText('WANTED · REWARD', -165, 213);
      for (let i = 0; i < 24; i++) rect(-240, 126 + i * 4 + (now * 14) % 4, 150, 1, 'rgba(0,0,0,.22)'); cx.restore();
      at(265, 560, 1.55, 0, () => figure({ ...STAND, h: [-6, -170], a: [[-24, -110], [-44, -90]] }, '#1b0d0f', { hair: 'bun', face: -1 }));
      poly([40, 474, 900, 474, 900, 500, 20, 500], '#8a4a20'); rect(40, 500, 900, 230, '#200e0c'); rect(40, 474, 900, 3, '#f0b060');
      for (let i = 0; i < 8; i++) rect(80 + i * 105, 522, 80, 160, '#2d1511');
      tumbler(118, 474, 0.72);
      const sit = (x, y, s, o, f = 1, c = '#080607') => { rect(x - 4, y - 66, 8, 76, '#0b0708'); at(x, y, s, 0, () => figure({ h: [6 * f, -170], n: [0, -140], p: [-4 * f, -78], a: [[22 * f, -112], [46 * f, -100]], b: [[16 * f, -110], [42 * f, -98]], l: [[34 * f, -76], [32 * f, -28]], r: [[30 * f, -70], [22 * f, -22]] }, c, { ...o, face: f })); };
      sit(70, 646, 1.72, { hair: 'long', coat: 1, glint: '#f0c566' }); sit(-200, 660, 1.5, { hair: 'cap' }); sit(-500, 690, 1.65, { hair: 'bun', dress: 1 }); sit(-330, 668, 1.45, { hair: 'cap' }, -1);
    },

    talk() { // the two-shot most of the game lives in
      rect(-B, 0, B * 2, 720, vgrad(0, 640, '#150a0d', '#3c1a10', '#1d0c0c'));
      cx.save(); cx.translate(-cam.x * 0.35, 0);
      windowPane(-640, 60, 470, 460, 0.32);
      rect(-B - 400, 0, B - 254, 720, '#120b10');
      shelves(70, 180, 700, 3, 148); lamp(-20, 66, 1.05); cx.restore();
      cx.save(); cx.translate(-cam.x * 0.1, 0);
      const lean = state.speaker === 'LISA' ? 1 : 0;
      at(240, 268 + Math.sin(now * 0.9) * 2, 1.18, -0.02 - lean * 0.02, () => lisa({ smile: state.smile, eyes: rnd(Math.floor(now * 5)) < 0.035 ? 0 : 1 }), -1);
      at(-235, 262 + Math.sin(now * 0.7 + 2) * 2, 1.24, state.speaker === 'VICENT' ? 0.015 : -0.01, () => vicent({ glasses: state.glasses, smile: state.speaker === 'VICENT' }));
      poly([-B, 596, B, 588, B, 760, -B, 760], '#23100c'); poly([-B, 596, B, 588, B, 593, -B, 601], '#c97a34');
      tumbler(-10, 604, 1.12);
      if (state.syrup) at(-112, 604, 1, 0, () => { poly([-13, -44, 13, -44, 13, 0, -13, 0], '#4d2411'); rect(-7, -60, 14, 17, '#e4dcc8'); rect(-13, -34, 26, 20, '#e4dcc8'); rect(-9, -28, 18, 2, '#8d1f1a'); rect(-9, -22, 12, 2, '#444'); });
      cx.restore();
      glow(-20, 60, 520, '255,175,85', 0.16);
    },

    duo() { // any two people, anywhere
      rect(-B, 0, B * 2, 720, '#0b0a0f'); cx.save(); cx.translate(-cam.x * 0.35, 0); PLACE[state.place](); cx.restore();
      cx.save(); cx.translate(-cam.x * 0.1, 0);
      if (state.right) at(240, (state.right === 'edith' ? 300 : 266) + Math.sin(now * 0.9) * 2, 1.18, 0, () => PORTRAIT[state.right](side() === 1), -1);
      if (state.left) at(-235, (state.left === 'edith' ? 300 : 266) + Math.sin(now * 0.7 + 2) * 2, 1.2, 0, () => PORTRAIT[state.left](side() === -1));
      if (state.place === 'bar' || state.place === 'window' || state.place === 'bakery') {
        const c = state.place === 'bakery' ? ['#c9a878', '#f3dcb0'] : ['#23100c', '#c97a34']; poly([-B, 596, B, 588, B, 760, -B, 760], c[0]); poly([-B, 596, B, 588, B, 593, -B, 601], c[1]);
        if (state.place === 'bakery') for (let i = 0; i < 4; i++) loaf(-70 + i * 62, 590, 0.9); else tumbler(-10, 604, 1);
      }
      cx.restore();
    },

    legs() { // the fight from under a table
      rect(-B, 0, B * 2, 720, C.teal); rect(-B, 560, B * 2, 160, '#0f3a40');
      const boot = (x, c, s, t = 0) => at(x, 610, s, t, () => { poly([-30, -1700, 34, -1700, 20, -60, -18, -60], c); poly([-20, -70, 22, -70, 26, -22, 66, -10, 66, 4, -22, 4], c); });
      const j = calm ? 0 : Math.sin(now * 5) * 5;
      fit(20, 420, 600, () => {
        boot(-330 + j, C.maroon, 1); boot(-268 + j, C.maroon, 1); boot(300 - j, C.ochre, 0.95); boot(358 - j, C.ochre, 0.95);
        boot(-70 + j * 2, C.ink, 1.05, 0.02); boot(40 + j, C.ink, 1.05, -0.06);
        at(180, 612, 1, 0.4, () => { poly([-50, -8, 50, -14, 50, -4, -50, 4], C.ink); poly([30, -40, 40, -42, 44, 20, 34, 22], C.ink); });
        for (let i = 0; i < 9; i++) at(-380 + i * 92 + rnd(i) * 40, 616 + rnd(i + 5) * 40, 0.4 + rnd(i) * 0.4, i, () => poly([-20, -6, 14, -16, 24, 8, -8, 14], 'rgba(220,238,240,.7)'));
      });
      poly([-B, 0, B, 0, B, 96 + boil(2, 2), -B, 118 + boil(1, 2)], '#2a0f0b'); poly([-B, 118, B, 96, B, 104, -B, 128], '#c97a34');
    },

    phone() { // a box somebody forgot to take away
      rect(-B, 0, B * 2, 720, vgrad(0, 560, '#0a121d', '#16293a', '#23414f')); cityEdge(540, 14, '#101e2c'); cityEdge(548, 52, '#0a131d', 'rgba(240,190,100,.25)');
      state.reflect = 60; state.reflect2 = 60; road(552); glow(60, 330, 380, '255,190,120', 0.5);
      rect(-46, 110, 212, 480, '#a3221b'); poly([-58, 110, -40, 78, 160, 78, 178, 110], '#7d1712'); rect(-30, 122, 180, 26, '#f6e3b4'); cx.fillStyle = '#1a0d0a'; cx.font = '700 18px "Avenir Next Condensed","Arial Narrow",sans-serif'; cx.textAlign = 'center'; cx.fillText('T E L E P H O N E', 60, 142);
      rect(-24, 160, 168, 400, '#e9b765'); at(52, 560, 1.72, 0, () => figure({ ...STAND, h: [6, -168], a: [[26, -120], [20, -158]] }, '#1a0f10', { hair: 'cap' }));
      for (let i = 0; i < 4; i++) rect(-24, 160 + i * 80, 168, 5, '#7d1712'); for (let i = 1; i < 3; i++) rect(-24 + i * 56, 160, 5, 400, '#7d1712');
      if (state.outside) dianna(-108, 590, 1.35, 0.9, state.outside);
      splashes(566, 712, rainNow * 1.5); rainfall(-W / 2, 0, W, 720, rainNow * 3.2, 0.2);
    },

    hill() { // the whole of Hatim's kingdom
      hillside(); bareTree(-330, 600, 1.05);
      fit(40, 250, 640, () => {
        cx.translate(0, state.ball ? -120 : -90); // clear of the text
        rect(130, 330, 170, 230, '#3a251b'); for (let i = 0; i < 5; i++) rect(130 + i * 36, 330, 2, 230, 'rgba(0,0,0,.35)'); poly([112, 336, 215, 262, 318, 336], '#1c1412');
        rect(172, 354, 86, 58, '#d8cdb5'); rect(200, 376, 30, 24, '#d8cdb5'); cx.strokeStyle = '#bf3126'; cx.lineWidth = 3; cx.strokeRect(200, 376, 30, 24); cx.lineWidth = 5; cx.beginPath(); cx.ellipse(215, 414, 25, 7, 0, 0, 7); cx.stroke();
        for (let i = 0; i < 6; i++) line(`M${191 + i * 9.6},417 L${199 + i * 6.4},446`, 'rgba(240,235,220,.7)', 1.6);
        crow(290, 288, 0.8, -1); crow(140, 300, 0.7);
        if (state.ball) { const t = calm ? 0.5 : (now * 0.55) % 1.6, p = Math.min(1, t), x = 34 + 181 * p, y = 440 - 26 * p - 420 * p * (1 - p) + (t > 1 ? (t - 1) * 330 : 0); oval(x, y, 17, 17, '#d5702a'); cx.save(); cx.translate(x, y); cx.rotate(t * 5); line('M-17,0 L17,0 M0,-17 L0,17 M-12,-12 C-4,-4 -4,4 -12,12 M12,-12 C4,-4 4,4 12,12', '#4a200d', 1.8); cx.restore(); }
        if (state.open) { stone(-128, 610, 1.15, '#d9d6ca'); stone(10, 610, 1.15, '#d9d6ca'); poly([-46, 622, 66, 622, 84, 664, -58, 664], '#0a0807'); fill('M84,664 C92,622 130,610 160,640 L176,664 Z', '#4a3323'); }
        if (state.gate) {
          at(-60, 640, 1.4, 0, () => figure({ ...STAND, h: [4, -168], a: [[26, -112], [36, -84]] }, '#0a0c12', { hair: 'hat', coat: 1 }));
          at(34, 640, 1.4, 0, () => figure({ ...STAND, h: [-3, -170], a: [[-24, -106], [-30, -80]] }, '#efe6d3', { coat: 1, face: -1 })); for (let i = 0; i < 6; i++) candle(120 + i * 30, 612 + (i % 2) * 14);
        } else at(state.open ? 190 : 20, 640, 1.42, 0, () => {
          const up = state.ball; figure({ ...STAND, h: [3, -168], a: up ? [[24, -150], [22, -186]] : [[26, -112], [34, -92]], b: up ? [[8, -160], [16, -190]] : [[-22, -106], [-18, -70]] }, '#0b0c10', { hair: 'cap', coat: 1 });
          if (!up) { limb(36, -176, 34, -20, 2.5, 2.5, '#6b4a2c'); fill('M22,-26 L46,-26 L45,2 C40,12 28,12 23,2 Z', '#7f8a94'); }
        });
      }, 110);
      for (let i = 1; i < 4; i++) crow(((i * 330 + (calm ? 0 : now * 46)) % (W + 300)) - W / 2 - 150, 120 + i * 38, 0.7, 1, i);
      rainfall(-W / 2, 0, W, 720, rainNow * 2.6, 0.16);
    },

    hearse() { // nobody looks at it for long
      if (state.place === 'bar') {
        rect(-B, 0, B * 2, 720, vgrad(0, 540, '#0a121d', '#172a3b', '#27465a')); cityEdge(520, 8, '#101e2c'); cityEdge(530, 33, '#0a131d', 'rgba(240,190,100,.28)');
        rect(-170, 200, 520, 340, '#080a10'); rect(-130, 320, 250, 130, '#c9752a'); glow(0, 385, 230, '245,160,60', 0.6); for (let i = 0; i < 4; i++) { oval(-98 + i * 60, 392 - (i % 2) * 7, 10, 13, '#2a120b'); rect(-114 + i * 60, 404 - (i % 2) * 7, 32, 50, '#2a120b'); }
        rect(-8, 320, 6, 130, '#080a10'); neon(-30, 250, 0.72); rect(190, 330, 90, 210, '#160c0b'); for (let i = 0; i < 11; i++) crow(-158 + i * 49, 184 + (i % 3) * 2, 0.5, i % 2 ? 1 : -1);
        state.reflect = -20; state.reflect2 = 250; road(540); streetlight(-380, 580, 1.05); if (flash > 0) dianna(-260, 566, 1, Math.min(0.8, flash * 1.4));
      } else { hillside(); bareTree(-360, 590, 1); poly([-B, 545, B, 530, B, 760, -B, 760], '#16181d'); crow(420, 516, 0.9, -1); crow(500, 520, 0.8); }
      fit(20, 330, 640, () => { limo(0, 598, 1); crow(170, 482, 0.8, -1); }, 60);
      splashes(600, 712, rainNow * 1.4); rainfall(-W / 2, 0, W, 720, rainNow * 3.1, 0.2);
    },

    supper() { // two slices, two forks
      rect(-B, 0, B * 2, 720, vgrad(0, 640, '#3a2320', '#6d3f2b', '#2b1714')); windowPane(-150, 50, 300, 230, 0.5); lamp(0, 30, 0.7);
      poly([-B, 370, B, 360, B, 760, -B, 760], '#8a5530'); poly([-B, 370, B, 360, B, 368, -B, 379], '#d99a5a'); glow(0, 410, 420, '255,190,110', 0.4);
      const slice = x => at(x, 560, 1, 0, () => {
        oval(0, 34, 86, 20, '#f2ead9'); oval(0, 31, 68, 14, '#d9cdb6'); poly([-52, 26, 52, 26, 52, -34, -52, -34], '#f6e6c4');
        rect(-52, 6, 104, 13, '#7a4a28'); rect(-52, -19, 104, 12, '#7a4a28'); poly([-52, -34, 52, -34, 40, -48, -40, -48], '#4a2616'); for (let i = 0; i < 16; i++) oval(-44 + rnd(i + x) * 88, -41 + rnd(i + 30) * 8, 2, 1.4, '#2b140b');
      });
      const fork = (x, f) => at(x, 572, 1, f * 0.12, () => { rect(-2.5, -20, 5, 74, '#cfd6db'); poly([-9, -52, -6, -52, -5, -30, -2, -30, -1.5, -52, 1.5, -52, 2, -30, 5, -30, 6, -52, 9, -52, 8, -20, -8, -20], '#cfd6db'); });
      fit(0, 235, 560, () => { cx.translate(0, -105); slice(-100); slice(100); fork(-208, -1); fork(208, 1); }, 90);
    },

    grave() { // two on the same hill
      rect(-B, 0, B * 2, 720, vgrad(0, 520, '#8d9ba3', '#b9c0be', '#d8d3c4')); poly([-B, 520, -400, 440, 60, 400, 500, 450, B, 520, B, 760, -B, 760], '#39463c'); poly([-B, 600, -200, 520, 300, 530, B, 610, B, 760, -B, 760], '#263029');
      rect(-420, 130, 14, 330, '#1c211d'); for (let i = 0; i < 9; i++) limb(-413, 170 + i * 26, -413 + (i % 2 ? 1 : -1) * (60 + rnd(i) * 80), 110 + i * 22, 5, 1, '#1c211d');
      for (const [x, y, q] of [[-250, 455, 0.7], [330, 470, 0.8], [440, 480, 0.6], [-330, 500, 0.8]]) at(x, y, q, 0, () => fill('M-26,0 L-26,-60 C-26,-92 26,-92 26,-60 L26,0 Z', '#7c8583'));
      fit(70, 215, 640, () => {
      for (const x of [-95, 120]) { at(x, 545, 1.15, 0, () => { fill('M-30,0 L-30,-70 C-30,-104 30,-104 30,-70 L30,0 Z', '#d9d6ca'); fill('M-60,8 C-40,-12 40,-12 60,8 L64,22 L-64,22 Z', '#3a2a20'); }); }
      const mourn = (x, o, u) => at(x, 640, 1.5, 0, () => { figure({ ...STAND, h: [3, -166] }, C.ink, o); if (u) { rect(16, -250, 3, 180, C.ink); fill('M-52,-226 C-40,-286 74,-286 86,-226 C70,-236 54,-236 44,-226 C30,-236 6,-236 -8,-226 C-20,-236 -40,-236 -52,-226 Z', u); } });
      mourn(10, { hair: 'bun', dress: 1 }, C.red); mourn(210, { hair: 'hat', coat: 1 });
      });
      rainfall(-W / 2, 0, W, 720, rainNow * 2, 0.12, '235,242,245');
    },

    break() { // five men in a doorway
      rect(-B, 0, B * 2, 720, C.red); poly([-190, 90, 190, 70, 214, 640, -214, 640], C.cream);
      poly([-214, 640, 214, 640, 520, 760, -520, 760], '#e6b9a0');
      const inn = ease(since / 0.4);
      [[-150, 1.6], [150, 1.62], [-78, 1.82], [84, 1.78], [0, 2.1]].forEach(([x, s], i) => at(x * inn + boil(i, 2), 652 + i * 5, s, 0, () => {
        figure({ ...STAND, a: [[34, -118], [58, -128]], b: [[-26, -106], [-24, -70]] }, i === 4 ? C.ink : C.maroon, { hair: i === 4 ? 'hat' : 'cap' }); gun(56, -130, 0, 0.5, i === 4 ? C.ink : C.maroon);
      }));
      for (let i = 0; i < 12; i++) { const a = rnd(i) * 6.28, r = (140 + rnd(i + 4) * 300) * inn; at(Math.cos(a) * r, 340 + Math.sin(a) * r * 0.8, 1, a, () => poly([-24, -5, 26, -9, 20, 7, -18, 8], '#5a1510')); }
    },

    chair() {
      rect(-B, 0, B * 2, 720, C.ochre); slab(C.red, -40, 4); bigNumber(W > 900 ? -W / 2 + 60 : -W / 2 + 16, C.cream);
      fit(100, 345, 600, () => {
      if (state.hold) {
        at(-120, 640, 2.35, 0, () => figure({ ...STAND, h: [6, -171], n: [2, -141], a: [[24, -112], [30, -74]], b: [[-24, -108], [-26, -70]], l: [[-14, -40], [-24, 0]], r: [[14, -42], [22, 0]] }, C.ink, { hair: 'long', coat: 1, glint: C.cream }));
        at(330 - ease(since / 4) * 90, 640, 2.3, 0, () => figure({ h: [-22, -160], n: [-10, -136], p: [6, -78], a: [[-34, -148], [-52, -178]], b: [[-36, -120], [-62, -124]], l: [[-22, -50], [-34, -6]], r: [[24, -44], [54, -14]] }, C.maroon, { hair: 'cap', face: -1 }));
        return;
      }
      const k = ease(since / 0.28), sw = -1.5 + k * 1.75;
      at(-60, 640, 2.35, 0, () => { figure({ h: [16, -166], n: [6, -138], p: [-8, -78], a: [[36, -148], [58 + k * 10, -176 + k * 50]], b: [[30, -140], [52 + k * 10, -164 + k * 46]], l: [[-34, -46], [-58, 0]], r: [[20, -46], [32, 0]] }, C.ink, { hair: 'long', coat: 1, glint: C.cream });
        at(62 + k * 8, -170 + k * 48, 1, sw, () => { poly([0, -6, 78, -10, 78, -2, 0, 4], C.ink); poly([40, -44, 50, -46, 54, 34, 44, 36], C.ink); poly([74, -52, 84, -54, 88, 32, 78, 34], C.ink); poly([44, -40, 82, -46, 82, -38, 44, -32], C.ink); poly([48, 24, 118, 14, 118, 22, 48, 33], C.ink); poly([48, -6, 116, -16, 116, -8, 48, 4], C.ink); }); });
      at(300 + k * 30, 640, 2.3, k * 0.32, () => figure({ h: [16, -164], n: [4, -138], p: [0, -78], a: [[34, -150], [52, -178]], b: [[-26, -148], [-34, -182]], l: [[-22, -42], [-46, -8]], r: [[24, -48], [50, -20]] }, C.maroon, { hair: 'cap', face: -1 }));
      if (since > 0.18) { bang(232, 268, 92, C.cream, 3); for (let i = 0; i < 9; i++) { const q = since * 460; at(232 + Math.cos(i * 0.7 - 1) * (60 + q * (0.3 + rnd(i))), 268 + Math.sin(i * 0.7 - 1) * (40 + q * rnd(i + 5)) + q * since * 0.6, 1, i + since * 5, () => poly([-26, -4, 26, -5, 24, 5, -24, 4], C.ink)); } }
      }, 190);
    },

    knife() {
      rect(-B, 0, B * 2, 720, C.teal); slab(C.ink, W > 900 ? -230 : -W / 2 + 60, 9); bigNumber(W > 900 ? -W / 2 + 60 : -W / 2 + 16, C.cream);
      const k = ease((since - 0.05) / 0.22);
      fit(190, 275, 600, () => {
      at(300, 650, 2.4, 0, () => { figure({ h: [-14, -160], n: [-2, -138], p: [8, -78], a: [[-24, -156], [-44, -190]], b: [[28, -150], [40, -190]], l: [[-6, -40], [-14, 0]], r: [[30, -44], [48, 0]] }, '#0b2a30', { hair: 'cap', face: -1 }); gun(-44, -192, -2.2, 0.55, '#0b2a30'); });
      at(20 + k * 60, 650, 2.3, 0, () => { figure({ h: [20, -160], n: [10, -132], p: [-6, -76], a: [[42, -128], [70, -110]], b: [[-18, -112], [-30, -82]], l: [[-34, -42], [-60, 0]], r: [[22, -44], [32, 0]] }, C.red, { hair: 'bun', dress: 1 }); poly([68, -116, 116, -112, 126, -106, 68, -104], C.cream); });
      for (let i = 0; i < 7; i++) if (since > 0.25) oval(330 + rnd(i) * 100, 380 + rnd(i + 3) * 70 + (since - 0.25) * 60 * rnd(i + 9), 5 + rnd(i) * 9, 5 + rnd(i) * 9, C.red);
      }, 190);
    },

    run() {
      rect(-B, 0, B * 2, 720, C.cream); rect(-B, W < 740 ? 370 - W / 18.5 : 520, B * 2, 400, C.ochre); bigNumber(W > 900 ? -W / 2 + 60 : -W / 2 + 16, C.red);
      fit(20, 370, 560, () => {
      poly([150, 60, 350, 48, 356, 520, 150, 520], C.ink); rainfall(150, 60, 204, 458, 1.4);
      const x = -20 + Math.min(since * 120, 270), s = 1.15 - Math.min(since * 0.12, 0.3), j = Math.sin(since * 16);
      at(x, 548 - s * 6, s, 0.1, () => figure({ h: [14, -166], n: [6, -138], p: [-6, -80], a: [[30, -118], [44 - j * 24, -140]], b: [[-20, -118], [-36 + j * 20, -96]], l: [[14 + j * 22, -48], [-8 + j * 34, -10]], r: [[-8 - j * 22, -44], [-30 - j * 30, -14]] }, C.maroon, { hair: 'cap' }));
      at(-250, 668, 2, 0, () => figure({ ...STAND, h: [4, -172], a: [[24, -108], [34, -66]] }, C.ink, { hair: 'long', coat: 1, glint: C.cream })); at(-120, 672, 1.85, 0, () => figure({ ...STAND, h: [4, -170] }, C.red, { hair: 'bun', dress: 1 }));
      }, 190);
    },

    guns() { // the long second before the shot
      rect(-B, 0, B * 2, 720, C.ink); poly([-B, 0, 60 + boil(1, 3), 0, -60 + boil(2, 3), 720, -B, 720], C.red); bigNumber(W > 900 ? -W / 2 + 60 : -W / 2 + 16, C.maroon);
      const d = Math.min(since * 5, 24), k = W > 900 ? 1 : 0.62;
      const hand = (color) => { poly([-500, 14, -60, -16, -36, 34, -500, 110], color); poly([-66, -20, -14, -14, 8, 6, 0, 44, -34, 54, -66, 40], color); gun(-10, -14, 0, 2.7, color); poly([2, 12, 34, 14, 36, 26, 4, 30], color); };
      at((-210 + d) * k, 320, 1.05 * k, 0.02, () => hand(C.ink)); at((210 - d) * k, 344, 1.05 * k, 0.02, () => hand(C.ochre), -1);
    },

    shatter() {
      rect(-B, 0, B * 2, 720, '#07090e'); const k = ease(since / 1.6);
      glow(0, 330, 420, '200,215,225', 0.25);
      for (const x of [-120, 120]) { cx.strokeStyle = '#d6ad52'; cx.lineWidth = 9; cx.beginPath(); cx.ellipse(x, 320 + since * 4, 92, 92, 0, 0, 7); cx.stroke(); }
      line('M-28,310 C-14,292 14,292 28,310', '#d6ad52', 8);
      for (const [cx0, seed] of [[120, 3], [-120, 60]]) for (let i = 0; i < 15; i++) {
        const a = i / 15 * 6.283 + rnd(seed + i) * 0.3, r = 20 + rnd(seed + i + 6) * 58, go = (cx0 > 0 ? 1 : 0.35) * k;
        at(cx0 + Math.cos(a) * (r + go * 260 * (0.4 + rnd(i + seed))), 320 + Math.sin(a) * (r + go * 190) + go * since * 26, 1, a + go * 3 * (rnd(i) - 0.5), () => poly([-26 - rnd(i) * 14, -8, 12, -22, 26, 6, -6, 20], i % 3 ? 'rgba(80,104,122,.85)' : 'rgba(205,224,234,.9)'));
      }
    },

    eyes() { // one green, one grey
      rect(-B, 0, B * 2, 720, '#0a0b10'); const o = ease((since - 0.4) / 1.1), k = Math.min(1, W / 900);
      cx.save(); cx.translate(0, 330); cx.scale(k, k);
      poly([-470, -150, 470, -166, 480, 158, -480, 146], '#54393a'); poly([-470, -150, 30, -158, -30, 0, 40, 152, -480, 146], '#c99b7c');
      poly([-34, -160, 26, -160, 60, 156, -50, 154], '#b88465'); poly([10, -160, 36, -160, 74, 156, 22, 156], '#3d2628');
      bigEye(-215, 18, 1.08, C.green, '#123b2a', o, 3); bigEye(215, 18, 1.08, '#eaf2f6', '#6d7f8a', o, 31);
      poly([-370, -62, -120, -110, -70, -72, -110, -78, -250, -72, -366, -44], '#0a080b'); poly([370, -66, 120, -112, 70, -74, 110, -80, 250, -76, 366, -46], '#0a080b');
      for (const p of [[-470, -170, -300, -170, -390, 30, -350, 160, -480, 160], [300, -170, 480, -170, 480, 160, 392, 160, 420, 20], [40, -170, 90, -170, 60, -60, 96, 40, 40, -40]]) poly(p, '#0a0b10');
      cx.restore(); glow(215 * k, 345, 260, '200,220,232', 0.25 * o);
    },

    table() {
      rect(-B, 0, B * 2, 720, C.red); poly([B, 0, 120, 0, 40, 720, B, 720], C.ink); bigNumber(W > 900 ? -W / 2 + 60 : -W / 2 + 16, C.maroon);
      const k = state.hold ? 0 : ease(since / 0.3), hit = state.hold ? -1 : since;
      fit(90, 400, 620, () => {
      at(-190, 700, 2.15, 0, () => { figure({ h: [16, -150], n: [4, -122], p: [-18, -66], a: [[36, -124], [74, -126]], b: [[30, -118], [68, -122]], l: [[24, -56], [4, -4]], r: [[-26, -20], [-62, 0]] }, C.ink, { hair: 'long', coat: 1 }); gun(74, -128, 0, 0.62, C.ink); oval(27, -153, 3, 3, C.silver); });
      at(-20 + k * 20, 690, 1, (1 - k) * 1.45, () => { poly([0, -210, 46, -222, 56, 6, 10, 10], '#5a1510'); poly([-90, -176, 4, -168, 4, -152, -90, -162], '#5a1510'); poly([-92, -36, 8, -34, 8, -18, -92, -22], '#5a1510'); });
      if (hit > 0.35 && hit < 0.6) bang(12, 420, 80, C.cream, 8);
      [[300, 2.1], [440, 1.9]].forEach(([x, s], i) => at(x + ease((hit - 0.45 - i * 0.35) / 0.4) * 30, 690, s, ease((hit - 0.45 - i * 0.35) / 0.4) * 0.5, () => figure({ ...STAND, a: [[-32, -120], [-60, -126]], b: [[26, -106], [30, -70]] }, i ? C.ochre : C.cream, { hair: i ? 'cap' : 'hat', face: -1 })));
      }, 190);
    },

    street() { // outside, wide
      rect(-B, 0, B * 2, 720, vgrad(0, 540, '#0a121d', '#172a3b', '#27465a')); cityEdge(520, 8, '#101e2c'); cityEdge(530, 33, '#0a131d', 'rgba(240,190,100,.28)');
      rect(200, 170, 700, 370, '#080a10'); rect(260, 300, 190, 150, '#7d451d'); glow(355, 375, 200, '230,140,50', 0.4); rect(350, 300, 6, 150, '#080a10'); neon(430, 220, 0.86); rect(520, 310, 96, 230, '#120a0a');
      state.reflect = -130; state.reflect2 = 440; road(538); streetlight(-220, 570, 1.08);
      if (eyeMix > 0.05 || flash > 0) dianna(-430, 566, 1, Math.max(eyeMix * 0.8, Math.min(0.8, flash * 1.4)));
      if (state.pair) at(-60, 636, 1.5, 0, () => {
        figure({ h: [10, -118], n: [0, -92], p: [-10, -34], a: [[32, -58], [44, -34]], b: [[20, -52], [10, -26]], l: [[28, -30], [18, 0]], r: [[-30, -8], [-60, 0]] }, '#04060a', { hair: 'long', coat: 0 });
        limb(48, -44, 2, -24, 15, 14, '#5a1f1d'); limb(0, -22, -34, -34, 13, 9, '#1a1216'); limb(-34, -34, -66, -2, 9, 6, '#d9a681'); oval(64, -54, 12, 14, '#d9a681'); oval(74, -58, 13, 12, '#7a2a1c'); limb(40, -36, 58, -4, 6, 4, '#d9a681');
      });
      if (state.relic) at(20, 652, 1.5, 0, () => { oval(20, 6, 90, 12, 'rgba(140,175,195,.16)'); cx.strokeStyle = '#d6ad52'; cx.lineWidth = 3; for (const x of [-16, 24]) { cx.beginPath(); cx.ellipse(x, 0, 17, 8, 0, 0, 7); cx.stroke(); } line('M1,-1 L7,-1 M41,0 L74,8 M-33,0 L-58,-10', '#d6ad52', 3); poly([-22, -3, -12, -6, -14, 5], 'rgba(200,222,232,.7)'); });
      splashes(556, 712, rainNow * 1.5); rainfall(-W / 2, 0, W, 720, rainNow * 3.2, 0.2);
    },

    embrace() { // outside, close
      rect(-B, 0, B * 2, 720, vgrad(0, 720, '#0c1826', '#1c3648', '#0b131c'));
      cx.save(); cx.translate(-cam.x * 0.4, 0);
      for (let i = 0; i < 22; i++) { const x = (rnd(i + 5) - 0.5) * 1500, y = 60 + rnd(i + 25) * 320, r = 18 + rnd(i + 45) * 40; oval(x, y, r, r, i % 3 ? 'rgba(236,170,90,.13)' : 'rgba(220,60,50,.17)'); } cx.restore();
      if (eyeMix > 0.05 || flash > 0) dianna(-420, 560, 1.7, Math.max(eyeMix * 0.45, Math.min(0.7, flash * 1.3)));
      rainfall(-W / 2 - 90, 0, W + 180, 720, rainNow * 1.6, 0.2);
      const br = Math.sin(now * 0.8) * 2, kiss = state.kiss ? ease(since / 2) : 0;
      fit(40, 330, 330, () => {
      at(180 - kiss * 150, 226 + br + kiss * 106, 1.2, 0.42 + kiss * 0.1, () => vicent({ glasses: false, eye: '#86a2b3', closed: state.kiss, light: '#b9c7cc', shade: '#2a333f', rim: '#e07a55' }), -1);
      at(-148, 446 + br, 1.1, -0.98, () => lisa({ down: 1, smile: state.smile, eyes: state.lisaEyes, light: '#d9c3b4', shade: '#5f4a55' }));
      poly([-B, 1600, -B, 700, 40, 640, 330, 560, B, 600, B, 1600], '#07090e');
      });
      rainfall(-W / 2 - 90, 0, W + 180, 720, rainNow * 1.6, 0.2, '195,218,232', 1.4);
    },

    eye() { // whoever has been telling you this
      rect(-B, 0, B * 2, 720, '#0b0e13'); glow(0, 330, 620, '150,172,186', 0.32); const s = clamp(W / 400, 1.1, 2.5);
      bigEye(0, 330, s + since * 0.004, '#f1f7fa', '#7b8e9a', state.lid, 31);
      if (rainNow > 0.05) rainfall(-W / 2, 0, W, 720, rainNow, 0.16, '150,175,190');
    },
  };

  /* ---------- frame ---------- */
  let grain, last = 0, target = 0;
  // Which side of the picture the current speaker is on: -1 left, 1 right, 0 nobody.
  function side() {
    const w = state.speaker; if (!w) return 0;
    if (state.scene === 'talk') return w === 'LISA' ? 1 : w === 'VICENT' ? -1 : 0;
    if (state.scene === 'embrace') return w === 'LISA' ? -1 : w === 'VICENT' ? 1 : 0;
    return w === (state.leftIs || String(state.left).toUpperCase()) ? -1 : w === (state.rightIs || String(state.right).toUpperCase()) ? 1 : 0;
  }
  function makeGrain() {
    grain = document.createElement('canvas'); grain.width = grain.height = 256;
    const g = grain.getContext('2d'), d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    g.putImageData(d, 0, 0);
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.1e6 / (innerWidth * innerHeight))); // at most about 1080p, for smoothness
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    scale = cv.height / 720; W = cv.width / scale; B = Math.max(W, 1000);
  }
  function frame(ms) {
    const t = ms / 1000, dt = Math.min(0.05, t - last || 0); last = t; now += dt; since += dt;
    flash = Math.max(0, flash - dt * 1.1); shake = Math.max(0, shake - dt * 2.4); fade = Math.min(1, fade + dt * 2.2);
    eyeMix += ((state.eye ? 1 : 0) - eyeMix) * Math.min(1, dt * 4); rainNow += (state.rain - rainNow) * Math.min(1, dt * 0.9);
    const narrow = W < 900, pair = state.scene === 'talk' || state.scene === 'duo', two = pair || state.scene === 'embrace';
    let dir = two ? side() : 0; if (dir) cam.side = dir; else if (pair && narrow) dir = cam.side || (state.scene === 'duo' && !state.left ? 1 : -1);
    if (narrow && pair && state.outside) dir = 0; // somebody is out there: look between the two of them
    target = dir * (narrow ? (pair ? 205 : 0) : 34);
    cam.x += (target - cam.x) * Math.min(1, dt * 3);
    cx.setTransform(scale, 0, 0, scale, cv.width / 2, 0);
    if (shake > 0 && !calm) cx.translate((Math.random() - 0.5) * shake * 22, (Math.random() - 0.5) * shake * 22);
    cx.save(); if (two) cx.translate(-cam.x, 0); (scenes[state.scene] || scenes.black)(); cx.restore();
    if (eyeMix > 0.01) { cx.save(); cx.globalCompositeOperation = 'saturation'; cx.globalAlpha = eyeMix * 0.82; rect(-B, 0, B * 2, 720, '#808080'); cx.restore(); }
    if (flash > 0) rect(-B, 0, B * 2, 720, `rgba(200,220,235,${flash * 0.12})`);
    const v = cx.createRadialGradient(0, 330, 260, 0, 360, Math.max(W * 0.62, 520)); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)'); rect(-B, 0, B * 2, 720, v);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.save(); cx.globalCompositeOperation = 'overlay'; const p = cx.createPattern(grain, 'repeat'); const j = calm ? 0 : Math.floor(now * 12);
    cx.translate(-rnd(j) * 256, -rnd(j + 5) * 256); cx.scale(1.6, 1.6); cx.fillStyle = p; cx.fillRect(0, 0, cv.width + 256, cv.height + 256); cx.restore();
    if (fade < 1) { cx.fillStyle = `rgba(4,5,8,${1 - fade})`; cx.fillRect(0, 0, cv.width, cv.height); }
    requestAnimationFrame(frame);
  }

  return {
    state,
    init(canvas) { cv = canvas; cx = cv.getContext('2d'); calm = matchMedia('(prefers-reduced-motion: reduce)').matches; makeGrain(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame); },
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
