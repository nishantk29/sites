// How hydropower works: a dam, its penstock, turbine and generator on the shared stage. Built to public/how/hydro/scene.js.
import { Color } from 'three';
import { M, FLOOR, TAU } from '../../film/src/scene.js';
import { run } from './stage.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED } from './gas.js';
import { HY, PZ, RUN, GATE, PIPE, DRAFT, buildHydro } from './hy-scene.js';
import { SHOTS } from './hy-shots.js';
import { ARROWS } from './hy-arrows.js';

const NAMES = { lake: 'Upper lake', dam: 'Dam', gate: 'Intake gate', penstock: 'Penstock', turb: 'Turbine', gen: 'Generator', draft: 'Draft tube', river: 'River', house: 'Powerhouse', grid: 'Transformer and power lines' };
const STEP_OF = { lake: 'store', dam: 'store', gate: 'drop', penstock: 'drop', turb: 'spin', gen: 'spin', house: 'spin', grid: 'spin', draft: 'river', river: 'river' };
const APART = { gate: [-2, 3.5, 0], penstock: [0, 0, 3], turb: [0, -0.2, 5], gen: [0, 7, 5], draft: [3, -0.2, 4], house: [3, 0, 0], grid: [2, 0, -4] };

const lerp = (a, b, t) => a + (b - a) * t;
function track(pts) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  return (t, out) => {
    const d = Math.min(1, Math.max(0, t)) * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), a = pts[i - 1], b = pts[i];
    for (let n = 0; n < 3; n++) out[n] = lerp(a[n], b[n], k);
  };
}
const onPipe = track(PIPE), onDraft = track(DRAFT);
const deep = new Color(0x1669c9), fast = new Color(0x45d6f2), foam = new Color(0xe4faff);
const cross = (out, r, s) => { const k = Math.sqrt(s.j) * r; out[1] += k * Math.cos(s.a); out[2] += k * Math.sin(s.a); };
// from deep in the lake, in at the gate, down the penstock, round the spiral, through the runner and out to the river
const water = {
  speed: 0.06, tail: 0.007,
  place(u, s, out) {
    if (u < 0.14) { const t = u / 0.14, k = t * t; out[0] = lerp(-17 - s.f * 9, GATE.x - 0.4, k); out[1] = lerp(1 + s.j * 8.6, GATE.y + (s.j - 0.5) * 1.4, t); out[2] = lerp(-1 + s.a / TAU * 3, PZ + Math.cos(s.a) * 0.6, k); }
    else if (u < 0.54) { onPipe((u - 0.14) / 0.4, out); cross(out, 0.68, s); }
    else if (u < 0.68) { const t = (u - 0.54) / 0.14, a = 130 * Math.PI / 180 + s.f * TAU + t * 3, r = lerp(2.2, 0.5, t) - s.j * 0.15; out[0] = RUN[0] + r * Math.cos(a); out[1] = RUN[1] + (s.j - 0.5) * 0.35 - Math.max(0, t - 0.7) * 2; out[2] = PZ + r * Math.sin(a); }
    else if (u < 0.86) { onDraft((u - 0.68) / 0.18, out); cross(out, lerp(0.5, 0.95, (u - 0.68) / 0.18), s); }
    else { const t = (u - 0.86) / 0.14; out[0] = 15.6 + t * (7 + s.f * 9); out[1] = -1.9 + (s.j - 0.5) * 1.3 + t * s.j * 0.8; out[2] = PZ + (s.f - 0.5) * (1.5 + t * 6); }
  },
  tint(u, c) { if (u < 0.14) c.copy(deep).lerp(fast, u / 0.14); else if (u < 0.54) c.copy(fast); else if (u < 0.72) c.copy(fast).lerp(foam, Math.sin((u - 0.54) / 0.18 * Math.PI)); else c.copy(fast).lerp(deep, Math.min(1, (u - 0.72) / 0.28)); },
  stage: (u) => (u < 0.14 ? 'lake' : u < 0.54 ? 'penstock' : u < 0.68 ? 'turb' : u < 0.86 ? 'draft' : 'river'),
  hot: (u) => u > 0.54 && u < 0.7,
  size: (u) => (u < 0.14 || u > 0.86 ? 0.13 : 0.17),
  alpha: (u) => (u < 0.14 ? 0.3 : 0.85),
};

function pieces() {
  return buildHydro().map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups, spin: 0.8 };
  });
}

run({
  look: {
    ...LOOK, [HY.ROCK]: [0x4c4a47, 0.02, 0.95], [HY.DAM]: [0xbdb8ac, 0.02, 0.9], [HY.DAMCUT]: [0x8f897d, 0.02, 0.95], [HY.LAKE]: [0x1b6fb8, 0.1, 0.12],
    [HY.PIPE]: [0x5d7187, 0.75, 0.38], [HY.CASE]: [0x2f6d8c, 0.55, 0.36], [HY.RUNNER]: [0xd7b274, 1, 0.26], [HY.COIL]: [0xc4713b, 1, 0.34], [HY.HOUSE]: [0xc9c3b6, 0.02, 0.85],
  },
  clear: { [HY.LAKE]: 0.34 },
  coated: new Set([...COATED, HY.CASE]),
  heat: {},
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS, pieces,
  move: (p) => APART[p.part] || [0, 0, 0],
  lift: 8, floor: FLOOR - 2.4, floorDrop: -2,
  opens: (part) => ['penstock', 'turb', 'gen', 'draft', 'house'].includes(part),
  together: { turb: ['turb', 'gen'], gen: ['gen', 'turb', 'grid'], penstock: ['penstock', 'gate'], lake: ['lake', 'dam'], dam: ['dam', 'lake'], river: ['river', 'draft'], draft: ['draft', 'river'] },
  heatOf: () => 0,
  flames: [],
  lamps: [{ at: [8, 4.5, 3], hex: 0xffc58a, reach: 12, power: 7, always: true }, { at: [13.5, 1, 3], hex: 0x8fd4ff, reach: 9, power: 5, always: true }],
  flows: (small) => [makeFlow(small ? 540 : 1440, water)],
  light: { at: [6, 46, 44], to: [4, 0, -2], angle: 0.72, far: 150 },
  span: [-44, 48],
});
