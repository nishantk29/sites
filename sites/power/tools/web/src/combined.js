// How a combined cycle gas plant works: the gas turbine from the peaker page, with a boiler on its exhaust and a steam
// turbine beside it, on the shared stage. Built to public/how/gas-combined-cycle/scene.js.
import { Color } from 'three';
import { M, FLOOR, TAU } from '../../film/src/scene.js';
import { run } from './stage.js';
import { buildParts } from './parts.js';
import { makeFlow, gasPath, place, stageOf } from './flow.js';
import { LOOK, COATED, HEAT, canFlames } from './gas.js';
import { N, HR, MODS, TUBE, CHIM, ST, CROSS, STEAM_PIPE, WATER_PIPE, buildPlant } from './cc-scene.js';
import { SHOTS } from './cc-shots.js';

// what a part is called when you point at it, and the step that explains it
const NAMES = {
  inlet: 'Air inlet', comp: 'Compressor', comb: 'Combustors', fuel: 'Fuel pipe', turb: 'Gas turbine', shaft: 'Shaft', gen: 'First generator', grid: 'Transformer',
  exhaust: 'Exhaust duct', hrsg: 'Heat recovery boiler', drum: 'Steam drums', steam: 'Steam pipe', stack: 'Stack', st: 'Steam turbine', gen2: 'Second generator',
  cond: 'Condenser', water: 'Pump and water pipe',
};
const STEP_OF = {
  inlet: 'gas', comp: 'gas', comb: 'gas', fuel: 'gas', turb: 'gas', shaft: 'gas', gen: 'out', grid: 'out', exhaust: 'heat', hrsg: 'heat', drum: 'boil', steam: 'boil',
  stack: 'out', st: 'steam', gen2: 'steam', cond: 'cool', water: 'cool',
};
const GAS = new Set(['inlet', 'comp', 'comb', 'fuel', 'turb', 'shaft', 'gen', 'grid', 'exhaust']);
// where each part goes when the plant comes apart: the gas turbine slides away, the boiler's casing lifts off its tubes,
// and the steam side comes forward with the turbine lifted off its table
const APART = { hrsg: [0, 0, 0], drum: [0, 12.5, 0], steam: [0, 5, 1.5], stack: [7, 0, 0], st: [0, 2.6, 7], gen2: [-3, 2.6, 7], base2: [0, -3, 7], cond: [0, -3, 7], water: [0, -3, 3], base: [-4, -3, 0] };

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// ---- the gas: through the gas turbine as on the peaker page, then spread across the boiler, cooling, and up the stack
const G = 0.6, tmp = [0, 0, 0];
const hotGas = new Color(0xff6a1a), midGas = new Color(0xd98a3e), coolGas = new Color(0x8791a6);
const gas = {
  speed: 0.07, tail: 0.007,
  place(u, s, out) {
    if (u < G) return place(u / G * 0.82, s, out);
    place(0.8199, s, tmp);
    const yT = -1.7 + s.f * 10.4, zT = (s.j - 0.5) * 5.2;
    let x, y, z;
    if (u < 0.69) { const t = (u - G) / 0.09, k = ease(clamp01((t - 0.36) / 0.64)); x = lerp(6.45, HR.x0, t); y = lerp(tmp[1] * (1 - t * 0.3), yT, k); z = lerp(tmp[2] * (1 - t * 0.3), zT, k); }
    else if (u < 0.9) { const t = (u - 0.69) / 0.21; x = lerp(HR.x0, HR.x1, t); y = yT + Math.sin(t * 9 + s.a) * 0.08; z = zT; }
    else if (u < 0.94) { const t = ease((u - 0.9) / 0.04); x = lerp(HR.x1, CHIM.x - 1.1, t); y = lerp(yT, 1 + s.f * 4.4, t); z = zT * (1 - t * 0.6); }
    else { const t = (u - 0.94) / 0.06, r = 0.25 + s.j * 1.05, k = clamp01(t * 5); x = lerp(CHIM.x - 1.1, CHIM.x + r * Math.cos(s.a), k); z = lerp(zT * 0.4, r * Math.sin(s.a), k); y = lerp(1 + s.f * 4.4, CHIM.y1 + 3, t * t * 0.35 + t * 0.65); }
    out[0] = x; out[1] = y; out[2] = z;
  },
  tint(u, c) {
    if (u < G) return gasPath.tint(u / G * 0.82, c);
    const t = clamp01((u - G) / (0.9 - G));
    if (t < 0.35) c.copy(hotGas).lerp(midGas, t / 0.35); else c.copy(midGas).lerp(coolGas, (t - 0.35) / 0.65);
  },
  stage: (u) => (u < G ? stageOf(u / G * 0.82) : u < 0.64 ? 'exhaust' : u < 0.9 ? 'hrsg' : 'stack'),
  hot: (u) => (u < G ? gasPath.hot(u / G * 0.82) : u < 0.74),
  size: (u) => (u < G ? gasPath.size(u / G * 0.82) : 0.2),
  alpha: (u) => (u < G ? gasPath.alpha(u / G * 0.82) : 0.6),
};

