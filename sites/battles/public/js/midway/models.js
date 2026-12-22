// Midway's ships and aircraft as small solid models, built here from flat pieces: no image or model files.
// Every model points along +z. A vertex is 12 numbers: position, face normal, outline normal, colour.
// Lengths are in field units and are not to the scale of the map (see battle.js).
export const FLOATS = 12;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function shape() {
  const tris = [];
  const tri = (a, b, c, col) => tris.push([a, b, c, col]);
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  // A solid between two outlines of [x, z] points: the lower at y0, the upper at y1. Points run anticlockwise seen from above.
  const loft = (low, y0, high, y1, side, top = side) => {
    const n = low.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad([low[i][0], y0, low[i][1]], [low[j][0], y0, low[j][1]], [high[j][0], y1, high[j][1]], [high[i][0], y1, high[i][1]], side);
    }
    for (let i = 1; i < n - 1; i++) {
      tri([high[0][0], y1, high[0][1]], [high[i][0], y1, high[i][1]], [high[i + 1][0], y1, high[i + 1][1]], top);
      tri([low[0][0], y0, low[0][1]], [low[i + 1][0], y0, low[i + 1][1]], [low[i][0], y0, low[i][1]], side);
    }
  };
  const box = (x, y, z, w, h, d, side, top) => {
    const p = [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]];
    loft(p, y, p, y + h, side, top);
  };
  const disc = (x, y, z, r, col, n = 14, squash = 1) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      tri([x, y, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r * squash], [x + Math.sin(b) * r, y, z + Math.cos(b) * r * squash], col);
    }
  };
  const star = (x, y, z, r, col) => {
    const at = (k) => { const a = (k / 10) * Math.PI * 2, q = k % 2 ? r * 0.4 : r; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; };
    for (let k = 0; k < 10; k++) tri([x, y, z], at(k), at(k + 1), col);
  };
  return { tris, tri, quad, loft, box, disc, star };
}

// Flat normals for the light, and averaged ones so the ink line stays closed round the corners.
function bake({ tris }) {
  const round = new Map(), key = (p) => p.map((v) => Math.round(v * 500)).join();
  const faces = tris.map(([a, b, c, col]) => {
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    const unit = n.map((v) => v / l);
    for (const p of [a, b, c]) { const s = round.get(key(p)) || [0, 0, 0]; unit.forEach((v, i) => { s[i] += v; }); round.set(key(p), s); }
    return { p: [a, b, c], unit, col };
  });
  const out = [];
  for (const { p, unit, col } of faces) for (const v of p) {
    const s = round.get(key(v)), l = Math.hypot(...s) || 1;
    out.push(...v, ...unit, s[0] / l, s[1] / l, s[2] / l, ...col);
  }
  return new Float32Array(out);
}

// --- aircraft -----------------------------------------------------------------------------------------------------
const C = Object.fromEntries(Object.entries({
  zero: '#d9d3bd', kate: '#55704c', val: '#c9c4ae', cowl: '#26262b', glass: '#7fa3ad', sun: '#c22a22', us: '#54789a', usLow: '#54789a', olive: '#6b6b46',
  star: '#f6f1e2', blue: '#17305c', dark: '#2b2f36', wood: '#cfa468', woodDark: '#b98a50', steel: '#6d7a80', steelJ: '#5c676a', deckUs: '#5f7d90', white: '#f3ecd9',
}).map(([k, v]) => [k, rgb(v)]));

const mirror = (points) => [...points, ...points.slice(0).reverse().filter(([x]) => x > 1e-6).map(([x, z]) => [-x, z])];
// Half outline given from the nose back on the +x side; made whole and turned anticlockwise.
const whole = (half) => mirror(half);

