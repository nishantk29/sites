// How wind power works: a turbine taken apart on the shared stage. Built to public/how/wind/scene.js.
import { Color } from 'three';
import { M, FLOOR } from '../../film/src/scene.js';
import { run } from './stage.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED } from './gas.js';
import { WD, AXIS, BLADE, SPIN, CABLE, buildWind } from './wd-scene.js';
import { Mesh } from '../../film/src/geom.js';
import { SHOTS } from './wd-shots.js';
import { ARROWS } from './wd-arrows.js';

const NAMES = { blades: 'Blades and hub', nacelle: 'Nacelle', shaft: 'Main shaft', gear: 'Gearbox', gen: 'Generator', tower: 'Tower', cable: 'Cable', grid: 'Transformer and power lines', farm: 'Wind farm' };
const STEP_OF = { blades: 'push', nacelle: 'turn', shaft: 'turn', gear: 'gear', gen: 'make', tower: 'raise', cable: 'raise', grid: 'grid', farm: 'grid' };
const APART = { blades: [-7, 0, 0], shaft: [-3.4, 0, 0], gen: [3.6, 0, 0], cable: [0, 0, 0] };

const lerp = (a, b, t) => a + (b - a) * t;
const still = new Color(0x3d7fd1), pale = new Color(0xbfe6ff), tip = new Color(0xffffff), amber = new Color(0xffb545), gold = new Color(0xffe3a8);
// The wind is long faint streaks that slow and twist behind the rotor. Brighter ones trace the spiral each blade tip
// leaves behind it, so their angle is the angle the blade had when that air passed it.
const TURN = 1.15 * SPIN, CARRY = 9;
const along = (u) => lerp(-30, 36, u);
const at = (out, x, r, a) => { out[0] = x; out[1] = Math.max(FLOOR + 0.3, AXIS + r * Math.cos(a)); out[2] = r * Math.sin(a); };
const wind = {
  speed: 0.075, tail: 0.045, reach: 6, day: 2.4, trail: 3,
  place(u, s, out) { const x = along(u), past = Math.max(0, x + 4.2); at(out, x, Math.sqrt(s.j) * 17 * (1 + Math.min(0.2, past * 0.012)), s.a + past * 0.05); },
  tint(u, c, dark) { const x = along(u); if (x < -4.2) c.copy(pale); else c.copy(pale).lerp(still, Math.min(1, (x + 4.2) / 14)); if (!dark) c.multiplyScalar(0.42); },
  stage: () => 'blades',
  hot: () => false,
  size: () => 0.12,
  alpha: () => 0.4,
};
const tips = {
  speed: 0.075, tail: 0.006, day: 1.4,
  place(u, s, out, t) { const x = lerp(-4.2, 30, u), past = x + 4.2; at(out, x, BLADE * (1 + Math.min(0.14, past * 0.006)) + (s.j - 0.5) * 0.35, TURN * (t - past / CARRY) + Math.floor(s.f * 3) * Math.PI * 2 / 3 + (s.j - 0.5) * 0.04); },
  tint(u, c, dark) { c.copy(tip).lerp(still, u); if (!dark) c.copy(still).multiplyScalar(0.55); },
  stage: () => 'blades',
  hot: () => false,
  size: () => 0.2,
  alpha: (u) => 0.8 * (1 - u * 0.6),
};

const len = [0];
for (let i = 1; i < CABLE.length; i++) len.push(len[i - 1] + Math.hypot(...CABLE[i].map((v, n) => v - CABLE[i - 1][n])));
const power = {
  speed: 0.16, tail: 0.02,
  place(u, s, out) {
    const d = u * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1]);
    for (let n = 0; n < 3; n++) out[n] = lerp(CABLE[i - 1][n], CABLE[i][n], k) + (n === 2 ? 0.14 : 0);
  },
  tint(u, c) { c.copy(amber).lerp(gold, u); },
  stage: () => 'cable',
  hot: () => true,
  size: () => 0.34,
  alpha: () => 0.9,
};

// ?sea=1 is for tools/web/plates.mjs only: the same turbines standing in the sea, for the calculator's offshore wind picture
const SEA = 96, sea = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sea');
function atSea() {
  const water = new Mesh();
  water.bb(-22, 26, FLOOR - 0.2, FLOOR + 3.4, -44, 13, SEA, 0.3);
  const all = buildWind().filter((p) => p.part !== 'grid' && p.part !== 'cable'), farm = all.filter((p) => p.part === 'farm');
  const near = new Set(farm.slice(0, farm.length * 2 / 5)); // the two turbines close enough to stand on the same water
  return [...all.filter((p) => p.part !== 'farm' || near.has(p)), { part: 'tower', layer: 'core', sector: -1, mesh: water }];
}

function pieces() {
  return (sea ? atSea() : buildWind()).map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups };
  });
}

run({
  look: {
    ...LOOK, [WD.BLADE]: [0xe6e4de, 0.04, 0.34], [WD.SHELL]: [0xd5d3cc, 0.08, 0.4], [WD.TOWER]: [0xcfcdc6, 0.1, 0.46],
    [WD.WHEEL]: [0xc9a86a, 1, 0.3], [WD.PINION]: [0xa9b6c6, 1, 0.24], ...(sea ? { [SEA]: [0x1b6fb8, 0.1, 0.12] } : {}),
  },
  ...(sea ? { clear: { [SEA]: 0.5 } } : {}),
  coated: new Set([...COATED, WD.BLADE, WD.SHELL, WD.TOWER]),
  heat: {},
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS, pieces,
  move: (p) => APART[p.part] || [0, 0, 0],
  lift: 5, floor: FLOOR, floorDrop: 0,
  opens: (part) => ['shaft', 'gear', 'gen', 'cable'].includes(part),
  together: { blades: ['blades'], shaft: ['shaft', 'blades'], gear: ['gear', 'shaft'], gen: ['gen', 'gear'], tower: ['tower', 'cable'], cable: ['cable', 'grid', 'tower'], grid: ['grid', 'cable', 'farm'], farm: ['farm'] },
  heatOf: () => 0,
  solid: true,
  flames: [],
  lamps: [{ at: [1, 20, 5], hex: 0xffd9ad, reach: 14, power: 8, always: true }, { at: [6, 2, 2], hex: 0xffb545, reach: 14, power: 7, always: true }],
  flows: (small) => [makeFlow(small ? 78 : 180, wind), makeFlow(small ? 150 : 330, tips, 5), makeFlow(small ? 27 : 48, power, 11)],
  light: { at: [-34, 62, 52], to: [2, 8, -4], angle: 0.75, far: 190 },
  span: [-34, 40],
});