// ---- the water and steam, round and round: up the tubes, along the steam pipe, through the steam turbine, into the
// condenser, and back along the water pipe. Pipes are solid, so on a pipe the streaks ride on the side facing us.
function track(pts) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  return (t, out) => {
    const d = clamp01(t) * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), a = pts[i - 1], b = pts[i];
    out[0] = lerp(a[0], b[0], k); out[1] = lerp(a[1], b[1], k); out[2] = lerp(a[2], b[2], k);
  };
}
const onSteam = track(STEAM_PIPE), onWater = track(WATER_PIPE), onCross = track(CROSS.map((p) => [p[0] + ST.at[0], p[1] + ST.at[1], p[2] + ST.at[2]]));
const water = new Color(0x1fb4dc), steamDark = new Color(0xeef4ff), steamLight = new Color(0x5f7ea3), wet = new Color(0x8fb2d6);
const skin = (out, r, s) => { const a = s.a * 0.35 - 0.2; out[0] -= r * 0.3; out[1] += r * Math.sin(a + 0.6); out[2] += r * Math.cos(a) * 0.95; };
const loop = {
  loop: true, speed: 0.05, tail: 0.005,
  place(u, s, out) {
    const [ox, oy, oz] = ST.at;
    if (u < 0.2) { // up one of the tubes that face us
      const m = MODS[Math.floor(s.f * MODS.length) % MODS.length][0], row = Math.round(s.j * 2) - 1;
      out[0] = m + row * TUBE.row; out[1] = lerp(TUBE.y0, TUBE.y1, u / 0.2); out[2] = TUBE.z + 0.075;
    } else if (u < 0.26) { // over the top, behind the wall, to the collecting pipe
      const t = (u - 0.2) / 0.06, m = MODS[Math.floor(s.f * MODS.length) % MODS.length][0];
      out[0] = lerp(m, 14.9, t); out[1] = lerp(TUBE.y1, 9.98, t); out[2] = lerp(TUBE.z, 2.3, t);
    } else if (u < 0.5) { onSteam((u - 0.26) / 0.24, out); skin(out, 0.3, s); }
    else if (u < 0.58) { // the high pressure section: a tight spiral that widens
      const t = (u - 0.5) / 0.08, r = lerp(0.56, 0.92, t) - s.j * 0.08, a = s.a + t * 9;
      out[0] = ox + lerp(18.9, 20.6, t); out[1] = oy + r * Math.cos(a); out[2] = oz + r * Math.sin(a);
    } else if (u < 0.62) { onCross((u - 0.58) / 0.04, out); skin(out, 0.36, s); }
    else if (u < 0.72) { // the low pressure section: in at the middle, out at both ends
      const t = (u - 0.62) / 0.1, d = s.f < 0.5 ? -1 : 1, r = lerp(0.62, 1.5, t * t) - s.j * 0.12, a = s.a + t * 6 * d;
      out[0] = ox + ST.mid + d * lerp(0.1, 1.42, t); out[1] = oy + r * Math.cos(a); out[2] = oz + r * Math.sin(a);
    } else if (u < 0.8) { // down into the condenser, where it turns back into water
      const t = (u - 0.72) / 0.08, d = s.f < 0.5 ? -1 : 1, a = s.a + 6 * d, x0 = ST.mid + d * 1.42, y0 = 1.5 * Math.cos(a), z0 = 1.5 * Math.sin(a);
      out[0] = ox + lerp(x0, 21.6 + s.j * 2.4, ease(t)); out[1] = oy + lerp(y0, -3.9 + s.f * 0.6, t * t); out[2] = oz + lerp(z0, 1.35 - s.j * 0.5, ease(t));
    } else { onWater((u - 0.8) / 0.2, out); skin(out, 0.19, s); }
  },
  tint(u, c, dark) {
    const steam = dark ? steamDark : steamLight;
    if (u < 0.2) c.copy(water).lerp(steam, ease(u / 0.2));
    else if (u < 0.58) c.copy(steam);
    else if (u < 0.72) c.copy(steam).lerp(wet, (u - 0.58) / 0.14);
    else if (u < 0.8) c.copy(wet).lerp(water, (u - 0.72) / 0.08);
    else c.copy(water);
  },
  stage: (u) => (u < 0.26 ? 'hrsg' : u < 0.5 ? 'steam' : u < 0.72 ? 'st' : u < 0.8 ? 'cond' : 'water'),
  hot: () => false,
  size: (u) => (u < 0.2 ? 0.11 : u < 0.5 || u >= 0.8 ? 0.14 : 0.12),
  alpha: () => 0.8,
};

