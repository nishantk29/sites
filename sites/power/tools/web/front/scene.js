// The front page's picture: one small country at dusk, with one line running through it from the power plant to a lamp in
// a house. Two arrangements of the same buildings, one upright for a phone and one wide. render.mjs draws it.
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LatheGeometry,
  Mesh, MeshStandardMaterial, TubeGeometry, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batteries, gasPlant, solarRows, windBlades, windTower } from './machines.js';

const V = (x, y, z) => new Vector3(x, y, z);
const mat = (color, roughness = 0.75, metalness = 0, more = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...more });
export const glow = mat(0x26342f, 0.35, 0.1); // windows: dark until the power arrives
glow.userData.lit = 0xffc35a;
const C = {
  cream: mat(0xd9cfba, 0.9), white: mat(0xe9e6de, 0.7), clay: mat(0x9c5a44, 0.95), roof: mat(0x8f4a38, 0.95), slate: mat(0x4b5661, 0.9), teal: mat(0x2f6b7a, 0.45, 0.3), steel: mat(0xaab3bb, 0.42, 0.6),
  dark: mat(0x343a43, 0.6, 0.2), copper: mat(0xe0854a, 0.35, 0.6), leaf: mat(0x4c7a45, 0.95), leaf2: mat(0x3a6a40, 0.95), trunk: mat(0x6e5846, 0.95), clad: mat(0xb4bbc2, 0.5, 0.35),
  red: mat(0xa8322b, 0.7), pitch: mat(0x4a8a4c, 1), stone: mat(0xd8d2c4, 0.85), bronze: mat(0x5d8f84, 0.6, 0.3), base: mat(0x8f8a7f, 0.98), lawn: mat(0x5f8a4e, 1), path: mat(0xb9b2a4, 0.95), wood: mat(0x3c5a66, 0.7),
};
export const BLADES = 2.4; // how long a wind turbine's blades are; js/town.js turns a picture of them at the same size
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const s = new Mesh(geo, m); s.position.set(x, y, z); s.castShadow = s.receiveShadow = true; g.add(s); return s; };
const box = (g, w, h, d, m, x, y, z, r = 0.05) => add(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)), m, x, y + h / 2, z);
const rod = (g, a, b, r, m) => { const d = b.clone().sub(a), s = add(g, new CylinderGeometry(r, r, d.length(), 8), m); s.position.copy(a).addScaledVector(d, 0.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return s; };
const lathe = (g, pts, m, x, y, z) => add(g, new LatheGeometry(pts.map(([r, h]) => new Vector2(r, h)), 48), m, x, y, z);
function gable(g, w, h, d, m, x, y, z) { // a pitched roof, its ridge along x
  const a = w / 2, b = d / 2, t = [[-a, 0, b, a, 0, b, a, h, 0], [-a, 0, b, a, h, 0, -a, h, 0], [a, 0, -b, -a, 0, -b, -a, h, 0], [a, 0, -b, -a, h, 0, a, h, 0], [a, 0, b, a, 0, -b, a, h, 0], [-a, 0, -b, -a, 0, b, -a, h, 0], [-a, 0, -b, a, 0, -b, a, 0, b], [-a, 0, -b, a, 0, b, -a, 0, b]];
  const geo = new BufferGeometry(); geo.setAttribute('position', new Float32BufferAttribute(t.flat(), 3)); geo.computeVertexNormals();
  return add(g, geo, m, x, y, z);
}
const window_ = (g, x, y, z, w = 0.42, h = 0.5) => { box(g, w + 0.12, h + 0.12, 0.06, C.white, x, y - 0.06, z, 0.02); box(g, w, h, 0.08, glow, x, y, z + 0.02, 0.01); };

function plant() { // the gas plant from its own page; its transformer, where the line starts, is on the right
  const g = gasPlant(); g.userData.out = V(4.1, 1.05, 0.4); return g;
}
function turbine(h = 5) { const g = windTower(h); g.userData.hub = V(...g.userData.hub); return g; }
export const rotor = (r = 2) => windBlades(r);
function pylon(h = 4.6) {
  const g = new Group(), w = 0.72, m = C.steel, at = (sx, sz, y) => { const k = w * (1 - y / h * 0.8); return V(sx * k, y, sz * k); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, at(sx, sz, 0), at(sx, sz, h), 0.045, m);
  const ys = [0, 1.1, 2.1, 2.95, 3.65, h];
  for (let i = 0; i < ys.length - 1; i++) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { rod(g, at(...a, ys[i]), at(...b, ys[i + 1]), 0.024, m); rod(g, at(...b, ys[i]), at(...a, ys[i + 1]), 0.024, m); }
  for (const [y, l] of [[3.2, 1.25], [4.1, 0.95]]) { for (const s of [-1, 1]) { rod(g, V(0, y + 0.28, 0), V(s * l, y, 0), 0.035, m); rod(g, V(0, y, 0), V(s * l, y, 0), 0.035, m); rod(g, V(s * l, y, 0), V(s * l, y - 0.32, 0), 0.045, C.copper); } }
  return g;
}
export const ARMS = [[-1.25, 2.88], [1.25, 2.88], [-0.95, 3.78], [0.95, 3.78]];
function storage() { // rows of battery containers, and the control room that keeps supply and use level
  const g = new Group(), rows = batteries(); rows.position.set(-1.6, 0, 0); g.add(rows);
  box(g, 7.4, 0.1, 3.6, C.base, 0, -0.08, 0, 0.02);
  box(g, 2.5, 1.6, 2, C.clad, 2.2, 0, 0, 0.02); for (let i = 0; i < 17; i++) box(g, 0.03, 1.5, 0.03, C.steel, 1 + i * 0.15, 0.05, 1, 0.005);
  box(g, 2.66, 0.14, 2.16, C.dark, 2.2, 1.58, 0, 0.02); box(g, 0.7, 0.34, 0.6, C.white, 1.75, 1.72, -0.35, 0.03); box(g, 0.5, 0.26, 0.5, C.white, 2.65, 1.72, -0.4, 0.03);
  box(g, 1.66, 0.56, 0.07, C.dark, 2, 0.78, 1, 0.01); for (let i = 0; i < 4; i++) box(g, 0.36, 0.46, 0.09, glow, 1.4 + i * 0.4, 0.83, 1.01, 0.005); box(g, 0.36, 0.95, 0.07, C.teal, 3.15, 0.02, 1.01, 0.01);
  rod(g, V(3.2, 1.7, -0.7), V(3.2, 3.5, -0.7), 0.035, C.steel); const dish = lathe(g, [[0, 0], [0.16, 0.04], [0.26, 0.12]], C.white, 3.2, 3.1, -0.62); dish.rotation.x = Math.PI / 2; dish.material = mat(0xe9e6de, 0.6, 0, { side: 2 });
  for (const x of [1.15, 3.25]) rod(g, V(x, 1.7, -0.5), V(x, 2.4, -0.5), 0.05, C.copper);
  g.userData.in = V(1.15, 2.4, -0.5); g.userData.out = V(3.25, 2.4, -0.5);
  return g;
}
function pole(h = 2.5) { const g = new Group(); rod(g, V(0, 0, 0), V(0, h, 0), 0.07, C.trunk); rod(g, V(-0.5, h - 0.25, 0), V(0.5, h - 0.25, 0), 0.05, C.trunk); for (const x of [-0.42, 0.42]) rod(g, V(x, h - 0.22, 0), V(x, h - 0.06, 0), 0.05, C.white); return g; }
// one side of a pitched roof in overlapping courses of shingles; the ridge runs along x at height y
function shingles(g, w, rise, run, m, x, y, z) {
  const long = Math.hypot(rise, run) + 0.12, tilt = Math.atan2(rise, run), n = Math.round(long / 0.16);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const d = (i + 0.5) * long / n, c = box(g, w, 0.035, long / n + 0.05, m, 0, 0, 0, 0.006);
    c.position.set(x, y - Math.sin(tilt) * d + 0.03, z + s * Math.cos(tilt) * d); c.rotation.x = s * (tilt - 0.09);
  }
  box(g, w + 0.02, 0.07, 0.16, m, x, y, z, 0.02);
}
function pane(g, x, y, z, w, h) { // a window: white frame, glass, glazing bars and a sill
  box(g, w + 0.14, h + 0.14, 0.05, C.white, x, y - 0.07, z, 0.01); box(g, w, h, 0.07, glow, x, y, z, 0.004);
  box(g, 0.03, h, 0.09, C.white, x, y, z, 0.004); box(g, w, 0.03, 0.09, C.white, x, y + h / 2, z, 0.004); box(g, w + 0.22, 0.04, 0.14, C.white, x, y - 0.1, z + 0.03, 0.01);
}
function house(big, roof = C.roof, wall = C.cream) {
  const g = new Group(), s = big ? 1.55 : 1, w = 2 * s, h = 1.35 * s, d = 1.6 * s, rise = 0.8 * s;
  if (big) { box(g, 5.6, 0.1, 4.6, C.lawn, 0.1, -0.08, 0.5, 0.02); box(g, 0.7, 0.04, 1.5, C.path, 0.2, 0.01, 2.05, 0.005); }
  box(g, w + 0.06, 0.12, d + 0.06, C.base, 0, 0, 0, 0.01); box(g, w - 0.04, h, d - 0.04, wall, 0, 0, 0, 0.01);
  for (let y = 0.12, i = 0; y < h - 0.06; y += 0.11, i++) { const c = box(g, w + 0.03, 0.105, d + 0.03, wall, 0, y, 0, 0.012); c.scale.set(1 - (i % 2) * 0.004, 1, 1 - (i % 2) * 0.006); } // boards
  const e = gable(g, w, rise, d, wall, 0, h, 0); e.scale.set(0.99, 0.98, 0.99); shingles(g, w + 0.3, rise, d / 2 + 0.16, roof, 0, h + rise + 0.03, 0);
  for (const z of [-1, 1]) box(g, w + 0.3, 0.07, 0.08, C.white, 0, h - 0.13, z * (d / 2 + 0.2), 0.02); // gutters
  box(g, 0.26 * s, 0.75 * s, 0.26 * s, C.clay, 0.6 * s, h + 0.3 * s, -0.25 * s, 0.01); box(g, 0.32 * s, 0.06 * s, 0.32 * s, C.base, 0.6 * s, h + 1.05 * s, -0.25 * s, 0.01);
  if (big) {
    const f = d / 2 + 0.02;
    box(g, 0.66, 1.26, 0.05, C.white, 0.2, 0.12, f, 0.01); box(g, 0.5, 1.14, 0.08, C.wood, 0.2, 0.12, f, 0.01); box(g, 0.9, 0.12, 0.5, C.base, 0.2, 0, f + 0.25, 0.01);
    box(g, 1.1, 0.06, 0.62, roof, 0.2, 1.5, f + 0.28, 0.01).rotation.x = 0.12; for (const x of [-0.26, 0.66]) box(g, 0.06, 1.4, 0.06, C.white, x, 0.1, f + 0.5, 0.01);
    pane(g, -0.66, 0.72, f, 0.56, 0.74); pane(g, 1.12, 0.72, f, 0.42, 0.74);
    // the meter, and the pole above it that the street's wire comes in on
    box(g, 0.26, 0.4, 0.12, C.steel, -1.3, 0.92, f + 0.04, 0.02); const m = add(g, new CylinderGeometry(0.11, 0.12, 0.12, 32), C.white, -1.3, 1.14, f + 0.14); m.rotation.x = Math.PI / 2;
    g.userData.in = V(-1.3, 3.3, 1.38); g.userData.meter = V(-1.3, 1.14, 1.46); rod(g, V(-1.3, 3.3, 1.38), V(-1.3, 1.3, 1.34), 0.035, C.steel);
  } else { const f = d / 2 + 0.02; box(g, 0.34, 0.72, 0.07, C.wood, 0, 0.1, f, 0.01); pane(g, -0.62, 0.5, f, 0.34, 0.42); pane(g, 0.62, 0.5, f, 0.34, 0.42); }
  return g;
}
function hall() { // where the rules are made
  const g = new Group(), col = (x, z, y, h, r) => lathe(g, [[r * 1.45, 0], [r * 1.45, 0.04], [r * 1.1, 0.09], [r, h * 0.5], [r * 0.86, h - 0.1], [r * 1.3, h - 0.03], [r * 1.35, h]], C.stone, x, y, z);
  box(g, 6.4, 0.1, 4, C.base, 0, -0.08, 0.3, 0.02);
  for (let i = 0; i < 5; i++) box(g, 3.9 - i * 0.12, 0.1, 3.2 - i * 0.2, C.stone, 0, i * 0.1, 0.3 - i * 0.05, 0.01);
  for (const s of [-1, 1]) { // a wing each side
    box(g, 1.5, 1.45, 1.7, C.stone, s * 2.3, 0.1, -0.2, 0.02); box(g, 1.62, 0.12, 1.82, C.white, s * 2.3, 1.55, -0.2, 0.02); box(g, 1.4, 0.16, 1.6, C.stone, s * 2.3, 1.66, -0.2, 0.02);
    for (const x of [-0.42, 0, 0.42]) { box(g, 0.28, 0.72, 0.05, C.white, s * 2.3 + x, 0.48, 0.65, 0.01); box(g, 0.2, 0.62, 0.07, glow, s * 2.3 + x, 0.53, 0.65, 0.004); }
  }
  box(g, 3.2, 1.75, 1.8, C.stone, 0, 0.5, -0.25, 0.02); for (let i = 0; i < 6; i++) col(-1.4 + i * 0.56, 1.05, 0.5, 1.7, 0.1);
  for (const x of [-1.12, -0.56, 0, 0.56, 1.12]) box(g, 0.24, x ? 0.86 : 1.1, 0.06, glow, x, x ? 0.78 : 0.54, 0.65, 0.004);
  box(g, 3.4, 0.22, 2.5, C.stone, 0, 2.2, 0.05, 0.02); box(g, 3.54, 0.06, 2.64, C.white, 0, 2.42, 0.05, 0.02);
  const p = gable(g, 2.6, 0.58, 3.5, C.stone, 0, 2.48, 0.05); p.rotation.y = Math.PI / 2; const q = gable(g, 2.5, 0.38, 2.7, C.white, 0, 2.55, 0.12); q.rotation.y = Math.PI / 2;
  // the drum, its ring of columns, and a ribbed dome
  lathe(g, [[0.98, 0], [0.98, 0.18], [0.72, 0.18], [0.72, 0.8], [0.96, 0.8], [0.96, 0.92], [0.84, 0.92], [0.84, 1]], C.stone, 0, 2.7, -0.35);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; rod(g, V(Math.cos(a) * 0.87, 2.88, -0.35 + Math.sin(a) * 0.87), V(Math.cos(a) * 0.87, 3.5, -0.35 + Math.sin(a) * 0.87), 0.045, C.white); }
  const dome = Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI / 2 * 0.93; return [0.8 * Math.cos(a), 0.92 * Math.sin(a)]; }); lathe(g, dome, C.bronze, 0, 3.7, -0.35);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(g, new TubeGeometry(new CatmullRomCurve3(dome.map(([r, y]) => V(Math.cos(a) * r, y, Math.sin(a) * r))), 20, 0.018, 5), C.bronze, 0, 3.7, -0.35); }
  lathe(g, [[0.17, 0], [0.17, 0.05], [0.12, 0.05], [0.12, 0.26], [0.17, 0.27], [0.1, 0.38], [0.02, 0.44], [0.015, 0.7], [0, 0.7]], C.white, 0, 4.6, -0.35);
  return g;
}
function ground_() { // a football ground with its floodlights
  const g = new Group(), w = 2.5, d = 1.7, stand = (len, x, z, turn) => {
    const s = new Group(); s.position.set(x, 0, z); s.rotation.y = turn; g.add(s);
    for (let i = 0; i < 6; i++) { box(s, len, 0.1 + i * 0.085, 0.09, C.red, 0, 0, 0.05 + i * 0.09, 0.008); box(s, len - 0.06, 0.03, 0.03, C.white, 0, 0.1 + i * 0.085, 0.08 + i * 0.09, 0.004); }
    box(s, len + 0.04, 0.95, 0.05, C.white, 0, 0, 0.61, 0.01); const roof = box(s, len + 0.1, 0.035, 0.6, C.clad, 0, 0, 0, 0.01); roof.position.set(0, 0.98, 0.38); roof.rotation.x = -0.1;
    for (let k = 0; k <= 6; k++) rod(s, V((k / 6 - 0.5) * len, 0.6, 0.58), V((k / 6 - 0.5) * len, 0.95, 0.12), 0.012, C.steel);
  };
  box(g, w + 1.9, 0.06, d + 1.9, C.base, 0, -0.05, 0, 0.02); for (let i = 0; i < 10; i++) box(g, w / 10, 0.05, d, i % 2 ? C.pitch : C.lawn, (i - 4.5) * w / 10, 0.01, 0, 0.002);
  const line = (a, b, x, z) => box(g, a, 0.012, b, C.white, x, 0.055, z, 0.002); line(0.025, d - 0.16, 0, 0); for (const k of [-1, 1]) { line(w - 0.16, 0.025, 0, k * (d / 2 - 0.08)); line(0.025, d - 0.16, k * (w / 2 - 0.08), 0); line(0.025, 0.8, k * (w / 2 - 0.42), 0); for (const q of [-1, 1]) line(0.34, 0.025, k * (w / 2 - 0.25), q * 0.4); }
  const ring = add(g, new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => V(Math.cos(i / 24 * 6.283) * 0.24, 0.06, Math.sin(i / 24 * 6.283) * 0.24)), true), 48, 0.013, 5), C.white); ring.castShadow = false;
  stand(w, 0, d / 2 + 0.06, 0); stand(w, 0, -d / 2 - 0.06, Math.PI); stand(d, w / 2 + 0.06, 0, Math.PI / 2); stand(d, -w / 2 - 0.06, 0, -Math.PI / 2);
  g.userData.lamps = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = V(x * (w / 2 + 0.5), 0, z * (d / 2 + 0.5)); rod(g, a, a.clone().setY(2), 0.03, C.steel); box(g, 0.42, 0.26, 0.05, C.white, a.x, 1.95, a.z, 0.01); g.userData.lamps.push(V(a.x, 2.08, a.z)); }
  return g;
}
// a transformer in its yard: a tank with cooling fins, and tall insulators on top. The high side is the taller three.
function transformer(high = 1.1) {
  const g = new Group();
  box(g, 2.5, 0.16, 1.9, C.base, 0, 0, 0, 0.03); box(g, 1.7, 1.35, 1, C.teal, 0, 0.16, 0); box(g, 1.85, 0.12, 1.15, C.slate, 0, 1.5, 0, 0.03);
  for (let i = 0; i < 6; i++) box(g, 0.1, 1.05, 0.34, C.teal, -0.65 + i * 0.26, 0.28, 0.62, 0.02);
  const post = (x, z, h) => { const pts = [[0.05, 0]]; for (let y = 0.05; y < h; y += 0.13) pts.push([0.13, y], [0.06, y + 0.07]); lathe(g, [...pts, [0.05, h + 0.1], [0, h + 0.1]], C.copper, x, 1.6, z); };
  for (const k of [-1, 0, 1]) { post(k * 0.55, -0.25, high); post(k * 0.38, 0.28, 0.35); }
  g.userData.high = [-1, 0, 1].map((k) => V(k * 0.55, 1.7 + high, -0.25)); g.userData.low = [-1, 0, 1].map((k) => V(k * 0.38, 2.05, 0.28));
  return g;
}
function gantry(w = 3, h = 3.1) { // the steel frame the lines come down on
  const g = new Group();
  for (const s of [-1, 1]) { rod(g, V(s * w / 2, 0, -0.18), V(s * w / 2, h, -0.05), 0.06, C.steel); rod(g, V(s * w / 2, 0, 0.18), V(s * w / 2, h, 0.05), 0.06, C.steel); for (let y = 0.5; y < h - 0.3; y += 0.6) rod(g, V(s * w / 2, y, -0.15), V(s * w / 2, y + 0.4, 0.13), 0.03, C.steel); }
  rod(g, V(-w / 2 - 0.15, h, 0), V(w / 2 + 0.15, h, 0), 0.08, C.steel);
  g.userData.hooks = [-1, 0, 1].map((k) => { rod(g, V(k * 0.85, h, 0), V(k * 0.85, h - 0.4, 0), 0.06, C.copper); return V(k * 0.85, h - 0.4, 0); });
  return g;
}
function tree(s, m) { // a trunk and a crown of many small clumps of leaves
  const g = new Group(); lathe(g, [[0.075 * s, 0], [0.05 * s, 0.25 * s], [0.035 * s, 0.7 * s]], C.trunk, 0, 0, 0);
  let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const y = 1 - 2 * (i + 0.5) / 150, a = i * 2.39996, r = Math.sqrt(1 - y * y), out = 0.8 + rnd() * 0.32, k = 0.06 + rnd() * 0.06;
    const c = add(g, new IcosahedronGeometry(k * s, 0), i % 3 ? m : C.leaf, Math.cos(a) * r * 0.36 * out * s, (0.86 + y * 0.46 * out) * s, Math.sin(a) * r * 0.36 * out * s); c.rotation.set(i, i * 2, 0); c.scale.y = 0.7;
  }
  add(g, new IcosahedronGeometry(0.31 * s, 2), m, 0, 0.86 * s, 0).scale.y = 1.25;
  return g;
}
const panels = () => solarRows();
// where everything stands: [x, z, turn]
export const LAYOUT = {
  tall: {
    size: [9, 11.7], eye: { el: 0.62, az: 0.0, target: [0, 0.9, 1.3], span: 19.4 },
    plant: [-3.2, -10.9, 0.3, 1.2], turbines: [[3.7, -15.2, 4.2], [7.3, -13.8, 4.7]], panels: null,
    pylons: [[2.9, -9, 0.75], [6.9, -6.2, 0.15], [2.8, -3.4, -0.9]], storage: [-4.6, 0.8, 0.3], poles: [[1, 4.6, 0.8], [2.4, 7.7, 0.9]], house: [4.6, 11.7, -0.3], hall: [-4.2, 12.3, 0.35],
    homes: [], ground: [6.4, 4.2, 0.2, 0.9],
    trees: [[-8.7, -9.6, 1.2], [-8.7, -0.6, 1.1], [7.6, 9.2, 1], [-7.5, 9, 1.1], [-0.5, 8.6, 1.1], [0.2, 9.2, 0.8], [8.5, -8.8, 1.2], [7.8, -9.4, 0.9]],
    lands: [[-3.3, -10.8, 6, 3.3], [4.9, -6.2, 4.3, 4], [-4.5, 1.8, 4.5, 2.7], [4.8, 11.4, 3.2, 2.8], [-4.3, 12.2, 3.5, 2.8]],
    names: [[-5.6, -6.9], [4.9, -1.7], [-4.9, 5], [4.8, 14.9], [-4.3, 15.6]],
  },
  wide: {
    size: [20, 8.6], eye: { el: 0.48, az: 0.0, target: [0, 2.3, -1.2], span: 37 },
    plant: [-11.7, -4, 0.3], turbines: [[-8, -9.2, 3.9], [-4.4, -10.4, 3.9]], panels: [-9.9, -0.9, 0.3],
    pylons: [[-5.4, -2.4, 1.35], [-1.6, -4.4, 1.45], [2, -3, 1.15]], storage: [5.4, 0.2, 0.25], poles: [[9.5, 2.2, 1.4]], house: [13.4, 1.4, -0.3], hall: [11, -8.4, -0.3],
    homes: [], ground: [-5.2, 7.4, 0.25, 1],
    trees: [[-16.4, -1.8, 1.2], [-17, -1, 0.9], [15.9, 2.9, 1.2], [16.3, 2, 0.9], [1.3, 1, 1]],
    lands: [[-11.8, -2.6, 5.9, 4.3], [-1.6, -3.2, 5.2, 2.9], [5.4, 0.6, 4.6, 2.7], [13.4, 1.7, 3.7, 2.7], [11, -7.9, 4.2, 2.6]],
    names: [[-11.8, 3.2], [-1.2, 0.6], [5.5, 4.7], [13.4, 5.8], [5.9, -10.8]],
  },
};
const sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * s * t * (1 - t), a.z + (b.z - a.z) * t); });

