// Cannae's art: a floor mosaic in the Roman manner. This file is the only one that knows the style: it lays the
// floor (land, river, hill, border, lettering) and builds each soldier out of a few stones.
import { STRIDE, createRenderer } from '../engine/gl.js';
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { pathTable, pathAt, gait, CYCLE } from '../ayacucho/drill.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const set = (list) => list.map(rgb);

const LAND = set(['#d8c49a', '#cfb888', '#e0cfa9', '#c6ab79', '#d3bd92', '#bfa878']);
const SCRUB = set(['#9c9a62', '#8c8d58', '#aaa56d', '#b4a46f']);
const WATER = set(['#2f6673', '#3c7f89', '#24525f', '#57959a', '#2b5d6d']);
const BANK = set(['#233f45', '#2c4a4c']);
const SAND = set(['#eadcb8', '#e3d0a4']);
const HILL = set(['#a8754c', '#b88a5c', '#94623f', '#c39a6b', '#8a6a45']);
const BLACK = set(['#2a2320', '#332a25', '#241f1d']);
const WHITE = set(['#e9dfc8', '#e2d5b8', '#efe7d3']);
const RED = set(['#8e2a1d', '#9d3423', '#7c2318']);
const INK_ROME = rgb('#7c2318'), INK_PUNIC = rgb('#17474a'), INK = rgb('#3a2d24');

// Capitals, 5 stones wide and 7 tall, one string per row.
const GLYPHS = {
  A: '01110/10001/10001/11111/10001/10001/10001', B: '11110/10001/11110/10001/10001/10001/11110',
  C: '01111/10000/10000/10000/10000/10000/01111', D: '11110/10001/10001/10001/10001/10001/11110',
  E: '11111/10000/10000/11110/10000/10000/11111', F: '11111/10000/10000/11110/10000/10000/10000',
  H: '10001/10001/10001/11111/10001/10001/10001', I: '01110/00100/00100/00100/00100/00100/01110',
  L: '10000/10000/10000/10000/10000/10000/11111', M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/11001/10101/10011/10011/10001', O: '01110/10001/10001/10001/10001/10001/01110',
  R: '11110/10001/10001/11110/10100/10010/10001', S: '01111/10000/10000/01110/00001/00001/11110',
  U: '10001/10001/10001/10001/10001/10001/01110', V: '10001/10001/10001/10001/10001/01010/00100',
};

export const FIELD = { x: 70, z: 68 };
export const riverX = (z) => -60 + 4.5 * Math.sin(z / 24) + 2 * Math.sin(z / 9 + 1.4);
const RIVER = 5.2;
export const HILL_AT = { x: 57, z: 36, r: 15 };

// Finer work. A mosaicist sets the detailed parts of a floor in smaller stones, so the lettering and the olive trees
// are painted on a hidden canvas first, and each small stone takes the colour of the paint beneath it.
// Returns a function (x, z) -> colour or null, or null when this browser cannot paint.
const S = 1.05, FINE = S / 2, SS = 4;
export function paintDetail() {
  if (typeof document === 'undefined') return null;
  const ppu = SS / FINE, W = Math.ceil(2 * FIELD.x * ppu), H = Math.ceil(2 * FIELD.z * ppu);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.setTransform(ppu, 0, 0, ppu, FIELD.x * ppu, FIELD.z * ppu);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '0.9px';
  const write = (text, x, z, size, colour, turn = 0) => {
    g.save(); g.translate(x, z); g.rotate(turn);
    g.font = `700 ${size}px Cinzel, serif`; g.fillStyle = colour; g.fillText(text, 0, 0);
    g.restore();
  };
  // Roman stonecutters had no letter U: the river Aufidus is AVFIDVS.
  write('ROMA', 12, -57, 9, '#7c2318');
  write('HANNIBAL', -4, 55, 9, '#17474a');
  write('AVFIDVS', -42, 40, 7, '#24525f', -Math.PI / 2);
  // The town's name sits beside its hill, well inside the floor, so a narrow screen does not cut it off.
  write('CANNAE', 28, 45, 5.5, '#3a2d24');
  const disc = (x, z, r, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(x, z, r, 0, Math.PI * 2); g.fill(); };
  // Olive trees, drawn side-on as Roman floors show them.
  for (const [x, z, k] of [[44, -60, 1], [61, -51, 1.15], [65, -19, 0.9], [66, 9, 1], [-36, 64, 0.9], [-50, 14, 0.8], [-48, -61, 0.9]]) {
    g.fillStyle = '#4d3022'; g.fillRect(x - 0.4 * k, z - 0.6 * k, 0.8 * k, 2.8 * k);
    disc(x, z - 2.4 * k, 2.9 * k, '#2f3a24'); disc(x, z - 2.4 * k, 2.3 * k, '#6f8052');
    disc(x - 0.7 * k, z - 3.1 * k, 1.1 * k, '#9aa873');
  }
  const px = g.getImageData(0, 0, W, H).data, half = SS >> 1;
  return (x, z) => {
    const cx = Math.round((x + FIELD.x) * ppu), cz = Math.round((z + FIELD.z) * ppu);
    let r = 0, gr = 0, b = 0, a = 0;
    for (let dz = -half; dz < half; dz++) for (let dx = -half; dx < half; dx++) {
      const X = cx + dx, Z = cz + dz;
      if (X < 0 || Z < 0 || X >= W || Z >= H) continue;
      const o = (Z * W + X) * 4, al = px[o + 3] / 255;
      r += px[o] * al; gr += px[o + 1] * al; b += px[o + 2] * al; a += al;
    }
    return a < SS * SS * 0.4 ? null : [r / a / 255, gr / a / 255, b / a / 255];
  };
}

