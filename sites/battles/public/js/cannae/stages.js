// The battle in fourteen pictures. Each is a small world of its own, in metres: north is -z, east is +x, so Hannibal's men face
// -z and the Romans +z. `eye` is the reader's path through it: [second, eye x, y, z, the point looked at x, y, z]. Next lands one
// second before each step of the battle, so those frames were arranged first. `where` says in words where the reader stands,
// `at` where that is on the small plan (battle.js's own field), and `names` where the picture has room for a name. Only what the
// ancient writers say is drawn: notes/cannae.md has the list.
import { DYE, TOOL } from './crew.js';
import { facing } from './drill.js';

const { sin, cos, PI, min, max, hypot, atan2, sqrt } = Math, clamp = (v) => min(1, max(0, v)), ease = (u) => u * u * (3 - 2 * u), ramp = (t, a, b) => ease(clamp((t - a) / (b - a))), mix = (a, b, u) => a + (b - a) * u;
const share = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, seedOf = (i, j = 0) => share(i * 5.3 + j * 1.7 + 0.31), N = 0, S = PI, E = PI / 2, W = -PI / 2;
const LOST = [[0.62, 0.14, 0.10], [0.62, 0.14, 0.10], [0.42, 0.14, 0.44], [0.07, 0.42, 0.45], [0.55, 0.12, 0.10]];
/** A block of men, file by file. `more(i, j)` gives each what is his own. */
const block = (k, kind, [x0, z0], nx, nz, dx, dz, yaw, job, seed, more = () => ({})) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const s = seedOf(i + seed * 3, j + seed); k.man(kind, i * 2 + j + seed, { x: x0 + i * dx + (s - 0.5) * 0.22, z: z0 + j * dz + (seedOf(j, i + seed) - 0.5) * 0.25, yaw: yaw + (s - 0.5) * 0.2, job, seed: s, ...more(i, j, s) }); } };
/** One javelin thrown once: from a hand at second `at` into the ground, where it stays. */
const thrown = (k, from, to, at, long = 0.95) => { const u = (k.t - at) / long; if (u < 0) return; const far = hypot(to[0] - from[0], to[2] - from[2]), turn = facing(to[0] - from[0], to[2] - from[2]), v = min(1, u), high = far * 0.10; k.put('dart', mix(from[0], to[0], v), mix(from[1], to[1], v) + high * 4 * v * (1 - v) + (u >= 1 ? 0.42 : 0), mix(from[2], to[2], v), { turn, lean: atan2(to[1] - from[1] + high * 4 * (1 - 2 * v), far) - (u >= 1 ? 0.35 : 0), room: 1, fine: 60 }); };
const litter = (k, at, wide, n, seed, clear) => { k.strew('scutum', n, at, wide, seed, { tints: LOST, roll: 0.3, clear }); k.strew('helmet', Math.ceil(n * 0.6), at, wide, seed + 3, { roll: 1.2, clear }); k.strew('pilum', Math.ceil(n * 0.8), at, wide, seed + 5, { roll: 0.9, lean: 0.9, clear }); };
/** A shield that slips from a rider's arm at second `at` and comes to lie at `to`, a step from his horse. */
const lost = (k, name, tint, from, to, at) => { const u = clamp((k.t - at) / 0.55); if (u) k.put(name, mix(from[0], to[0], u), from[1] * (1 - u * u), mix(from[2], to[2], u), { turn: seedOf(at, 12) * 6.28, lean: 1.5 * (1 - u ** 1.6), roll: 0.12, tint, room: 0.8, fine: 18 }); };
const DAWN = [0.86, 0.52, 0.42], NOON = [0.30, 0.86, 0.62], EVE = [-0.92, 0.30, 0.52];

