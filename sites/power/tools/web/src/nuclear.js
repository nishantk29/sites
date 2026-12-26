// How a nuclear plant works: a pressurised water reactor on the shared stage. Built to public/how/nuclear/scene.js.
import { Color } from 'three';
import { M, FLOOR, TAU } from '../../film/src/scene.js';
import { run } from './stage.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED } from './gas.js';
import { N, ST, CROSS, PLANT_LOOK } from './cc-scene.js';
import { NU, AT, BLD, RPV, SG, TOWER, HOTLEG, COLDLEG, STEAM, FEED, COOL_OUT, COOL_BACK, buildNuclear } from './nu-scene.js';
import { SHOTS } from './nu-shots.js';
import { ARROWS } from './nu-arrows.js';

// what a part is called when you point at it, and the step that explains it
const NAMES = {
  contain: 'Containment building', rpv: 'Reactor vessel', core: 'Fuel', rods: 'Control rods', sg: 'Steam generator', pzr: 'Pressuriser', pump1: 'Coolant pump',
  loop1: 'Reactor water pipes', steam: 'Steam pipe', st: 'Steam turbine', gen2: 'Generator', cond: 'Condenser', water: 'Feed pump and pipe',
  cool: 'Cooling water pipes', tower: 'Cooling tower', grid: 'Transformer and power lines',
};
const STEP_OF = {
  contain: 'fission', rpv: 'fission', core: 'fission', rods: 'fission', loop1: 'loop', pzr: 'loop', pump1: 'loop', sg: 'boil', steam: 'boil',
  st: 'spin', gen2: 'out', grid: 'out', cond: 'cool', water: 'cool', cool: 'cool', tower: 'cool',
};
// where each part goes when the plant comes apart: the dome lifts, the core and rods rise out of the vessel, and the
// turbine comes forward off its table
const APART = {
  core: [-0.4, 7.4, 2.5], rods: [-0.4, 10.6, 2.5], rpv: [0, 0, 1.5], sg: [2.4, 0, -1.5], pzr: [-2.6, 0, 0], pump1: [0, 0, -3], steam: [0, 4.5, 0],
  st: [0, 3, 6], gen2: [-2, 3, 6], base2: [0, -3, 6], cond: [0, -3, 6], water: [0, -3, 5], cool: [2, -3, 3], tower: [6, 0, -2], grid: [0, 0, -5], loop1: [0, 0, 0], contain: [0, 0, 0],
};

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
function track(pts) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  return (t, out) => {
    const d = Math.min(1, Math.max(0, t)) * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), a = pts[i - 1], b = pts[i];
    out[0] = lerp(a[0], b[0], k); out[1] = lerp(a[1], b[1], k); out[2] = lerp(a[2], b[2], k);
  };
}
// pipes are solid, so on a pipe the streaks ride on the side facing us
const skin = (out, r, s) => { const a = s.a * 0.35 - 0.2; out[0] -= r * 0.25; out[1] += r * Math.sin(a + 0.6); out[2] += r * Math.cos(a) * 0.95; };
const onHot = track(HOTLEG), onCold = track(COLDLEG), onSteam = track(STEAM), onFeed = track(FEED), onOut = track(COOL_OUT), onBack = track(COOL_BACK);
const onCross = track(CROSS.map((p) => [p[0] + AT[0], p[1] + AT[1], p[2] + AT[2]]));

const hot = new Color(0xff5a14), warm = new Color(0xffa04a), cool = new Color(0x22a9d6);
const water = new Color(0x1fb4dc), steamDark = new Color(0xeef4ff), steamLight = new Color(0x5f7ea3), wet = new Color(0x8fb2d6), tepid = new Color(0x7fc8c0);

