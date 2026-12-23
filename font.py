# Draws the game's pixel typeface and writes it to font.css. Run it again after changing a letter: python3 font.py
# Each glyph: the row it starts on (0 = top of a tall letter, 7 = the baseline, 9 = the lowest tail), then its rows.
import struct, base64, os
G = {}
def add(top, text):
    for part in text.strip().split('\n'):
        ch, rows = part.strip().split(' ', 1); G[ch] = (top, rows.strip().split('/'))
add(1, '''
A ..#../..#../.#.#./.#.#./.###./#...#/#...#
B ####./.#..#/.#..#/.###./.#..#/.#..#/####.
C .###./#...#/#..../#..../#..../#...#/.###.
D ####./.#..#/.#..#/.#..#/.#..#/.#..#/####.
E #####/.#..#/.#.../.###./.#.../.#..#/#####
F #####/.#..#/.#.../.###./.#.../.#.../###..
G .###./#...#/#..../#.###/#...#/#...#/.####
H #...#/#...#/#...#/#####/#...#/#...#/#...#
I ###/.#./.#./.#./.#./.#./###
J ..###/...#./...#./...#./#..#./#..#./.##..
K #...#/#..#./#.#../##.../#.#../#..#./#...#
L ###../.#.../.#.../.#.../.#.../.#..#/#####
M #...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#
N #...#/##..#/##..#/#.#.#/#..##/#..##/#...#
O .###./#...#/#...#/#...#/#...#/#...#/.###.
P ####./.#..#/.#..#/.###./.#.../.#.../###..
Q .###./#...#/#...#/#...#/#.#.#/#..#./.##.#
R ####./.#..#/.#..#/.###./.#.#./.#..#/##..#
S .###./#...#/#..../.###./....#/#...#/.###.
T #####/#.#.#/..#../..#../..#../..#../.###.
U #...#/#...#/#...#/#...#/#...#/#...#/.###.
V #...#/#...#/#...#/.#.#./.#.#./..#../..#..
W #...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#
X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
Y #...#/#...#/.#.#./..#../..#../..#../.###.
Z #####/#...#/...#./..#../.#.../#...#/#####
0 .##./#..#/#..#/#..#/#..#/#..#/.##.
1 .#./##./.#./.#./.#./.#./###
2 .##./#..#/...#/..#./.#../#..#/####
3 .##./#..#/...#/.##./...#/#..#/.##.
4 ...#./..##./.#.#./#..#./#####/...#./...#.
5 ####/#.../###./...#/...#/#..#/.##.
6 .##./#..#/#.../###./#..#/#..#/.##.
7 ####/#..#/...#/..#./..#./.#../.#..
8 .##./#..#/#..#/.##./#..#/#..#/.##.
9 .##./#..#/#..#/.###/...#/#..#/.##.
! #/#/#/#/#/./#
? .##./#..#/...#/..#./.#../..../.#..
/ ...#/...#/..#./..#./.#../.#../#...
% ##..#/##..#/...#./..#../.#.../#..##/#..##
& .##../#..#./#..#./.##../#.#.#/#..#./.##.#
# .#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.
$ ..#../.####/#.#../.###./..#.#/####./..#..
( .#/#./#./#./#./#./.#
) #./.#/.#/.#/.#/.#/#.
[ ##/#./#./#./#./#./##
] ##/.#/.#/.#/.#/.#/##
| #/#/#/#/#/#/#
''')
add(3, '''
a .##./...#/.###/#..#/.###
c .##./#..#/#.../#..#/.##.
e .##./#..#/####/#.../.###
m ##.#./#.#.#/#.#.#/#.#.#/#.#.#
n ###./#..#/#..#/#..#/#..#
o .##./#..#/#..#/#..#/.##.
r #.##/##../#.../#.../#...
s .###/#.../.##./...#/###.
u #..#/#..#/#..#/#..#/.###
v #...#/#...#/.#.#./.#.#./..#..
w #...#/#.#.#/#.#.#/#.#.#/.#.#.
x #..#/#..#/.##./#..#/#..#
z ####/#..#/.##./#..#/####
g .###/#..#/#..#/.###/...#/#..#/.##.
p ###./#..#/#..#/#..#/###./#.../#...
q .###/#..#/#..#/#..#/.###/...#/...#
y #..#/#..#/#..#/.###/...#/#..#/.##.
: #/./././#
; .#/../../../.#/#.
+ ...../..#../.###./..#../.....
* #.#/.#./#.#
< ..#/.#./#../.#./..#
> #../.#./..#/.#./#..
= ..../####/..../####
''')
add(0, '''
b #.../#.../#.../###./#..#/#..#/#..#/###.
d ...#/...#/...#/.###/#..#/#..#/#..#/.###
f ..##/.#../.#../###./.#../.#../.#../.#..
h #.../#.../#.../###./#..#/#..#/#..#/#..#
k #.../#.../#.../#..#/#.#./##../#.#./#..#
l #./#./#./#./#./#./#./.#
é ..#./.#../..../.##./#..#/####/#.../.###
@ .###./#...#/#.###/#.#.#/#.###/#..../.###.
''')
add(1, "i #/./#/#/#/#/#\nt .#./.#./###/.#./.#./.#./..#\n' #/#\n\" #.#/#.#\n’ .#/.#/#.\n‘ #./#./.#\n“ #..#./.#..#\n” .#..#/#..#.\n` #./.#\n^ .#./#.#")
add(1, 'j .#/../.#/.#/.#/.#/.#/.#/#.'); add(7, '. #\n_ ####'); add(7, ', .#/.#/#.'); add(5, '- ###\n– ####\n— ######'); add(4, '· #\n• ##/##\n~ .#.#/#.#.'); add(7, '… #.#.#')
G['“'] = (1, ['.#.#', '#..#'.replace('..', '.#', 0), '#.#.']); G['”'] = (1, ['.#.#', '.#.#', '#.#.']); G['“'] = (1, ['.#.#', '#.#.', '#.#.'])
G['×'] = G['x']; G['\\'] = (1, [r[::-1] for r in G['/'][1]]); G['{'] = G['[']; G['}'] = G[']']

