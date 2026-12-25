// The country round the field: two woods in their October leaves, Azincourt's castle, Tramecourt's church, Maisoncelle and the
// baggage carts behind the English, the stakes, the crows. Shapes are carved once here and drawn many times by illumination.js.
import { rng } from '../engine/timeline.js';
import { carver } from '../engine/chisel.js';

// The painted ground: x to either side, and from the French end (hinge) to the English end (foot).
export const PICTURE = { x: 66, hinge: -60, foot: 64 };
// The inner edge of the woods: the open ground narrows from the French side to the English side.
export const woodEdge = (z, s) => 45 - 0.1 * (z + 30) + 2.2 * Math.sin(z / 9 + s * 2) + 1.2 * Math.sin(z / 3.7 + s);
export const STUFF = { plain: 0, wall: 1, stone: 2, tile: 3, thatch: 4, wood: 5, leaf: 6, gold: 7, flag: 8, wing: 9, dark: 10, earth: 11, canvas: 12 };
export const PIN = 10; // numbers a corner: place, facing, colour, stuff
const { sin, cos, PI, max } = Math, S = STUFF;

function pack(m) { const v = m.v; for (let i = 0; i < v.length; i += PIN) { const l = Math.hypot(v[i + 3], v[i + 4], v[i + 5]) || 1; v[i + 3] /= l; v[i + 4] /= l; v[i + 5] /= l; } return { v: new Float32Array(v), count: v.length / PIN }; }
const box = (m, x0, x1, y0, y1, z0, z1, colour, stuff) => { const P = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]; for (const [q, n] of [[[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]], [[[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [0, 0, -1]], [[[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [1, 0, 0]], [[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]], [[[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, 1, 0]]]) m.quad(...q.map((c) => P(...c)), n, colour, stuff); };
// A roof with a ridge along x (or z), and its two gables.
function gable(m, x0, x1, y0, y1, z0, z1, colour, stuff, wall, over = 0.35) {
  const mid = (z0 + z1) / 2, h = y1 - y0, d = (z1 - z0) / 2, drop = (over * h) / d;
  for (const s of [-1, 1]) m.quad([x0 - over, y0 - drop, mid + s * (d + over)], [x1 + over, y0 - drop, mid + s * (d + over)], [x1 + over, y1, mid], [x0 - over, y1, mid], [0, d, s * h], colour, stuff);
  for (const [x, s] of [[x0, -1], [x1, 1]]) m.tri([x, y0, z0], [x, y0, z1], [x, y1, mid], [s, 0, 0], wall, S.wall);
}
const slit = (m, x, y, z, turn = 0, h = 0.9) => { const c = cos(turn), s = sin(turn), w = 0.16, at = (u, v) => [x + u * c, y + v, z + u * s]; m.quad(at(-w, 0), at(w, 0), at(w, h), at(-w, h), [-s, 0, c], '#2b1a14', S.dark); };
const cone = (m, x, y, z, r, h, colour, n = 14) => m.round([[x, y, z, r, r], [x, y + h * 0.5, z, r * 0.5, r * 0.5], [x, y + h, z, 0.03, 0.03]], n, colour, S.tile).pipe([[x, y + h - 0.1, z, 0.07], [x, y + h + 0.7, z, 0.05], [x, y + h + 0.8, z, 0.16], [x, y + h + 0.95, z, 0.02]], 6, '#d9a531', S.gold);

const WALL = '#e6dcc6', PINK = '#d7a99a', SLATE = '#33549c', TILE = '#b9563c', THATCH = '#c3a15a', TIMBER = '#6b4630';
const SHAPES = {
  // A crown of leaves in rounded heaps on a short trunk; the leaves themselves are painted on in dabs.
  tree(near) {
    const m = carver(), rand = rng(7), n = near ? 17 : 6, sides = near ? 13 : 6, up = near ? [[-1, 0.05], [-0.8, 0.58], [-0.4, 0.91], [0, 1], [0.42, 0.90], [0.78, 0.60], [1, 0.05]] : [[-1, 0.1], [-0.55, 0.82], [0.1, 1], [0.65, 0.74], [1, 0.08]];
    m.pipe(near ? [[0, -0.02, 0, 0.075], [0, 0.03, 0, 0.05], [0.01, 0.15, 0, 0.04], [-0.01, 0.42, 0, 0.033]] : [[0, -0.02, 0, 0.055], [-0.01, 0.42, 0, 0.033]], near ? 9 : 5, '#7a5a3e', S.wood);
    if (near) for (const [x, z] of [[0.17, 0.05], [-0.15, 0.1], [0.02, -0.17]]) m.pipe([[0, 0.26, 0, 0.026], [x * 0.7, 0.42, z * 0.7, 0.018], [x, 0.54, z, 0.012]], 5, '#7a5a3e', S.wood);
    for (let i = 0; i < n; i++) { const a = i * 2.4, q = i / n, r = (near ? 0.165 : 0.21) + rand() * 0.06, far = (near ? 0.27 : 0.22) * Math.sqrt(1 - q * q * 0.9), x = cos(a) * far, z = sin(a) * far, y = 0.44 + q * 0.42 + (rand() - 0.5) * 0.05; m.round(up.map(([h, w]) => [x + (rand() - 0.5) * 0.025, y + h * r, z + (rand() - 0.5) * 0.025, w * r * (0.94 + rand() * 0.12), w * r * (0.94 + rand() * 0.12)]), sides, '#ffffff', S.leaf); }
    return m;
  },
  castle() {
    const m = carver(); box(m, -6, 6, 0, 5.2, -4, 4, WALL, S.stone);
    const teeth = (x, y, z, n, dx, dz) => { for (let i = 0; i < n; i++) box(m, x + dx * i - 0.32, x + dx * i + 0.32, y, y + 0.75, z + dz * i - 0.32, z + dz * i + 0.32, WALL, S.stone); };
    for (const z of [-4, 4]) teeth(-5, 5.2, z, 9, 1.25, 0); for (const x of [-6, 6]) teeth(x, 5.2, -3, 6, 0, 1.2);
    for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) { m.round([[x, 0, z, 1.85, 1.85], [x, 7, z, 1.7, 1.7], [x, 7.2, z, 2.1, 2.1], [x, 8, z, 2.1, 2.1]], 16, WALL, S.stone); cone(m, x, 7.9, z, 2.3, 4.2, SLATE); for (const a of [0, 1.6, 3.1, 4.7]) slit(m, x + sin(a) * 1.8, 4.6, z + cos(a) * 1.8, -a); }
    box(m, -2.6, 2.6, 0, 11, -2.4, 2.4, PINK, S.stone); teeth(-2.2, 11, -2.2, 4, 1.45, 0); teeth(-2.2, 11, 2.2, 4, 1.45, 0); cone(m, 0, 11, 0, 2.6, 5.4, SLATE, 8);
    for (const [y, z] of [[7, 2.42], [9, 2.42], [7, -2.42]]) for (const x of [-1.2, 1.2]) slit(m, x, y, z); for (const s of [-1, 1]) slit(m, s * 2.62, 8, 0, PI / 2);
    m.round([[0, 0, 4.0, 1.1, 0.12], [0, 2.4, 4.0, 1.1, 0.12], [0, 3.2, 4.0, 0.7, 0.12], [0, 3.5, 4.0, 0.05, 0.12]], 12, '#2b1a14', S.dark);
    return m;
  },
  church() {
    const m = carver(); box(m, -3, 6, 0, 4, -2, 2, WALL, S.wall); gable(m, -3, 6, 4, 7, -2, 2, TILE, S.tile, WALL); box(m, -6, -3, 0, 8, -1.6, 1.6, WALL, S.stone); box(m, -6.15, -2.85, 7.8, 8.2, -1.75, 1.75, PINK, S.stone); cone(m, -4.5, 8.2, 0, 2.1, 6.4, SLATE, 4);
    for (const z of [2.02, -2.02]) for (const x of [-1.6, 0.6, 2.8, 5]) { slit(m, x, 1.2, z, 0, 1.6); slit(m, x + 0.32, 1.2, z, 0, 1.6); } for (const z of [1.62, -1.62]) { slit(m, -4.9, 5.6, z, 0, 1.3); slit(m, -4.1, 5.6, z, 0, 1.3); } return m;
  },
  house() {
    const m = carver(); box(m, -2.6, 2.6, 0, 2.4, -1.6, 1.6, WALL, S.wall); gable(m, -2.6, 2.6, 2.4, 5, -1.6, 1.6, THATCH, S.thatch, WALL, 0.5);
    for (const z of [-1.64, 1.64]) { for (const x of [-2.55, -0.9, 0.9, 2.55]) box(m, x - 0.1, x + 0.1, 0, 2.4, z - 0.05, z + 0.05, TIMBER, S.wood); box(m, -2.6, 2.6, 1.2, 1.38, z - 0.05, z + 0.05, TIMBER, S.wood); } for (const x of [-2.64, 2.64]) for (const z of [-1.5, 0, 1.5]) box(m, x - 0.05, x + 0.05, 0, z ? 2.4 : 4.7, z - 0.1, z + 0.1, TIMBER, S.wood);
    box(m, 0.1, 0.75, 0, 1.6, 1.6, 1.68, '#3a2418', S.dark); box(m, 1.2, 1.7, 4, 5.7, -0.3, 0.3, PINK, S.stone); return m;
  },
  // A baggage cart under a hooped canvas.
  cart(near) {
    const m = carver(), n = near ? 18 : 9, wheel = (x, z) => { m.skin([0.86, 1.0].map((r) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [x + cos(a) * r, 1 + sin(a) * r, z - 0.07]; })).concat([1.0, 0.86, 0.86].map((r, i) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [x + cos(a) * r, 1 + sin(a) * r, i < 2 ? z + 0.07 : z - 0.07]; }))), '#9a7148', S.wood); for (let i = 0; i < 4; i++) { const a = (i * PI) / 4; m.pipe([[x - cos(a) * 0.9, 1 - sin(a) * 0.9, z, 0.055], [x, 1, z, 0.09], [x + cos(a) * 0.9, 1 + sin(a) * 0.9, z, 0.055]], 5, '#9a7148', S.wood); } m.pipe([[x, 1, z - 0.2, 0.17], [x, 1, z + 0.2, 0.17]], 7, TIMBER, S.wood, { cap: true, foot: true }); };
    for (const x of [-1.35, 1.35]) for (const z of [-1.05, 1.05]) wheel(x, z);
    box(m, -2.4, 2.4, 1.1, 1.9, -0.8, 0.8, '#8a5a36', S.wood); m.pipe([[2.4, 1.2, 0, 0.09], [5, 1.0, 0, 0.07]], 6, TIMBER, S.wood, { cap: true });
    m.skin([-2.35, -1.2, 0, 1.2, 2.35].map((x, i) => Array.from({ length: near ? 16 : 8 }, (_, k, a = ((k + 0.5) / (near ? 16 : 8)) * PI * 2) => [x, 1.95 + max(0, sin(a)) * (i % 2 ? 1.72 : 1.8), cos(a) * 0.92])), '#ece2cc', S.canvas); return m;
  },
  stake() { const m = carver(); m.pipe([[0, -0.6, 0, 0.13], [0.02, 1.0, 0, 0.125], [0, 2.1, 0, 0.115]], 8, '#b08a58', S.wood, { foot: true }).pipe([[0, 2.1, 0, 0.115], [0.01, 2.72, 0, 0.006]], 8, '#ead9b4', S.wood); return m; },
  // A banner: where it is along the cloth and up the cloth, bent into shape and painted by the drawing program.
  flag() { const m = carver(), N = 16, R = 6; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) m.quad([i / N, j / R, 0], [(i + 1) / N, j / R, 0], [(i + 1) / N, (j + 1) / R, 0], [i / N, (j + 1) / R, 0], [0, 0, 1], '#ffffff', S.flag); return m; },
  staff() { const m = carver(); m.pipe([[0, -0.3, 0, 0.055], [0, 7.5, 0, 0.042]], 7, '#b88a55', S.wood).pipe([[0, 7.4, 0, 0.05], [0, 7.5, 0, 0.12], [0, 7.75, 0, 0.1], [0, 7.95, 0, 0.01]], 8, '#d9a531', S.gold); return m; },
  // On the wing its arms beat; on the ground they are folded, which the drawing program does.
  crow() {
    const m = carver(), K = '#23202b'; m.pipe([[0, 0.17, 0.42, 0.05, 0.02], [0, 0.19, 0.22, 0.07, 0.05], [0, 0.22, 0.02, 0.115, 0.1], [0, 0.26, -0.16, 0.1, 0.095], [0, 0.32, -0.27, 0.062, 0.062], [0, 0.35, -0.35, 0.062, 0.058], [0, 0.34, -0.41, 0.035, 0.035]], 8, K, S.plain, { cap: true, foot: true }).pipe([[0, 0.335, -0.4, 0.028, 0.026], [0, 0.315, -0.53, 0.004, 0.004]], 6, '#4a4650', S.plain);
    for (const s of [-1, 1]) { const P = [[0.06, 0.28, -0.16], [0.42, 0.29, -0.22], [0.86, 0.28, -0.08], [0.82, 0.27, 0.06], [0.7, 0.27, 0.1], [0.4, 0.27, 0.12], [0.06, 0.27, 0.12]].map(([x, y, z]) => [s * x, y, z]); for (let i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1], [0, 1, 0], K, S.wing); m.pipe([[s * 0.04, 0.13, 0, 0.012], [s * 0.04, 0, -0.02, 0.012]], 4, K, S.dark); } return m;
  },
  clod() { const m = carver(); m.round([[0, -0.5, 0, 0.05, 0.05], [0.05, -0.2, 0, 0.42, 0.36], [0, 0.2, 0.05, 0.38, 0.44], [0, 0.5, 0, 0.05, 0.05]], 6, '#4d3420', S.earth); return m; },
};
export const NAMES = Object.keys(SHAPES);
export const shape = (name, near = true) => pack(SHAPES[name](near));

