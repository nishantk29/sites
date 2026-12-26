// The battle in fourteen pictures. Each is a small world of its own, in metres: a ship's own frame with her bow towards -z, a
// shore, a road. `eye` is the reader's path through it: [second, eye x, y, z, the point looked at x, y, z]. Next lands one second
// before each step of the battle, so those frames were arranged first. `where` says in words where the reader stands, `at` where
// that is on the small chart (battle.js's own field), and `names` where the picture has room for a name. Only what the histories
// say is drawn: notes/red-cliffs.md has the list.
import { SAIL, SHIPS, SIDE } from './boats.js';
import { stroke } from './drill.js';
import { bankAt, marshAt } from './props.js';

const { sin, cos, abs, floor, PI, min, max, hypot, atan2 } = Math, clamp = (v) => min(1, max(0, v)), ease = (u) => u * u * (3 - 2 * u), ramp = (t, a, b) => ease(clamp((t - a) / (b - a)));
const mix = (a, b, u) => a + (b - a) * u, facing = (dx, dz) => atan2(dx, -dz), share = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
const T = SHIPS.tower, F = SHIPS.fighter;

const Y1 = T.upper[0].y, RED = [0.75, 0.16, 0.08], GLOOM = [0.13, 0.10, 0.09];
const seedOf = (i, j = 0) => share(i * 5.3 + j * 1.7 + 0.31);
/** Lies along the river's edge with the water on her left: a rank of moored ships, each one's bow behind the next one's stern. */
const rank = (k, list, x, z0, step, more) => list.map((n, i) => (n ? k.ship(n, x + 0.5 * sin(i * 2.3), z0 - i * step, 0.02 * sin(i * 3.1), { side: SIDE.cao, furl: true, lamps: 2, reach: 5, ...more(i, n) }) : null));

