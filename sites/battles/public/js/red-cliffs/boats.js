// The river ships of the end of the Han at their true size, in metres: bow towards -z, the waterline at nought. The tower ship
// with its walled storeys, the covered assault boat in its raw hides, the open fighting ship that Huang Gai filled with reeds, and
// the quick boat with a bank of rowers. No plan of any of them survives: these follow the old word-lists and the clay and wooden
// boats from Han tombs. Each is carved twice, to stand on and to see across the water. `SHIPS` says where a man can stand.
import { carver } from '../engine/chisel.js';
import { box, finished } from '../engine/things.js';
import { STUFF as S } from './stuff.js';

const { PI, abs, max, min, sin, cos, sign } = Math;
const TIMBER = '#7a4d2b', DARK = '#4c2f1d', PALE = '#8a5c36', DECK = '#7c5733', HIDE = '#8a5a36', TILE = '#4a4d57', IRON = '#3b3d45', DYE = '#808080', DEEP = '#4a4a4a', BLACK = '#150f10', PAPER = '#ffd489', ROPE = '#b79a66';
/** long and beam in metres; deck: the height of the deck and its two ends; upper: the decks above it. */
export const SHIPS = {
  tower: { long: 31, half: 3.7, free: 2.5, deck: 1.75, up: [0.95, 1.5], upper: [{ y: 4.35, x: 3.05, z: [-5.6, 11] }, { y: 6.75, x: 2.35, z: [0.6, 9.4] }], mast: -8.6 },
  covered: { long: 20, half: 1.95, free: 1.55, deck: 1.05, up: [0.75, 1.15], house: [-6.0, 6.4], roof: 3.25, mast: -6.9 },
  fighter: { long: 23, half: 2.25, free: 1.85, deck: 1.10, up: [0.85, 1.3], mast: -3.4 },
  skiff: { long: 9.4, half: 0.82, free: 0.72, deck: 0.22, up: [0.5, 0.6] },
};
/** The colours painted on the ships' sides, and their sails. */
export const SIDE = { cao: [0.17, 0.27, 0.50], south: [0.74, 0.40, 0.12], plain: [0.40, 0.30, 0.22] }, SAIL = { cao: [0.34, 0.38, 0.50], south: [0.62, 0.42, 0.20], red: [0.78, 0.13, 0.07] };
const eased = (u) => abs(u) ** 2.7;
/** Half the width of a hull and the height of its side, at u from -1 (bow) to 1 (stern). */
export const sideAt = (q, u) => ({ w: q.half * (1 - (u < 0 ? 0.42 : 0.30) * eased(u)), y: q.free + (u < 0 ? q.up[0] : q.up[1]) * eased(u) });