// One part on its own, for the band about it further down the page.
const LONE = { panels: null, turbines: [], homes: [], trees: [], names: [], size: [10, 8] };
Object.assign(LAYOUT, {
  make: { ...LONE, eye: { el: 0.42, az: 0, target: [0, 2.6, 0], span: 14.4 }, plant: [-0.6, -1, 0.3], panels: [1.7, 1.5, 0.3], turbines: [[4.6, -2.2, 4.6]], lands: [[-0.2, 0.2, 6.9, 4.6]], trees: [[5.4, 1.6, 1.2], [6, 2.3, 0.9]] },
  move: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.9, 0], span: 15.4 }, pylons: [[-4.7, 1.2, 1.05], [0.2, -0.6, 1.25], [4.9, -1.6, 1.35]], lands: [[0, 0, 6.9, 4]], trees: [[2.7, 1.7, 1.2], [3.5, 2.3, 0.9], [-2.2, -1.9, 1]] },
  keep: { ...LONE, eye: { el: 0.42, az: 0, target: [0, 1.5, 0], span: 10.6 }, storage: [-0.3, 0, 0.3], lands: [[0, 0.2, 5, 3.2]], trees: [[-4, 1.2, 0.9]] },
  pay: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.4, 0], span: 10 }, house: [0.6, 0, -0.3], poles: [[-3.3, 0.6, 1.4]], lands: [[-0.2, 0.2, 4.5, 3]], trees: [[3.3, -0.6, 1.2], [3.4, 0.6, 0.8]] },
  run: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.7, 0], span: 10 }, hall: [0, 0, 0.35], lands: [[0, 0.2, 4.4, 3.2]], trees: [[-3.5, 0.6, 1.1], [3.3, -0.9, 1.2]] },
});