function pieces() {
  const plant = buildPlant().map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups, spin: p.layer === 'rotor' ? 0.8 : 1 };
  });
  return [...buildParts({ stack: false }), ...plant];
}

run({
  look: {
    ...LOOK,
    [N.TUBEHOT]: [0x8a6a58, 0.85, 0.42], [N.TUBEWARM]: [0x7d7772, 0.85, 0.42], [N.TUBE]: [0x6c7681, 0.85, 0.42], [N.LAG]: [0xd3d8dd, 0.5, 0.46],
    [N.WATER]: [0x2f77b5, 0.4, 0.4], [N.BRASS]: [0xb59a5a, 1, 0.34], [N.STBLADE]: [0xcfd8e2, 1, 0.26], [N.STVANE]: [0x8793a3, 1, 0.4],
    [N.STPAINT]: [0x596a80, 0.55, 0.42], [N.LINEHOT]: [0x70503f, 0.75, 0.5],
  },
  coated: new Set([...COATED, N.WATER, N.STPAINT]),
  heat: { ...HEAT, [N.TUBEHOT]: 0.3, [N.TUBEWARM]: 0.07, [N.LINEHOT]: 0.16 },
  glows: new Set([N.TUBEHOT, N.TUBEWARM, N.LINEHOT]), // hot whenever the plant runs, cover on or off
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, pieces,
  move(p) {
    if (GAS.has(p.part)) return [-4, 0, 0];
    if (p.part === 'hrsg' && p.layer === 'case') return [0, 9, 0];
    return APART[p.part] || [0, 0, 0];
  },
  lift: 4.6, floor: FLOOR, floorDrop: -3,
  opens: (part) => ['comp', 'comb', 'fuel', 'turb', 'shaft', 'gen', 'st'].includes(part),
  together: { comb: ['comb', 'fuel'], hrsg: ['hrsg', 'drum', 'exhaust'], st: ['st', 'steam'], cond: ['cond', 'water'], gen: ['gen', 'gen2'] },
  heatOf: (focus) => (focus ? (focus.has('comb') ? 1 : focus.has('turb') ? 0.6 : 0.25) : 0.8),
  flames: canFlames(),
  lamps: [
    { at: [2.4, 1.6, 2.2], hex: 0xff7a2a, reach: 9, power: 8 }, { at: [5.2, 0.4, 2.4], hex: 0xff9a40, reach: 8, power: 5 },
    { at: [12.4, 2.4, 1.2], hex: 0xff8436, reach: 13, power: 7, always: true },
  ],
  flows: (small) => [makeFlow(small ? 1700 : 4600, gas), makeFlow(small ? 500 : 1300, loop, 13)],
  plume: { at: [CHIM.x, CHIM.y1, 0], part: 'stack', pale: true },
  light: { at: [-12, 46, 36], to: [5, 0, 2.5], angle: 0.74, far: 140 },
  span: [-34, 44],
});