export const STAGES = [
  { id: 'downriver', where: () => 'On Cao Cao’s ship, going down the Yangzi', at: () => [-34, -3], from: 0, way: [0, -2.4], floor: Y1, deck: [-3.0, 3.0, -5.6, 11], wind: [0.25, -0.55], hill: 1,
    light: () => ({ sky: 'moon', moon: [-0.30, 0.235, -1], key: [-0.55, 0.62, -0.35] }),
    eye: [[0, 2.2, 6.15, 0.9, -1.9, 5.7, -9], [7, 1.7, 6.05, -0.4, -2.6, 5.5, -10]],
    names: () => ({ caoFleet: [-8.6, 9.4, -58] }),
    draw(k) {
      const me = k.ship('tower', 0, 0, 0, { side: SIDE.cao, own: true, mast: null, speed: 0.5 });
      k.man('caocao', 0, { x: -0.55, z: -3.7, yaw: -0.35, job: 'lord', seed: 0.42 }, Y1); k.man('officerC', 0, { x: 0.75, z: -3.2, yaw: -0.9, job: 'court', seed: 0.31 }, Y1); k.man('officerC', 1, { x: -2.0, z: -2.5, yaw: 0.7, job: 'court', seed: 0.77 }, Y1); k.man('guardC', 0, { x: 2.45, z: -4.4, yaw: -0.2, job: 'guard', seed: 0.62 }, Y1); k.man('guardC', 1, { x: -2.05, z: -4.9, yaw: 0.2, job: 'guard', seed: 0.88 }, Y1);
      me.lantern(-2.7, Y1 + 2.0, -5.3, 5.5); me.put('post', -2.7, Y1, -4.95, {}); me.lantern(2.75, Y1 + 2.0, -1.2, 5.5); me.put('post', 2.75, Y1, -0.85, {});
      const fleet = [['tower', -21, -34], ['covered', 5, -40], ['fighter', -9, -58], ['tower', 16, -84], ['covered', -30, -78], ['fighter', -44, -52], ['tower', -58, -120], ['covered', -14, -112], ['fighter', 34, -66], ['covered', 26, -132], ['fighter', -80, -92], ['tower', -26, -168], ['covered', 4, -190], ['fighter', -52, -200], ['covered', 52, -170]];
      fleet.forEach(([n, x, z], i) => { const f = k.ship(n, x, z, 0.04 * sin(i * 2), { side: SIDE.cao, sail: 0.75, dye: SAIL.cao, lamps: i < 8 ? 3 : 2, reach: 6, flags: i % 2 ? 1 : 2, speed: 0.6, wide: n === 'tower' ? 8 : 6.4, high: n === 'tower' ? 11 : 8.6 }); if (i > 4 || !f.w) return; const q = SHIPS[n];
        if (n === 'tower') for (let j = 0; j < 5; j++) f.man('guardC', j, { x: -2.3 + j * 1.15, z: -5, yaw: 0, job: 'guard', seed: share(i + j) }, Y1); else for (let j = 0; j < 6; j++) f.man('soldierC', j, { x: j % 2 ? 0.8 : -0.8, z: -q.long * 0.36 + j * 0.7, yaw: share(j + i) * 6, job: j % 3 ? 'stand' : 'guard', seed: share(i * 5 + j) }); });
    } },

  { id: 'upriver', where: () => 'On Zhou Yu’s ship, rowing upriver', at: () => [38, 3], from: 7, way: [0, -2.2], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [-0.2, 0.55], hill: 0.6,
    light: () => ({ sky: 'moon', moon: [-0.42, 0.30, -1], key: [-0.6, 0.7, 0.1] }),
    eye: [[7, 0.2, 3.5, 8.2, 0.1, 2.2, -6], [14, -0.3, 3.3, 6.6, 0.5, 2.3, -7]],
    names: () => ({ zhouFleet: [2, 11.6, -56], liuBei: [24, 6, -62] }),
    draw(k) {
      const Y = F.deck, me = k.ship('fighter', 0, 0, 0, { side: SIDE.south, own: true, oars: 7, speed: 1, mast: null }); k.rowers(me, 'rowerS', 7);
      k.man('zhouyu', 0, { x: 0.35, z: -6.6, yaw: 0.15, job: 'lord', seed: 0.5 }, Y + 0.1); k.man('officerS', 0, { x: -0.65, z: -5.9, yaw: 0.9, job: 'point', seed: 0.2 }, Y + 0.1); k.man('guardS', 0, { x: -1.0, z: -8.0, yaw: -0.3, job: 'guard', seed: 0.7 }, Y + 0.3);
      me.lantern(1.15, Y + 2.1, -5.4, 5.5); me.put('post', 1.15, Y, -5.0, {}); me.light(0, Y + 2.6, 4.2, 4.6, 0);
      k.put('cliff', 46, 0, -70, {}); k.put('bank', 26, 0, -62, { turn: -PI / 2 - 0.1 });
      for (let i = 0; i < 5; i++) { const x = 34 + 3 * share(i), z = -46 - i * 9; k.put('tent', x + 3, bankAt(0, 8), z, { turn: PI / 2, tint: [0.35, 0.48, 0.34], room: 4 }); k.put('brazier', x - 4, bankAt(0, 5), z + 3, {}); k.fire(x - 4, bankAt(0, 5) + 0.8, z + 3, 0.9, 3, 0.25, i < 2 ? 8 : 0); k.line('liubei', 3, [x - 5.4, z + 1], [x - 5, z + 5], -PI / 2, i % 2 ? 'stand' : 'guard', bankAt(0, 5), i + 2); }
      [['fighter', -9, -20], ['covered', 12, -30], ['fighter', -20, -42], ['tower', 2, -56], ['covered', -14, -74], ['fighter', 16, -72], ['fighter', -34, -84], ['covered', 6, -100]].forEach(([n, x, z], i) => { const f = k.ship(n, x, z, 0.03 * sin(i * 3), { side: SIDE.south, oars: n === 'tower' ? 0 : 7, lamps: 2, reach: 6, flags: 1, flag: RED, speed: 0.9, mast: null }); if (f.w && n === 'fighter' && i < 4) k.rowers(f, 'rowerS', 7, i); });
    } },

  { id: 'clash', where: () => 'On one of Zhou Yu’s ships, where the fleets meet', at: () => [6, 0], from: 14, way: [0, -0.6], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [0.3, -0.5], hill: 0.8,
    light: () => ({ sky: 'dark', moon: [-0.5, 0.42, -1], key: [-0.7, 0.6, 0.2] }),
    eye: [[14, -1.65, 3.75, 6.6, 2.7, 2.35, -5], [22, -1.5, 3.55, 5.2, 3.1, 2.3, -5]],
    names: () => ({ caoFleet: [8.4, 7.6, -13] }),
    draw(k) {
      const Y = F.deck, me = k.ship('fighter', 0, 0, 0, { side: SIDE.south, own: true, mast: null }), her = k.ship('fighter', 5.7, -5.4, PI + 0.10, { side: SIDE.cao, mast: 3.4, furl: true, lamps: 1, reach: 6, flags: 1, y: 0.05 * sin(k.clock * 0.8), roll: 0.03 * sin(k.clock * 0.7) });
      // Spears and crossbows at the rail; behind them, men who shout for more.
      const men = [['guardS', 'shield', 1.30, 2.9], ['soldierS', 'thrust', 1.25, 1.7], ['guardS', 'thrust', 1.32, 0.4], ['soldierS', 'shoot', 1.10, -0.9], ['guardS', 'fight', 1.35, -2.2], ['soldierS', 'thrust', 1.30, -3.5], ['guardS', 'shield', 1.32, -4.8], ['soldierS', 'shoot', 1.10, -6.0], ['guardS', 'thrust', 1.2, -7.2]];
      men.forEach(([kind, job, x, z], i) => k.man(kind, i, { x, z, yaw: PI / 2 + 0.3 * (seedOf(i) - 0.5), job, seed: seedOf(i, 1), ...(i === 5 ? { falls: 19.4 } : {}) }, Y));
      k.man('soldierS', 1, { x: -0.5, z: -1.6, yaw: 1.3, job: 'shoot', seed: 0.52 }, Y); k.man('soldierS', 3, { x: -0.7, z: -4.4, yaw: 1.5, job: 'shoot', seed: 0.19 }, Y); k.man('officerS', 0, { x: -1.0, z: -6.6, yaw: 1.2, job: 'orders', seed: 0.35 }, Y); k.man('soldierS', 0, { x: 0.1, z: -8.2, yaw: 0.8, job: 'bearer', seed: 0.61 }, Y + 0.2);
      for (let i = 0; i < 11; i++) { const z = -8 + i * 1.25, j = i * 3 + 1; her.man(i % 3 ? 'soldierC' : 'guardC', i, { x: 1.35, z, yaw: PI / 2 + 0.3 * (seedOf(j) - 0.5), job: ['thrust', 'shield', 'shoot', 'thrust', 'fight'][i % 5], seed: seedOf(j, 2), ...([2, 5, 8].includes(i) ? { falls: 15.2 + i * 0.75 } : {}) }); if (i % 2) her.man('soldierC', i + 1, { x: -0.3, z: z + 0.5, yaw: PI / 2, job: i % 4 === 1 ? 'shoot' : 'shy', seed: seedOf(j, 4), ...(i === 7 ? { falls: 18 } : {}) }); }
      // Hooks thrown across hold the two ships together.
      for (const [z, a] of [[-0.3, 0.2], [-5.4, -0.3]]) { const p = [2.2, 1.9, z], q = [3.5, 1.95, z + a], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; k.put('hawser', ...p, { size: hypot(...d), turn: atan2(-d[0], d[2]), lean: 0, tall: 0.5 }); }
      k.volley([12, 3.2, -26], [-1, 3.4, -4], 9, { high: 1.6, spread: 7, seed: 2 }); k.volley([-14, 3, -12], [14, 3, -24], 8, { high: 2.2, spread: 8, seed: 7 });
      [['covered', -7.5, -23, 0.35, 'south'], ['tower', 2.4, -32, PI + 0.3, 'cao'], ['fighter', 15, -36, 0.5, 'south'], ['covered', 21, -30, PI + 0.6, 'cao'], ['fighter', -17, -50, PI - 0.2, 'cao'], ['covered', 7, -64, PI, 'cao'], ['tower', 26, -74, PI - 0.2, 'cao'], ['fighter', -4, -70, 0.2, 'south']].forEach(([n, x, z, turn, who], i) => { const f = k.ship(n, x, z, turn, { side: SIDE[who], dye: SAIL[who], furl: who === 'cao', mast: who === 'cao' ? undefined : null, lamps: 2, reach: 7, flags: 1, flag: who === 'cao' ? SIDE.cao : RED, speed: 0.3 }); if (f.w && i < 4) for (let j = 0; j < 8; j++) f.man(who === 'cao' ? 'soldierC' : 'soldierS', j, { x: j % 2 ? 1.2 : -1.2, z: -6 + j * 1.5, yaw: j % 2 ? PI / 2 : -PI / 2, job: ['shoot', 'shield', 'thrust', 'orders'][j % 4], seed: seedOf(i, j) }, n === 'tower' ? Y1 : undefined); });
      for (let i = 0; i < 3; i++) { const s = (k.t - 15.6 - i * 2.1) / 1.5; k.splash(3.0 + 0.2 * i, -2.2 - i * 2.4, s, 2.6); }
      me.light(0.4, Y + 2.6, 4.5, 4.4, 0);
    } },

  { id: 'southbank', where: () => 'On the south bank, under the Red Cliffs', at: () => [14, 12], from: 22, way: [0.3, 0], floor: 0.5, deck: [-60, 60, 1.5, 60], wind: [0.3, -0.5], hill: 0.7,
    light: () => ({ sky: 'dark', moon: [-0.34, 0.27, -1], key: [-0.6, 0.6, -0.1] }),
    eye: [[22, 5.4, 3.5, 14.0, -1.2, 2.2, -20], [30, 4.4, 3.4, 12.4, -2.4, 2.2, -20]],
    names: () => ({ zhouFleet: [6.2, 4.9, -9], caoFleet: [-34, 22, -190] }),
    draw(k) {
      const g = (x, z) => bankAt(x, z); k.put('bank', 0, 0, 0, {}); k.put('cliff', 34, 0, -28, { turn: 0.12 });
      const a = k.ship('fighter', -7.5, -7.0, 0.16, { side: SIDE.south, mast: null, lamps: 2, reach: 6, flags: 2, flag: RED }), b = k.ship('covered', 7.2, -7.6, -0.10, { side: SIDE.south, mast: null, lamps: 2, reach: 6, flags: 1, flag: RED }); k.ship('fighter', -19, -8, 0.2, { side: SIDE.south, mast: null, lamps: 2, reach: 6, flags: 1, flag: RED }); k.ship('tower', 17.5, -14, 0.05, { side: SIDE.south, mast: null, lamps: 3, reach: 7, flags: 1, flag: RED }); k.ship('covered', -30, -9, 0.1, { side: SIDE.south, mast: null, lamps: 2 });
      a.put('plank', 0.3, 1.45, 12.6, { lean: 0.24, room: 3 }); b.put('plank', 0, 1.3, 11.8, { lean: 0.24, room: 3 });
      for (let j = 0; j < 6; j++) a.man('soldierS', j, { x: j % 2 ? 1.1 : -1.1, z: -4 + j * 2, yaw: PI + share(j) - 0.5, job: ['stand', 'slump', 'guard', 'sit', 'cheer', 'stand'][j], seed: seedOf(j, 9) });
      // Zhou Yu and Cheng Pu look after the lights that draw away; behind them the hurt are brought ashore.
      k.man('zhouyu', 0, { x: 0.9, z: 5.2, yaw: -0.12, job: 'lord', seed: 0.5 }, g(0.9, 5.2)); k.man('officerS', 0, { x: 2.1, z: 5.7, yaw: -0.5, job: 'point', seed: 0.23 }, g(2.1, 5.7)); k.man('guardS', 1, { x: 3.7, z: 4.4, yaw: 0.1, job: 'bearer', seed: 0.41 }, g(3.7, 4.4));
      k.man('soldierS', 0, { path: [[21, -6.6, 1.2], [31, -3.4, 9.4]], job: 'help', seed: 0.3 }, 0.55); k.man('soldierS', 2, { path: [[21, -6.05, 1.35], [31, -2.85, 9.55]], job: 'trudge', seed: 0.52 }, 0.55); k.man('soldierS', 1, { x: -1.5, z: 6.6, yaw: 2.2, job: 'slump', seed: 0.7 }, g(-1.5, 6.6)); k.man('soldierS', 3, { x: -2.2, z: 7.6, yaw: 1.2, job: 'kneel', seed: 0.31 }, g(-2.2, 7.6)); k.man('soldierS', 0, { x: 7.0, z: 2.6, yaw: -2.0, job: 'stand', seed: 0.83 }, g(7, 2.6)); k.man('guardS', 2, { x: 8.1, z: 3.0, yaw: -2.6, job: 'guard', seed: 0.93 }, g(8, 3));
      k.put('brazier', -3.6, g(-3.6, 5.6), 5.6, {}); k.fire(-3.6, g(-3.6, 5.6) + 0.8, 5.6, 1.0, 4, 0.24, 7); k.put('brazier', 6.2, g(6.2, 4.4), 4.4, {}); k.fire(6.2, g(6.2, 4.4) + 0.8, 4.4, 1.0, 4, 0.24, 7); k.sparks(-3.6, 1.8, 5.6, { n: 10, rise: 5, drift: 3, spread: 0.3, size: 0.035 });
      for (const [x, z, s] of [[-7.4, 3.2, 1.3], [-9.6, 5.2, 1.5], [10.6, 2.4, 1.3], [12.6, 4.4, 1.6], [2.9, 1.6, 0.9], [-1.0, 1.4, 0.8]]) for (let j = 0; j < 4; j++) k.put('sedge', x + share(j + x) * 1.6, g(x, z), z + share(j + z) * 1.2, { size: s, turn: j });
      // Cao Cao's fleet goes back to its own bank, a long string of lights.
      const off = (k.t - 22) * 1.1; for (let i = 0; i < 26; i++) k.ship(['covered', 'fighter', 'tower'][i % 3], 60 - i * 13 - off + 6 * share(i), -170 - 26 * share(i * 3.1) - (i % 2) * 34, -PI / 2 + 0.3 * (share(i) - 0.5), { side: SIDE.cao, dye: SAIL.cao, sail: 0.6, lamps: 3, reach: 0, foam: false, fine: 1 });
    } },

  { id: 'moored', where: () => 'On one of Cao Cao’s ships, moored at Wulin', at: () => [6, -9], from: 30, way: [-0.05, 0.4], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [0.2, -0.3], hill: 0.7, still: 0.6,
    light: () => ({ sky: 'dark', moon: [-0.55, 0.32, -1], key: [-0.7, 0.6, 0.1] }),
    eye: [[30, -1.3, 3.35, 8.6, 0.8, 2.0, -6], [38, -1.0, 3.15, 6.6, 0.9, 2.0, -7]],
    names: () => ({ caoFleet: [-3.6, 8.2, -38], caoArmy: [17, 7.4, -30] }),
    draw(k) {
      const Y = F.deck, me = k.ship('fighter', 0, 0, 0, { side: SIDE.cao, own: true, mast: -3.4, furl: true, dye: SAIL.cao }); me.lantern(-1.2, Y + 2.15, -1.6, 5.0); me.put('post', -1.2, Y, -1.2, {}); me.lantern(0.6, Y + 2.3, -8.6, 5); me.put('post', 0.6, Y, -8.2, {});
      // Men from the dry north, tired and sick on the water.
      [['sickC', 0, -1.62, 2.2, -PI / 2, 'sick'], ['soldierC', 3, 1.45, 1.9, -1.9, 'slump'], ['sickC', 1, 1.42, 3.6, -1.3, 'slump'], ['sickC', 0, 0.55, 0.3, 0.5, 'laid'], ['soldierC', 1, -0.35, -0.9, 2.5, 'kneel'], ['soldierC', 2, -1.7, -3.2, -PI / 2, 'rail'], ['sickC', 1, 1.65, -2.4, PI / 2, 'sick'], ['guardC', 1, 1.2, -5.2, -0.6, 'doze'], ['soldierC', 0, -1.45, -5.6, 1.4, 'slump'], ['sickC', 0, 0.2, -6.6, 1.2, 'laid'], ['guardC', 0, -0.9, -8.4, 0.2, 'guard']].forEach(([kind, w, x, z, yaw, job], i) => k.man(kind, w, { x, z, yaw, job, seed: [0.7, 0.62, 0.31, 0.2, 0.44, 0.8, 0.15, 0.55, 0.28, 0.66, 0.9][i] }, Y));
      me.put('jar', 0.1, Y, 1.5, { size: 0.8 }); me.put('coil', -1.3, Y, 4.0, {}); me.put('jar', -0.95, Y, -4.2, {});
      const crew = (f, n, i) => { if (f?.w && f.w < 60) for (let j = 0; j < n; j++) f.man(j % 3 ? 'soldierC' : 'sickC', j + i, { x: j % 2 ? 1.2 : -1.2, z: -5 + j * 2.1, yaw: share(j + i) * 6, job: ['stand', 'slump', 'sick', 'guard', 'sit', 'stand'][(j + i) % 6], seed: seedOf(i, j) }, f.name === 'tower' ? Y1 : undefined); };
      rank(k, ['fighter', 'covered', 'fighter', 'tower', 'covered', 'fighter', 'covered', 'fighter'], 0.4, -24, 25, (i, n) => ({ high: n === 'tower' ? 11 : 8.6 })).forEach((f, i) => crew(f, 5, i)); rank(k, ['covered', 'fighter', 'tower', 'fighter', 'covered', 'fighter', 'tower'], -6.8, -9, 26, (i, n) => ({ high: n === 'tower' ? 11 : 8.6, reach: 6 })).forEach((f, i) => crew(f, 6, i + 3)); rank(k, ['fighter', 'covered', 'fighter', 'covered', 'tower'], -14.5, -16, 27, () => ({ reach: 6 }));
      // The shore on the right, with the camp behind the ships.
      const X = 6.5; k.put('bank', X, 0, -40, { turn: -PI / 2 }); const g = (x, z) => bankAt(-(z + 40), x - X); for (let i = 0; i < 14; i++) { const x = X + 9 + (i % 3) * 9 + 2 * share(i), z = -8 - floor(i / 3) * 14 - 5 * share(i + 4); k.put('tent', x, g(x, z), z, { turn: PI / 2 + 0.4 * (share(i * 3) - 0.5), tint: SIDE.cao, room: 4, fine: 14 }); }
      for (let i = 0; i < 6; i++) { const x = X + 5.5 + share(i) * 2, z = -6 - i * 12; k.put('brazier', x, g(x, z), z, {}); k.fire(x, g(x, z) + 0.8, z, 0.9, 3, 0.22, 7); k.line('soldierC', 3, [x - 1.4, z + 1.2], [x + 1.6, z - 1], 1 + i, i % 2 ? 'sit' : 'stand', g(x, z), i + 3); } k.put('drum', X + 7.5, g(X + 7.5, -20), -20, { turn: -0.9 }); k.put('rack', X + 5, g(X + 5, -12), -12, { turn: PI / 2 });
      for (let i = 0; i < 5; i++) k.man('riderC', i, { x: X + 13 + i * 1.6, z: -34 - i * 0.7, yaw: -1.9, job: 'stand', led: true, seed: seedOf(i, 8) }, g(X + 13, -34)); [[4.4, 3.6], [4.6, 1.4], [4.9, -3], [4.5, -7]].forEach(([x, z], i) => { for (let j = 0; j < 3; j++) k.put('sedge', X + 0.6 + share(j + i) * 1.4, 0, z + share(j) * 1.6, { size: 1.3, turn: j }); });
    } },

  { id: 'loading', where: () => 'On Huang Gai’s ship, at the south bank', at: () => [-16, 10.8], from: 38, way: [0, 0.3], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [0.1, -0.5], hill: 0.6, still: 0.5,
    light: () => ({ sky: 'dark', moon: [0.5, 0.34, -1], key: [0.7, 0.6, 0.1] }),
    eye: [[38, 1.75, 3.55, 10.6, -0.9, 1.9, -4], [46, 1.7, 3.45, 9.8, -0.8, 1.9, -5]],
    names: () => ({ fireShips: [-1.0, 7.2, -30] }),
    draw(k) {
      const Y = F.deck, { t } = k, full = 0.42 + 0.58 * ramp(t, 37, 43.4), drawn = ramp(t, 42.8, 47.4), me = k.ship('fighter', 0, 0, 0, { side: SIDE.south, own: true, mast: -7.4, furl: true, dye: SAIL.red }); me.put('load', 0, Y, -1.6, { tall: full, room: 7, spare: 2 }); if (drawn > 0.01) me.put('cover', 0, Y, -1.6, { tint: [drawn, 0, 0], room: 7, spare: 2 });
      me.lantern(-1.5, Y + 2.35, 4.4, 5.4); me.put('post', -1.5, Y, 4.8, { tall: 1.03 }); me.lantern(-1.5, Y + 2.6, -6.4, 5); me.put('post', -1.5, Y, -6.0, { tall: 1.15 });
      k.man('huanggai', 0, { x: 0.45, z: 5.3, yaw: PI - 0.35, job: 'read', seed: 0.52 }, Y); k.man('officerS', 0, { x: -0.75, z: 5.5, yaw: 2.0, job: 'court', seed: 0.27 }, Y);
      // Reeds from hand to hand, up the gangplank and along the side.
      const X = -5.6; k.put('bank', X, 0, -10, { turn: PI / 2 }); const g = (x, z) => bankAt(z + 10, X - x); k.put('plank', -3.9, 1.62, 2.6, { turn: PI / 2, lean: 0.16, room: 3 });
      [[-1.75, 4.3, 1.8, 0], [-1.8, 2.9, 0.2, 0.16], [-1.85, 1.5, 0.1, 0.32], [-1.85, 0.1, 0.1, 0.48], [-1.85, -1.3, 0.1, 0.64]].forEach(([x, z, yaw, late], i) => k.man(['rowerS', 'soldierS', 'rowerS', 'soldierS', 'rowerS'][i], i, { x, z, yaw: yaw + 0.5, job: i === 4 ? 'lay' : 'pass', next: [[43.1 + 0.2 * i, i % 2 ? 'tug' : 'stand', PI / 2]], seed: seedOf(i, 3), late }, Y)); 
      // Six men go to and fro on the plank, up with a load and down without, and keep to their own side of it.
      const WAY = [[-12, 2.6], [-10.6, 2.32], [-4.3, 2.32], [-3.0, 2.6], [-4.3, 2.9], [-10.6, 2.9]], WHEN = [0, 1.6, 8.9, 10.5, 12.1, 19.4], ROUND = 21; for (let i = 0; i < 6; i++) { const c = k.clock + i * 3.5 + 4, lap = Math.floor(c / ROUND), path = [], next = []; for (let q = -1; q < 2; q++) WAY.forEach(([x, z], j) => { const at = t + (lap + q) * ROUND + WHEN[j] - c; path.push([at, x, z]); if (j % 3 === 0) next.push([at, j ? 'stand' : 'carry']); }); const j = path.findLastIndex(([at]) => at <= t), u = (t - path[j][0]) / (path[j + 1][0] - path[j][0]), x = mix(path[j][1], path[j + 1][1], u); k.man('soldierS', i, { path, next, job: 'carry', seed: seedOf(i, 5) }, x > -6.4 ? mix(1.2, 1.75, clamp((x + 6.4) / 3.4)) : mix(g(x, 2.6), 1.2, clamp((x + 9) / 2.6))); }
      k.man('soldierS', 1, { x: 1.8, z: -0.6, yaw: -PI / 2 - 0.2, job: 'pour', next: [[42.6, 'tug']], seed: 0.36 }, Y); k.man('rowerS', 1, { x: 1.85, z: -2.6, yaw: -PI / 2, job: 'pour', next: [[42.8, 'tug']], seed: 0.71 }, Y); k.man('rowerS', 2, { x: 1.8, z: 1.5, yaw: -PI / 2, job: 'kneel', next: [[43.2, 'tug']], seed: 0.14 }, Y); for (const [x, z] of [[1.5, 5.2], [1.85, 4.7], [1.2, 5.5]]) me.put('jar', x, Y, z, { size: 1.0, spare: 2 });
      // The bank: heaps of cut reeds, a cart, a fire; and the other nine ships being filled the same way.
      for (let i = 0; i < 6; i++) { const x = X - 3.6 - (i % 2) * 2.6, z = -3 - i * 3.4; k.put('sheaves', x, g(x, z), z, { turn: i, size: 1.1 }); } k.put('cart', X - 5, g(X - 5, 0.4), 0.4, { turn: 1.2 }); k.put('sheaves', X - 5, g(X - 5, 0.4) + 0.95, 0.4, { turn: 1.2, size: 0.85 });
      for (let i = 0; i < 3; i++) { const x = X - 3, z = -7 - i * 16; k.put('brazier', x, g(x, z), z, {}); k.fire(x, g(x, z) + 0.8, z, 1, 3, 0.24, 7); k.line('soldierS', 4, [x - 1.5, z + 2], [x + 1.8, z - 2.6], PI / 2, 'carry', g(x, z), i + 4); }
      for (let i = 0; i < 9; i++) { const f = k.ship('fighter', (i % 2 ? 0.4 : -0.3) + (i % 3 === 2 ? 6.6 : 0), -25 - floor(i * 0.67) * 25 + (i % 3 === 2 ? 11 : 0), 0.02 * sin(i), { side: SIDE.south, mast: -7.4, furl: true, dye: SAIL.red, lamps: 2, reach: 6 }); if (!f.w) continue; f.put('load', 0, Y, -0.6, { tall: full * (0.8 + 0.2 * share(i)), room: 7 }); if (drawn > 0.4 || i % 3 === 1) f.put('cover', 0, Y, -0.6, { tint: [i % 3 === 1 ? 1 : ramp(drawn, 0.4, 1), 0, 0], room: 7 }); if (f.w < 60) for (let j = 0; j < 5; j++) f.man('rowerS', j, { x: j % 2 ? 1.8 : -1.8, z: -4 + j * 2.2, yaw: j % 2 ? -PI / 2 : PI / 2, job: ['pass', 'pour', 'kneel', 'tug', 'pass'][j], seed: seedOf(i, j) }); }
    } },

  { id: 'sailing', where: () => 'On Huang Gai’s ship, in the middle of the river', at: (t) => [-12, 4 - (t - 46) * 0.4], from: 46, way: [0, -3.4], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [-0.25, -0.95], hill: 0.7,
    light: () => ({ sky: 'dark', moon: [0.26, 0.26, -1], key: [0.6, 0.6, -0.1] }),
    eye: [[46, 1.5, 3.5, 11.0, -0.6, 3.1, -8], [52, 1.6, 3.4, 10.4, -1.0, 3.2, -12]],
    names: () => ({ fireShips: [-15, 13, -30] }),
    draw(k) {
      const Y = F.deck, { t } = k, up = (d) => 0.16 + 0.84 * ramp(t, 45.6 + d, 50.2 + d), me = k.ship('fighter', 0, 0, 0, { side: SIDE.south, own: true, mast: -7.0, sail: ramp(t, 47.6, 51), hoist: up(0), dye: SAIL.red, speed: 1.2 }); me.put('cover', 0, Y, -1.8, { tint: [1, 0, 0], room: 7, spare: 2 }); me.light(0, Y + 3.2, -4.6, 7, 0);
      me.lantern(1.6, Y + 2.2, 3.9, 5); me.put('post', 1.6, Y, 4.3, {}); k.man('huanggai', 0, { x: -0.35, z: 5.4, yaw: 0.12, job: 'orders', seed: 0.52 }, Y); k.man('officerS', 1, { x: 0.75, z: 5.9, yaw: -0.4, job: 'court', seed: 0.33 }, Y); k.man('soldierS', 1, { x: -1.45, z: 5.9, yaw: 0.2, job: 'bearer', seed: 0.77 }, Y);
      [[-0.9, -6.2], [0.9, -6.3], [0.2, -5.6]].forEach(([x, z], i) => k.man('rowerS', i, { x, z, yaw: facing(-x, -7 - z), job: 'hoist', next: [[50.5 + 0.15 * i, 'tug']], seed: seedOf(i, 3) }, Y + 0.9 * (i === 2 ? 1 : 0))); k.man('soldierS', 0, { x: -1.85, z: 1.4, yaw: -0.2, job: 'kneel', seed: 0.4 }, Y); k.man('soldierS', 2, { x: 1.85, z: -1.8, yaw: 0.2, job: 'kneel', seed: 0.8 }, Y);
      [[-12, -11], [11, -17], [-24, -26], [23, -30], [-9, -42], [9.5, -48], [-36, -48], [35, -58], [-20, -64]].forEach(([x, z], i) => { const d = 0.25 * i, f = k.ship('fighter', x, z, 0.05 * sin(i * 2), { side: SIDE.south, mast: -7.0, sail: ramp(t, 47.6 + d, 51 + d), hoist: up(d), dye: SAIL.red, speed: 1.2, lamps: 1, reach: 6 }); if (!f.w) return; f.put('cover', 0, Y, -0.6, { tint: [1, 0, 0], room: 7 }); for (let j = 0; j < 4; j++) f.man('rowerS', j, { x: [-0.9, 0.9, 0.5, -1.2][j], z: [-6.2, -6.2, 8.6, 6.6][j], yaw: j < 2 ? 0.2 : 0, job: j < 2 ? 'hoist' : j === 2 ? 'steer' : 'stand', seed: seedOf(i, j) }); const b = f.at(0, 0, 18.4); k.ship('skiff', b[0], b[2], f.turn, { speed: 0.8 }); f.put('hawser', 0, 1.8, 11.3, { size: 3.2, tall: 1.2, lean: 0.25, turn: 0 }); });
      for (let i = 0; i < 22; i++) k.ship(['covered', 'fighter', 'tower'][i % 3], -150 + i * 15 + 5 * share(i), -262 - 12 * (i % 2), PI / 2, { side: SIDE.cao, furl: true, lamps: 3, reach: 0, foam: false, fine: 1 });
    } },

  { id: 'watching', where: () => 'On Cao Cao’s ship, as the red sails come', at: () => [-6, -8], from: 52, way: [0, 0.3], floor: Y1, deck: [-3.0, 3.0, -5.6, 11], wind: [0.95, -0.1], hill: 0.7, still: 0.2,
    light: () => ({ sky: 'dark', moon: [-1, 0.24, -0.62], key: [-0.7, 0.6, -0.2] }),
    eye: [[52, 2.75, 6.4, 0.1, -7, 5.2, -7.0], [60, 2.5, 6.25, -0.2, -7, 5.25, -7.4]],
    names: (t) => ({ fireShips: [-(mix(150, 44, clamp((t - 52) / 9))), 15, -34], caoArmy: null }),
    draw(k) {
      const me = k.ship('tower', 0, 0, 0, { side: SIDE.cao, own: true, mast: null }), { t } = k, come = mix(150, 44, clamp((t - 52) / 9)); me.lantern(-2.6, Y1 + 2.3, -1.0, 5.4); me.put('post', -2.6, Y1, -0.6, {}); me.light(0.8, Y1 + 2.6, -2.6, 4.6, 0);
      // They came out to look, and pointed, and said that Huang Gai was coming over.
      [['soldierC', 0, -2.1, -2.0, 'point'], ['officerC', 1, -1.5, -2.9, 'laugh'], ['guardC', 0, -2.35, -3.0, 'rail'], ['soldierC', 2, -2.35, -3.9, 'point'], ['soldierC', 3, -1.2, -4.0, 'cheer'], ['guardC', 1, -2.3, -4.8, 'point'], ['soldierC', 1, -0.5, -4.9, 'point'], ['guardC', 2, 0.55, -4.2, 'guard']].forEach(([kind, w, x, z, job], i) => k.man(kind, w, { x, z, yaw: -PI / 2 + 0.5 * (seedOf(i, 6) - 0.5), job, seed: [0.3, 0.55, 0.62, 0.2, 0.91, 0.4, 0.15, 0.7][i] }, Y1));
      const sails = [[0, -20], [6, -33], [-3, -46], [10, -8], [2, -60], [14, -24], [18, -42], [7, -74], [22, 4], [16, -57]]; sails.forEach(([d, z], i) => { const f = k.ship('fighter', -come - d * 1.6, z, PI / 2 + 0.05 * sin(i), { side: SIDE.south, mast: -7.0, sail: 0.9, dye: SAIL.red, speed: 1.3, lamps: 1, reach: 7 }); if (!f.w) return; f.put('cover', 0, F.deck, -0.6, { tint: [1, 0, 0], room: 7 }); for (let j = 0; j < 4; j++) f.man('rowerS', j, { x: [-1.2, 1.2, 0.5, -0.4][j], z: [-8.6, -8.8, 8.6, 7.0][j], yaw: 0, job: j === 2 ? 'steer' : 'stand', seed: seedOf(i, j) }); });
      const crew = (f, n, i) => { if (f?.w) for (let j = 0; j < n; j++) f.man(j % 3 ? 'soldierC' : 'guardC', j + i, { x: f.name === 'tower' ? -2.4 : -1.5, z: -5 + j * 1.5, yaw: -PI / 2, job: ['point', 'stand', 'laugh', 'rail', 'point'][(j + i) % 5], seed: seedOf(i, j) }, f.name === 'tower' ? Y1 : undefined); }; crew(k.ship('fighter', -0.6, -29, 0.02, { side: SIDE.cao, furl: true, lamps: 2, reach: 6 }), 9, 1); crew(k.ship('covered', -1.0, -52, -0.02, { side: SIDE.cao, furl: true, lamps: 2, reach: 6 }), 0, 2); crew(k.ship('fighter', -8.2, -39, 0.0, { side: SIDE.cao, furl: true, lamps: 2, reach: 6 }), 8, 3); crew(k.ship('tower', -8.0, -68, 0.0, { side: SIDE.cao, furl: true, lamps: 2, reach: 6, high: 11 }), 6, 4);
    } },

  { id: 'boats', where: () => 'In a small boat, rowing clear of the fire ships', at: (t) => [-7, -4 - (t - 60) * 0.3], from: 60, way: [0, -1.5], floor: 0.25, deck: [-0.7, 0.7, -4, 4], wind: [0.12, 1], hill: 0.7,
    light: (t, mode) => ({ sky: 'dark', to: 'fire', by: ramp(t, 60.5, 65) * (mode === 'wind' ? 0.45 : 1), moon: [-0.7, 0.32, 1], key: [0.1, 0.5, 1], toward: [0.05, 1], blaze: 1.1 * ramp(t, 60.5, 65.5) * (mode === 'wind' ? 0.4 : 1) }),
    eye: [[60, -0.25, 2.05, -4.9, 0.35, 2.3, 10], [66, -0.3, 1.95, -4.6, 0.5, 2.9, 14]],
    names: (t, mode) => ({ fireShips: [6, 16, mode === 'wind' ? 32 : mix(16, 52, ramp(t, 60, 66))], ...(t > 63 ? { caoFleet: [-19, 17, 88] } : {}) }),
    draw(k) {
      const { t, mode } = k, lit = (d) => ramp(t, 60.2 + d, 63.4 + d), me = k.ship('skiff', 0, 0, 0, { own: true, speed: 0.8 }); [[-0.36, -2.75], [0.36, -1.35], [-0.36, 0.05], [0.36, 1.45]].forEach(([x, z], i) => { k.man('rowerS', i, { x, z: z - 0.10, yaw: PI, job: 'row', seed: seedOf(i, 2), late: i * 0.3 }, 0.22); const v = x > 0 ? 1 : -1, w = stroke(k.clock, i * 0.3); me.put('oar', v * 0.78, 0.84, z + 0.42, { size: 0.66, turn: (v > 0 ? 0 : PI) - v * (w.back - 0.5) * 0.75, roll: -0.14 - 0.17 * w.wet, spare: 2 }); }); k.man('soldierS', 3, { x: 0.05, z: 3.7, yaw: 0.35, job: 'scull', seed: 0.45 }, 0.35);
      const go = mode === 'wind' ? 12 * ramp(t, 60, 63) : 0; [[4.4, 0], [-9, 5], [17, 3], [-22, 10], [30, 9], [-34, 4], [42, 14], [-46, 14], [11, 20], [-15, 24]].forEach(([x, z], i) => { const d = 0.16 * i, a = lit(d), run = mode === 'wind' ? go : 46 * clamp((t - 60) / 6) ** 1.25; fireship(k, x, 14 + z + run, PI + 0.05 * sin(i), a, i, t); if (i > 0 && i < 6) { const b = k.ship('skiff', x * 1.02 + 2, 3 + z * 0.4, 0.1 * sin(i), { speed: 0.8, lamps: 0 }); if (b.w) for (let j = 0; j < 4; j++) b.man('rowerS', j, { x: j % 2 ? 0.36 : -0.36, z: -2.8 + j * 1.4, yaw: PI, job: 'row', seed: seedOf(i, j) }, 0.22); } });
      for (let i = 0; i < 17; i++) { const n = ['covered', 'fighter', 'tower'][i % 3], x = -104 + i * 13, hot = mode ? 0 : ramp(t, 64.4 + abs(x) * 0.02, 67); const f = k.ship(n, x, 88 + (i % 2) * 9, PI / 2, { side: SIDE.cao, furl: true, lamps: hot > 0.3 ? 0 : 2, reach: 0, burn: hot * 0.4 }); if (hot > 0.05 && f.w) f.fire(0, 3, 0, 5 * hot, 5, 4, i % 3 ? 0 : 40); }
    } },

  { id: 'burning', where: () => 'On the river, beside the burning fleet', at: () => [-8, -5], from: 66, way: [0.4, 0], floor: 0.25, wind: [-0.25, -0.95], hill: 0.6,
    light: (t, mode) => ({ sky: 'dark', to: 'fire', by: mode === 'wind' ? 0.35 : mode === 'spread' ? 0.6 : 0.7 + 0.3 * ramp(t, 66, 70), moon: [0.8, 0.3, -1], key: [-0.2, 0.7, 0.6], toward: [-0.1, -1], blaze: mode === 'wind' ? 0.3 : mode === 'spread' ? 0.6 : 1.0 + 0.4 * ramp(t, 66, 72) }),
    eye: [[66, 1.4, 2.45, 5.4, -1.0, 5.0, -40], [74, 0.7, 2.35, 4.6, -1.4, 5.2, -40]],
    names: (t, mode) => ({ caoFleet: [mode === 'wind' ? 1 : 9, 15.5, -52], fireShips: mode === 'wind' ? [-9, 11, -32] : [-10, 12, -40] }),
    draw(k) { blaze(k); } },

  { id: 'crossing', where: () => 'On Zhou Yu’s ship, crossing after the fire', at: (t) => [8, -1 - (t - 74) * 0.8], from: 74, way: [0, -2.6], floor: F.deck, deck: [-2.1, 2.1, -9.5, 9.5], wind: [-0.25, -0.95], hill: 0.6,
    light: () => ({ sky: 'fire', moon: [0.9, 0.3, -1], key: [0.1, 0.55, -1], toward: [0, -1], blaze: 1.35 }),
    eye: [[74, 1.35, 3.35, 5.4, -0.5, 2.6, -8], [81, 1.1, 3.25, 4.2, -0.6, 2.75, -8]],
    names: () => ({ zhouFleet: [-8.2, 7.6, -20], caoArmy: null }),
    draw(k) {
      const Y = F.deck, me = k.ship('fighter', 0, 0, 0, { side: SIDE.south, own: true, mast: null, oars: 7, speed: 1.2 }); me.put('drum', -0.35, Y, -3.6, { spare: 2 }); k.man('soldierS', 3, { x: -0.35, z: -2.55, yaw: 0, job: 'drum', seed: 0.5 }, Y); k.man('zhouyu', 0, { x: 0.95, z: -4.6, yaw: 0.05, job: 'orders', seed: 0.5 }, Y);
      k.line('guardS', 5, [-1.3, -5.2], [1.2, -7.6], 0.05, 'shield', Y, 3); k.line('soldierS', 5, [-1.5, -6.6], [1.3, -8.8], 0, 'cheer', Y + 0.2, 5); k.man('guardS', 1, { x: 1.35, z: -1.4, yaw: 0.05, job: 'guard', seed: 0.3 }, Y); k.man('soldierS', 1, { x: -1.55, z: -0.6, yaw: 0.1, job: 'guard', seed: 0.8 }, Y); me.light(0.8, Y + 2.6, 3.4, 4.4, 0);
      [[-10, -13], [10.5, -16], [-20, -26], [21, -30], [-9, -36], [9, -42], [32, -48], [-33, -46], [-3, -60], [18, -64]].forEach(([x, z], i) => { const n = i % 3 === 1 ? 'covered' : 'fighter', f = k.ship(n, x, z, 0.03 * sin(i), { side: SIDE.south, mast: null, oars: 7, speed: 1.2, flags: 1, flag: RED, lamps: 1, reach: 6 }); if (!f.w || i > 6) return; if (n === 'fighter') { k.rowers(f, 'rowerS', 7, i); for (let j = 0; j < 7; j++) f.man(j % 2 ? 'guardS' : 'soldierS', j, { x: -0.9 + (j % 3) * 0.9, z: -8.6 + floor(j / 3) * 1.3, yaw: 0, job: ['cheer', 'shield', 'guard', 'charge'][j % 4], seed: seedOf(i, j) }); } });
      farFire(k, -150);
    } },

  { id: 'camp', where: () => 'In Cao Cao’s camp at Wulin', at: () => [-6, -20], from: 81, way: [0, 0], floor: 0, deck: [-200, 200, -200, 200], wind: [-0.25, -0.95], hill: 0.5,
    light: () => ({ sky: 'fire', moon: [0.9, 0.3, -1], key: [0.35, 0.6, -0.9], toward: [-0.2, -1], blaze: 1.25 }),
    eye: [[81, 1.9, 2.0, 8.5, -0.6, 1.9, -6], [87, 1.3, 1.95, 7.2, -0.9, 1.9, -6]],
    names: () => ({ zhouFleet: null, caoArmy: [2.5, 8.2, -22] }),
    draw(k) { camp(k); } },

  { id: 'marsh', where: () => 'On the road to Huarong', at: () => [-46, -51], from: 87, way: [0, 0], floor: 0.1, deck: [-200, 200, -200, 200], wind: [-0.5, 0.1], hill: 0.5, still: 1,
    light: () => ({ sky: 'grey', moon: [0.5, 0.4, 1], key: [-0.75, 0.42, -0.45], toward: [0.1, -1], blaze: 0.25 }),
    eye: [[87, 4.5, 1.95, 7.0, -1.3, 1.15, -4.5], [94, 4.0, 1.85, 6.6, -1.3, 1.15, -4.5]],
    names: () => ({ caoArmy: [-1.4, 4.6, -20] }),
    draw(k) { marsh(k, 0); } },

  { id: 'column', where: () => 'On the road to Huarong', at: () => [-52, -57], from: 94, way: [0, 0], floor: 0.1, deck: [-200, 200, -200, 200], wind: [-0.5, 0.1], hill: 0.5, still: 1,
    light: () => ({ sky: 'grey', moon: [-0.5, 0.4, 1], key: [0.75, 0.42, -0.45], toward: [0, -1], blaze: 0.55 }),
    eye: [[94, 2.2, 1.8, 9.2, -0.8, 1.75, -7], [100, 1.7, 1.7, 8.4, -0.7, 1.75, -8]],
    names: () => ({ caoArmy: [-0.6, 4.7, -22] }),
    draw(k) { marsh(k, 1); } },
];