// The path page's six stops, all to one scale, so the tower looks as tall beside the house as it is.
const STOP = { ...LONE, size: [10, 7.4], eye: { el: 0.36, az: 0, target: [0, 1.95, 0], span: 9.6 }, lands: [[0, 0.2, 4.3, 2.8]] };
Object.assign(LAYOUT, {
  'stop-make': { ...STOP, eye: { ...STOP.eye, target: [0, 1.7, 0], span: 9.7 }, plant: [0, -0.3, 0.25], lands: [[-0.5, 0, 5.2, 3.2]] },
  'stop-up': { ...STOP, yard: { transformer: [-0.7, 0.7, 0.35, 1.2], gantry: [1.3, -0.9, 0.35] }, trees: [[-3.3, -0.3, 1.1], [3.3, 0.9, 0.9]] },
  'stop-carry': { ...STOP, pylons: [[0, 0, 1.05]], trees: [[-2.6, 0.9, 1.2], [2.5, 1.1, 1], [3.1, 0.6, 0.8]], reach: true },
  'stop-down': { ...STOP, yard: { transformer: [1, 0.8, -0.3, 0.8], gantry: [-1.2, -0.7, -0.3] }, trees: [[3.4, 0.4, 1], [-3.4, 1, 1.1]] },
  'stop-deliver': { ...STOP, poles: [[-2.9, 0.9, 1.4], [0.1, 0.7, 1.45], [3.1, 0.2, 1.4]], homes: [[-1.4, -1, 0.2, 0], [1.8, -1.2, -0.15, 1]], trees: [[-3.5, -0.5, 1]] },
  'stop-use': { ...STOP, house: [0.5, 0, -0.3], poles: [[-3, 0.8, 1.4]], trees: [[3.1, -0.8, 1.2], [3.3, 0.5, 0.8]] },
});