function hull(m, q, near, { wale = true, crenel = false } = {}) {
  const n = near ? 24 : 9, L = q.long / 2, at = (i) => { const u = (i / n) * 2 - 1, { w, y } = sideAt(q, u), e = eased(u), foot = -0.5 + e * (0.5 + q.free * 0.42); return { u, z: u * L, w, y, foot, low: w * 0.72, mid: foot + (y - foot) * 0.45 }; }, floor = (p) => max(q.deck, p.foot + 0.12);
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1);
    for (const s of [-1, 1]) {
      const rows = [[(p) => p.low, (p) => p.foot], [(p) => p.w * 0.93, (p) => p.mid], [(p) => p.w, (p) => p.y]];
      for (let r = 0; r < 2; r++) { const [w0, y0] = rows[r], [w1, y1] = rows[r + 1]; m.quad([s * w0(a), y0(a), a.z], [s * w0(b), y0(b), b.z], [s * w1(b), y1(b), b.z], [s * w1(a), y1(a), a.z], [s, r ? 0.12 : -0.35, 0], TIMBER, S.hull); }
      if (near) m.quad([s * (a.w - 0.09), floor(a) - 0.02, a.z], [s * (b.w - 0.09), floor(b) - 0.02, b.z], [s * (b.w - 0.09), b.y, b.z], [s * (a.w - 0.09), a.y, a.z], [-s, 0, 0], PALE, S.wood);
      // The rail, a heavy rubbing strake, and the band of the side's own colour under the rail.
      m.pipe([[s * a.w, a.y, a.z, 0.085], [s * b.w, b.y, b.z, 0.085]], near ? 6 : 4, DARK, S.wood); if (wale) m.pipe([[s * (a.w + 0.02), a.y - 0.62, a.z, 0.07], [s * (b.w + 0.02), b.y - 0.62, b.z, 0.07]], near ? 6 : 4, DARK, S.wood);
      const o = 0.035; m.quad([s * (a.w * 0.985 + o), a.y - 0.52, a.z], [s * (b.w * 0.985 + o), b.y - 0.52, b.z], [s * (b.w + o), b.y - 0.10, b.z], [s * (a.w + o), a.y - 0.10, a.z], [s, 0.1, 0], DYE, S.dyed);
      if (near && i % 2 && abs(a.u) < 0.85) box(m, s * (a.w - 0.20) - 0.07, s * (a.w - 0.20) + 0.07, floor(a), a.y + 0.02, a.z - 0.07, a.z + 0.07, DARK, S.wood);
      if (crenel && abs(a.u) < 0.72 && (near || i % 2)) for (const k of near ? [0.12, 0.62] : [0.3]) { const z = a.z + (b.z - a.z) * k; box(m, s * a.w - 0.05, s * a.w + 0.05, a.y, a.y + 0.55, z, z + (near ? 0.62 : 1.0), DYE, S.dyed); }
    }
    m.quad([-a.w * 0.97, floor(a), a.z], [a.w * 0.97, floor(a), a.z], [b.w * 0.97, floor(b), b.z], [-b.w * 0.97, floor(b), b.z], [0, 1, 0], DECK, S.planks);
    if (near && i % 3 === 1 && abs(a.u) < 0.9) box(m, -a.w * 0.96, a.w * 0.96, floor(a) - 0.02, floor(a) + 0.035, a.z - 0.09, a.z + 0.09, DARK, S.wood);
  }
  for (const [p, s] of [[at(0), -1], [at(n), 1]]) { // the square ends, with their painted boards
    m.quad([-p.low, p.foot, p.z], [p.low, p.foot, p.z], [p.w, p.y, p.z], [-p.w, p.y, p.z], [0, -0.2, s], TIMBER, S.hull); m.quad([-p.low * 1.06, p.foot + (p.y - p.foot) * 0.50, p.z + s * 0.04], [p.low * 1.06, p.foot + (p.y - p.foot) * 0.50, p.z + s * 0.04], [p.w * 0.94, p.y - 0.12, p.z + s * 0.04], [-p.w * 0.94, p.y - 0.12, p.z + s * 0.04], [0, 0, s], DYE, S.dyed);
    m.pipe([[-p.w - 0.12, p.y, p.z, 0.12], [p.w + 0.12, p.y, p.z, 0.12]], near ? 7 : 4, DARK, S.wood, { cap: true, foot: true });
    if (near) for (const x of [-0.6, 0.6]) m.pipe([[x * p.w, p.y - 0.5, p.z + s * 0.10, 0.09], [x * p.w, p.y + 0.42, p.z + s * 0.10, 0.10]], 7, DARK, S.wood, { cap: true });
  }
}
/** A wall of planks between posts, along x or z, with a band of colour, and slits to shoot from. */
function wall(m, a, b, y0, y1, out, near, { slits = true } = {}) {
  const [x0, z0] = a, [x1, z1] = b, long = Math.hypot(x1 - x0, z1 - z0), n = max(1, Math.round(long / 1.7)), P = (u, y, o = 0) => [x0 + (x1 - x0) * u + out[0] * o, y, z0 + (z1 - z0) * u + out[1] * o], N = [out[0], 0, out[1]], h = y1 - y0;
  m.quad(P(0, y0), P(1, y0), P(1, y1), P(0, y1), N, TIMBER, S.wood); m.quad(P(0, y0 + h * 0.03, 0.03), P(1, y0 + h * 0.03, 0.03), P(1, y0 + h * 0.36, 0.03), P(0, y0 + h * 0.36, 0.03), N, DYE, S.dyed); m.quad(P(0, y1 - 0.16, 0.04), P(1, y1 - 0.16, 0.04), P(1, y1, 0.04), P(0, y1, 0.04), N, DEEP, S.dyed);
  for (let i = 0; i <= n; i++) { const u = i / n; if (near) m.pipe([[...P(u, y0, 0.05), 0.085], [...P(u, y1, 0.05), 0.085]], 6, DARK, S.wood); else if (i % 2 === 0) m.pipe([[...P(u, y0, 0.05), 0.09], [...P(u, y1, 0.05), 0.09]], 4, DARK, S.wood);
    if (i < n && slits) { const c = u + 0.5 / n, w = 0.24 / long; m.quad(P(c - w, y0 + h * 0.52, 0.02), P(c + w, y0 + h * 0.52, 0.02), P(c + w, y0 + h * 0.80, 0.02), P(c - w, y0 + h * 0.80, 0.02), N, i % 3 === 1 ? '#c98a3c' : BLACK, i % 3 === 1 ? S.lamp : S.plain); if (near) { m.pipe([[...P(c - w * 1.2, y0 + h * 0.51, 0.05), 0.035], [...P(c + w * 1.2, y0 + h * 0.51, 0.05), 0.035]], 4, DARK, S.wood); m.pipe([[...P(c - w * 1.2, y0 + h * 0.81, 0.05), 0.035], [...P(c + w * 1.2, y0 + h * 0.81, 0.05), 0.035]], 4, DARK, S.wood); m.pipe([[...P(c, y0 + h * 0.52, 0.04), 0.02], [...P(c, y0 + h * 0.80, 0.04), 0.02]], 4, DARK, S.wood); } } }
}
/** A deck with a breastwork round it, notched along the top for the bowmen. `gap`: where the ladder comes up at the front. */
function platform(m, x, z0, z1, y, near, gap = null) {
  m.quad([-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1], [0, 1, 0], DECK, S.planks); m.quad([-x, y - 0.20, z0], [x, y - 0.20, z0], [x, y - 0.20, z1], [-x, y - 0.20, z1], [0, -1, 0], DARK, S.wood);
  for (const [ax, az, bx, bz, o] of [[-x, z0, x, z0, [0, -1]], [x, z0, x, z1, [1, 0]], [x, z1, -x, z1, [0, 1]], [-x, z1, -x, z0, [-1, 0]]]) {
    const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / (near ? 0.86 : 1.8)), dx = (bx - ax) / long, dz = (bz - az) / long, slab = (u0, u1, h0, h1, stuff, colour) => { const p = [ax + dx * u0, az + dz * u0], q = [ax + dx * u1, az + dz * u1], t = 0.045; box(m, min(p[0], q[0]) - t * abs(o[0]), max(p[0], q[0]) + t * abs(o[0]), h0, h1, min(p[1], q[1]) - t * abs(o[1]), max(p[1], q[1]) + t * abs(o[1]), colour, stuff); };
    const cut = gap && o[1] === -1, runs = cut ? [[0, gap[0] + x], [gap[1] + x, long]] : [[0, long]];
    for (const [u0, u1] of runs) { slab(u0, u1, y - 0.18, y + 0.62, S.dyed, DYE); m.pipe([[ax + dx * u0, y + 0.64, az + dz * u0, 0.055], [ax + dx * u1, y + 0.64, az + dz * u1, 0.055]], near ? 6 : 4, DARK, S.wood); }
    for (let i = 0; i < n; i++) { const u0 = (i + 0.16) * (long / n), u1 = (i + 0.72) * (long / n); if (cut && u1 > gap[0] + x && u0 < gap[1] + x) continue; slab(u0, u1, y + 0.62, y + 1.12, S.dyed, DEEP); }
  }
}
function hipped(m, x, z0, z1, y0, y1, near) { // a tiled roof with four slopes, the eaves turned up a little
  const e = 0.55, c = (z0 + z1) / 2, r = (z1 - z0) / 2 - x * 0.75, E = [[-x - e, z0 - e], [x + e, z0 - e], [x + e, z1 + e], [-x - e, z1 + e]].map(([a, b]) => [a, y0, b]), A = [0, y1, c - r], B = [0, y1, c + r];
  m.tri(E[0], E[1], A, [0, 0.8, -1], TILE, S.tile); m.tri(E[2], E[3], B, [0, 0.8, 1], TILE, S.tile); m.quad(E[1], E[2], B, A, [1, 0.8, 0], TILE, S.tile); m.quad(E[3], E[0], A, B, [-1, 0.8, 0], TILE, S.tile); m.quad(E[0], E[1], E[2], E[3], [0, -1, 0], DARK, S.wood);
  for (const [a, b] of [[E[0], A], [E[1], A], [E[2], B], [E[3], B], [A, B]]) m.pipe([[...a, 0.09], [...b, 0.09]], near ? 6 : 4, TILE, S.plain, { cap: true, foot: true }); for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; m.pipe([[...a, 0.08], [...b, 0.08]], near ? 6 : 4, DYE, S.dyed); }
}
const ladder = (m, x0, x1, z0, z1, y0, y1, near) => { const n = near ? 9 : 3; for (let i = 0; i < n; i++) { const u = i / n, z = z0 + (z1 - z0) * u, y = y0 + (y1 - y0) * (u + 1 / n); box(m, x0, x1, y - 0.05, y, z - 0.02, z + 0.26, PALE, S.wood); } for (const x of [x0, x1]) m.pipe([[x, y0, z0, 0.06], [x, y1, z1, 0.06]], 5, DARK, S.wood); };

