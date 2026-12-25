// Everything on the plain that is not a rider, a soldier or an elephant: the carts and the screens between them, the guns, the
// town, both camps, trees, the cut branches along the ditch, kites, flags and smoke. Shapes are carved once here and drawn many
// times by page.js; `plant` says where the ones that never move stand.
import { rng } from '../engine/timeline.js';
import { carver } from '../engine/chisel.js';
import { box, finished } from '../engine/things.js';
import { CARTS, DITCH, TOWN } from './battle.js';
import { cartLine } from './carts.js';
import { C } from './figures.js';

export const STUFF = { plain: 0, brick: 1, tile: 2, gold: 3, bronze: 4, wood: 5, rope: 6, leaf: 7, dyed: 8, flag: 9, wing: 10, smoke: 11, oxen: 12, dark: 13 };
const { sin, cos, PI, sqrt, abs } = Math, S = STUFF;
const WOOD = C.wood, POLE = '#8b5a34', ROPE = C.rope, WALL = '#e9c9a0', PINK = '#dd9f86', TILE = '#2b8fa3', GOLD = C.gold, IRON = '#4a4450';

const wheel = (m, x, z, r, n, colour = '#a5642f') => {
  const ring = (q, d) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [x + cos(a) * q, r + sin(a) * q, z + d]; }), w = 0.08;
  m.skin([ring(r * 0.84, -w), ring(r, -w), ring(r, w), ring(r * 0.84, w), ring(r * 0.84, -w)], colour, S.wood);
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 6; m.pipe([[x - cos(a) * r * 0.9, r - sin(a) * r * 0.9, z, 0.045], [x, r, z, 0.07], [x + cos(a) * r * 0.9, r + sin(a) * r * 0.9, z, 0.045]], 5, colour, S.wood); }
  m.pipe([[x, r, z - 0.2, 0.05], [x, r, z - 0.16, 0.16], [x, r, z + 0.16, 0.16], [x, r, z + 0.2, 0.05]], 8, GOLD, S.gold, { cap: true, foot: true });
};
const lump = (m, x, y, z, r, n, colour, stuff, flat = 1) => m.round([[-1, 0.05], [-0.72, 0.68], [-0.25, 0.97], [0.3, 0.95], [0.75, 0.62], [1, 0.05]].map(([h, w]) => [x, y + h * r * flat, z, w * r, w * r]), n, colour, stuff);
const SHAPES = {
  // A tree as the painters gave it: a slim bent trunk and a close crown in heaps.
  tree(near) {
    const m = carver(), rand = rng(7), n = near ? 15 : 6, sides = near ? 12 : 6, up = near ? [[-1, 0.05], [-0.8, 0.58], [-0.4, 0.91], [0, 1], [0.42, 0.90], [0.78, 0.60], [1, 0.05]] : [[-1, 0.1], [-0.55, 0.82], [0.1, 1], [0.65, 0.74], [1, 0.08]];
    m.pipe(near ? [[0, -0.02, 0, 0.055], [0.02, 0.06, 0, 0.036], [0.05, 0.2, 0.01, 0.03], [0.0, 0.36, 0, 0.026], [-0.01, 0.5, 0, 0.02]] : [[0, -0.02, 0, 0.045], [0, 0.46, 0, 0.026]], near ? 8 : 5, '#c08a5c', S.wood);
    if (near) for (const [x, z] of [[0.17, 0.05], [-0.15, 0.1], [0.02, -0.17]]) m.pipe([[0.01, 0.3, 0, 0.02], [x * 0.7, 0.44, z * 0.7, 0.014], [x, 0.56, z, 0.01]], 5, '#c08a5c', S.wood);
    for (let i = 0; i < n; i++) { const a = i * 2.4, q = i / n, r = (near ? 0.155 : 0.20) + rand() * 0.05, far = (near ? 0.23 : 0.19) * sqrt(1 - q * q * 0.9), x = cos(a) * far, z = sin(a) * far, y = 0.50 + q * 0.40 + (rand() - 0.5) * 0.05; m.round(up.map(([h, w]) => [x + (rand() - 0.5) * 0.02, y + h * r, z + (rand() - 0.5) * 0.02, w * r * (0.94 + rand() * 0.12), w * r * (0.94 + rand() * 0.12)]), sides, '#ffffff', S.leaf); }
    return m;
  },
  cypress(near) { const m = carver(); m.pipe([[0, 0, 0, 0.03], [0, 0.12, 0, 0.022]], 6, POLE, S.wood); m.round([[0, 0.07, 0, 0.02, 0.02], [0, 0.13, 0, 0.095, 0.095], [0, 0.3, 0, 0.125, 0.125], [0, 0.52, 0, 0.10, 0.10], [0, 0.75, 0, 0.055, 0.055], [0.01, 0.92, 0, 0.018, 0.018], [0.02, 1, 0, 0.003, 0.003]], near ? 14 : 7, '#ffffff', S.leaf); return m; },
  // A baggage cart, side on to the enemy: planked sides, high wheels, hides hung over the rail.
  cart(near) {
    const m = carver(), n = near ? 20 : 10; for (const z of [-0.78, 0.78]) { wheel(m, -0.78, z, 0.72, n); wheel(m, 0.78, z, 0.72, n); }
    box(m, -1.62, 1.62, 0.78, 0.92, -0.6, 0.6, '#7d4a28', S.wood); for (const z of [-0.6, 0.6]) for (let i = 0; i < 4; i++) box(m, -1.62, 1.62, 0.95 + i * 0.24, 1.15 + i * 0.24, z - 0.05, z + 0.05, i % 2 ? '#c98d52' : '#b7743e', S.wood); for (const x of [-1.6, 1.6]) box(m, x - 0.05, x + 0.05, 0.92, 1.85, -0.6, 0.6, '#a5642f', S.wood);
    if (near) for (const z of [-0.66, 0.66]) for (const x of [-1.5, -0.5, 0.5, 1.5]) m.pipe([[x, 0.8, z, 0.05], [x, 1.98, z, 0.05]], 6, POLE, S.wood, { cap: true });
    for (const [x, c] of [[-1.0, C.vermilion], [0.02, C.saffron], [1.04, C.crimson]]) { m.skin([[-0.74, 0.98], [-0.72, 1.86], [-0.55, 1.98], [0.55, 1.98], [0.72, 1.86], [0.76, 0.98]].map(([z, y]) => [[x - 0.40, y, z], [x + 0.40, y, z], [x + 0.40, y - 0.02, z], [x - 0.40, y - 0.02, z]]), c, S.plain); for (const z of [-0.77, 0.79]) box(m, x - 0.41, x + 0.41, 1.0, 1.1, z - 0.02, z + 0.02, C.yellow, S.plain); }
    m.pipe([[1.6, 0.85, 0.2, 0.06], [2.5, 0.25, 0.25, 0.05]], 6, POLE, S.wood, { cap: true }); return m;
  },
  // A wooden screen on legs, with hides nailed over it and a notch to shoot through.
  mantlet() {
    const m = carver(); for (let i = 0; i < 5; i++) { const x = -0.78 + i * 0.39, top = i === 2 ? 1.36 : 1.72; box(m, x - 0.18, x + 0.18, 0.08, top, -0.06, 0.06, i % 2 ? '#c08347' : '#d49a5c', S.wood); }
    for (const y of [0.4, 1.22]) box(m, -1.02, 1.02, y - 0.07, y + 0.07, 0.05, 0.13, '#8a5430', S.wood); for (const x of [-0.8, 0.8]) m.pipe([[x, 1.35, -0.05, 0.05], [x, 0.02, -0.72, 0.05]], 6, POLE, S.wood); m.round([[0, 0.48, 0.10, 0.05, 0.02], [0, 0.55, 0.13, 0.30, 0.03], [0, 0.82, 0.14, 0.34, 0.04], [0, 1.08, 0.13, 0.28, 0.03], [0, 1.14, 0.10, 0.05, 0.02]], 14, C.crimson, S.plain); m.pipe([[0, 0.82, 0.14, 0.13], [0, 0.82, 0.22, 0.06]], 9, GOLD, S.gold, { cap: true }); return m;
  },
  // Rawhide ropes from one cart to the next.
  rope() { const m = carver(); for (const [y, dip, z] of [[1.55, 0.35, 0.58], [1.05, 0.3, 0.62], [1.35, 0.42, -0.58]]) m.pipe(Array.from({ length: 7 }, (_, i) => { const u = i / 3 - 1; return [u * 0.72, y - dip * (1 - u * u), z, 0.055]; }), 6, ROPE, S.rope); for (const x of [-0.68, 0.68]) for (const y of [1.05, 1.55]) m.pipe([[x, y - 0.12, 0.6, 0.1], [x, y + 0.12, 0.6, 0.1]], 7, ROPE, S.rope, { cap: true, foot: true }); return m; },
  // A bronze gun on its carriage. It fires towards +z.
  gun(near) {
    const m = carver(), n = near ? 18 : 9; wheel(m, 0, 0, 0.62, n, '#8f4f2a'); // turned below: the wheels stand either side of the barrel
    const v = m.v; for (let i = 0; i < v.length; i += 10) { const x = v[i], z = v[i + 2], nx = v[i + 3], nz = v[i + 5]; v[i] = z - 0.52; v[i + 2] = x; v[i + 3] = nz; v[i + 5] = nx; } const one = v.slice(); for (let i = 0; i < one.length; i += 10) one[i] += 1.04; for (const q of one) v.push(q);
    m.pipe([[-0.5, 0.62, 0, 0.07], [0.5, 0.62, 0, 0.07]], 7, POLE, S.wood); for (const x of [-0.24, 0.24]) m.pipe([[x, 0.84, 0.42, 0.09, 0.12], [x, 0.72, -0.4, 0.09, 0.12], [x * 0.6, 0.12, -1.7, 0.08, 0.10]], 6, '#a5642f', S.wood, { cap: true, foot: true });
    const t = (u, r) => [0, 0.92 + u * 0.055, u, r]; m.pipe([t(-0.98, 0.05), t(-0.94, 0.10), t(-0.84, 0.05), t(-0.80, 0.21), t(-0.7, 0.24), t(-0.62, 0.21), t(0.1, 0.185), t(0.14, 0.215), t(0.24, 0.215), t(0.28, 0.17), t(1.15, 0.145), t(1.19, 0.185), t(1.34, 0.20), t(1.40, 0.17), t(1.40, 0.09), t(1.2, 0.08)], near ? 18 : 9, GOLD, S.bronze, { foot: true }); m.pipe([[-0.34, 0.94, 0.1, 0.07], [0.34, 0.94, 0.1, 0.07]], 7, GOLD, S.bronze, { cap: true, foot: true }); m.pipe([t(1.36, 0.10), t(1.39, 0.10)], 10, '#231a1e', S.dark, { cap: true }); return m;
  },
  // Iron shot in a heap, and a jar of water beside it.
  shot() { const m = carver(); for (const [x, y, z] of [[0, 0.1, 0], [0.22, 0.1, 0.02], [0.1, 0.1, 0.2], [-0.12, 0.1, 0.19], [0.32, 0.1, 0.2], [0.02, 0.27, 0.1], [0.2, 0.27, 0.12]]) lump(m, x, y, z, 0.115, 8, IRON, S.plain); m.round([[0.8, 0, 0, 0.12, 0.12], [0.8, 0.16, 0, 0.26, 0.26], [0.8, 0.34, 0, 0.24, 0.24], [0.8, 0.46, 0, 0.11, 0.11], [0.8, 0.54, 0, 0.15, 0.15]], 12, '#c4633a', S.plain); return m; },
  // A round tent with a peak and a gold ball, and an open awning on poles.
  tent() { const m = carver(); m.round([[0, 0, 0, 2.3, 2.3], [0, 1.7, 0, 2.2, 2.2], [0, 1.95, 0, 2.55, 2.55], [0, 2.7, 0, 1.4, 1.4], [0, 3.6, 0, 0.45, 0.45], [0, 4.1, 0, 0.05, 0.05]], 24, '#ffffff', S.dyed); m.round([[0, 1.72, 0, 2.6, 2.6], [0, 1.96, 0, 2.6, 2.6]], 24, C.yellow, S.plain); m.pipe([[0, 4.0, 0, 0.05], [0, 4.25, 0, 0.18], [0, 4.45, 0, 0.05], [0, 4.8, 0, 0.02]], 8, GOLD, S.gold); m.round([[0, 0, 2.2, 0.6, 0.2], [0, 1.3, 2.18, 0.55, 0.2], [0, 1.65, 2.14, 0.05, 0.2]], 10, '#5c2a26', S.dark); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.4; m.pipe([[cos(a) * 2.5, 1.9, sin(a) * 2.5, 0.025], [cos(a) * 3.7, 0, sin(a) * 3.7, 0.025]], 4, ROPE, S.rope); } return m; },
  awning() { const m = carver(); for (const x of [-2.4, 2.4]) for (const z of [-1.5, 1.5]) m.pipe([[x, 0, z, 0.07], [x, 2.7, z, 0.06], [x, 2.85, z, 0.12], [x, 3.0, z, 0.02]], 7, GOLD, S.gold); m.skin([[-1.7, 2.45], [-1.7, 2.8], [0, 3.35], [1.7, 2.8], [1.7, 2.45]].map(([z, y]) => [[-2.6, y, z], [2.6, y, z], [2.6, y - 0.03, z], [-2.6, y - 0.03, z]]), '#ffffff', S.dyed); return m; },
  // A white humped ox of the baggage train, a red cord about its horns.
  ox() {
    const m = carver(), O = '#f1ebe0'; m.pipe([[0, 1.05, -1.0, 0.10], [0, 1.08, -0.9, 0.34, 0.36], [0, 1.02, -0.4, 0.42, 0.46], [0, 1.02, 0.2, 0.42, 0.46], [0, 1.08, 0.6, 0.36, 0.44], [0, 1.24, 0.9, 0.24, 0.32], [0, 1.42, 1.15, 0.17, 0.22]], 14, O, S.oxen, { cap: true, foot: true }); lump(m, 0, 1.55, 0.45, 0.25, 9, O, S.oxen, 1.1); m.pipe([[0, 1.5, 1.08, 0.13], [0, 1.52, 1.25, 0.18, 0.19], [0, 1.38, 1.5, 0.12, 0.13], [0, 1.24, 1.68, 0.10, 0.09], [0, 1.2, 1.74, 0.05]], 10, O, S.oxen, { cap: true, foot: true }); m.pipe([[0, 1.0, 0.95, 0.05, 0.16], [0, 0.78, 0.7, 0.04, 0.2], [0, 0.72, 0.3, 0.03, 0.1]], 6, O, S.oxen);
    for (const s of [-1, 1]) { m.pipe([[s * 0.12, 1.66, 1.22, 0.05], [s * 0.26, 1.86, 1.2, 0.045], [s * 0.24, 2.12, 1.14, 0.03], [s * 0.17, 2.24, 1.12, 0.005]], 7, '#4b3a38', S.plain); m.pipe([[s * 0.16, 1.55, 1.2, 0.05, 0.03], [s * 0.4, 1.47, 1.16, 0.09, 0.03], [s * 0.5, 1.4, 1.14, 0.01]], 6, '#e2c3b4', S.oxen); m.pipe([[s * 0.13, 1.52, 1.38, 0.03], [s * 0.16, 1.52, 1.38, 0.02]], 6, '#231a1e', S.dark, { cap: true }); for (const [z, k] of [[0.55, 0], [-0.75, 0.08]]) m.pipe([[s * 0.24, 0.95, z, 0.14, 0.18], [s * 0.24, 0.5, z - k, 0.075, 0.09], [s * 0.24, 0.12, z, 0.055], [s * 0.24, 0.0, z + 0.03, 0.08, 0.1]], 7, O, S.oxen); }
    m.pipe([[0, 1.2, -1.0, 0.04], [0.05, 0.8, -1.16, 0.03], [0, 0.4, -1.12, 0.03], [0, 0.32, -1.12, 0.07], [0, 0.14, -1.12, 0.01]], 5, '#4b3a38', S.oxen); m.pipe([[-0.2, 1.4, 0.98, 0.04], [0, 1.6, 1.0, 0.04], [0.2, 1.4, 0.98, 0.04], [0, 1.06, 1.04, 0.04], [-0.2, 1.4, 0.98, 0.04]], 5, C.vermilion, S.plain); return m;
  },
  well() { const m = carver(); m.round([[0, 0, 0, 1.1, 1.1], [0, 0.65, 0, 1.0, 1.0], [0, 0.72, 0, 1.1, 1.1], [0, 0.78, 0, 0.8, 0.8], [0, 0.3, 0, 0.75, 0.75]], 18, PINK, S.brick); for (const x of [-1, 1]) m.pipe([[x, 0, 0, 0.09], [x, 2.6, 0, 0.07]], 6, POLE, S.wood); m.pipe([[-1.3, 2.5, 0, 0.08], [1.3, 2.5, 0, 0.08]], 6, WOOD, S.wood, { cap: true, foot: true }); m.pipe([[0, 2.45, 0, 0.03], [0, 1.2, 0, 0.03]], 4, ROPE, S.rope); m.round([[0, 0.9, 0, 0.1, 0.1], [0, 1.02, 0, 0.2, 0.2], [0, 1.2, 0, 0.1, 0.1]], 9, '#c4633a', S.plain); return m; },
  // Felled boughs heaped point outwards, leaves still on them.
  branches(near) { const m = carver(), rand = rng(11); for (let i = 0; i < (near ? 9 : 5); i++) { const x = (rand() - 0.5) * 2.4, dx = (rand() - 0.5) * 1.6, h = 0.9 + rand() * 0.9; m.pipe([[x, 0, -0.9, 0.08], [x + dx * 0.4, h * 0.6, 0, 0.06], [x + dx, h, 1.1, 0.02]], 5, '#8a5a38', S.wood); for (let k = 0; k < 3; k++) { const u = 0.45 + k * 0.24; lump(m, x + dx * u + (rand() - 0.5) * 0.3, h * u + 0.1, -0.9 + 2 * u, 0.24 + rand() * 0.12, 7, '#ffffff', S.leaf, 0.7); } } return m; },
  kite() { const m = carver(); m.pipe([[0, 0, -0.55, 0.02], [0, 0.02, -0.3, 0.09, 0.08], [0, 0, 0.1, 0.11, 0.09], [0, 0, 0.5, 0.04, 0.03], [0, 0, 0.85, 0.16, 0.02]], 7, '#7a4b34', S.wing, { cap: true, foot: true }); for (const s of [-1, 1]) { m.quad([0, 0.03, -0.3], [s * 0.65, 0.05, -0.38], [s * 0.6, 0.04, 0.1], [0, 0.03, 0.2], [0, 1, 0], '#8d5a3e', S.wing); m.quad([s * 0.65, 0.05, -0.38], [s * 1.35, 0.06, -0.05], [s * 1.25, 0.05, 0.18], [s * 0.6, 0.04, 0.1], [0, 1, 0], '#5e3a2c', S.wing); } return m; },
  // A pole with the tail of a yak below a gold ball: the standard of Babur's people. And a plain staff for a pennon.
  tail() { const m = carver(); m.pipe([[0, 0, 0, 0.05], [0, 4.4, 0, 0.045]], 6, C.vermilion, S.wood); m.pipe([[0, 4.3, 0, 0.05], [0, 4.5, 0, 0.17], [0, 4.7, 0, 0.05], [0, 5.0, 0, 0.01]], 9, GOLD, S.gold); m.round([[0, 4.3, 0, 0.06, 0.06], [0, 4.2, 0, 0.24, 0.24], [0, 3.8, 0, 0.27, 0.27], [0, 3.3, 0, 0.20, 0.20], [0, 2.9, 0, 0.03, 0.03]], 12, '#2c2428', S.plain); m.round([[0, 4.24, 0, 0.27, 0.27], [0, 4.14, 0, 0.27, 0.27]], 12, C.vermilion, S.plain); return m; },
  staff() { const m = carver(); m.pipe([[0, 0, 0, 0.05], [0, 5.1, 0, 0.04]], 6, POLE, S.wood); m.pipe([[0, 5.05, 0, 0.04], [0, 5.2, 0, 0.13], [0, 5.4, 0, 0.02]], 8, GOLD, S.gold); return m; },
  flag(near) { const m = carver(), n = near ? 14 : 7; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i / n, b = (i + 1) / n, y = k / 2; m.quad([a, y, 0], [b, y, 0], [b, y + 0.5, 0], [a, y + 0.5, 0], [0, 0, 1], '#ffffff', S.flag); } return m; },
  // Smoke and dust: a heap of balls. Each says in its own colour how big it is, so that it can shrink to nothing by itself.
  puff(near) {
    const m = carver(), rand = rng(5); for (let i = 0; i < (near ? 13 : 6); i++) {
      const a = i * 2.4, r = i ? 0.42 + 0.26 * rand() : 0, own = i ? 0.28 + rand() * 0.18 : 0.5, y = 0.48 + (rand() - 0.42) * 0.8, q = near ? own : own * 1.4, rows = near ? 9 : 5;
      m.round(Array.from({ length: rows }, (_, k) => { const u = -Math.PI / 2 + Math.PI * (0.03 + 0.94 * k / (rows - 1)); return [cos(a) * r, y + sin(u) * q, sin(a) * r * 0.9, cos(u) * q, cos(u) * q]; }), near ? 15 : 7, `#${Math.round(q * 255).toString(16).padStart(2, '0')}ffff`, S.smoke);
    } return m;
  },
  dust(near) { return SHAPES.puff(near); },
  flash() { const m = carver(); for (let i = 0; i < 9; i++) { const a = i * 0.7, w = i ? 0.34 : 0; m.pipe([[0, 0, 0, 0.16], [cos(a) * w * 0.6, sin(a) * w * 0.6, 0.55, 0.13], [cos(a) * w * 1.8, sin(a) * w * 1.8, i ? 1.1 : 1.9, 0.01]], 5, i % 2 ? '#ffd45a' : '#f2632a', S.plain); } return m; },
  ball() { const m = carver(); lump(m, 0, 0, 0, 0.16, 9, IRON, S.plain); return m; },
  // The town: a wall with toothed battlements on a low mound, a tall gate, flat roofs, blue domes and one tower.
  town() {
    const m = carver(), teeth = (x0, z0, x1, z1, y) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.8), along = abs(x1 - x0) > abs(z1 - z0); for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n, z = z0 + ((z1 - z0) * (i + 0.5)) / n, dx = along ? 0.27 : 0.16, dz = along ? 0.16 : 0.27; box(m, x - dx, x + dx, y, y + 0.42, z - dz, z + dz, WALL, S.plain); box(m, x - dx * 0.55, x + dx * 0.55, y + 0.42, y + 0.68, z - dz * 0.8, z + dz * 0.8, WALL, S.plain); } };
    const arch = (x, z, w, h, out, colour = '#54303a') => m.skin([[0, w], [h * 0.62, w], [h * 0.84, w * 0.7], [h, 0.02]].map(([y, r]) => [[x - r, y, z + out], [x + r, y, z + out], [x + r, y, z], [x - r, y, z]]), colour, S.dark);
    const dome = (x, y, z, r, colour) => { m.round([[x, y, z, r * 0.92, r * 0.92], [x, y + r * 0.35, z, r * 0.92, r * 0.92], [x, y + r * 0.62, z, r * 1.06, r * 1.06], [x, y + r * 1.05, z, r * 0.9, r * 0.9], [x, y + r * 1.42, z, r * 0.45, r * 0.45], [x, y + r * 1.66, z, 0.03, 0.03]], 20, colour, S.tile); m.pipe([[x, y + r * 1.6, z, 0.05], [x, y + r * 1.8, z, 0.15], [x, y + r * 2.0, z, 0.05], [x, y + r * 2.4, z, 0.01]], 7, GOLD, S.gold); };
    box(m, -13, 13, 0, 3.6, 7.2, 7.8, WALL, S.brick); box(m, -13, 13, 0, 3.6, -7.8, -7.2, WALL, S.brick); for (const x of [-13, 12.4]) box(m, x, x + 0.6, 0, 3.6, -7.8, 7.8, WALL, S.brick); teeth(-13, 7.5, 13, 7.5, 3.6); teeth(12.7, -7.5, 12.7, 7.5, 3.6); teeth(-12.7, -7.5, -12.7, 7.5, 3.6); teeth(-13, -7.5, 13, -7.5, 3.6);
    for (const [x, z] of [[-13, 7.5], [13, 7.5], [13, -7.5], [-13, -7.5], [-6.5, 7.5], [6.5, 7.5], [13, 0]]) { m.round([[x, 0, z, 1.35, 1.35], [x, 4.6, z, 1.15, 1.15], [x, 4.7, z, 1.35, 1.35], [x, 5.1, z, 1.35, 1.35]], 14, PINK, S.brick); m.round([[x, 5.0, z, 1.0, 1.0], [x, 5.5, z, 0.95, 0.95], [x, 6.1, z, 0.55, 0.55], [x, 6.4, z, 0.03, 0.03]], 12, '#f1e4cb', S.plain); }
    box(m, -2.4, 2.4, 0, 6.2, 6.4, 8.6, PINK, S.brick); box(m, -2.0, 2.0, 0.2, 5.8, 8.55, 8.66, '#f1e4cb', S.plain); arch(0, 8.62, 1.35, 4.3, 0.1); box(m, -1.8, 1.8, 4.9, 5.5, 8.64, 8.7, TILE, S.tile); teeth(-2.4, 8.4, 2.4, 8.4, 6.2);
    const HOUSE = ['#f6ead2', PINK, '#f0cf9e', '#e8d9cf', '#d9b7a5']; [[-9.5, -3.5, 4, 5, 5.6], [-9, 2.8, 5, 3.4, 4.6], [-4, 3.2, 3.6, 3, 5.4], [-4.4, -3.8, 4.4, 4.4, 6.6], [8.8, 2.9, 4.6, 3.6, 5.0], [9.2, -3.6, 4.4, 4.6, 6.2], [4.2, -5, 3.4, 2.6, 5.2], [4.4, 3.6, 3, 2.6, 4.4]].forEach(([x, z, w, d, h], i) => { const col = HOUSE[i % 5]; box(m, x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, col, S.plain); box(m, x - w / 2 - 0.12, x + w / 2 + 0.12, h, h + 0.35, z - d / 2 - 0.12, z + d / 2 + 0.12, col, S.plain); for (let k = -1; k <= 1; k++) { m.quad([x + k * w * 0.3 - 0.3, h - 1.7, z + d / 2 + 0.03], [x + k * w * 0.3 + 0.3, h - 1.7, z + d / 2 + 0.03], [x + k * w * 0.3 + 0.3, h - 0.6, z + d / 2 + 0.03], [x + k * w * 0.3 - 0.3, h - 0.6, z + d / 2 + 0.03], [0, 0, 1], '#54303a', S.dark); m.quad([x + w / 2 + 0.03, h - 1.7, z + k * d * 0.3 - 0.3], [x + w / 2 + 0.03, h - 1.7, z + k * d * 0.3 + 0.3], [x + w / 2 + 0.03, h - 0.6, z + k * d * 0.3 + 0.3], [x + w / 2 + 0.03, h - 0.6, z + k * d * 0.3 - 0.3], [1, 0, 0], '#54303a', S.dark); } });
    box(m, -1.2, 5.2, 0, 6.4, -3, 2.6, '#f6ead2', S.plain); box(m, -1.3, 5.3, 6.4, 6.8, -3.1, 2.7, TILE, S.tile); for (const x of [0.1, 2, 3.9]) arch(x, 2.62, 0.62, 4.6, 0.06); dome(2, 6.8, -0.2, 2.2, TILE); dome(-0.4, 6.8, -0.2, 0.95, '#f1e4cb'); dome(4.4, 6.8, -0.2, 0.95, '#f1e4cb'); m.round([[-7.2, 0, -0.4, 0.8, 0.8], [-7.2, 9.6, -0.4, 0.55, 0.55], [-7.2, 9.8, -0.4, 1.0, 1.0], [-7.2, 10.1, -0.4, 1.0, 1.0], [-7.2, 10.2, -0.4, 0.5, 0.5], [-7.2, 11.4, -0.4, 0.5, 0.5]], 14, PINK, S.brick); dome(-7.2, 11.4, -0.4, 0.62, TILE); return m;
  },
};
export const shape = (name, near = true) => finished(SHAPES[name](near));

