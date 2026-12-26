// Panipat's deciding moment in enamel. Every man is a drop of glass in his own ring of gold wire. While there is room the
// drops are round; as the ranks behind keep coming and both wings are pushed in, drop presses on drop until each is a
// sliver between its neighbours' wires. Nothing scripts the crush: the cells are simply the room each man has left.
// This file says where every drop is at any moment. enamel.js pours the glass.
import { CARTS, SHOTS, UNITS } from './battle.js';
import { buildArmy, poseAt, place, rng } from '../engine/timeline.js';

export const KIND = { foot: 0, horse: 1, elephant: 2, cart: 3, gun: 4, sultan: 5 };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const GLASS = { crimson: [0.86, 0.03, 0.10], saffron: [0.98, 0.58, 0.08], coral: [0.93, 0.27, 0.12], lapis: [0.06, 0.24, 0.86], turquoise: [0.13, 0.74, 0.76], white: [0.95, 0.93, 0.88], slate: [0.42, 0.50, 0.60], gold: [1, 0.74, 0.27], navy: [0.05, 0.10, 0.52], sky: [0.24, 0.52, 0.93] };
// The colours of the page's own key: Babur's men red, orange and yellow, the Sultan's blue, green and white.
const LODI = ['lapis', 'turquoise', 'lapis', 'sky', 'navy', 'white'], OURS = ['crimson', 'saffron', 'crimson', 'coral'];
const LOOK = { archer: ['horse', 1.5], babur: ['horse', 1.8], matchlock: ['foot', 1.15], gun: ['gun', 1.7], elephant: ['elephant', 2.9], afghan: ['foot', 1.42], foot: ['foot', 1.2], sultan: ['sultan', 2.1] };
const army = buildArmy(UNITS, 1526), spot = [0, 0], rand = rng(1526);
export const MOST = army.reduce((n, u) => n + u.figures.length, 0) + 60;
const carts = []; for (let x = CARTS.from; x <= CARTS.to; x += 2.55) if (!CARTS.gaps.some((g) => Math.abs(x - g) < 2.6)) carts.push([x, rand()]);

// Riders draw up in files to suit the ground they hold: each goes from his place in the first order to his place in the second.
const FILES = { right: [3, 42, 56], left: [3, 40, 54], reserve: [2, 42, 60], flankRight: [6, 56, 65], flankLeft: [6, 56, 65] };
for (const unit of army) { const file = FILES[unit.id]; if (!file) continue; const [cols, from, to] = file, rows = Math.ceil(unit.figures.length / cols); [...unit.figures].sort((a, b) => a.v - b.v || a.u - b.u).forEach((f, i) => { f.file = { u: ((i % cols) + 0.5) / cols, v: (Math.floor(i / cols) + 0.5) / rows, from, to }; }); }
/** The part of the field in view: it closes in slowly as the room runs out. */
export function frameAt(view, t) { const k = ease((t - 46) / 24), high = view.high * (1 - 0.2 * k); return { high, wide: high * (view.wide / view.high), top: view.top + k * 2.5, x: -1.5 * k }; }