// Where everything that never moves stands: [shape, x, z, turn, size, leaf colour or nothing].
const LEAVES = [[0.42, 0.50, 0.22], [0.62, 0.55, 0.20], [0.76, 0.56, 0.17], [0.72, 0.38, 0.14], [0.30, 0.42, 0.22], [0.58, 0.28, 0.14]];
export function plant() {
  const rand = rng(77), out = [], clear = [[-57, -4, 10, 9], [57, 5, 10, 8], [-27, 60, 13, 9], [-57, 11, 12, 4], [57, 17, 12, 5], [-27, 72, 14, 4]]; // x, z, half width, half depth: buildings, and their names on the ground
  for (let z = PICTURE.hinge - 30; z < PICTURE.foot + 14; z += 3.6) for (let x = -72; x <= 72; x += 3.9) {
    const px = x + (rand() - 0.5) * 3, pz = z + (rand() - 0.5) * 2.8, size = 7 + rand() * 3.4, leaf = LEAVES[Math.floor(rand() * 3.2 + (rand() < 0.3 ? 2.6 : 0))], edge = woodEdge(pz, px < 0 ? 0 : 1), turn = rand() * 6;
    if (Math.abs(px) < edge + 1.6 || (Math.abs(px) > edge + 17 && rand() < 0.5) || clear.some(([a, b, r, q]) => Math.hypot((px - a) / r, (pz - b) / q) < 1)) continue;
    out.push(['tree', px, pz, turn, size, leaf]);
  }
  for (const [x, z] of [[-14, 70], [4, 74], [20, 71], [33, 66], [-40, 68], [12, -92], [-20, -88], [26, -84]]) out.push(['tree', x, z, x, 7.5 + (x & 1), LEAVES[(x + 60) % 5]]);
  out.push(['castle', -57, -5, 1.25, 1.15], ['church', 57, 5, -1.9, 1.05], ['house', 50.5, 11, 1.4, 1], ['house', 61, 12.5, 0.4, 0.95], ['house', -33, 57, 0.3, 1.05], ['house', -25, 61, -0.5, 1], ['house', -36, 64, 1.2, 0.95], ['house', -17, 65, 0.15, 1],
    ['cart', -15.5, 59.6, 0.2, 1], ['cart', 11.5, 60.6, -0.3, 1], ['cart', 20, 58.4, 0.5, 1], ['cart', -8.5, 63.5, 1.3, 1]);
  return out;
}