// Leaves: deep green, olive, blue-green, and the pink of a tree in flower.
const LEAF = [[0.24, 0.45, 0.26], [0.36, 0.50, 0.22], [0.18, 0.42, 0.36], [0.29, 0.52, 0.30]], BLOSSOM = [0.93, 0.62, 0.62], RED = [0.84, 0.23, 0.14], BLUE = [0.16, 0.33, 0.66], GREEN = [0.20, 0.50, 0.34], ORANGE = [0.93, 0.50, 0.14];
/** What stands still, once and for all: [shape, x, z, size, turn, colour]. */
export function plant() {
  const rand = rng(1526), out = [], put = (name, x, z, size = 1, turn = 0, tint = null) => out.push([name, x, z, size, turn, tint]), leaf = () => LEAF[Math.floor(rand() * LEAF.length)];
  const line = cartLine(CARTS); for (const s of line) if (s.kind === 'cart') put('cart', s.x, s.z, 1, s.x % 2 > 0.6 ? 0.03 : PI - 0.03); else { put('mantlet', s.x, s.z, 1, 0.03 * sin(s.x * 7)); put('rope', s.x, CARTS.z, 1, 0); }
  put('town', TOWN.x, TOWN.z, 1, 0.12);
  // Orchards about the town and scattered trees round the plain; none where the armies ride.
  for (const [x, z, s] of [[-40, -33, 7], [-42.5, -14, 6.4], [-74, -14, 7.4], [-72, -30, 8], [-62, -38, 7], [-50, -38, 6.6], [-46, -45, 7.6], [-77, -2, 7], [-70, 10, 7.6], [-74, 26, 7], [-71, 44, 8], [-66, 66, 7.4], [71, -33, 8], [74, -12, 7], [73, 10, 7.6], [75, 30, 7], [72, 52, 8], [60, 74, 7], [30, 78, 7.6], [-6, 80, 7], [-38, 78, 8], [-24, -62, 7], [4, -66, 8], [34, -61, 7.2], [58, -56, 7.6], [-52, -58, 8]]) put('tree', x + rand(), z + rand(), s * (0.85 + rand() * 0.3), rand() * 6.3, rand() < 0.16 ? BLOSSOM : leaf());
  for (const [x, z] of [[-39.5, -26.5], [-38.5, -29], [-41, -9.5], [-66, -11.8], [-52.5, -11.4], [-49, -11]]) put('cypress', x, z, 7.4 + rand() * 1.6, rand() * 6, [0.14, 0.36, 0.28]);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * PI * 2 + rand() * 0.1, r = 92 + rand() * 60; put('tree', cos(a) * r, sin(a) * r, 7 + rand() * 4, rand() * 6.3, rand() < 0.1 ? BLOSSOM : leaf()); }
  // The camps: the Sultan's to the south, Babur's to the north behind his line, with the oxen that drew the carts.
  for (let x = -56; x <= 56; x += 14) put(x % 28 ? 'tent' : 'awning', x + rand() * 3, 84 + rand() * 6, 1.1, PI + (rand() - 0.5) * 0.4, x % 28 ? GREEN : BLUE);
  for (const [x, z, name, tint] of [[-24, -50, 'tent', RED], [-13, -54, 'tent', ORANGE], [0, -52, 'awning', RED], [13, -54, 'tent', RED], [25, -51, 'tent', ORANGE], [36, -47, 'tent', RED]]) put(name, x, z, 1.15, (rand() - 0.5) * 0.4, tint);
  for (const [x, z, a] of [[-31, -45, 0.5], [-28, -43.6, 2.6], [-18, -45, 1.3], [9, -45.4, 4.2], [12.6, -44, 0.4], [28, -43, 2.1], [31, -45.5, 5.4], [41, -40, 1.0]]) put('ox', x, z, 1, a);
  put('well', -62.5, -3, 1, 0.4);
  // Felled boughs along the ditch on the left.
  for (let x = DITCH.from + 1; x < DITCH.to + 2; x += 2.7) put('branches', x, DITCH.z + 2.6, 1.05 + rand() * 0.3, (rand() - 0.5) * 0.5, leaf()); for (let z = DITCH.z - 1; z > DITCH.back; z -= 2.8) put('branches', DITCH.to + 2.6, z, 1.05 + rand() * 0.3, -PI / 2 + (rand() - 0.5) * 0.5, leaf());
  return out;
}
/** Kites over the plain: they ride round slowly, and once the fighting is done they gather over the field. */
export function kites(put, t, clock) {
  const gather = Math.min(1, Math.max(0, (t - 80) / 10));
  for (let i = 0; i < 12; i++) {
    if (i > 4 && gather < (i - 4) / 8) continue; const a = clock * (0.10 + i * 0.008) + i * 2.4, r = 8 + (i % 4) * 5, cx = i < 5 ? -40 + i * 22 : -14 + (i - 5) * 5, cz = i < 5 ? -24 + (i % 2) * 40 : 16 + (i % 3) * 6;
    put('kite', cx + cos(a) * r, 13 + (i % 4) * 3.4, cz + sin(a) * r, 1.0, PI - a, 0.25, i * 0.37, 1);
  }
}
