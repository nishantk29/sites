// What stands on the pampa when the armies come: the farmhouses of the valley and its molle trees, carved the way the figures
// are (figures.js). Paint 15 is a lime-washed adobe wall. huamanga.js wears the wash away at the foot, lays the tiles in rows
// and dabs the leaves.
import { carve, shift, STONE, TILE, WOOD, BLACK, LEAF } from './figures.js';
import { place, poseAt, rng } from '../engine/timeline.js';

export const WALL = 15;
const { cos, sin, PI } = Math;

// A clay jar for chicha or water: narrow at the foot, a wide belly, a small neck.
const jar = (m, x, z, k) => m.turn([[0.05, 0, TILE], [0.11, 0.1, TILE], [0.12, 0.17, TILE], [0.06, 0.26, TILE], [0.075, 0.31, TILE], [0.05, 0.31, BLACK]].map(([r, y, p]) => [r * k, y * k, p]), { seg: 9, move: shift(x, 0.05, z) });

/** A farmhouse of adobe under a roof of round tiles, its door and shutters front and back, on a low footing of stone. `tower` adds
 * the chapel's bell tower. */
export function house(tower) {
  const m = carve().block(0, -0.4, 0, 2.06, 0.45, 1.74, STONE).block(0, 0.05, 0, 1.7, 1.13, 1.25, WALL).block(0, 1.18, 0, 1.7, 0.53, 1.25, WALL, { tz: 0.04 });
  // Each run of tiles is one round rib from the eaves to the ridge; one more run closes the ridge.
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) { const x = -0.92 + i * 0.115; m.tube([[x, 1.12, s * 0.78, 0.066, 0.066, TILE], [x, 1.75, s * 0.03, 0.062, 0.062, TILE]], { seg: 6 }); }
  m.tube([[-0.98, 1.78, 0, 0.075, 0.075, TILE], [0.98, 1.78, 0, 0.075, 0.075, TILE]], { seg: 7 });
  // A plank door and small shuttered windows, front and back, and beam ends under the eaves, as the adobe houses of the valley have.
  for (const z of [-0.63, 0.63]) {
    m.block(0.12, 0.05, z, 0.36, 0.85, 0.03, WOOD).block(0.12, 0.9, z, 0.5, 0.07, 0.07, WOOD);
    for (const x of [-0.08, 0.04, 0.16]) m.block(x + 0.04, 0.07, z * 1.02, 0.012, 0.8, 0.03, BLACK); // the gaps between the planks
    for (const x of [-0.48, 0.6]) m.block(x, 0.52, z, 0.22, 0.27, 0.03, BLACK).block(x, 0.48, z, 0.3, 0.035, 0.08, WOOD).block(x - 0.145, 0.52, z, 0.07, 0.28, 0.06, WOOD).block(x + 0.145, 0.52, z, 0.07, 0.28, 0.06, WOOD);
    for (let i = 0; i < 6; i++) m.block(-0.7 + i * 0.28, 1.06, z * 1.06, 0.06, 0.06, 0.14, WOOD);
  }
  for (const x of [-0.86, 0.86]) m.block(x, 0.6, -0.1, 0.03, 0.22, 0.22, BLACK).block(x, 0.82, -0.1, 0.05, 0.04, 0.3, WOOD);
  jar(m, -0.2, -0.76, 1); jar(m, -0.42, -0.77, 0.78); jar(m, 0.88, 0.76, 0.9);
  if (tower) m.block(-1.1, 0, 0.1, 0.75, 2.1, 0.75, WALL).block(-1.1, 2.1, 0.1, 0.9, 0.55, 0.9, TILE, { tx: 0.08, tz: 0.08 });
  return m.done();
}