U = 100                                   # font units per pixel; 12 pixels to the em
def outline(ch):
    top, rows = G[ch]; boxes = []; live = {}
    for r, row in enumerate(rows + ['']):  # runs of pixels, joined downwards when they line up
        runs = set(); x = 0
        while x < len(row):
            if row[x] == '#':
                e = x
                while e < len(row) and row[e] == '#': e += 1
                runs.add((x, e)); x = e
            else: x += 1
        for k in [k for k in live if k not in runs]: boxes.append((*k, live.pop(k), r))
        for k in runs: live.setdefault(k, r)
    return [(a * U, (8 - top - y1) * U, b * U, (8 - top - y0) * U) for a, b, y0, y1 in boxes], (max(map(len, rows)) + 1) * U
chars = sorted(G); glyphs = [([(0, 0, 300, 700)], 400), ([], 300)] + [outline(c) for c in chars]
cmap = {32: 1, 160: 1, **{ord(c): i + 2 for i, c in enumerate(chars)}}
glyf = b''; loca = [0]; hmtx = b''; npts = ncon = 0
for boxes, adv in glyphs:
    lsb = min((b[0] for b in boxes), default=0); hmtx += struct.pack('>Hh', adv, lsb)
    if boxes:
        pts = [p for a, b, c, d in boxes for p in ((a, b), (a, d), (c, d), (c, b))]; xs, ys = zip(*pts)
        g = struct.pack('>hhhhh', len(boxes), min(xs), min(ys), max(xs), max(ys)) + b''.join(struct.pack('>H', i * 4 + 3) for i in range(len(boxes))) + b'\0\0' + b'\1' * len(pts)
        for v in (xs, ys): g += b''.join(struct.pack('>h', q - p) for p, q in zip((0,) + v, v))
        glyf += g + b'\0' * (-len(g) % 4); npts = max(npts, len(pts)); ncon = max(ncon, len(boxes))
    loca.append(len(glyf))