function plane({ span = 1.9, long = 1.5, chord = 0.46, tip = 0.24, sweep = 0.06, body = 0.2, col, cowl = C.dark, side, gear = false, engines = 0, tail = 0.72, glass = 0.5, float = false }) {
  const m = shape(), nose = long * 0.44, end = -long * 0.56, wz = nose - long * 0.27;
  const cut = (r, z) => [[r * 0.72, z, -r * 0.72], [r, z, 0], [r * 0.72, z, r * 0.78], [0, z, r], [-r * 0.72, z, r * 0.78], [-r, z, 0], [-r * 0.72, z, -r * 0.72]].map(([x, zz, y]) => [x, y, zz]);
  const rings = [[body * 0.72, nose, cowl], [body, nose - 0.1, cowl], [body, nose - long * 0.2, cowl], [body * 0.98, nose - long * 0.21, col], [body * 0.9, wz - chord * 0.6, col], [body * 0.3, end, col]];
  rings.slice(1).forEach(([r, z, c], i) => {
    const a = cut(rings[i][0], rings[i][1]), b = cut(r, z);
    a.forEach((p, k) => { const j = (k + 1) % a.length; m.quad(p, a[j], b[j], b[k], c); });
  });
  const front = cut(rings[0][0], nose);
  for (let k = 1; k < front.length - 1; k++) m.tri(front[0], front[k + 1], front[k], C.dark);
  const wing = whole([[0, wz + chord * 0.55], [body, wz + chord * 0.55], [span * 0.42, wz + chord * 0.55 - sweep], [span * 0.5, wz + chord * 0.2 - sweep], [span * 0.5, wz + chord * 0.2 - sweep - tip * 0.7], [span * 0.42, wz - chord * 0.35 - sweep * 0.4], [body, wz - chord * 0.5], [0, wz - chord * 0.5]]);
  const ccw = [...wing].reverse();
  m.loft(ccw, -0.07, ccw, 0.0, col);
  const tz = end + 0.08, stab = whole([[0, tz + 0.2], [span * 0.17, tz + 0.12], [span * 0.19, tz - 0.02], [0, tz - 0.04]]).reverse();
  m.loft(stab, 0.03, stab, 0.075, col);
  m.box(0, 0.04, tz + 0.03, 0.05, tail * 0.42, 0.2, col);
  m.box(0, body * 0.75, wz - long * 0.02, body * 0.95, body * 0.62, long * glass * 0.55, C.glass);
  const mx = span * 0.33, mz = wz + 0.02, r = chord * 0.36;
  for (const s of [-1, 1]) {
    if (side === 'japan') m.disc(s * mx, 0.012, mz, r, C.sun, 10);
    else { m.disc(s * mx, 0.012, mz, r, C.blue, 10); m.star(s * mx, 0.024, mz, r * 0.94, C.star); }
    if (gear) m.box(s * span * 0.17, -0.3, wz + 0.1, 0.08, 0.24, 0.22, col);
    if (float) m.box(s * span * 0.16, -0.36, wz, 0.12, 0.14, long * 0.8, col);
    for (let e = 0; e < engines / 2; e++) m.box(s * span * (engines === 2 ? 0.17 : 0.15 + e * 0.15), -0.11, wz + chord * 0.5, 0.17, 0.17, 0.42, C.dark);
  }
  return bake(m);
}

// --- ships --------------------------------------------------------------------------------------------------------
// A hull: pointed bow, narrow stern, flared a little towards the deck.
const hullLine = (l, w, k = 1) => whole([[0, l * 0.5], [w * 0.2 * k, l * 0.42], [w * 0.42, l * 0.27], [w * 0.5, l * 0.05], [w * 0.48, -l * 0.28], [w * 0.32, -l * 0.47], [0, -l * 0.5]]).reverse();