/** The one house in the armies' way, at the lip of the gully: x, z, turn, size. */
export const FARM = [19.6, -16.4, 0.3, 2.3];
const HALF = [FARM[3] * 1.03 + 0.5, FARM[3] * 0.87 + 0.5], WIDE = HALF[1] * 3, RUN = 4.5, FC = cos(FARM[2]), FS = sin(FARM[2]);
const across = (x, z) => (x - FARM[0]) * FS + (z - FARM[1]) * FC;
/** Which end of the house a man goes round (-1 or 1): the end his own file is nearer to when his unit comes by. */
export function sideOf(unit, f) {
  if (!unit.by) { let best = Infinity; for (let t = 0; t <= 100; t += 0.5) { const p = poseAt(unit.keys, t), d = Math.hypot(p.x - FARM[0], (p.z - FARM[1]) / 3); if (d < best - 0.01) { best = d; unit.by = { ...p }; } } }
  const [x, z] = place(unit.by, f.u, f.v); return across(x, z) < 0 ? -1 : 1;
}
/** A file that would walk through the house bends round it, and the files beside it close up to make room. */
export function roundFarm(x, z, side, out) {
  const l = (x - FARM[0]) * FC - (z - FARM[1]) * FS, c = across(x, z), own = side * c, far = Math.abs(l) - HALF[0];
  out[0] = x; out[1] = z; if (far > RUN || own > WIDE) return out;
  const k = far <= 0 ? 1 : 1 - far / RUN, room = HALF[1] * k * k * (3 - 2 * k), push = side * (room + own * (1 - room / (own > 0 ? WIDE : HALF[1]))) - c;
  out[0] = x + push * FS; out[1] = z + push * FC; return out;
}

/** Says whether a formation ever marches over a place, so that no tree is left standing in its way. */
export function trodden(units, until = 100) {
  const boxes = units.flatMap((u) => Array.from({ length: until + 1 }, (_, t) => { const p = poseAt(u.keys, t), r = (p.a * PI) / 180; return [p.x, p.z, cos(r), sin(r), p.w / 2 + 1.1, p.d / 2 + 1.1]; }));
  return (x, z) => boxes.some(([bx, bz, c, s, w, d]) => Math.abs((x - bx) * c + (z - bz) * s) < w && Math.abs((x - bx) * s - (z - bz) * c) < d);
}

// The crown of a molle: round masses of leaf on a forked trunk, [x, y, z, how wide].
const CROWN = [[0, 1.62, 0, 0.44], [0.42, 1.32, 0.1, 0.36], [-0.4, 1.36, -0.12, 0.38], [0.08, 1.28, 0.44, 0.34], [-0.06, 1.3, -0.45, 0.35], [0.3, 1.68, -0.26, 0.28], [-0.27, 1.72, 0.25, 0.29]];
/** A molle, the pepper tree of the Andean valleys: its leaves hang in long sprays. `near` hangs every spray; far off the masses do. */
export function tree(near = false) {
  const m = carve(), rand = rng(23), seg = near ? 9 : 6;
  m.tube([[0.03, -0.1, 0, 0.13, 0.13, WOOD], [0, 0.25, 0.02, 0.085, 0.09, WOOD], [-0.04, 0.62, 0, 0.08, 0.08, WOOD]], { seg: near ? 7 : 4, ends: false });
  for (const [x, y, z] of [[0.3, 1.2, 0.08], [-0.3, 1.25, -0.08], [0.04, 1.25, 0.3]]) m.tube([[-0.04, 0.58, 0, 0.065, 0.065, WOOD], [x * 0.5 - 0.02, 0.9, z * 0.5, 0.045, 0.045, WOOD], [x, y, z, 0.025, 0.025, WOOD]], { seg: near ? 5 : 3, ends: false });
  for (const [x, y, z, r] of CROWN) {
    const a = rand() * 6, lump = (p, d) => { if (d) return p; const k = 1 + 0.14 * sin(p[0] * 13 + a) * cos(p[2] * 12 - a) + 0.08 * sin(p[1] * 17 + a); return [p[0] * k + x, p[1] * k + y, p[2] * k + z]; };
    m.turn((near ? [-0.86, -0.45, 0.05, 0.55, 0.88] : [-0.8, 0, 0.75]).map((h) => [Math.sqrt(1 - h * h) * r, h * r * 0.82, LEAF]), { seg, move: lump });
  }
  if (!near) return m.done();
  // Sprays start on the outside of the masses, lean out and hang.
  for (let i = 0; i < 120; i++) {
    const [x, y, z, r] = CROWN[i % CROWN.length], a = rand() * 2 * PI, h = rand() * 1.5 - 0.75, k = Math.sqrt(1 - h * h) * r * 0.97, long = 0.17 + rand() * 0.2, out = 0.05 + rand() * 0.09;
    const at = [x + cos(a) * k, y + h * r * 0.82, z + sin(a) * k];
    m.tube([[at[0], at[1] + 0.03, at[2], 0.012, 0.03, LEAF], [at[0] + cos(a) * out, at[1] - long * 0.35, at[2] + sin(a) * out, 0.022, 0.05, LEAF], [at[0] + cos(a) * out * 1.1, at[1] - long, at[2] + sin(a) * out * 1.1, 0.004, 0.008, LEAF]], { seg: 3, ends: false });
  }
  return m.done();
}