export const STAGES = [
  // Plutarch, Fabius Maximus 15: Gisco was uneasy at the size of the Roman army, and Hannibal made a joke of it.
  { id: 'hannibal', where: () => 'On a low rise beside Hannibal, behind his line', at: () => [0, 21], from: 0, cast: 0.0, cloud: 1.1, floor: 3.4, light: () => ({ sky: 'morning', sun: DAWN }),
    eye: [[0, 0.5, 6.0, 9.4, -0.1, 4.75, -8], [7, 0.2, 6.2, 7.9, 0.1, 4.5, -12]],
    names: () => ({ legions: [2.4, 7.6, -62], centre: [-5.6, 8.0, -22] }),
    draw(k) {
      const Y = 3.4, up = (kind, i, who) => k.man(kind, i, who, Y); k.hill(0, 4, 9, Y);
      up('hannibal', 0, { x: -1.15, z: 1.7, yaw: 0.62, rides: true, job: 'show', seed: 0.42 }); up('punic', 0, { x: 1.55, z: 1.1, yaw: -0.62, rides: true, job: 'jest', seed: 0.27 }); up('punic', 1, { x: 3.7, z: -1.2, yaw: -0.85, rides: true, job: 'jest', seed: 0.71 }); up('heavyHorse', 1, { x: -3.6, z: -1.2, yaw: 0.5, rides: true, job: 'ride', arm: TOOL.lance, seed: 0.55 }); up('flag', 0, { x: -2.5, z: -2.6, yaw: 0.1, job: 'hold', arm: TOOL.crescent, seed: 0.36 });
      block(k, 'gaul', [-6.2, -17.5], 6, 2, 1.1, 1.5, N, 'stand', 2, (i) => ({ arm: i % 3 ? TOOL.spatha : TOOL.spear })); block(k, 'spaniard', [0.6, -17.5], 6, 2, 1.1, 1.5, N, 'stand', 5, () => ({ arm: TOOL.spear })); k.man('horn', 0, { x: 2.3, z: -15.6, yaw: 0, job: 'blow', seed: 0.8 });
      for (let i = -3; i <= 3; i++) k.ranks(i % 2 ? 'gauls' : 'spaniards', [i * 6.6, -26 + 0.10 * i * i], N, 1, 4, i % 2 ? DYE.gaul : [0.45, 0.16, 0.48], { front: 9, seed: i + 9 });
      k.ranks('romans', [0, -62], S, 8, 12, DYE.rome, { front: 2, behind: 'helms', gap: 3.4 }); for (let i = 0; i < 12; i++) k.man('bearer', i, { x: -21 + (i % 6) * 8.2, z: i < 6 ? -60.8 : -80, yaw: S, job: 'hold', seed: seedOf(i) }); for (const s of [-1, 1]) k.ranks('horse', [s * 40, -62], S, 3, 4, DYE.linen, { across: 7.5, gap: 3.4 });
      k.put('olive', -11, 0, -21, { room: 5 }); k.put('olive', 16, 0, -44, { size: 1.2, turn: 2, room: 5 }); k.strew('tuft', 26, [0, 3], 7.5, 3, { y: Y }); k.birds(8, 21, -60, 5, 12, 2);
    } },

  // Polybius 3.113: the maniples closer together than usual, and many times deeper than they were wide.
  { id: 'ranks', where: () => 'In front of the Roman legions', at: () => [0, -6], from: 7, cast: 0.9, cloud: 0.9, light: () => ({ sky: 'morning', sun: [0.75, 0.55, 0.55] }),
    eye: [[7, 1.5, 1.72, 6.2, 0.1, 1.42, -3], [14, 0.4, 1.72, 5.0, 0.1, 1.42, -4]],
    names: () => ({ legions: [1.6, 3.25, -9] }),
    draw(k) {
      block(k, 'legion', [-3.75, 0.2], 9, 5, 0.94, -1.25, S, 'stand', 1, (i, j) => ({ job: (i * 3 + j) % 7 === 0 ? 'front' : 'stand' })); k.man('bearer', 0, { x: -1.35, z: 1.35, yaw: S + 0.15, job: 'hold', seed: 0.24 }); k.man('tribune', 0, { x: 2.2, z: 1.5, yaw: S + 0.7, job: 'orders', seed: 0.62 }); k.man('bearer', 1, { x: 2.9, z: -4.2, yaw: S, job: 'hold', seed: 0.5 });
      k.ranks('romans', [0, -6.8], S, 5, 16, DYE.rome, { front: 1, behind: 'helms', gap: 1.45 }); for (let i = 0; i < 6; i++) k.man('bearer', i, { x: -7 + (i % 3) * 6.4, z: -13 - i * 3, yaw: S, job: 'hold', seed: seedOf(i, 2) }); k.strew('tuft', 22, [0, 3], 5, 7); k.birds(-6, 20, -60, 4, 10, 5);
    } },

  { id: 'skirmish', where: () => 'Among Hannibal’s slingers, between the armies', at: () => [3, 3], from: 14, cast: 1.7, cloud: 1, light: () => ({ sky: 'morning', to: 'noon', by: 0.6, sun: [0.65, 0.62, 0.5] }),
    eye: [[14, 1.9, 1.8, 5.8, -0.5, 1.3, -8], [18.5, 1.0, 1.75, 4.9, -0.7, 1.3, -9]],
    names: () => ({}),
    draw(k) {
      [[-2.4, -0.4, 0.2], [0.35, -1.5, -0.1], [2.9, -1.0, -0.35], [-4.6, -2.6, 0.3], [5.0, -3.4, -0.4], [-1.2, -4.4, 0.1], [2.0, -4.0, -0.2], [-3.1, 1.3, 0.35]].forEach(([x, z, yaw], i) => k.man('slinger', i, { x, z, yaw: yaw + 0.5, job: 'sling', seed: seedOf(i, 4) })); k.man('slinger', 1, { x: -0.9, z: 1.7, yaw: 1.2, job: 'kneel', seed: 0.31 });
      for (let i = 0; i < 11; i++) { const s = seedOf(i, 8), x = -10 + i * 2 + s, z = -14.5 - 6 * share(i + 4); k.man('velite', i, { x, z, yaw: S + (s - 0.5) * 0.5, job: 'hurl', seed: s, ...(i === 4 ? { falls: 16.4 } : i === 8 ? { falls: 15.2 } : {}) }); }
      k.volley('dart', [0, 1.9, -16], [0, 0.2, 1], 9, { high: 2.2, spread: 9, rate: 0.75, seed: 3 }); k.volley('shot', [0, 2.1, -1], [0, 1.0, -17], 8, { high: 0.8, spread: 7, rate: 1.4, seed: 5 }); k.strew('dart', 8, [0, -5], 7, 4, { y: 0.35, lean: 0.3 });
      k.ranks('romans', [0, -46], S, 7, 9, DYE.rome, { front: 1, behind: 'helms', gap: 2.4 }); k.strew('tuft', 30, [0, -1], 7, 11); k.tread(0, -15, 10, 0.6); k.dust(-4, 0, -16, { n: 5, wide: 6 });
    } },

  // Polybius 3.116: the Numidians on the other wing neither did nor took much harm, but kept the allied horse busy.
  { id: 'numidians', where: () => 'On the other wing, among the Numidian riders', at: () => [41, 4], from: 18.5, cast: 2.6, cloud: 0.8, light: () => ({ sky: 'noon', sun: [0.6, 0.66, 0.5] }), wind: [0.4, 0.1],
    eye: [[18.5, 1.8, 2.0, 7.8, -0.4, 1.5, -8], [23, 0.3, 2.0, 7.2, 0.3, 1.45, -8]],
    names: () => ({}),
    draw(k) {
      const R = 7.4, turn = 5.6, many = 13; for (let i = 0; i < many; i++) { const s = seedOf(i, 1), r = R + (i % 3) * 1.25, path = []; for (let q = 0; q <= 24; q++) { const T = 18.2 + q * 0.22, a = -(T / turn + i / many) * PI * 2; path.push([T, cos(a) * r * 1.2, -8.6 + sin(a) * r]); } k.man('numidian', i, { path, rides: true, job: 'dart', seed: s }); const a = -(k.t / turn + i / many - 0.05) * PI * 2; k.dust(cos(a) * r * 1.2, 0, -8.6 + sin(a) * r, { n: 3, from: 0.3, to: 1.1, rise: 0.9, drift: 1, rate: 0.5, wide: 0.5, seed: i }); }
      for (let i = 0; i < 9; i++) k.man('romanHorse', i, { x: -11 + i * 2.7, z: -25 - 2 * seedOf(i), yaw: S + 0.4 * (seedOf(i, 5) - 0.5), rides: true, job: i % 3 ? 'joust' : 'ride', arm: TOOL.lance, seed: seedOf(i, 6), ...(i === 5 ? { falls: 20.6 } : {}) }); k.ranks('horse', [0, -33], S, 5, 4, DYE.linen, { across: 7.4, gap: 3.4 });
      k.volley('dart', [0, 2.4, -16], [0, 1.2, -25], 7, { high: 0.8, spread: 13, rate: 1.1, seed: 9, long: 1.5 }); k.tread(0, -8.6, 14, 0.9); k.put('pine', 17, 0, -52, { room: 8 }); k.put('olive', -21, 0, -60, { room: 5 }); k.strew('tuft', 24, [0, 2.5], 6, 13); k.strew('dart', 7, [0, 0], 7, 6, { y: 0.35, lean: 0.3, clear: [1.8, 7.8, 3.2] });
    } },

  // Polybius 3.115: no wheeling and charging again; once they met they dismounted and fought on foot, man to man.
  { id: 'river', where: () => 'By the river, where the horsemen meet', at: () => [-46, -7], from: 23, cast: 3.4, cloud: 0.9, green: 1, light: () => ({ sky: 'noon', sun: [0.55, 0.68, 0.45] }), wind: [-0.1, 0.15],
    eye: [[23, 0.2, 2.25, 10.0, 0.4, 1.35, -5], [25.8, 0.0, 2.05, 8.4, 0.1, 1.3, -5], [31, 0.2, 1.9, 7.2, -0.3, 1.25, -5]],
    names: () => ({ heavyHorse: [3.2, 3.9, -6], romanHorse: [-1.9, 4.0, -9] }),
    draw(k) {
      const { t } = k; k.water(-4.3, -0.11, 17); for (let i = 0; i < 17; i++) k.put('reeds', -4.7 + 0.11 * (i * 3.1 - 3) - 0.5 * share(i), 0, 3 - i * 3.1, { turn: i, size: 0.8 + 0.3 * share(i + 5), room: 2 }); for (let i = 0; i < 7; i++) k.put('poplar', -25 + 0.11 * (24 + i * 11) - 3 * share(i), 0, -24 - i * 11, { size: 0.9 + 0.3 * share(i + 2), room: 7 });
      // Hasdrubal's riders come past the reader and into the Romans, who have the river on one side and their own infantry on the other.
      [[1.9, -1.3, 0], [4.4, -0.7, 0.25], [6.8, -1.8, 0.1], [3.1, 1.4, 0.55], [5.9, 2.3, 0.7], [8.6, 0.6, 0.5], [9.6, -3.4, 0.3], [2.4, 5.4, 1.0]].forEach(([x, z, late], i) => { const s = seedOf(i, 3); k.man('heavyHorse', i, { path: [[23, x + 1.4, 13.5 + late * 9], [25.2 + late, x, z]], then: i % 2 ? 'joust' : 'slash', job: 'dash', arm: i % 2 ? TOOL.lance : TOOL.spatha, rides: true, yaw: (s - 0.5) * 0.5, seed: s }); k.dust(x + 0.6, 0, mix(13.5 + late * 9, z, clamp((t - 23) / (2.2 + late))) + 1.5, { grow: 1 - ramp(t, 24.8 + late, 26.2 + late), n: 3, from: 0.3, to: 1.2, rise: 1, drift: 1, rate: 0.6, seed: i }); });
      [[-0.6, -4.2], [1.7, -4.9], [4.2, -4.4], [-2.0, -6.8], [0.3, -7.8], [2.8, -8.0], [5.5, -7.2], [7.6, -6.2]].forEach(([x, z], i) => { const s = seedOf(i, 7); k.man('romanHorse', i, { path: [[23, x, z - 1.6], [23.8, x, z - 1.6], [25.6, x, z]], then: i === 0 ? 'dragged' : i % 3 ? 'joust' : 'slash', job: 'ride', arm: i % 3 ? TOOL.lance : TOOL.gladius, rides: true, yaw: S + (s - 0.5) * 0.6, seed: s, ...(i === 5 ? { falls: 27.6 } : i === 3 ? { falls: 29.4 } : {}) }); });
      k.ranks('horse', [8.6, -14], S, 3, 5, DYE.linen, { across: 7.2, gap: 3.0 });
      // On foot: two drag a rider down, two more fight with swords, and a loose horse goes off along the bank.
      const foot = (kind, i, from, to, at, then, arm, yaw) => t > at && k.man(kind, i, { path: [[at, ...from], [at + hypot(to[0] - from[0], to[1] - from[1]) / 4.6, ...to]], job: 'run', then, arm, yaw, seed: seedOf(i, 9) });
      foot('heavyHorse', 0, [2.9, 13], [-0.3, -2.4], 25.4, 'grab', undefined, -0.1); foot('heavyHorse', 2, [4.0, 14], [-1.75, -3.6], 25.9, 'cut', TOOL.spatha, 0.9); foot('heavyHorse', 3, [3.4, 15], [0.75, 0.6], 26.5, 'cut', TOOL.spatha, -0.6); foot('romanHorse', 1, [-3.6, -13], [-0.25, -0.75], 26.2, 'stab', TOOL.gladius, 2.3);
      if (t > 27.4) k.man('romanHorse', 2, { path: [[27.4, -1.6, -16], [30.8, -3.2, 13]], led: true, rides: true, job: 'ride', seed: 0.3 }); k.tread(1.5, -4, 10, ramp(t, 24, 28)); k.strew('tuft', 20, [-1, 2], 5, 17); [[-0.7, -3.7, -1.5, -2.7, 0], [2.0, -4.4, 2.9, -3.3, 0], [1.7, -1.4, 0.9, -0.5, 2], [4.3, -4.0, 5.1, -2.9, 0], [6.6, -1.5, 5.6, -0.2, 3]].forEach(([x, z, X, Z, i], n) => lost(k, 'parma', LOST[i], [x, 1.35, z], [X, 0, Z], 26.0 + n * 0.7)); for (let i = 0; i < 4; i++) k.dust(-1 + i * 2.6, 0, -5 - i, { grow: ramp(t, 25.4, 27), n: 5, from: 0.4, to: 1.7, rise: 1.6, drift: 2, rate: 0.16, wide: 1.4, seed: i + 20, thick: 0.8 });
    } },

  { id: 'clash', where: () => 'Among the Gauls, as the legions come on', at: () => [0, 8], from: 31, cast: 4.3, cloud: 0.8, light: () => ({ sky: 'noon', to: 'dusty', by: 0.3, sun: NOON }), wind: [0.3, 0.05],
    eye: [[31, 0.7, 2.0, 5.8, 0.0, 1.45, -10], [34.8, 0.6, 1.95, 5.6, 0.0, 1.3, -6], [37, 0.5, 1.95, 7.0, 0.0, 1.25, -3]],
    names: () => ({}),
    draw(k) {
      const { t } = k, met = 35.3, step = (x) => [[31, x, -20], [32.0, x, -14], [33.2, x, -14], [met, x, -1.15], [37.1, x, -0.25]], back = 0.9 * ramp(t, met, 37.4);
      for (let i = 0; i < 10; i++) { const x = -5.2 + i * 1.12, s = seedOf(i, 1), at = 32.35 + 0.5 * s; k.man('legion', i, { path: step(x), job: 'volley', at, then: i % 3 ? 'stab' : 'shove', yaw: S, seed: s }); thrown(k, [x, 1.95, -13.8], [x * 0.8 + 1.6 * (seedOf(i, 6) - 0.5), 0.05, 1.6 - 5 * seedOf(i, 7)], at + 0.2); }
      const z = t < 32 ? mix(-20, -14, clamp(t - 31)) : t < 33.2 ? -14 : mix(-14, -1.15, clamp((t - 33.2) / (met - 33.2))) + 0.9 * clamp((t - met) / 1.4); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) k.man('legion', i + j, { path: step(-4.7 + i * 1.12 + j * 0.3).map(([a, b, c]) => [a, b, c - 1.4 - j * 1.3]), job: 'march', then: 'cover', yaw: S, seed: seedOf(i, j + 3) }); k.ranks('romans', [0, z - 5.4], S, 5, 12, DYE.rome, { front: 1, behind: 'helms', gap: 1.6, bob: t < met && (t < 32 || t > 33.2) ? 1 : 0 });
      // The Gauls shout and brandish their long swords, take the javelins on their shields, and begin to go back a step at a time.
      for (let i = 0; i < 9; i++) { const x = -4.7 + i * 1.12 + (i > 4 ? 0.35 : 0), s = seedOf(i, 5), falls = i === 2 ? 33.6 : i === 7 ? 36.3 : undefined; const own = i % 3 ? 'cheer' : 'cut', up = 32.35 + 0.35 * s; k.man('gaul', i, { path: [[met - 0.4, x, 0.35], [met, x, 0.35], [37.4, x, 1.25]], back: true, job: own, next: [[up, 'roof'], [up + 1.5, own], [met - 0.4, i % 2 ? 'give' : 'cut']], arm: TOOL.spatha, yaw: (s - 0.5) * 0.3, seed: s, falls }); }
      [[-3.3, 2.5], [-1.9, 3.2], [3.0, 2.3], [4.4, 3.2]].forEach(([x, d], i) => k.man(i % 2 ? 'spaniard' : 'gaul', i, { x, z: d + back, yaw: (seedOf(i) - 0.5) * 0.3, job: 'cheer', next: [[34.3 + 0.12 * i, 'cover']], arm: i % 2 ? TOOL.falcata : TOOL.spatha, seed: seedOf(i, 11) })); k.man('horn', 1, { x: -4.9, z: 2.0, yaw: -0.2, job: 'blow', seed: 0.45 });
      k.tread(0, -2, 9, ramp(t, 33, 37)); k.strew('tuft', 26, [0, -3], 7, 19); for (let i = 0; i < 5; i++) k.dust(-5 + i * 2.6, 0, z - 1, { grow: ramp(t, 33.3, 34.6), n: 4, from: 0.3, to: 1.5, rise: 1.3, drift: 1.5, rate: 0.2, seed: i + 30 });
    } },

  { id: 'push', where: () => 'Where the two lines meet, looking along them', at: () => [-14, 5], from: 37, cast: 5.1, cloud: 0.7, light: () => ({ sky: 'dusty', sun: NOON, dust: 0.45 }), wind: [0.2, 0.1],
    eye: [[37, -5.8, 2.0, 0.2, 4, 1.25, 0.3], [42, -5.5, 1.95, 1.7, 4, 1.25, 2.2]],
    names: () => ({}),
    draw(k) {
      const z = 0.36 * (k.t - 37), along = (x, d) => [[37, x, d], [42.2, x, d + 0.36 * 5.2]];
      for (let i = 0; i < 13; i++) { const x = -2.4 + i * 1.02, a = seedOf(i, 1), b = seedOf(i, 2); k.man('legion', i, { path: along(x, -0.62), job: i % 3 === 1 ? 'stab' : 'shove', yaw: S + (a - 0.5) * 0.2, seed: a }); k.man(i % 4 > 1 ? 'spaniard' : 'gaul', i, { path: along(x + 0.3, 0.72), back: true, job: i % 3 ? 'give' : 'cut', arm: i % 4 > 1 ? TOOL.falcata : TOOL.spatha, yaw: (b - 0.5) * 0.2, seed: b, ...(i === 3 ? { falls: 39.6 } : i === 7 ? { falls: 38.4 } : {}) }); if (i < 9) { k.man('legion', i + 1, { path: along(x + 0.4, -1.75), job: 'shove', yaw: S, seed: seedOf(i, 3) }); k.man(i % 4 > 1 ? 'spaniard' : 'gaul', i + 2, { path: along(x + 0.7, 2.1), back: true, job: 'cover', arm: TOOL.spear, yaw: 0, seed: seedOf(i, 4) }); } }
      k.ranks('romans', [14, z - 3.2], S, 5, 9, DYE.rome, { front: 1, behind: 'helms', gap: 1.25, bob: 1 }); k.ranks('gauls', [16, z + 3.6], N, 4, 4, DYE.gaul, { front: 2, behind: 'manes', gap: 1.5 }); k.ranks('romans', [24, z - 0.7], S, 2, 1, DYE.rome); k.ranks('spaniards', [24, z + 0.8], N, 2, 1, DYE.gaul);
      for (let i = 0; i < 4; i++) k.man('bearer', i, { x: 1 + i * 4.4, z: z - 4.4, yaw: S, job: 'hold', seed: seedOf(i, 5) }); k.tread(3, z, 9, 1); k.strew('tuft', 14, [-4, 1], 3, 23); for (let i = 0; i < 6; i++) k.dust(i * 2.8, 0, z, { n: 4, from: 0.3, to: 1.5, rise: 1.6, drift: 1, rate: 0.16, seed: i + 40, wide: 1.2 });
    } },

  // Polybius 3.115 to 116: the crescent flattened, then bent back, and Hannibal and Mago were in the middle of it.
  { id: 'bow', where: () => 'Behind Hannibal, as his middle bends back', at: () => [0, 17], from: 42, cast: 6.2, cloud: 0.7, light: () => ({ sky: 'dusty', sun: NOON, dust: 0.35 }), wind: [0.25, 0.1],
    eye: [[42, 0.5, 3.15, 9.0, 0, 1.5, -10], [48, 0.2, 3.35, 8.4, 0, 1.2, -10]],
    names: () => ({ legions: [0.6, 4.6, -30], centre: [-5.2, 3.0, -12.5] }),
    draw(k) {
      const { t } = k, mid = mix(-9.4, -6.6, clamp((t - 42) / 6)), bend = 0.040, at = (x) => mid - bend * x * x, slow = (mid0, x, off) => [[42, x, -9.4 - bend * x * x + off], [48, x, -6.6 - bend * x * x + off]];
      k.man('hannibal', 0, { x: -2.0, z: 1.1, yaw: 0.35, rides: true, job: 'urge', seed: 0.42 }); k.man('punic', 1, { x: 1.9, z: 0.5, yaw: -0.25, rides: true, job: 'show', seed: 0.66 }); k.man('flag', 1, { x: 3.9, z: -1.6, yaw: -0.1, job: 'hold', arm: TOOL.crescent, seed: 0.31 });
      for (let i = -7; i <= 7; i++) { const x = i * 1.18, s = seedOf(i + 9, 1), q = seedOf(i + 9, 2), out = 2 * bend * x; k.man(i % 5 > 1 || i % 5 === -1 ? 'spaniard' : 'gaul', i + 20, { path: slow(0, x, 0), back: true, job: i % 3 ? 'give' : 'cut', arm: i % 2 ? TOOL.falcata : TOOL.spatha, yaw: -out * 0.8, seed: s }); k.man(i % 4 ? 'gaul' : 'spaniard', i + 30, { path: slow(0, x + 0.5, 1.5), back: true, job: 'cover', arm: TOOL.spear, yaw: -out * 0.8, seed: q }); k.man('legion', i + 20, { path: slow(0, x + 0.3, -1.35), job: i % 2 ? 'shove' : 'stab', yaw: S - out * 0.8, seed: seedOf(i + 9, 3) }); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (9.6 + i * 1.1); k.man('gaul', i + 3, { x, z: at(x) + 0.4, yaw: -s * 0.8, job: 'cover', arm: TOOL.spear, seed: seedOf(i, s + 4) }); }
      k.ranks('romans', [0, mid - 3.4], S, 2, 1, DYE.rome, { bob: 1 }); k.ranks('helms', [0, mid - 4.8], S, 3, 20, DYE.rome, { gap: 1.5, bob: 1, across: 6.3 }); for (let i = 0; i < 5; i++) k.man('bearer', i, { x: -6 + i * 3, z: mid - 7 - (i % 2) * 5, yaw: S, job: 'hold', seed: seedOf(i, 7) });
      // The Africans have not moved. They stand in column at either end, facing north, with the Romans between them.
      for (const s of [-1, 1]) { k.ranks('africans', [s * 15.6, -21], N, 1, 9, DYE.teal, { gap: 2.0, front: 3, behind: 'teals' }); k.man('flag', 0, { x: s * 13.4, z: -19.5, yaw: 0, job: 'hold', arm: TOOL.crescent, seed: 0.4 + s * 0.2 }); }
      k.tread(0, mid - 6, 12, 1); k.strew('tuft', 34, [0, 2], 8, 27); for (let i = 0; i < 6; i++) k.dust(-7 + i * 2.8, 0, at(-7 + i * 2.8) - 2, { n: 5, from: 0.5, to: 2.0, rise: 2.0, drift: 2, rate: 0.12, seed: i + 50, thick: 0.8 });
    } },

  // Polybius 3.115: the Africans on the right turned left, those on the left turned right, and fell on the Romans from the side.
  { id: 'africans', where: () => 'Beside the Africans, as they turn inwards', at: () => [-28, 10], from: 48, cast: 7.4, cloud: 0.7, light: () => ({ sky: 'dusty', sun: [-0.30, 0.78, 0.62], dust: 0.35 }), wind: [0.2, 0.15],
    eye: [[48, 0.7, 1.95, 9.2, 0.2, 1.3, -6], [51.6, 1.3, 1.95, 8.8, 1.2, 1.25, -6], [56, 3.0, 2.05, 8.6, 3.2, 1.25, -4]],
    names: (t) => ({ africaWest: [mix(-2.4, 0.6, ramp(t, 50, 54)), 3.5, -4], legions: [6.0, 3.6, -8] }),
    draw(k) {
      const { t } = k, met = 53.2;
      for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const s = seedOf(i + 4, j), late = 0.35 * s + 0.05 * j, yaw = E * ramp(t, 50.0 + late, 50.7 + late), x = -5.0 + i * 1.15, z = 3.0 - j * 1.6 + (s - 0.5) * 0.2, hit = i === 3; k.man('african', i + j, { path: [[48, x, z], [51.0 + late, x, z], [met + 0.3 * (s - 0.5), 2.95 - (3 - i) * 1.3, z]], job: 'stand', then: hit ? (j % 2 ? 'stab' : 'shove') : 'cover', arm: t < 51 + late ? TOOL.pilum : TOOL.gladius, yaw: yaw + (s - 0.5) * 0.16, seed: s }); }
      k.man('punic', 1, { x: -2.2, z: 5.0, yaw: 0.9, job: 'orders', next: [[50.6, 'point']], arm: TOOL.gladius, seed: 0.37 }); k.man('flag', 0, { x: -3.9, z: 5.0, yaw: 0.5, job: 'hold', arm: TOOL.crescent, seed: 0.62 });
      // The Romans are still pressing south. Those at the edge turn to face the new enemy, and are pushed in on the rest.
      for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const s = seedOf(i + 11, j), x = 4.35 + i * 0.92, z = -10.6 + j * 1.45, late = met - 0.7 + 0.5 * s, turned = i === 0 ? ramp(t, late, late + 0.5) : i === 1 ? 0.6 * ramp(t, late + 0.6, late + 1.4) : 0, push = 0.5 * ramp(t, met, 56) * (1 - i * 0.2), sees = i === 0 ? [[late + 0.25, j % 2 ? 'cover' : 'stab']] : i === 1 ? [[late + 1.15, j % 2 ? 'cover' : 'stab']] : []; k.man('legion', i * 2 + j, { path: [[48, x, z], [met, x, z + 1.7], [57, x + 0.5, z + 1.9]], job: 'shove', next: sees, yaw: S + E * turned + (s - 0.5) * 0.2, seed: s, grime: 0.2 + push * 0.2, ...(i === 0 && j === 3 ? { falls: 54.3 } : i === 0 && j === 6 ? { falls: 55.1 } : {}) }); }
      k.ranks('romans', [11.3, -4], S, 1, 10, DYE.rome, { gap: 1.5, front: 9, bob: 1, across: 6.2 }); k.ranks('helms', [11, -13], S, 2, 12, DYE.rome, { gap: 1.6, bob: 1 }); k.ranks('africans', [-3.6, -9.5], E * ramp(t, 50.4, 51.4), 1, 1, DYE.teal, { across: 5 }); k.ranks('teals', [-3.4, -13], N, 1, 8, DYE.teal, { gap: 1.7 });
      k.tread(4, -3, 8, ramp(t, 51, 55)); k.strew('tuft', 26, [0, 4], 5, 29); for (let i = 0; i < 4; i++) k.dust(3.4, 0, -0.5 - i * 3, { n: 4, from: 0.3, to: 1.4, rise: 1.4, drift: 1, rate: 0.18, seed: i + 60, grow: ramp(t, 51.3, 53.6) });
    } },

  // What lies under the close-up (battle.js, MOMENT), and is seen if the browser cannot draw that.
  { id: 'ride', where: () => 'Above the field, as the ring closes', at: () => [0, 0], from: 56, cast: 8.1, cloud: 0.7, light: () => ({ sky: 'dusty', sun: [-0.4, 0.74, 0.55], dust: 0.3 }), wind: [-0.3, 0],
    eye: [[56, 1.0, 2.1, -9.5, -0.4, 1.4, 6], [72, 0.2, 2.1, -9.0, 0.4, 1.4, 6]],
    names: () => ({}),
    draw(k) {
      for (let i = 0; i < 20; i++) { const s = seedOf(i, 2), x = 12 - i * 6.6, z = (i % 3) * 1.8 - 1; k.man('heavyHorse', i, { path: [[56, x, z], [72.2, x + 134, z]], rides: true, job: 'dash', seed: s }); const X = x + 8.27 * (k.t - 56); if (Math.abs(X) < 14) k.dust(X - 1.5, 0, z, { n: 3, from: 0.3, to: 1.2, rise: 1, drift: 1, rate: 0.5, seed: i }); }
      k.ranks('romans', [0, 22], S, 6, 1, DYE.rome); k.ranks('helms', [0, 23.6], S, 6, 9, DYE.rome, { gap: 1.7, bob: 1 }); k.tread(0, 0, 12, 0.9); k.strew('tuft', 20, [0, -4], 6, 31);
    } },

  { id: 'rear', where: () => 'Among the last ranks, as the horsemen come', at: () => [0, -9], from: 72, cast: 9.3, cloud: 0.7, light: () => ({ sky: 'dusty', sun: [-0.62, 0.62, 0.48], dust: 0.35 }), wind: [0.1, 0.3],
    eye: [[72, 0.8, 1.95, 6.6, 0.1, 1.45, -8], [77, 0.4, 1.9, 6.0, -0.1, 1.35, -6]],
    names: () => ({ heavyHorse: [1.2, 5.0, -18] }),
    draw(k) {
      const { t } = k, met = 75.4;
      for (let i = 0; i < 10; i++) { const s = seedOf(i, 1), late = 72.5 + 1.3 * s, x = -4.9 + i * 1.05 + (i > 4 ? 0.3 : 0); k.man('legion', i, { x, z: 0.3 - 0.4 * s, yaw: S - S * ramp(t, late, late + 0.6) * (i % 2 ? 1 : -1) + (s - 0.5) * 0.3, job: 'idle', next: [[late + 0.4, i % 7 === 1 ? 'thrust' : 'cover']], arm: t < late + 0.4 ? undefined : i % 7 === 1 ? TOOL.pilum : TOOL.gladius, seed: s, ...(i === 3 ? { falls: 76.6 } : {}) }); }
      [[-3.8, 2.2], [-2.5, 3.0], [2.7, 2.4], [3.9, 3.1]].forEach(([x, z], i) => { const s = seedOf(i, 3), late = 73.4 + s; k.man('legion', i + 2, { x, z, yaw: S - 2.7 * ramp(t, late, late + 0.7), job: i === 1 ? 'pinned' : 'cover', arm: TOOL.gladius, seed: s }); });
      for (let i = 0; i < 12; i++) { const s = seedOf(i, 5), x = -8.4 + (i % 6) * 3.2 + s, z = -2.0 - Math.floor(i / 6) * 4.0 - 1.3 * s; k.man('heavyHorse', i, { path: [[72, x * 1.4, z - 31], [met + 0.5 * s, x, z]], rides: true, job: i % 2 ? 'dash' : 'joust', then: i % 2 ? 'joust' : 'slash', arm: i % 2 ? TOOL.lance : TOOL.spatha, yaw: S + (s - 0.5) * 0.3, seed: s }); const d = mix(z - 31, z, clamp((t - 72) / (met - 72))); if (i < 8) k.dust(x, 0, d - 2, { n: 4, from: 0.4, to: 1.9, rise: 1.7, drift: 2, rate: 0.35, seed: i + 70 }); }
      k.ranks('horse', [0, mix(-54, -14, clamp((t - 72) / 5))], S, 4, 3, DYE.teal, { across: 8, gap: 4 }); k.tread(0, -4, 9, 1); k.strew('tuft', 18, [0, 2], 5, 37); litter(k, [0, -3], 5, 5, 4, [0.6, 6, 6.2]);
    } },

  // Polybius 3.116: as the outer ranks fell, the rest were pressed together until they all died where they stood.
  { id: 'inside', where: () => 'Inside the legions, where nobody can move', at: () => [0, 1], from: 77, cast: 10.4, cloud: 0.6, light: () => ({ sky: 'dusty', to: 'evening', by: 0.25, sun: [-0.72, 0.55, 0.42], dust: 0.5 }), wind: [0.1, 0.1],
    eye: [[77, 0.35, 2.02, 4.5, 0.0, 1.5, -2], [82, 0.0, 2.12, 4.0, 0.0, 1.45, -2]],
    names: () => ({ legions: [-0.6, 3.4, -9] }),
    draw(k) {
      const { t, clock } = k; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const s = seedOf(i + 2, j + 5), x = (i - 4) * (0.70 + 0.02 * j) + 0.34 * (j % 2) + (s - 0.5) * 0.16, z = 0.9 - j * 0.78 + (seedOf(j, i) - 0.5) * 0.2, sway = 0.07 * sin(clock * 0.9 + z * 0.5) + 0.04 * sin(clock * 1.7 + x), late = j > 2 && (i * 5 + j * 3) % 13 === 0; k.man((i + j) % 11 === 3 ? 'bearer' : 'legion', i * 2 + j, { x: x + sway, z: z + sway * 0.6, yaw: S + (seedOf(i, j + 7) - 0.5) * 1.9 + (j > 4 ? 0.8 : 0), job: (i + j) % 11 === 3 ? 'hold' : (i * 3 + j * 5) % 4 === 0 && j > 0 ? 'roof' : 'pinned', bare: (i + j * 2) % 3 === 0 || j === 0, seed: s, grime: 0.42, ...(late ? { falls: 79 + 2 * s } : {}) }); }
      k.ranks('helms', [0, -5.2], S, 4, 13, DYE.rome, { gap: 0.95, across: 5.4, bob: 0.6 }); k.volley('dart', [-9, 7, -22], [0, 1.6, -5], 8, { high: 1.6, spread: 7, rate: 0.7, seed: 4 }); k.volley('shot', [9, 5, -20], [0, 1.6, -3], 5, { high: 1.2, spread: 6, rate: 1.0, seed: 8 }); k.tread(0, 0, 9, 1);
      for (let i = 0; i < 5; i++) k.dust(-7 + i * 3.4, 0.6, -10, { n: 4, from: 0.6, to: 2.4, rise: 2.4, drift: 1, rate: 0.10, seed: i + 80 }); k.birds(0, 17, -24, 6, 9, 3);
    } },

  // Livy 22.49: Lentulus, a military tribune, offers the wounded consul his horse; the consul sends him away.
  { id: 'paullus', where: () => 'Beside the consul Paullus, near the end', at: () => [-9, 9], from: 82, cast: 11.2, cloud: 0.8, light: () => ({ sky: 'evening', sun: [-0.86, 0.42, 0.40], dust: 0.18 }), wind: [0.2, 0],
    eye: [[82, 1.5, 1.62, 5.6, -0.55, 1.0, -0.6], [88, 0.6, 1.58, 4.9, -0.75, 1.02, -0.6]],
    names: () => ({}),
    draw(k) {
      k.put('stone', 0, 0, -0.10, { size: 1.0 }); k.man('consul', 0, { x: 0, z: 0, yaw: S - 0.45, job: 'refuse', seed: 0.5, grime: 0.42 }); k.man('tribune', 0, { x: -1.65, z: 0.25, yaw: E + 0.35, job: 'offer', seed: 0.36, grime: 0.25 }); k.man('tribune', 0, { x: -2.6, z: -1.5, yaw: E + 0.55, led: true, rides: true, job: 'ride', seed: 0.44 });
      // Men run past; the pursuit is close behind them.
      for (let i = 0; i < 7; i++) { const s = seedOf(i, 1), z = -6 - 1.5 * (i % 3), x0 = 17 + i * 3.0; k.man('legion', i, { path: [[82, x0, z], [90, x0 - 42, z - 3]], job: 'run', bare: i % 2 === 0, arm: i % 2 ? TOOL.gladius : TOOL.none, seed: s, grime: 0.35, ...(i === 2 ? { falls: 85.6 } : {}) }); } for (let i = 0; i < 4; i++) k.man('numidian', i, { path: [[82, 46 + i * 5, -12 - i], [90, -24 + i * 5, -15 - i]], rides: true, job: 'dart', seed: seedOf(i, 2) });
      block(k, 'legion', [-6, -19], 9, 1, 1.3, 1, W, 'cover', 3); block(k, 'gaul', [-6.6, -20.6], 9, 1, 1.3, 1, S, 'cut', 4); k.ranks('romans', [6, -28], W, 1, 4, DYE.rome, { gap: 2 }); k.ranks('gauls', [-8, -30], E, 1, 4, DYE.gaul, { gap: 2 });
      [[2.6, -2.2, 0.2], [-4.6, -3.2, 0.6], [3.7, 0.6, 0.9], [-3.9, 1.4, 0.4]].forEach(([x, z, s], i) => k.man(i % 2 ? 'gaul' : 'legion', i, { x, z, yaw: s * 9, job: 'lie', seed: s })); k.tread(0, -3, 11, 0.8); litter(k, [0, -2.5], 6, 9, 7, [1, 4.5, 4.2]); k.strew('tuft', 24, [0, 1], 5, 41); k.put('olive', 6.5, 0, -11, { room: 5 }); for (let i = 0; i < 3; i++) k.dust(-8 + i * 8, 0, -20, { n: 5, from: 0.6, to: 2.4, rise: 2.2, drift: 2, seed: i + 90 }); k.birds(4, 16, -34, 5, 12, 6);
    } },

  { id: 'field', where: () => 'On the field that evening', at: () => [4, 4], from: 88, cast: 12.3, cloud: 1.1, hill: 1.1, light: () => ({ sky: 'evening', sun: EVE, disc: [-0.20, 0.155, -1] }), wind: [0.15, 0],
    eye: [[88, 1.5, 1.95, 6.8, 0.2, 0.95, -8], [100, 0.2, 2.0, 5.8, 0.1, 0.98, -8]],
    names: () => ({ legions: [-3.5, 2.3, -14], centre: [2.7, 4.3, -11.5] }),
    draw(k) {
      const ride = (x, z, d) => [[88, x + 9, z + 1.4], [98 + d, x, z]]; k.man('hannibal', 0, { path: ride(-0.4, -4.4, 0), rides: true, job: 'ride', seed: 0.42 }); k.man('punic', 1, { path: ride(2.3, -5.5, 0.3), rides: true, job: 'show', seed: 0.66 }); k.man('heavyHorse', 2, { path: ride(4.4, -4.6, 0.4), rides: true, job: 'ride', arm: TOOL.lance, seed: 0.21 });
      [[-2.7, 0.6, 0.62], [4.4, -2.9, 0.2], [-0.5, -0.9, 0.9], [-4.4, -1.8, 0.4], [4.3, -1.6, 0.75]].forEach(([x, z, s], i) => k.man(i === 3 ? 'gaul' : 'legion', i, { x, z, yaw: s * 11, job: 'lie', seed: s, grime: 0.3 }));
      for (let i = 0; i < 26; i++) { const a = share(i * 1.7 + 3) * PI * 2, r = 3.0 + 15 * sqrt(share(i * 2.9 + 1)), x = cos(a) * r, z = -8 + sin(a) * r * 0.85; if (z > 2.2 || (x - 1) ** 2 + (z + 4.8) ** 2 < 3) continue; k.man(i % 6 === 5 ? 'gaul' : i % 9 === 4 ? 'african' : i % 5 === 1 ? 'velite' : 'legion', i, { x, z, yaw: share(i * 3.3) * 6.28, job: 'lie', seed: share(i * 4.4), grime: 0.3 }); }
      for (let i = 0; i < 90; i++) { const x = (share(i * 1.3 + 8) - 0.5) * 90, z = -20 - 80 * share(i * 2.1 + 5); k.put('fallen', x, 0, z, { turn: i, tint: i % 7 === 6 ? DYE.gaul : DYE.rome, room: 1.6 }); } litter(k, [0, -9], 13, 30, 9, [1, 6, 4]); k.strew('scutum', 40, [0, -40], 34, 12, { tints: LOST });
      // Those who are left: some sit, one is helped to his feet, a few stand about in twos and threes.
      [['gaul', 3.0, -9.6, 2.4, 'idle'], ['gaul', 4.1, -10.1, -1.2, 'stand'], ['spaniard', 5.0, -9.4, -2.2, 'stand'], ['spaniard', -5.2, -7.6, 0.6, 'kneel'], ['african', -9, -16, 1.2, 'stand'], ['african', -7.8, -16.6, -1.4, 'idle'], ['gaul', -2.6, -20, 0.4, 'slump'], ['heavyHorse', 9, -19, -1, 'stand']].forEach(([kind, x, z, yaw, job], i) => k.man(kind, i, { x, z, yaw, job, arm: job === 'stand' ? TOOL.spear : undefined, seed: seedOf(i, 2), grime: 0.3 }));
      for (let i = 0; i < 6; i++) k.man('romanHorse', i, { path: [[88, -14 - i * 3, -118 - i * 2], [101, 40 - i * 3, -150 - i * 2]], rides: true, job: 'lookBack', seed: seedOf(i, 4) }); // Varro and the few who got away with him
      k.put('citadel', 74, 0, -300, { room: 90, fine: 1000 }); k.tread(0, -10, 20, 0.7); k.strew('tuft', 40, [0, -3], 9, 43); k.birds(-4, 13, -30, 8, 12, 4); k.birds(6, 3.5, -40, 4, 4, 9); k.put('pine', -17, 0, -46, { room: 8 });
    } },
];

export function stageAt(t) { let i = 0; while (i < STAGES.length - 1 && STAGES[i + 1].from <= t) i++; return { stage: STAGES[i], i }; }
/** Where the reader's eye is, which way it looks, and which picture it is in (`stage` and `leg` tell engine/glide.js to set them down there at once). */
export function eyeAt(t, out = {}) {
  const { stage, i } = stageAt(t), q = stage.eye; let n = 0; while (n < q.length - 2 && q[n + 1][0] <= t) n++; const a = q[n], b = q[n + 1], u = b[0] > a[0] ? ease(clamp((t - a[0]) / (b[0] - a[0]))) : 1, v = a.map((x, j) => x + (b[j] - x) * u);
  out.x = v[1]; out.y = v[2]; out.z = v[3]; const dx = v[4] - v[1], dy = v[5] - v[2], dz = v[6] - v[3]; out.look = atan2(dx, dz); out.tilt = -atan2(dy, hypot(dx, dz)); out.leg = out.stage = i * 10; return out;
}
/** What the eye may not go below. */
export const floorAt = () => 0;