// detail: the painted finer work from paintDetail(), or 'none' for a bare floor, or nothing for plain block lettering.
export function layFloor(detail) {
  const rand = rng(1831);
  const out = [];
  const pick = (set_) => set_[Math.floor(rand() * set_.length)];
  const tile = (x, z, w, d, h, turn, colour, kind = 0, y = 0) => {
    const k = 0.94 + rand() * 0.12;
    out.push(x, y, z, w, h * (0.85 + rand() * 0.3), d, turn + (rand() - 0.5) * 0.09, colour[0] * k, colour[1] * k, colour[2] * k, kind);
  };

  // Lettering is laid first as a set of stones the field must colour differently.
  const letters = new Map();
  const key = (i, j) => i * 1000 + j;
  const write = (text, cx, cz, colour) => {
    const width = text.length * 6 - 1;
    const i0 = Math.round(cx / S - width / 2), j0 = Math.round(cz / S - 3.5);
    [...text].forEach((ch, n) => GLYPHS[ch].split('/').forEach((row, j) => [...row].forEach((bit, i) => {
      if (bit === '1') letters.set(key(i0 + n * 6 + i, j0 + j), colour);
    })));
  };
  write('ROMA', 10, -56, INK_ROME);
  write('HANNIBAL', 0, 52, INK_PUNIC);
  write('AUFIDUS', -30, -56, INK_PUNIC);
  write('CANNAE', 20, 38, INK);

  // Patches of scrub, so the plain is not one flat colour.
  const patches = Array.from({ length: 70 }, () => ({ x: (rand() - 0.5) * 140, z: (rand() - 0.5) * 136, r: 2 + rand() * 6 }));
  const nI = Math.floor(FIELD.x / S), nJ = Math.floor(FIELD.z / S);
  for (let j = -nJ; j <= nJ; j++) for (let i = -nI; i <= nI; i++) {
    const x = i * S + (j % 2) * 0.22 + (rand() - 0.5) * 0.1, z = j * S + (rand() - 0.5) * 0.08;
    const dr = Math.abs(x - riverX(z)), dh = Math.hypot(x - HILL_AT.x, z - HILL_AT.z);
    if (dr < RIVER + 2.3 || dh < HILL_AT.r + 0.6) continue;
    const letter = detail ? null : letters.get(key(i, j));
    const patch = patches.some((p) => Math.hypot(x - p.x, z - p.z) < p.r * (0.6 + rand() * 0.6));
    const ground = () => (patch && rand() < 0.75 ? pick(SCRUB) : pick(LAND));
    if (typeof detail === 'function') {
      const q = S / 4, cells = [[-q, -q], [q, -q], [-q, q], [q, q]].map(([dx, dz]) => [x + dx, z + dz, detail(x + dx, z + dz)]);
      if (cells.some((c) => c[2])) {
        for (const [fx, fz, colour] of cells) tile(fx, fz, 0.47, 0.47, 0.45, 0, colour || ground());
        continue;
      }
    }
    tile(x, z, 0.93, 0.93, letter ? 0.62 : 0.45, 0, letter || ground());
  }

  // The river: rows of stones that follow its course, as a mosaicist would set them.
  for (let z = -FIELD.z; z <= FIELD.z; z += 1) {
    const turn = Math.atan(riverX(z + 0.5) - riverX(z - 0.5));
    for (let o = -(RIVER + 2.3); o <= RIVER + 2.3; o += 0.98) {
      const a = Math.abs(o), x = riverX(z) + o;
      if (x < -FIELD.x) continue;
      if (a > RIVER + 1.1) tile(x, z, 0.9, 1, 0.45, turn, pick(SAND));
      else if (a > RIVER) tile(x, z, 0.9, 1, 0.55, turn, pick(BANK));
      else tile(x, z, 0.88, 0.96, 0.32, turn, pick(WATER), 1);
    }
  }

  // The hill of Cannae: rings of warm stone climbing to the little walled town.
  for (let r = 0.6; r <= HILL_AT.r; r += 1.05) {
    const n = Math.max(5, Math.floor((2 * Math.PI * r) / 1.05));
    const lift = 3.2 * smooth(1 - r / HILL_AT.r);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      tile(HILL_AT.x + Math.cos(a) * r, HILL_AT.z + Math.sin(a) * r, 0.94, 0.94, 0.5 + lift, -a, HILL[Math.floor(r / 2.1) % HILL.length]);
    }
  }
  for (const [dx, dz, w, d] of [[-3, -1, 2.6, 2], [0.5, 1.5, 2, 2.6], [2.5, -2, 2.2, 1.8], [-1, -3.5, 1.8, 1.6]]) {
    tile(HILL_AT.x + dx, HILL_AT.z + dz, w, d, 1.6, 0, pick(WHITE), 0, 3.4);
    tile(HILL_AT.x + dx, HILL_AT.z + dz, w * 1.1, d * 1.1, 0.5, 0, pick(RED), 0, 5);
  }

  // The frame: black, white, a meander in black on white, white, black.
  const MEANDER = ['11111111', '10000000', '10111110', '10100010', '10101110', '10111000'];
  const band = (depth, i) => {
    if (depth < 2 || depth >= 12) return pick(BLACK);
    if (depth < 3 || depth >= 11) return pick(RED);
    const row = depth - 4;
    return row >= 0 && row < 6 && MEANDER[row][((i % 8) + 8) % 8] === '1' ? pick(BLACK) : pick(WHITE);
  };
  const bx = FIELD.x + 0.8, bz = FIELD.z + 0.8;
  for (let depth = 0; depth < 14; depth++) {
    const x = bx + depth, z = bz + depth;
    for (let i = -Math.floor(x); i <= x; i++) for (const s of [-1, 1]) tile(i, s * z, 0.93, 0.93, 0.6, 0, band(depth, i));
    for (let j = -Math.floor(z) + 1; j < z; j++) for (const s of [-1, 1]) tile(s * x, j, 0.93, 0.93, 0.6, 0, band(depth, j));
  }
  return new Float32Array(out);
}