// the reactor's own water: up through the fuel, through the U tubes of the steam generator, and back
const tubes = (s) => [0.16 + Math.floor(s.f * 6) * 0.12, (Math.floor(s.j * 5) - 2) * 0.3];
const reactor = {
  loop: true, speed: 0.06, tail: 0.006,
  place(u, s, out) {
    if (u < 0.22) { const r = 0.95 * Math.sqrt(s.j); out[0] = RPV.x + r * Math.cos(s.a); out[1] = lerp(-0.35, 3.0, u / 0.22); out[2] = RPV.z + r * Math.sin(s.a); }
    else if (u < 0.4) { onHot((u - 0.22) / 0.18, out); skin(out, 0.42, s); }
    else if (u < 0.66) {
      const [w, dz] = tubes(s), top = 3.9 + ((w - 0.16) / 0.12) * 0.24, t = (u - 0.4) / 0.26;
      if (t < 0.4) { out[0] = SG.x - w; out[1] = lerp(0.75, top, t / 0.4); }
      else if (t < 0.6) { const a = Math.PI * (1 - (t - 0.4) / 0.2); out[0] = SG.x + w * Math.cos(a); out[1] = top + w * 0.7 * Math.sin(a); }
      else { out[0] = SG.x + w; out[1] = lerp(top, 0.75, (t - 0.6) / 0.4); }
      out[2] = SG.z + dz + 0.04;
    } else if (u < 0.86) { onCold((u - 0.66) / 0.2, out); skin(out, 0.4, s); }
    else { const t = (u - 0.86) / 0.14, r = lerp(1.32, 0.5, Math.max(0, t - 0.75) * 4), a = 0.5 + s.f * 2.6 + Math.PI * (s.j < 0.5 ? 0 : 1); out[0] = RPV.x + r * Math.cos(a); out[1] = lerp(2.8, -0.9, Math.min(1, t * 1.25)); out[2] = RPV.z + r * Math.sin(a); }
  },
  tint(u, c) {
    if (u < 0.22) c.copy(cool).lerp(hot, ease(u / 0.22));
    else if (u < 0.45) c.copy(hot);
    else if (u < 0.66) c.copy(hot).lerp(cool, ease((u - 0.45) / 0.21));
    else c.copy(cool);
  },
  stage: (u) => (u < 0.22 || u >= 0.86 ? 'core' : u < 0.4 ? 'loop1' : u < 0.66 ? 'sg' : u < 0.76 ? 'pump1' : 'loop1'),
  hot: (u) => u > 0.1 && u < 0.5,
  size: (u) => (u < 0.22 ? 0.12 : 0.15),
  alpha: () => 0.85,
};

// the second loop: boils round the tubes, turns the turbine, condenses, and is pumped back
const steamLoop = {
  loop: true, speed: 0.045, tail: 0.0045,
  place(u, s, out) {
    const [ox, oy, oz] = AT, mid = ST.mid;
    if (u < 0.14) { const t = u / 0.14, r = lerp(0.95, 1.2, s.j) * (t > 0.85 ? (1 - t) / 0.15 : 1); out[0] = SG.x + r * Math.cos(s.a + t * 2); out[1] = lerp(1.2, SG.y1, t * t * 0.4 + t * 0.6); out[2] = SG.z + r * Math.sin(s.a + t * 2); }
    else if (u < 0.44) { onSteam((u - 0.14) / 0.3, out); skin(out, 0.36, s); }
    else if (u < 0.52) { const t = (u - 0.44) / 0.08, r = lerp(0.56, 0.92, t) - s.j * 0.08, a = s.a + t * 9; out[0] = ox + lerp(18.9, 20.6, t); out[1] = oy + r * Math.cos(a); out[2] = oz + r * Math.sin(a); }
    else if (u < 0.56) { onCross((u - 0.52) / 0.04, out); skin(out, 0.36, s); }
    else if (u < 0.66) { const t = (u - 0.56) / 0.1, d = s.f < 0.5 ? -1 : 1, r = lerp(0.62, 1.5, t * t) - s.j * 0.12, a = s.a + t * 6 * d; out[0] = ox + mid + d * lerp(0.1, 1.42, t); out[1] = oy + r * Math.cos(a); out[2] = oz + r * Math.sin(a); }
    else if (u < 0.74) { const t = (u - 0.66) / 0.08, d = s.f < 0.5 ? -1 : 1, a = s.a + 6 * d; out[0] = ox + lerp(mid + d * 1.42, 21.6 + s.j * 2.4, ease(t)); out[1] = oy + lerp(1.5 * Math.cos(a), -3.9 + s.f * 0.6, t * t); out[2] = oz + lerp(1.5 * Math.sin(a), 1.35 - s.j * 0.5, ease(t)); }
    else { onFeed((u - 0.74) / 0.26, out); skin(out, 0.24, s); }
  },
  tint(u, c, dark) {
    const steam = dark ? steamDark : steamLight;
    if (u < 0.14) c.copy(water).lerp(steam, ease(u / 0.14));
    else if (u < 0.52) c.copy(steam);
    else if (u < 0.66) c.copy(steam).lerp(wet, (u - 0.52) / 0.14);
    else if (u < 0.74) c.copy(wet).lerp(water, (u - 0.66) / 0.08);
    else c.copy(water);
  },
  stage: (u) => (u < 0.14 ? 'sg' : u < 0.44 ? 'steam' : u < 0.66 ? 'st' : u < 0.74 ? 'cond' : 'water'),
  hot: () => false,
  size: (u) => (u < 0.14 ? 0.11 : 0.13),
  alpha: () => 0.75,
};