codes = sorted(cmap); n = len(codes) + 1    # one cmap segment per character, plus the closing one
sr = 2 ** (len(bin(n)) - 3); sub = struct.pack('>HHHH', n * 2, sr * 2, len(bin(sr)) - 3, n * 2 - sr * 2)
sub += b''.join(struct.pack('>H', c) for c in codes + [65535]) + b'\0\0' + b''.join(struct.pack('>H', c) for c in codes + [65535]) + b''.join(struct.pack('>H', (cmap[c] - c) % 65536) for c in codes) + b'\0\1' + b'\0\0' * n
sub = struct.pack('>HHH', 4, len(sub) + 6, 0) + sub
names = {1: 'Heavy Rain', 2: 'Regular', 3: 'Heavy Rain Regular', 4: 'Heavy Rain', 5: 'Version 1.0', 6: 'HeavyRain-Regular'}; text = b''; recs = b''
for i, s in names.items(): s = s.encode('utf-16-be'); recs += struct.pack('>6H', 3, 1, 1033, i, len(s), len(text)); text += s
adv = [a for _, a in glyphs]
T = {
    'OS/2': struct.pack('>HhHHH11h', 4, sum(adv) // len(adv), 400, 5, 0, 600, 600, 0, 100, 600, 600, 0, 400, 50, 300, 0) + b'\0' * 10 + struct.pack('>4I', 3, 0, 0, 0) + b'HVRN' + struct.pack('>HHHhhhHH', 64, 32, max(codes), 900, -300, 0, 900, 300) + struct.pack('>IIhhHHH', 1, 0, 500, 700, 0, 32, 1),
    'cmap': struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub, 'glyf': glyf,
    'head': struct.pack('>IIIIHHqqhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 11, 1200, 3800000000, 3800000000, 0, -200, 700, 800, 0, 8, 2, 1, 0),
    'hhea': struct.pack('>IhhhHhhhhhh4hhH', 0x10000, 900, -300, 0, max(adv), 0, 0, 700, 1, 0, 0, 0, 0, 0, 0, 0, len(glyphs)), 'hmtx': hmtx,
    'loca': b''.join(struct.pack('>I', v) for v in loca), 'maxp': struct.pack('>I14H', 0x10000, len(glyphs), npts, ncon, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
    'name': struct.pack('>HHH', 0, len(names), 6 + len(recs)) + recs + text, 'post': struct.pack('>IIhhIIIII', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0),
}
def total(b): b += b'\0' * (-len(b) % 4); return sum(struct.unpack(f'>{len(b) // 4}I', b)) % 2 ** 32
def build():
    k = len(T); s = 2 ** (len(bin(k)) - 3); out = struct.pack('>IHHHH', 0x10000, k, s * 16, len(bin(s)) - 3, k * 16 - s * 16); off = 12 + 16 * k; body = b''
    for tag in sorted(T): d = T[tag]; out += tag.encode() + struct.pack('>III', total(d), off + len(body), len(d)); body += d + b'\0' * (-len(d) % 4)
    return out + body
fix = (0xB1B0AFBA - total(build())) % 2 ** 32; T['head'] = T['head'][:8] + struct.pack('>I', fix) + T['head'][12:]
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'font.css'), 'w') as f:
    f.write('/* The pixel typeface. Drawn in font.py, which writes this file. */\n@font-face { font-family: "Heavy Rain"; font-display: block; src: url(data:font/ttf;base64,' + base64.b64encode(build()).decode() + ') format("truetype"); }\n')
print(len(glyphs), 'glyphs,', len(build()), 'bytes')