function carrier({ l = 11, w = 1.7, side, island = 1, islandZ = 0.12, big = false, square = false }) {
  const m = shape(), jp = side === 'japan', grey = jp ? C.steelJ : C.steel;
  m.loft(hullLine(l * 0.95, w * 0.72), 0, hullLine(l * 0.98, w * 0.86), 0.62, grey);
  // The hangar walls, set in from the deck edge.
  m.box(0, 0.62, -l * 0.03, w * 0.8, 0.42, l * 0.74, jp ? rgb('#77807d') : rgb('#4f6272'));
  const f = l * 0.485, a = -l * 0.485, half = square ? [[0, f], [w * 0.4, f], [w * 0.5, l * 0.34], [w * 0.5, a + 0.5], [w * 0.42, a], [0, a]] : [[0, f], [w * 0.3, f], [w * 0.5, l * 0.3], [w * 0.5, a + 0.7], [w * 0.4, a], [0, a]];
  const deck = whole(half).reverse(), y = 1.16;
  m.loft(deck, 1.02, deck, y, grey, jp ? C.wood : C.deckUs);
  // Planks, centre line, lifts.
  for (let i = -5; i <= 4; i++) if (i % 2) m.quad(...[[-w * 0.49, i * l * 0.085], [-w * 0.49, (i + 1) * l * 0.085], [w * 0.49, (i + 1) * l * 0.085], [w * 0.49, i * l * 0.085]].map(([x, z]) => [x, y + 0.006, z < a + 0.75 ? a + 0.75 : z > l * 0.3 ? l * 0.3 : z]), jp ? C.woodDark : rgb('#547186'));
  for (let i = -8; i <= 6; i++) m.box(0, y + 0.006, i * l * 0.055, 0.07, 0.012, l * 0.032, C.white);
  for (const z of [0.27, 0, -0.3]) m.box(0, y + 0.004, z * l, w * 0.42, 0.01, w * 0.42, jp ? rgb('#a97c46') : rgb('#4b667a'));
  if (jp) {
    m.disc(0, y + 0.03, l * 0.385, w * 0.27, C.sun, 20);
    m.box(island * w * 0.5, 0.95, l * islandZ, 0.34, 0.86, 0.8, grey); m.box(island * w * 0.5, 1.8, l * islandZ + 0.08, 0.42, 0.16, 0.5, C.white);
    m.box(island * w * 0.5, 1.96, l * islandZ, 0.06, 0.5, 0.06, C.dark);
    // Funnels bend out over the starboard side and down.
    m.box(-w * 0.62, 0.72, l * 0.03, 0.36, 0.3, 1.1, C.dark);
  } else {
    const x = -w * 0.42;
    m.box(x, y, 0.35, 0.36, 0.7, 2.5, grey); m.box(x, y + 0.7, 1.1, 0.34, 0.45, 0.7, grey); m.box(x, y + 0.7, -0.1, 0.34, 0.75, 1.15, grey, C.dark);
    m.box(x, y + 1.1, 0.95, 0.07, 0.95, 0.07, C.dark);
  }
  if (big) m.box(0, 0.62, l * 0.36, w * 0.6, 0.3, 1, grey);
  return bake(m);
}

function gunship({ l, w, turrets, tower, funnels, side }) {
  const m = shape(), jp = side === 'japan', grey = jp ? C.steelJ : C.steel, deckCol = jp ? rgb('#a88a5c') : rgb('#5b7588');
  m.loft(hullLine(l, w * 0.78), 0, hullLine(l * 1.02, w), 0.42, grey, deckCol);
  m.box(0, 0.42, 0, w * 0.62, 0.24, l * 0.42, grey);
  m.box(0, 0.62, l * 0.13, w * 0.42, tower * 0.55, l * 0.09, grey); m.box(0, 0.62 + tower * 0.55, l * 0.13, w * 0.52, tower * 0.18, l * 0.07, grey, C.white);
  m.box(0, 0.62 + tower * 0.73, l * 0.13, w * 0.24, tower * 0.34, l * 0.045, grey);
  for (let i = 0; i < funnels; i++) m.box(0, 0.62, l * (0.03 - i * 0.1), w * 0.3, 0.52, l * 0.05, grey, C.dark);
  m.box(0, 0.6, -l * 0.15, 0.06, 0.95, 0.06, C.dark);
  for (const z of turrets) {
    m.box(0, 0.42, z * l, w * 0.44, 0.24, l * 0.065, grey);
    for (const s of [-1, 1]) m.box(s * w * 0.11, 0.54, z * l + Math.sign(z) * l * 0.065, 0.05, 0.05, l * 0.09, C.dark);
  }
  return bake(m);
}