// the third loop: cooling water to the tower, where it falls as spray and gives up its heat, and back
const coolLoop = {
  loop: true, speed: 0.05, tail: 0.006,
  place(u, s, out) {
    if (u < 0.34) { onOut(u / 0.34, out); skin(out, 0.44, s); }
    else if (u < 0.66) {
      const t = (u - 0.34) / 0.32, r = 4.6 * Math.sqrt(s.f);
      out[0] = TOWER.x + r * Math.cos(s.a); out[2] = TOWER.z + r * Math.sin(s.a); out[1] = lerp(2.4, FLOOR + 0.3, t * t);
    } else { onBack((u - 0.66) / 0.34, out); skin(out, 0.44, s); }
  },
  tint(u, c) { if (u < 0.34) c.copy(tepid); else if (u < 0.66) c.copy(tepid).lerp(water, (u - 0.34) / 0.32); else c.copy(water); },
  stage: (u) => (u > 0.34 && u < 0.66 ? 'tower' : 'cool'),
  hot: () => false,
  size: (u) => (u > 0.34 && u < 0.66 ? 0.14 : 0.16),
  alpha: () => 0.7,
};

function pieces() {
  return buildNuclear().map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups, spin: p.layer === 'rotor' ? 0.8 : 1 };
  });
}

run({
  look: {
    ...LOOK, ...PLANT_LOOK,
    [NU.DOME]: [0xc9c5bb, 0.02, 0.86], [NU.LINER]: [0x8a929c, 0.6, 0.5], [NU.TOWER]: [0xd3cfc5, 0.02, 0.9], [NU.FUEL]: [0x93a7bd, 1, 0.3],
    [NU.ROD]: [0x39414c, 0.75, 0.42], [NU.UTUBE]: [0xd9dfe7, 1, 0.3], [NU.HOT]: [0xa75838, 0.65, 0.42], [NU.COLD]: [0x386a90, 0.65, 0.4],
    [NU.FEED]: [0x3f86c0, 0.5, 0.4], [NU.CWATER]: [0x35607f, 0.6, 0.42],
  },
  coated: new Set([...COATED, N.WATER, N.STPAINT, NU.HOT, NU.COLD]),
  heat: { [NU.FUEL]: 0.75, [NU.UTUBE]: 0.07, [NU.HOT]: 0.09 },
  glow: { [NU.FUEL]: 0x2f9dff }, // fuel under water glows blue, not orange
  glows: new Set([NU.FUEL, NU.UTUBE, NU.HOT]),
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS, pieces,
  move(p) {
    if (p.part === 'contain') return p.layer === 'case' ? [-1.5, 11.5, -3] : [0, 0, 0];
    return APART[p.part] || [0, 0, 0];
  },
  lift: 4.6, floor: FLOOR, floorDrop: -3,
  opens: (part) => ['rpv', 'sg', 'st', 'core', 'rods'].includes(part),
  together: { core: ['core', 'rods', 'rpv'], rpv: ['rpv', 'core', 'rods'], loop1: ['loop1', 'pzr', 'pump1'], sg: ['sg', 'steam'], cool: ['cool', 'tower'], tower: ['tower', 'cool'], cond: ['cond', 'water'], st: ['st', 'gen2'], gen2: ['gen2', 'grid'] },
  heatOf: () => 1,
  flames: [],
  lamps: [
    { at: [RPV.x, 1.0, RPV.z + 1.7], hex: 0x3fa4ff, reach: 9, power: 7, always: true },
    { at: [SG.x, 2.4, SG.z + 2.2], hex: 0xff8a40, reach: 8, power: 4, always: true },
    { at: [BLD.x, 8, 4], hex: 0xbfd4ff, reach: 16, power: 6, always: true },
  ],
  flows: (small) => [makeFlow(small ? 240 : 660, reactor), makeFlow(small ? 195 : 540, steamLoop, 13), makeFlow(small ? 135 : 390, coolLoop, 29)],
  plume: { at: [TOWER.x, TOWER.h, TOWER.z], part: 'tower', pale: true, wide: 2.8 },
  light: { at: [-12, 54, 42], to: [14, 0, -2], angle: 0.8, far: 170 },
  span: [-44, 66],
});
