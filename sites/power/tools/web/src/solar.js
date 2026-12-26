// How solar power works: rows that follow the sun, one panel opened, the inverter and the line out, on the shared stage.
// Built to public/how/solar/scene.js.
import { Color } from 'three';
import { FLOOR } from '../../film/src/scene.js';
import { run } from './stage.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED } from './gas.js';
import { SL, AXIS, ROWS, Z0, Z1, HERO, NORMAL, DC, AC, sunAt, buildSolar } from './sl-scene.js';
import { SHOTS } from './sl-shots.js';
import { ARROWS } from './sl-arrows.js';

const NAMES = { rows: 'Panel rows', panel: 'One panel', glass: 'Glass', film: 'Clear film', cells: 'Silicon cells', back: 'Backing and junction box', cable: 'Cables', inverter: 'Inverter', grid: 'Transformer and power lines', ground: 'Plant site' };
const STEP_OF = { rows: 'shine', panel: 'apart', glass: 'apart', film: 'apart', cells: 'dc', back: 'apart', cable: 'dc', inverter: 'ac', grid: 'volt' };

const lerp = (a, b, t) => a + (b - a) * t;
const track = (pts) => {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(...pts[i].map((v, n) => v - pts[i - 1][n])));
  return (t, out) => {
    const d = Math.min(1, Math.max(0, t)) * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    for (let n = 0; n < 3; n++) out[n] = lerp(pts[i - 1][n], pts[i][n], k) + (n === 1 ? 0.1 : 0);
  };
};
const dcs = DC.map(track), onAc = track(AC);
const gold = new Color(0xffc24d), white = new Color(0xfff4d6), blue = new Color(0x4fc8ff), amber = new Color(0xff9d3c);
// sunlight: streaks falling along the sun's direction onto the rows and the standing panel
const light = {
  speed: 0.34, tail: 0.05, reach: 3, day: 2, trail: 2, skip: 0.1,
  place(u, s, out, t) {
    const d = sunAt(t).dir, far = (1 - u) * 17;
    let p;
    if (s.f < 0.2) p = [HERO.at[0] + (s.j - 0.5) * HERO.w, HERO.at[1] - (s.a / Math.PI / 2 - 0.5) * HERO.l * NORMAL[2], HERO.at[2] + (s.a / Math.PI / 2 - 0.5) * HERO.l * NORMAL[1]];
    else p = [ROWS[Math.floor((s.f - 0.2) / 0.8 * ROWS.length)] + (s.j - 0.5) * 3, AXIS + 0.15, lerp(Z0, Z1, s.a / Math.PI / 2)];
    for (let n = 0; n < 3; n++) out[n] = p[n] + d[n] * far;
  },
  tint(u, c, dark) { c.copy(gold); if (dark) c.lerp(white, u); else c.multiplyScalar(0.7); },
  stage: () => 'rows',
  hot: () => true,
  size: () => 0.08,
  alpha: (u) => 0.55 * u,
};
const direct = {
  speed: 0.09, tail: 0.008,
  place(u, s, out) { dcs[Math.floor(s.f * DC.length)](u, out); },
  tint(u, c, dark) { c.copy(blue); if (!dark) c.multiplyScalar(0.45); },
  stage: () => 'cable',
  hot: () => true,
  size: () => 0.3,
  alpha: () => 0.95,
};
// alternating current: the dots swing to and fro instead of running one way
const swing = {
  speed: 0.012, tail: 0.012, loop: true,
  place(u, s, out, t) { onAc(u + Math.sin(t * 9) * 0.045, out); },
  tint(u, c, dark) { c.copy(amber); if (!dark) c.multiplyScalar(0.6); },
  stage: () => 'cable',
  hot: () => true,
  size: () => 0.4,
  alpha: () => 0.95,
};

function pieces() {
  return buildSolar().map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups };
  });
}

run({
  look: {
    ...LOOK, [SL.CELL]: [0x14336b, 0.6, 0.24], [SL.FRAME]: [0x8b929d, 1, 0.48], [SL.STRIP]: [0xdfe4ea, 1, 0.24], [SL.BACK]: [0xe8e6df, 0.02, 0.6],
    [SL.CAB]: [0xd6d3c8, 0.15, 0.5], [SL.GLASS]: [0x8fc6e6, 0, 0.55], [SL.FILM]: [0xd9d6b8, 0, 0.8], [SL.HCELL]: [0x1a3f80, 0.25, 0.62], [SL.SAND]: [0x6e6252, 0, 0.98],
  },
  clear: { [SL.GLASS]: 0.12, [SL.FILM]: 0.08 },
  coated: new Set([...COATED, SL.CELL, SL.CAB]),
  heat: {},
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS, pieces,
  sun: sunAt,
  move: (p) => (p.rise ? NORMAL.map((n) => n * p.rise) : [0, 0, 0]),
  lift: 0, floor: FLOOR - 0.3, floorDrop: 0,
  opens: (part) => part === 'inverter',
  together: { panel: ['panel', 'glass', 'film', 'cells', 'back'], cells: ['cells', 'panel'], glass: ['glass', 'panel'], back: ['back', 'panel'], film: ['film', 'panel'], rows: ['rows', 'ground'], cable: ['cable', 'rows', 'inverter'], inverter: ['inverter', 'cable'], grid: ['grid', 'cable'] },
  heatOf: () => 0,
  solid: true,
  flames: [],
  lamps: [{ at: [17.5, 2.5, 3], hex: 0xffd9ad, reach: 9, power: 6, always: true }],
  flows: (small) => [makeFlow(small ? 150 : 390, light), makeFlow(small ? 33 : 60, direct, 11), makeFlow(14, swing, 13)],
  light: { at: [20, 36, 18], to: [1, -2, -3], angle: 0.8, far: 130 },
  span: [-20, 30],
});