const MAKE = {
  tower(near) {
    const m = carver(), q = SHIPS.tower, [one, two] = q.upper; hull(m, q, near);
    const x = 2.8, z0 = -4.9, z1 = 10.6; for (const s of [-1, 1]) wall(m, [s * x, z0], [s * x, z1], q.deck, one.y - 0.18, [s, 0], near); wall(m, [-x, z0], [x, z0], q.deck, one.y - 0.18, [0, -1], near); wall(m, [-x, z1], [x, z1], q.deck, one.y - 0.18, [0, 1], near); platform(m, one.x, one.z[0], one.z[1], one.y, near, [1.0, 1.9]); ladder(m, 1.05, 1.85, -8.0, -5.6, q.deck, one.y, near);
    const a = 2.1, b0 = 1.2, b1 = 8.9; for (const s of [-1, 1]) wall(m, [s * a, b0], [s * a, b1], one.y, two.y - 0.18, [s, 0], near); wall(m, [-a, b0], [a, b0], one.y, two.y - 0.18, [0, -1], near); wall(m, [-a, b1], [a, b1], one.y, two.y - 0.18, [0, 1], near); platform(m, two.x, two.z[0], two.z[1], two.y, near, [-1.7, -0.9]); ladder(m, -1.65, -0.95, -1.5, 0.6, one.y, two.y, near);
    const c = 1.35, d0 = 3.6, d1 = 8.0, top = two.y + 2.15; for (const s of [-1, 1]) wall(m, [s * c, d0], [s * c, d1], two.y, top, [s, 0], near); wall(m, [-c, d0], [c, d0], two.y, top, [0, -1], near); wall(m, [-c, d1], [c, d1], two.y, top, [0, 1], near); hipped(m, c, d0, d1, top, top + 1.25, near);
    m.pipe([[0, q.deck, 13.0, 0.10], [0, q.free + 1.9, 13.6, 0.10], [0, 0.4, 17.4, 0.10]], 6, DARK, S.wood); box(m, -0.05, 0.05, -0.7, 0.9, 16.6, 18.0, PALE, S.wood); return m;
  },
  covered(near) {
    const m = carver(), q = SHIPS.covered, [z0, z1] = q.house, n = near ? 9 : 5, W = q.half * 0.97, top = 2.35; hull(m, q, near);
    // The house over the rowers: hides, flesh side in, stretched wet over bent poles.
    const arch = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [sin(u * PI * 0.5) * W, top + cos(u * PI * 0.5) * (q.roof - top)]; }), k = near ? 6 : 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const [ax, ay] = arch[i], [bx, by] = arch[i + 1], a = z0 + (z1 - z0) * (j / k), b = z0 + (z1 - z0) * ((j + 1) / k), nn = (x, y) => [x / W, (y - top) / (q.roof - top) + 0.1, 0]; m.face([ax, ay, a], [bx, by, a], [bx, by, b], nn(ax, ay), nn(bx, by), nn(bx, by), HIDE, S.hide).face([ax, ay, a], [bx, by, b], [ax, ay, b], nn(ax, ay), nn(bx, by), nn(ax, ay), HIDE, S.hide); }
    for (const s of [-1, 1]) { m.quad([s * W, q.free - 0.1, z0], [s * W, q.free - 0.1, z1], [s * W, top, z1], [s * W, top, z0], [s, 0, 0], HIDE, S.hide); for (let i = 0; i < 7; i++) { const z = z0 + 1.0 + i * 1.72; m.quad([s * (W + 0.03), top - 0.42, z], [s * (W + 0.03), top - 0.42, z + 0.62], [s * (W + 0.03), top - 0.12, z + 0.62], [s * (W + 0.03), top - 0.12, z], [s, 0, 0], i % 3 === 1 ? '#c98a3c' : BLACK, i % 3 === 1 ? S.lamp : S.plain); if (near) box(m, s * W - 0.05, s * W + 0.09, top - 0.10, top - 0.04, z - 0.06, z + 0.68, DARK, S.wood); } m.pipe([[s * W, top, z0, 0.07], [s * W, top, z1, 0.07]], near ? 6 : 4, DARK, S.wood); }
    for (const [z, s] of [[z0, -1], [z1, 1]]) { for (let i = 0; i < n; i++) m.quad([arch[i][0], q.deck, z], [arch[i + 1][0], q.deck, z], [arch[i + 1][0], arch[i + 1][1], z], [arch[i][0], arch[i][1], z], [0, 0, s], TIMBER, S.wood); m.quad([-0.45, q.deck, z + s * 0.03], [0.45, q.deck, z + s * 0.03], [0.45, q.deck + 1.75, z + s * 0.03], [-0.45, q.deck + 1.75, z + s * 0.03], [0, 0, s], BLACK, S.plain); m.pipe(arch.map(([a, b]) => [a, b, z, 0.075]), near ? 6 : 4, DARK, S.wood); }
    if (near) for (let j = 1; j < 6; j++) { const z = z0 + (z1 - z0) * (j / 6); m.pipe(arch.map(([a, b]) => [a * 1.01, b + 0.015, z, 0.028]), 4, ROPE, S.rope); }
    m.pipe([[0.4, q.free + 1.1, 7.4, 0.07], [0.2, 0.2, 11.4, 0.07]], 6, DARK, S.wood); box(m, 0.13, 0.21, -0.6, 0.5, 11.0, 12.0, PALE, S.wood); return m;
  },
  fighter(near) {
    const m = carver(), q = SHIPS.fighter; hull(m, q, near, { crenel: true }); if (near) { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) m.pipe([[s * (q.half - 0.03), q.free + 0.0, -5.4 + i * 1.35, 0.05], [s * (q.half - 0.03), q.free + 0.28, -5.4 + i * 1.35, 0.045]], 6, DARK, S.wood, { cap: true }); for (const z of [-8.8, 8.9]) box(m, -sideAt(q, z / 11.5).w * 0.95, sideAt(q, z / 11.5).w * 0.95, q.deck + 0.42, q.deck + 0.52, z - 0.18, z + 0.18, PALE, S.wood); }
    m.pipe([[0.5, q.free + 1.3, 8.6, 0.08], [0.3, 0.2, 13.0, 0.08]], 6, DARK, S.wood); box(m, 0.25, 0.33, -0.6, 0.6, 12.6, 13.7, PALE, S.wood); return m;
  },
  skiff(near) { const m = carver(), q = SHIPS.skiff; hull(m, q, near, { wale: false }); for (const z of [-2.9, -1.5, -0.1, 1.3, 2.7]) { const w = sideAt(q, z / 4.7).w * 0.96; box(m, -w, w, 0.42, 0.48, z - 0.13, z + 0.13, PALE, S.wood); } return m; },
};
export const BOATS = Object.keys(MAKE), boat = (name, near) => finished(MAKE[name](near));