export function buildModels() {
  return {
    zero: plane({ span: 1.8, long: 1.35, col: C.zero, cowl: C.cowl, side: 'japan' }),
    val: plane({ span: 2, long: 1.45, chord: 0.5, col: C.val, cowl: C.cowl, side: 'japan', gear: true }),
    kate: plane({ span: 2.1, long: 1.5, chord: 0.5, col: C.kate, cowl: C.cowl, side: 'japan', glass: 0.75 }),
    jake: plane({ span: 2.1, long: 1.6, col: C.kate, cowl: C.cowl, side: 'japan', float: true }),
    dauntless: plane({ span: 1.9, long: 1.5, chord: 0.5, col: C.us, side: 'america' }),
    wildcat: plane({ span: 1.7, long: 1.25, chord: 0.44, tip: 0.36, col: C.us, side: 'america', body: 0.23 }),
    devastator: plane({ span: 2.2, long: 1.55, chord: 0.52, tip: 0.36, col: rgb('#6d8aa3'), side: 'america', glass: 0.85 }),
    avenger: plane({ span: 2.3, long: 1.75, chord: 0.52, tip: 0.36, col: C.us, side: 'america', body: 0.25, glass: 0.7 }),
    b26: plane({ span: 2.7, long: 2.3, chord: 0.46, col: C.olive, cowl: C.olive, side: 'america', engines: 2, body: 0.24, tail: 1, glass: 0.25 }),
    b17: plane({ span: 3.6, long: 2.6, chord: 0.62, col: C.olive, cowl: C.olive, side: 'america', engines: 4, body: 0.23, tail: 1.2, glass: 0.25 }),
    pby: plane({ span: 3.4, long: 2.1, chord: 0.5, tip: 0.4, col: C.us, cowl: C.us, side: 'america', engines: 2, body: 0.24, tail: 1, glass: 0.2 }),
    // Akagi and Hiryū carried their islands to port, Kaga and Sōryū to starboard. (+x is to port when facing +z.)
    akagi: carrier({ l: 12, w: 1.9, side: 'japan', island: 1, islandZ: 0.03, big: true }),
    kaga: carrier({ l: 11.6, w: 2, side: 'japan', island: -1, islandZ: 0.2, big: true }),
    soryu: carrier({ l: 10.6, w: 1.6, side: 'japan', island: -1, islandZ: 0.2 }),
    hiryu: carrier({ l: 10.6, w: 1.65, side: 'japan', island: 1, islandZ: 0.03 }),
    yorktown: carrier({ l: 11.2, w: 1.95, side: 'america', square: true }),
    battleship: gunship({ l: 9.6, w: 1.35, turrets: [0.33, 0.25, -0.24, -0.36], tower: 1.9, funnels: 2, side: 'japan' }),
    cruiserJ: gunship({ l: 7.6, w: 0.9, turrets: [0.36, 0.3, 0.22], tower: 1.2, funnels: 1, side: 'japan' }),
    destroyerJ: gunship({ l: 4.4, w: 0.55, turrets: [0.33, -0.28, -0.38], tower: 0.75, funnels: 2, side: 'japan' }),
    cruiserA: gunship({ l: 6.6, w: 0.85, turrets: [0.34, 0.26, -0.32], tower: 1.25, funnels: 2, side: 'america' }),
    destroyerA: gunship({ l: 4.2, w: 0.55, turrets: [0.35, 0.28, -0.3, -0.38], tower: 0.75, funnels: 1, side: 'america' }),
  };
}