// --- the armies -------------------------------------------------------------------------------------------------
// A figure is a few stones: [dx, y, dz, width, height, depth, colour], facing +z. The first is a pale slab of ground laid
// under it, so a line of men reads as a light edge moving over the tan floor.
const C = Object.fromEntries(Object.entries({
  outline: '#2a201b', skin: '#c48a60', red: '#9e2b1e', darkRed: '#6c1c14', bronze: '#b98b3d', cream: '#eee3c6',
  purple: '#6d2c55', ochre: '#c2862e', teal: '#1d6a68', darkTeal: '#10393b', tan: '#9b6b3f', brown: '#4d3022',
  bay: '#6e3b24', sand: '#d9b777', steel: '#8d8d85', wood: '#5a4030', pale: '#f3ead2',
}).map(([k, v]) => [k, rgb(v)]));

const foot = (tunic, shield, helmet, { head = C.skin, crest, spear = C.wood } = {}) => [
  [0, -0.1, -0.05, 1.85, 0.2, 1.85, C.pale], [0, 0, -0.05, 1.3, 0.3, 1.3, C.outline], [0, 0.3, -0.12, 0.82, 0.84, 0.55, tunic],
  [0, 1.14, -0.1, 0.46, 0.4, 0.44, head], [0, 1.54, -0.1, 0.56, 0.24, 0.56, helmet],
  [0.05, 0.4, 0.36, 0.7, 0.98, 0.24, shield],
  ...(crest ? [[0, 1.78, -0.1, 0.16, 0.22, 0.6, crest]] : []),
  ...(spear ? [[-0.5, 0.3, 0.05, 0.1, 2.3, 0.1, spear]] : []),
];
const horse = (coat, rider, shield, mane = C.outline) => [
  [0, -0.1, 0, 1.7, 0.2, 3.05, C.pale], [0, 0, 0, 1.15, 0.26, 2.5, C.outline], [0, 0.26, 0.7, 0.5, 0.5, 0.34, mane], [0, 0.26, -0.75, 0.5, 0.5, 0.34, mane],
  [0, 0.72, -0.05, 0.74, 0.6, 1.85, coat], [0, 1.2, 0.78, 0.36, 0.62, 0.44, coat], [0, 1.62, 1.02, 0.3, 0.3, 0.62, coat],
  [0, 1.32, -0.2, 0.56, 0.7, 0.45, rider], [0, 2.02, -0.2, 0.4, 0.36, 0.4, C.skin], [0.42, 1.25, -0.1, 0.18, 0.66, 0.66, shield],
];
// Polybius (3.114) describes the look of Hannibal's men: Celts bare to the waist, Spaniards in linen tunics with
// purple borders, the companies alternating; Africans carrying captured Roman arms.
const LOOKS = {
  legion: (f) => foot(f.u * 14 % 2 < 1 ? C.bronze : C.cream, C.red, C.bronze, { crest: C.darkRed }),
  light: (f, u) => (u.side === 'rome' ? foot(C.cream, C.ochre, C.brown, { spear: null }) : foot(C.tan, C.teal, C.darkTeal, { spear: null })),
  gaul: (f) => (Math.floor(f.u * 10) % 2 ? foot(C.skin, C.ochre, C.ochre) : foot(C.cream, C.purple, C.purple)),
  african: () => foot(C.steel, C.teal, C.bronze),
  horse: (f, u) => (u.side === 'rome' ? horse(C.bay, C.red, C.bronze) : horse(C.brown, C.teal, C.ochre)),
  numidian: () => horse(C.sand, C.darkTeal, C.tan),
};
const DUST = set(['#8c7a63', '#7d6a55', '#9a8a70']);
const SCALE = 1.2;