// A tent of Cao Cao's camp, from whole (0) to burnt. The cloth sinks in the fire until only the poles stand.
function tent(k, x, y, z, turn, burnt) {
  const left = 1 - clamp((burnt - 0.6) / 0.15); if (left < 1) k.put('tentframe', x, y, z, { turn, room: 4.4 }); if (left > 0.04) k.put('tent', x, y, z, { turn, tint: SIDE.cao, room: 4.4, spare: burnt, tall: left });
}

/** One of Huang Gai's ten: `lit` is how far the fire has taken hold, 0 to 1. */
function fireship(k, x, z, turn, lit, i, t, { reach = 26, tilt = 0 } = {}) {
  const f = k.ship('fighter', x, z, turn, { side: SIDE.south, mast: -7.0, sail: lit < 0.97 ? 0.9 : null, dye: SAIL.red.map((v) => v * (1 - 0.5 * lit)), speed: 1.2, burn: lit * 0.75, roll: tilt }); if (!f.w) return f;
  if (lit < 0.55) f.put('cover', 0, F.deck, -0.6, { tint: [1 - lit * 0.9, 0, 0], room: 7, spare: lit }); f.put('load', 0, F.deck, -0.6, { room: 7, spare: lit * 0.9, tall: 1 - 0.4 * max(0, lit - 0.6) });
  if (lit > 0.02) { f.fire(0, 2.0, -0.6, 1.2 + 4.8 * lit, 9, 0.6 + 4.2 * lit, reach * (0.3 + 0.7 * lit)); if (lit > 0.3) f.fire(0, 3.4, -5.6, 6.5 * lit, 4, 1.6, 0); const p = f.at(0, 4, -1); if (f.w < 90) k.sparks(p[0], p[1], p[2], { n: 26, rise: 13, drift: 16, spread: 3, seed: i * 9 }); k.smoke(p[0], p[1] + 4.6 * lit, p[2], { from: 2.4, to: 8, rise: 22, drift: 24, n: 9, rate: 0.07, colour: GLOOM, seed: i + 3 }); } return f;
}
/** The burning fleet and the shore behind it, seen from far off across the water. */
function farFire(k, z) {
  for (let i = 0; i < 16; i++) { const x = -112 + i * 15, f = k.ship(['covered', 'fighter', 'tower'][i % 3], x, z - 10 * (i % 2), PI / 2, { side: SIDE.cao, burn: 0.7, furl: i % 4 === 0, foam: false, mast: i % 4 ? null : undefined }); if (f.w) { f.fire(0, 3, 0, 5 + 5 * share(i), 5, 5, i % 4 === 1 ? 60 : 0); if (i % 2) k.smoke(x, 9, z, { from: 4, to: 17, rise: 44, drift: 26, n: 8, rate: 0.04, colour: GLOOM, seed: i }); } }
}
// ---- The fleet on fire: ships side on, bow to stern along the shore, and the flames going from one to the next ----
function blaze(k) {
  const { t, mode } = k, apart = mode === 'spread', gap = apart ? 44 : 23.5, Z = -52, held = mode === 'wind', slip = apart ? (t - 62) * 1.6 : 0;
  for (let r = 0; r < 2; r++) for (let i = 0; i < (apart ? 5 : 8); i++) {
    const x = (apart ? -54 : held ? -48 : -72) + i * gap + r * (apart ? 34 : 9) - (r ? slip : 0), z = Z - r * (apart ? 26 : 8.5), n = ['fighter', 'covered', 'tower', 'covered', 'fighter', 'tower', 'covered', 'fighter'][(i + r * 3) % 8], hit = apart ? (i === 1 || i === 3) && r === 0 : true, since = held || !hit ? 0 : ramp(t, 62.5 + abs(x + 8) * 0.075 + r * 2.2, 66.5 + abs(x + 8) * 0.075 + r * 2.2), gone = held || !hit ? 0 : ramp(t, 70 + share(i + r) * 8, 82);
    const f = k.ship(n, x, z, PI / 2 + 0.03 * sin(i * 2 + r), { side: SIDE.cao, furl: since < 0.7, dye: SAIL.cao, mast: since > 0.9 ? null : undefined, burn: since * 0.8, lamps: since > 0.3 ? 0 : 2, reach: 6, roll: gone * 0.16, y: -gone * 0.9, high: n === 'tower' ? 11 : 8.6, sail: apart && !hit ? 0.7 : null, speed: apart && !hit ? 0.6 : 0 }); if (!f.w) continue;
    const deck = n === 'tower' ? Y1 : n === 'covered' ? 3.0 : F.deck; if (since > 0.03) { f.fire(0, deck, 1.5, (n === 'tower' ? 6.6 : 5.0) * (0.25 + 0.75 * since), 9, 1 + 7.5 * since, r ? 0 : 30 * since); if (n === 'tower') f.fire(0, 6.6, 5, 5.2 * since, 4, 2, 0); k.smoke(x, deck + 6.5, z, { from: 3.2, to: 11, rise: 32, drift: 30, n: 9, rate: 0.055, colour: GLOOM, seed: i + r * 9, thick: since }); if (!r) k.sparks(x, deck + 2, z, { n: 22, rise: 17, drift: 20, spread: 6, size: 0.13, seed: i * 5 }); }
    if (f.w < 90) for (let j = 0; j < 6; j++) { const id = seedOf(i + r * 9, j), at = 66 + id * 8, z0 = -7 + j * 2.6, over = clamp((t - at) / 1.1), out = 1.6 + 3.2 * over; if (since > 0.05 && j % 2 && over > 0) { if (over < 1) f.man('soldierC', j, { x: out, z: z0, yaw: PI / 2, job: 'leap', seed: id }, deck * (1 - over * over) + 1.6 * over * (1 - over) - 0.6 * over); else { const p = f.at(out + 0.6 + (t - at) * 0.3, 0, z0); k.splash(p[0], p[2], (t - at - 1.05) / 1.3, 2.4); k.man('soldierC', j, { x: p[0], z: p[2], yaw: PI + id - 0.5, job: 'swim', seed: id }, -1.12); } } else f.man(j % 2 ? 'soldierC' : 'guardC', j, { x: n === 'tower' ? 2.3 : 1.2, z: z0, yaw: since > 0.05 ? (id > 0.5 ? 0 : PI) : PI / 2, job: since > 0.05 ? 'shy' : held ? 'laugh' : 'point', seed: id }, n === 'covered' ? 1.05 : deck); }
  }
  // Huang Gai's ships, driven in among them; or, with the wind turned, burning out short of them.
  (held ? [[-21, 24], [-14.5, 19], [15, 20], [22, 25], [29, 17]] : apart ? [[-9, 0], [34, 0], [16, 9]] : [[-50, 0], [-27, 1], [-6, 0], [17, 1], [42, 0]]).forEach(([x, d], i) => fireship(k, x, Z + (held ? d + (t - 66) * 0.35 : 13 + d), 0.10 * sin(i * 3), held ? 0.8 : 1, i, t, { reach: held ? 20 : 26, tilt: 0.05 * sin(i) }));
  // The reader is in one of the small boats, where the men have stopped rowing to look.
  const me = k.ship('skiff', 0.7, -1.9, PI / 2 + 0.16, { own: true, speed: 0, y: 0.03 * sin(k.clock * 0.9), roll: 0.02 * sin(k.clock * 0.7) }), seen = -PI / 2 - 0.16; [['rowerS', -3.1, 'sit'], ['rowerS', -1.75, 'stand'], ['soldierS', -0.5, 'point'], ['rowerS', 1.0, 'sit'], ['rowerS', 2.5, 'cheer']].forEach(([kind, z, job], i) => me.man(kind, i, { x: 0.1 * sin(i * 3), z, yaw: seen + 0.3 * (seedOf(i, 4) - 0.5), job: held && job === 'cheer' ? 'stand' : job, seed: seedOf(i, 2) }, 0.22));
  for (let i = 0; i < 7; i++) k.put('debris', -16 + i * 6 + 3 * share(i), 0.05, -9 - 16 * share(i * 3), { size: 0.8 + share(i) * 0.6, turn: i, spare: 0.7 }); if (!held && !apart) for (let i = 0; i < 5; i++) k.man('soldierC', i, { x: -6 + i * 3.1 + share(i), z: -9 - 12 * share(i * 7), yaw: 2.6 + i, job: 'swim', seed: seedOf(i, 11) }, -1.12);
  // The camp on the bank behind.
  k.put('bank', -20, 0, Z - 26, { turn: PI }); for (let i = 0; i < 11; i++) { const x = -62 + i * 11, z = Z - 38 - 8 * (i % 2), hot = mode ? 0 : ramp(t, 69 + share(i) * 4, 74); tent(k, x, 1.3, z, 0, hot * 0.8); if (hot > 0.05) k.fire(x, 1.4, z, 5 * hot, 5, 2, i % 3 ? 0 : 26); }
}
// ---- The camp ----
function camp(k) {
  const { t } = k; k.put('bank', 0, -1.55, 40, { turn: PI, room: 200 }); const ground = 0;
  [[-7.5, -7, 0.9], [6.6, -10, 0.5], [-11, -17, 0.7], [3.4, -20, 0.74], [-4.5, -29, 0.58], [11, -24, 0.9], [-17, -30, 1], [7, -36, 0.7], [18, -36, 0.6]].forEach(([x, z, hot], i) => { const all = clamp(hot + (t - 81) * 0.06); tent(k, x, ground, z, i * 1.7, all * 0.75); k.fire(x, ground + 0.6, z, 2.2 + 3.4 * all, 8, 2.4, 13 + 6 * all); if (i % 2 === 0) k.smoke(x, 5.4, z, { from: 2.2, to: 8, rise: 22, drift: 20, n: 8, rate: 0.07, colour: GLOOM, seed: i + 2 }); k.sparks(x, 2.5, z, { n: 14, rise: 9, drift: 12, spread: 2, seed: i * 7 }); });
  // Zhou Yu's light troops come up from the river; Cao Cao's men run, or stand for a moment and go down.
  const run = (kind, i, x0, z0, x1, z1, from, long, more = {}) => k.man(kind, i, { path: [[from, x0, z0], [from + long, x1, z1]], job: 'run', seed: seedOf(i, z0), ...more }, ground);
  run('guardS', 0, 1.9, 7.5, -2.4, -13, 80.3, 6.6, { job: 'charge' }); run('soldierS', 1, -0.9, 9, -4.2, -11, 80.2, 7, { job: 'charge' }); run('guardS', 2, 4.4, 5.5, 1.4, -15, 80.6, 6.8, { job: 'charge' }); run('soldierS', 0, -2.8, 6, -7.2, -12, 80.8, 6.6, { job: 'charge' }); run('soldierS', 3, 3.1, 11, 0.6, -9, 81.2, 6.8, { job: 'charge' }); run('guardS', 1, -4.4, 10, -6.4, -8, 81.6, 6.8, { job: 'charge' });
  k.man('guardS', 1, { x: -0.6, z: -3.9, yaw: -0.35, job: 'fight', seed: 0.62 }, ground); k.man('guardC', 0, { x: -1.35, z: -5.3, yaw: PI - 0.45, job: 'thrust', seed: 0.41, falls: 84.6 }, ground); k.man('soldierS', 2, { x: 1.7, z: -5.6, yaw: 0.35, job: 'thrust', seed: 0.77 }, ground); k.man('soldierC', 1, { x: 2.5, z: -7.2, yaw: PI + 0.4, job: 'fight', seed: 0.2, falls: 83.2 }, ground); k.man('soldierC', 2, { x: 0.4, z: -2.7, yaw: 1.2, job: 'lie', seed: 0.7, falls: 70 }, ground); k.man('soldierC', 0, { x: -3.0, z: -1.7, yaw: 2.2, job: 'lie', seed: 0.25, falls: 70 }, ground);
  for (let i = 0; i < 16; i++) { const a = seedOf(i, 4), b = seedOf(i, 7); run(i % 4 ? 'soldierC' : 'guardC', i, -7 + 14 * a, -8 - 10 * b, -15 + 20 * a, -40 - 10 * b, 80 + 2 * b, 9, i % 5 === 2 ? { falls: 83 + 2 * a } : {}); }
  for (let i = 0; i < 4; i++) k.man('riderC', i, { path: [[81 + i * 0.5, 9 - i * 2, -9 - i * 4], [87.5 + i * 0.5, -13 - i * 3, -52]], job: 'ride', led: i % 2 === 0, rides: true, seed: seedOf(i, 6) }, ground);
  k.put('rack', 3.6, ground, -2.4, { turn: 0.5, lean: 0.3 }); k.put('jar', -2.2, ground, 0.6, { lean: 1.4 }); k.put('debris', 1.4, ground, 0.8, { spare: 0.5, size: 0.7 }); k.put('debris', -4.6, ground, -4.4, { spare: 0.7 });
}
// ---- The road through the marsh: the column comes on towards the reader, the burning river far behind it ----
function marsh(k, late) {
  const { t } = k, road = (z) => -1.6 * sin(z * 0.045), g = (x, z) => marshAt(x, z); k.put('marsh', 0, 0, 0, {});
  for (let i = 0; i < 110; i++) { const a = share(i * 1.3), b = share(i * 2.7 + 1), z = 4 - 58 * b, side = i % 2 ? 1 : -1, x = road(z) + side * (3.2 + 13 * a * a + 6 * a); if (hypot(x - k.eye[0], z - k.eye[2]) > 3) k.put('sedge', x, min(0.05, g(x, z)), z, { size: 1.0 + 0.9 * share(i), turn: i, fine: 9 }); }
  for (const [x, z, s] of late ? [[-2.9, 5.4, 1.5], [-3.5, 4.2, 1.9], [4.4, 4.6, 1.7], [5.0, 3.4, 2.0]] : [[-1.7, 4.4, 1.2], [-2.6, 3.0, 1.7], [6.6, 2.2, 1.8], [5.6, 1.2, 1.5]]) for (let j = 0; j < 3; j++) k.put('sedge', x + 0.5 * share(j + x), 0, z + 0.6 * share(j + z), { size: s, turn: j * 2 });
  [[-7.5, -14, 1], [8.5, -20, 1.1], [-13, -30, 1.2], [12, -38, 1], [-6.5, -48, 1.1], [18, -30, 1.3], [-20, -46, 1.2], [6, -62, 1]].forEach(([x, z, s], i) => k.put('willow', x + road(z), -0.05, z, { size: s, turn: i * 2.1, room: 5, fine: 22 }));
  for (let i = 0; i < 16; i++) { const z = 6 - i * 1.9; k.put('mat', road(z) + 0.3 * sin(i * 3), g(road(z), z) - 0.02, z, { turn: i * 1.1, size: 1.05 }); } for (let i = 0; i < 7; i++) { const a = k.clock * 0.35 + i * 0.9; k.put('crow', -5 + 6 * cos(a) + i, 8 + 1.6 * sin(a * 1.3) + i * 0.5, -30 + 7 * sin(a) - i * 2, { size: 1.5, turn: -a, room: 1 }); }
  for (const [x, z, s] of [[-70, -330, 1], [-10, -350, 1.3], [44, -340, 0.9]]) k.smoke(x, 6, z, { from: 9, to: 34, rise: 95, drift: 70, n: 12, rate: 0.02, colour: [0.10, 0.075, 0.08], seed: x, thick: s });
  const T0 = late ? 94 : 87, walk = (kind, i, off, z, speed, job, more = {}) => { const at = (s) => z + (s - T0) * speed, x = (q) => road(q) + off, A = at(t - 1), B = at(t + 1), Z = at(t); k.man(kind, i, { path: [[t - 1, x(A), A], [t + 1, x(B), B]], job, seed: seedOf(i, z), grime: 0.45, ...more }, g(x(Z), Z) - (more.deep ?? 0.10)); };
  if (!late) {
    // The weakest carry grass and lay it in the mud, and the horsemen come on over it.
    [[-1.45, 1.6, 2.3, 'lay'], [1.55, 0.7, -1.9, 'lay'], [-1.6, -1.0, 1.7, 'lay'], [1.7, -2.6, -2.2, 'pass'], [-1.5, -4.6, 2.0, 'lay'], [1.7, -6.0, -1.5, 'lay'], [-2.3, 0.3, 1.2, 'pass']].forEach(([x, z, yaw, job], i) => k.man(i % 2 ? 'soldierC' : 'sickC', i, { x: road(z) + x, z, yaw, job, seed: seedOf(i, 12), grime: 0.55 }, g(road(z) + x, z) - 0.14)); k.man('sickC', 1, { x: road(2.6) + 1.7, z: 2.9, yaw: -0.9, job: 'lie', seed: 0.7, falls: 60, grime: 0.7 }, g(road(2.6) + 1.7, 2.9) - 0.10);
    for (let i = 0; i < 7; i++) walk('riderC', i, [0.05, -0.3, 0.35, -0.2, 0.3, -0.4, 0.1][i], -3.4 - i * 4.2, 0.95, 'ride', { rides: true, deep: 0.24 }); for (let i = 0; i < 12; i++) walk(i % 3 ? 'soldierC' : 'sickC', i, i % 2 ? 1.7 : -1.7, -9 - i * 2.4, 0.75, i % 4 === 1 ? 'carry' : 'trudge'); k.put('sheaves', road(1) - 2.9, 0.02, 2.4, { turn: 0.4, size: 0.8 });
  } else {
    walk('caocao', 0, -0.45, -3.2, 0.75, 'lookBack', { rides: true, seed: 0.42, grime: 0.3, deep: 0.16 }); walk('riderC', 0, 0.75, -7.4, 0.75, 'ride', { rides: true, deep: 0.2 }); for (let i = 0; i < 5; i++) walk('riderC', i, -0.6 + 0.4 * sin(i), -17 - i * 5, 0.75, 'ride', { rides: true, deep: 0.2, led: i % 3 === 1 });
    for (let i = 0; i < 20; i++) walk(['soldierC', 'sickC', 'soldierC', 'guardC'][i % 4], i, [1.75, -2.05, 1.05][i % 3] + 0.3 * (share(i) - 0.5), -2.0 - i * 1.7, 0.75, i % 6 === 4 ? 'help' : 'trudge'); k.put('cart', road(-9) + 4.4, -0.22, -7.5, { turn: 0.7, roll: 0.22 }); k.man('sickC', 0, { x: road(-3) + 3.4, z: -3.4, yaw: -2.4, job: 'slump', seed: 0.3, grime: 0.6 }, 0.05);
  }
}

export function stageAt(t) { let i = 0; while (i < STAGES.length - 1 && STAGES[i + 1].from <= t) i++; return { stage: STAGES[i], i }; }
/** The eye at a moment, for engine/glide.js. Every break in the path is a new place to stand, with a new picture, so `stage` changes at each. */
export function eyeAt(t, out = {}) {
  const { stage, i } = stageAt(t), q = stage.eye; let n = 0; while (n < q.length - 2 && q[n + 1][0] <= t) n++; const a = q[n], b = q[n + 1], u = b[0] > a[0] ? ease(clamp((t - a[0]) / (b[0] - a[0]))) : 1, v = a.map((x, j) => x + (b[j] - x) * u);
  out.x = v[1]; out.y = v[2]; out.z = v[3]; const dx = v[4] - v[1], dy = v[5] - v[2], dz = v[6] - v[3]; out.look = atan2(dx, dz); out.tilt = -atan2(dy, hypot(dx, dz)); out.leg = i * 10 + q.filter((p, j) => j && p[0] === q[j - 1][0] && p[0] <= t).length; out.stage = out.leg; return out;
}
/** What the eye may not go below: the deck underfoot, the ground, or the river. */
export const floorAt = () => 0;