/** Everything in place. Returns the group, the line as points, the wind hubs, and where each part's name belongs. */
export function build(kind) {
  const L = LAYOUT[kind], root = new Group(), put = (g, [x, z, r = 0]) => { g.position.set(x, 0, z); g.rotation.y = r; root.add(g); g.updateMatrixWorld(true); return g; };
  const w = (g, p) => g.localToWorld(p.clone());
  const plantG = L.plant && put(plant(), L.plant);
  if (L.plant?.[3]) { plantG.scale.setScalar(L.plant[3]); plantG.updateMatrixWorld(true); }
  const pylons = (L.pylons ?? []).map((p) => put(pylon(), p)), st = L.storage && put(storage(), L.storage), poles = (L.poles ?? []).map((p) => put(pole(), p)), home = L.house && put(house(true), L.house), hallG = L.hall && put(hall(), L.hall);
  L.homes.forEach(([x, z, r, k]) => put(house(false, k ? C.slate : C.roof, k ? C.white : C.cream), [x, z, r])); if (L.panels) put(panels(), L.panels);
  L.trees.forEach(([x, z, s], i) => put(tree(s, i % 2 ? C.leaf : C.leaf2), [x, z]));
  const hubs = L.turbines.map(([x, z, h]) => w(put(turbine(h), [x, z, 0]), V(0, h + 0.09, 0.45)));
  const line = [];
  const string = (pts, r, m, keep) => { add(root, new TubeGeometry(new CatmullRomCurve3(pts), pts.length * 3, r, 6), m).receiveShadow = false; if (keep) line.push(...(line.length ? pts.slice(1) : pts)); };
  const between = (hang, i) => { for (let k = 0; k < hang.length - 1; k++) string(sag(hang[k], hang[k + 1], 0.45), i === 1 ? 0.035 : 0.022, i === 1 ? C.copper : C.steel, false); };
  if (!plantG || !home) { // a part on its own
    ARMS.forEach(([x, y], i) => between(pylons.map((p) => w(p, V(x, y, 0))), i));
    for (const h of hubs) { const r = rotor(BLADES); r.position.copy(h); r.rotation.z = 0.3; root.add(r); }
    if (L.yard) {
      const t = put(transformer(L.yard.transformer[3]), L.yard.transformer), y = put(gantry(), L.yard.gantry);
      t.userData.high.forEach((p, i) => string(sag(w(t, p), w(y, y.userData.hooks[i]), 0.12), 0.03, C.copper, false));
    }
    if (L.reach) for (const [x, y] of ARMS) for (const z of [-4.4, 4.4]) string(sag(w(pylons[0], V(x, y, 0)), w(pylons[0], V(x, y - 0.25, z)), 0.18), 0.03, C.copper, false); // wires running off both ways
    if (!home && poles.length) for (const x of [-0.42, 0.42]) for (let k = 0; k < poles.length - 1; k++) string(sag(w(poles[k], V(x, 2.46, 0)), w(poles[k + 1], V(x, 2.46, 0)), 0.15), 0.03, C.copper, false);
    if (home) { const a = w(poles[0], V(0.42, 2.46, 0)); string(sag(a, w(home, home.userData.in), 0.2), 0.035, C.copper, false); }
    return { root, line, hubs, names: [], home: home && w(home, V(0, 1.2, 1.6)) };
  }
  const field = put(ground_(), L.ground); field.scale.setScalar(L.ground[3]); field.updateMatrixWorld(true);
  const start = w(plantG, plantG.userData.out), upright = kind === 'tall', end = w(st, upright ? st.userData.out : st.userData.in); // upright, the wire comes and goes on the same side
  ARMS.forEach(([x, y], i) => {
    const hang = pylons.map((p) => w(p, V(x, y, 0))), main = i === 1, all = [start, ...hang, end];
    for (let k = 0; k < all.length - 1; k++) string(sag(all[k], all[k + 1], k ? 0.45 : 0.25), main ? 0.035 : 0.022, main ? C.copper : C.steel, main);
  });
  // through the control room, then down the street to the house
  const corner = w(st, V(3.3, 1.9, 1.12)), mid = upright ? corner : w(st, st.userData.out); string(upright ? [end, corner] : [end, w(st, V(1.2, 1.9, 1.12)), w(st, V(2.2, 1.9, 1.12)), corner, mid], 0.035, C.copper, true);
  const street = [mid, ...poles.map((p) => w(p, V(0.42, 2.46, 0))), w(home, home.userData.in)];
  for (let k = 0; k < street.length - 1; k++) string(sag(street[k], street[k + 1], 0.2), 0.035, C.copper, true);
  line.push(w(home, home.userData.meter));
  // the box round each part's windows, so each can be lit in turn
  const boxed = (g) => { const b = []; g.traverse((o) => { if (o.material?.userData?.lit) { o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) b.push(o.localToWorld(V(x, y, z))); } }); return b; };
  return { root, line, hubs, lit: { make: boxed(plantG), keep: boxed(st), pay: boxed(home), run: boxed(hallG) }, lands: L.lands.map(([x, z, a, b]) => [V(x - a, 0, z), V(x + a, 0, z), V(x, 0, z + b)]), tops: [plantG, pylons[0], st, home, hallG].map((g, i) => w(g, V(0, [5.8, 4.6, 3.8, 3.8, 4.4][i], 0))), names: L.names.map(([x, z]) => V(x, 0, z)), field: w(field, V(0, 0.4, 0)), floods: field.userData.lamps.map((p) => w(field, p)), home: w(home, V(0, 1.2, 1.6)), stops: { plant: start, pylon: w(pylons[1], V(1.25, 2.88, 0)), storage: end, meter: w(home, home.userData.meter) } };
}