export function buildFigures(army) {
  const looks = army.map((u) => u.figures.map((f) => LOOKS[u.kind](f, u)));
  const max = army.reduce((n, u) => n + u.figures.length * 10, 0) + 200;
  const data = new Float32Array(max * STRIDE);
  const at = [0, 0];
  let n = 0;
  const push = (x, y, z, w, h, d, turn, c) => {
    const o = n++ * STRIDE;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = w; data[o + 4] = h; data[o + 5] = d; data[o + 6] = turn;
    data[o + 7] = c[0]; data[o + 8] = c[1]; data[o + 9] = c[2]; data[o + 10] = 0;
  };

  // How far each unit's middle has gone, so feet and hooves keep time with the ground and stop when the unit stops.
  const paths = army.map((u) => pathTable(u.keys, 100));
  const mounted = (u) => u.kind === 'horse' || u.kind === 'numidian';

  function frame(t, clock) {
    n = 0;
    army.forEach((unit, ui) => {
      const pose = poseAt(unit.keys, t), walked = pathAt(paths[ui], t), pace = gait((walked - pathAt(paths[ui], t - 0.4)) / 0.4);
      // A unit that is losing men is in the press: its ranks go ragged and it heaves against the line in front.
      const press = Math.min(1, Math.max(0, poseAt(unit.keys, t - 1).alive - pose.alive) * 60), horse = mounted(unit);
      unit.figures.forEach((f, fi) => {
        const fallen = t >= f.falls;
        const p = fallen ? poseAt(unit.keys, f.falls) : pose;
        const wild = p.wild, loose = 0.35 + wild * 2.4 + (fallen ? 0 : press * 0.55);
        place(p, f.u, f.v, at);
        let x = at[0] + f.jx * loose, z = at[1] + f.jz * loose;
        const front = unit.side === 'rome' ? 0 : Math.PI;
        let turn = front - (p.a * Math.PI) / 180 + f.jx * wild * 1.6;
        const stir = fallen ? 0 : wild * 0.3;
        x += Math.sin(clock * 3.1 + f.phase) * stir; z += Math.cos(clock * 2.7 + f.phase * 2) * stir;
        // Each man has his own beat: a pace is a rise and a lurch forward, a gallop a bound that rocks the horse.
        const beat = (walked / (horse ? CYCLE.horse : CYCLE.foot)) * Math.PI * (0.92 + f.luck * 0.16) + f.phase;
        const go = fallen ? 0 : pace, bob = Math.abs(Math.sin(beat)) * (horse ? 0.55 : 0.3) * go, rock = horse ? Math.sin(beat * 2) * 0.3 * go : 0;
        const heave = fallen || horse ? 0 : Math.max(0, Math.sin(t * 2.6 + f.phase)) ** 2 * 0.7 * press + Math.sin(beat * 2) * 0.16 * go;
        x += Math.sin(turn) * heave; z += Math.cos(turn) * heave;
        const c = Math.cos(turn), s = Math.sin(turn);
        const sink = fallen ? smooth(Math.min(1, (t - f.falls) / 2.2)) : 0;
        looks[ui][fi].forEach(([dx, y, dz, w, h, d, colour], k) => {
          // The slab of ground stays down; the horse's fore and hind ends rise in turn.
          let px = dx * SCALE, pz = dz * SCALE, py = 0.45 + y * SCALE + (k ? bob + rock * dz : 0), hh = h * SCALE, spin = turn, col = colour;
          if (sink) {
            // A fallen figure comes apart into loose stones that settle into the floor and lose their colour.
            const a = f.phase + k * 2.4, far = sink * (0.35 + k * 0.17);
            px += Math.cos(a) * far; pz += Math.sin(a) * far;
            py = 0.45 + (py - 0.45) * (1 - sink) + 0.012 * k; hh = hh * (1 - sink) + 0.14 * sink; spin += sink * a;
            const dust = DUST[(k + fi) % DUST.length];
            col = [0, 1, 2].map((i) => colour[i] * (1 - 0.72 * sink) + dust[i] * 0.72 * sink);
          }
          push(x + px * c + pz * s, py, z - px * s + pz * c, w * SCALE, hh, d * SCALE, spin, col);
        });
      });
    });
    // Javelins and sling stones while the skirmishers trade shots.
    if (t > 14 && t < 25) {
      for (let i = 0; i < 70; i++) {
        const u = (t * 0.9 + i * 0.137) % 1, way = i % 2 ? 1 : -1;
        const x = -27 + ((i * 7.93) % 54), z = 2 - way * 4 + way * 8 * u;
        push(x, 1.6 + Math.sin(u * Math.PI) * 4, z, 0.18, 0.18, 0.7, 0, way > 0 ? C.outline : C.steel);
      }
    }
    return n;
  }
  return { data, max, frame };
}