/** Fills `out` with one entry per drop: [x, z, facing, radius, kind, strain, r, g, b, seed]. */
export function drops(view, t, out) {
  out.length = 0; const seen = (x, z, r) => Math.abs(x) < view.wide / 2 + r + 1 && z > view.top - r - 1 && z < view.top + view.high + r + 1;
  for (const [x, seed] of carts) if (seen(x, CARTS.z, 2)) out.push([x, CARTS.z + (seed - 0.5) * 0.3, 0, 1.22, KIND.cart, 0, ...GLASS.saffron, seed]);
  for (const unit of army) {
    const [kind, radius] = LOOK[unit.kind], pose = poseAt(unit.keys, t), was = poseAt(unit.keys, t - 0.4), dx = pose.x - was.x, dz = pose.z - was.z, go = clamp(Math.hypot(dx, dz) * 1.4), ours = unit.side === 'babur';
    unit.figures.forEach((f, i) => {
      const gone = t - f.falls; if (gone > 1.6) return; const k = f.file ? ease((t - f.file.from) / (f.file.to - f.file.from)) : 0; place(gone > 0 ? poseAt(unit.keys, f.falls) : pose, k ? f.u + (f.file.u - f.u) * k : f.u, k ? f.v + (f.file.v - f.v) * k : f.v, spot); if (f.file) { spot[0] = pose.x + (spot[0] - pose.x) * (1 + k * 0.25); } const loose = (ours ? 0.5 : 0.9) + pose.wild * 1.1;
      let x = spot[0] + f.jx * loose, z = spot[1] + f.jz * loose; if (!ours) { x += Math.sin(t * 1.7 + f.phase) * 0.22 * pose.wild; z += Math.cos(t * 1.4 + f.phase * 2) * 0.22 * pose.wild; }
      if (ours && z > view.top + view.high - 3) z = view.top + view.high - 3 + (z - view.top - view.high + 3) * 0.15; if (!seen(x, z, radius)) return;
      // Riders face the way they ride, and turn to the enemy when they halt; the Sultan's men face the carts.
      const toMass = Math.atan2(-3 - x, 14 - z), face = ours ? (kind === 'horse' ? toMass + Math.atan2(Math.sin(Math.atan2(dx, dz) - toMass), Math.cos(Math.atan2(dx, dz) - toMass)) * go : 0) : Math.PI + (f.luck - 0.5) * (0.5 + pose.wild * 2.6) + Math.sin(t * 1.3 + f.phase) * 0.4 * pose.wild;
      const dye = GLASS[kind === 'elephant' ? 'slate' : kind === 'gun' ? 'gold' : kind === 'sultan' ? 'gold' : (ours ? OURS : LODI)[Math.floor(f.luck * (ours ? 4 : 6))]];
      out.push([x, z, face, radius * (1 - ease(gone / 1.6)), KIND[kind], 0, ...dye, (f.phase * 0.159) % 1, ours ? 1 : 0, f.phase]);
    });
  }
  for (let i = 0; i < 2; i++) settle(out); press(out); return out;
}
// Who stands near whom. The field is cut into squares a little wider than any two drops can reach; each square is a chain
// of the drops in it (`first`, then `after`), kept in the same arrays from one picture to the next.
const WIDE = 4.2, ACROSS = 64, DEEP = 32, first = new Int16Array(ACROSS * DEEP), after = new Int16Array(MOST), square = new Int16Array(MOST), push = new Float64Array(MOST * 2);
const box = (v, most) => clamp(Math.floor(v / WIDE) + most / 2, 1, most - 2);
function sortInto(list) {
  first.fill(-1);
  for (let i = list.length - 1; i >= 0; i--) { const k = square[i] = box(list[i][1], DEEP) * ACROSS + box(list[i][0], ACROSS); after[i] = first[k]; first[k] = i; }
}
/** Calls `each` with every other drop in the nine squares around drop number i. */
function near(list, i, each) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = first[square[i] + b * ACROSS + a]; e >= 0; e = after[e]) if (e !== i) each(list[i], list[e]); }
let sumX = 0, sumZ = 0, claimed = 0;
const apart = (d, e) => {
  if (e[4] === KIND.cart) return;
  const least = (d[3] + e[3]) * (d[4] === KIND.elephant || e[4] === KIND.elephant ? 0.7 : d[4] === KIND.horse && e[4] === KIND.horse ? 0.62 : 0.58), dx = d[0] - e[0], dz = d[1] - e[1], square = dx * dx + dz * dz; if (square >= least * least) return;
  const far = Math.sqrt(square) || 0.01, k = (least - far) / Math.max(far, 0.9) * 0.6 * (e[3] / (d[3] + e[3])); sumX += dx * k; sumZ += dz * k;
};
const claim = (d, e) => { const reach = d[3] + e[3], dx = d[0] - e[0], dz = d[1] - e[1], square = dx * dx + dz * dz; if (square < reach * reach) claimed += (reach - Math.sqrt(square)) / reach; };
/** Glass can be squeezed but not stacked: drops nearly on top of one another ease apart, so each keeps a cell of its own.
 * The push fades out as two centres meet, or they would change places in one frame. */
function settle(list) {
  sortInto(list);
  for (let i = 0; i < list.length; i++) { sumX = sumZ = 0; const kind = list[i][4]; if (kind !== KIND.cart && kind !== KIND.gun) near(list, i, apart); push[i * 2] = clamp(sumX, -0.5, 0.5); push[i * 2 + 1] = clamp(sumZ, -0.5, 0.5); }
  for (let i = 0; i < list.length; i++) { list[i][0] += push[i * 2]; list[i][1] += push[i * 2 + 1]; }
}
/** How hard each drop is pressed: how much of its circle its neighbours also claim. */
function press(list) {
  sortInto(list);
  for (let i = 0; i < list.length; i++) { if (list[i][4] === KIND.cart) continue; claimed = 0; near(list, i, claim); list[i][5] = clamp((claimed - 0.7) / 2.4); }
}
/** Arrows in the air: [x, z, facing]. They come from the riders on both flanks and behind, and from the vanguard. */
export function arrows(view, t, list, out) {
  out.length = 0; if (t < 44) return out; const archers = list.filter((d) => d[10] === 1 && d[4] === KIND.horse), heat = ease((t - 44) / 8) * (1 - ease((t - 82) / 5));
  archers.forEach((d) => { for (let k = 0; k < 2; k++) { const beat = (t + d[11] * 3 + k * 0.62) / 1.25, n = Math.floor(beat), u = (beat - n) * 1.5, luck = Math.abs(Math.sin(n * 12.9898 + d[11] * 78.233 + k * 3)) % 1; if (u > 1 || luck > heat * 0.9) continue; const tx = -3 + (luck * 7.3 % 1 - 0.5) * 24, tz = 14 + (luck * 13.7 % 1 - 0.5) * 16, dx = tx - d[0], dz = tz - d[1], far = Math.hypot(dx, dz); if (far > 46 || far < 6) continue; const s = Math.min(1, 34 / far); out.push([d[0] + dx * u * s, d[1] + dz * u * s, Math.atan2(dz, dx), Math.min(1, u * 8, (1 - u) * 6)]); } });
  return out;
}
/** The guns: up to four recent shots, each [x, z of the muzzle, seconds since, strength]. */
export function shots(t) { return [[0, SHOTS.aliQuli], [17, SHOTS.mustafa]].flatMap(([x, times]) => times.map((when) => [x, CARTS.z + 1.5, t - when])).filter(([, , age]) => age >= 0 && age < 3.4).slice(-3); }
export function viewFor(width, height) { const high = width / height > 1.35 ? 56 : 58; return { high, top: -16.5, wide: (width / height) * high, x: 0 }; }