// What the player asks of any battle's art: make a scene on the canvas, or return null if the browser cannot draw it.
export function create(canvas, army) {
  const renderer = createRenderer(canvas);
  if (!renderer) return null;
  // The lettering needs the page's Roman capitals. Until that font is in, the floor is laid bare; if it never
  // comes, the names are set in plain block letters instead.
  const face = '700 40px Cinzel', fonts = typeof document !== 'undefined' && document.fonts;
  let floor = renderer.floor(layFloor(fonts ? 'none' : undefined));
  const relay = (detail) => { renderer.free(floor); floor = renderer.floor(layFloor(detail)); scene.onchange?.(); };
  if (fonts) fonts.load(face).then(() => relay((fonts.check(face) && paintDetail()) || undefined), () => relay());
  const figures = buildFigures(army);
  const troops = renderer.moving(figures.max);
  const scene = {
    draw({ t, clock, viewProj, eye }) {
      renderer.update(troops, figures.data, figures.frame(t, clock));
      // The light turns towards evening over the second half of the battle.
      const dusk = smooth(Math.min(1, Math.max(0, (t - 60) / 40)));
      const up = 0.62 - 0.2 * dusk, flat = Math.sqrt(1 - up * up);
      renderer.draw([floor, troops], { viewProj, eye, time: clock, dusk: dusk * 0.7, sun: [-0.8 * flat, up, 0.6 * flat] });
    },
  };
  return scene;
}
