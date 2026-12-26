// The front page's picture: one small country at dusk, with one line running through it from the power plant to a lamp in
// a house. Two arrangements of the same buildings, one upright for a phone and one wide. render.mjs draws it.
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LatheGeometry,
  Mesh, MeshStandardMaterial, TubeGeometry, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new Vector3(x, y, z);
const mat = (color, roughness = 0.75, metalness = 0, more = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...more });
export const glow = mat(0x26342f, 0.35, 0.1); // windows: dark until the power arrives
glow.userData.lit = 0xffc35a;
const C = {
  cream: mat(0xece3d0), white: mat(0xf5f1e6), clay: mat(0xd9764a), roof: mat(0xb8492f), slate: mat(0x4b5f66), teal: mat(0x2f7d80, 0.5, 0.2), steel: mat(0xc9d2d2, 0.35, 0.6),
  dark: mat(0x2c3a38, 0.6), copper: mat(0xe08a4a, 0.35, 0.7), grass: mat(0x1d5a48, 1), road: mat(0x2b6a57, 1), leaf: mat(0x3f8f63, 0.9), leaf2: mat(0x2f7a57, 0.9), trunk: mat(0x7a5a40, 0.9),
  gold: mat(0xf0b63c, 0.45, 0.3), red: mat(0xc8322b, 0.6), panel: mat(0x3568b8, 0.35, 0.1), land: mat(0x2f8a68, 1), pitch: mat(0x4fae6a, 1),
};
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

function plant() {
  const g = new Group();
  box(g, 4.4, 2.1, 2.6, C.cream, 0, 0, 0); box(g, 4.6, 0.22, 2.8, C.teal, 0, 2.1, 0); box(g, 2, 1.2, 2, C.white, -0.8, 2.3, 0); box(g, 2.15, 0.16, 2.15, C.teal, -0.8, 3.5, 0);
  for (let i = 0; i < 5; i++) window_(g, -1.7 + i * 0.85, 0.9, 1.3, 0.45, 0.6);
  lathe(g, [[0.44, 0], [0.34, 5.6], [0.4, 5.62], [0.4, 5.8], [0.26, 5.8], [0.26, 5]], C.white, 1.45, 0, -0.5); for (const y of [4.6, 5.2]) lathe(g, [[0.375, 0], [0.37, 0.3]], C.red, 1.45, y, -0.5);
  // the cooling tower
  const t = []; for (let i = 0; i <= 24; i++) { const h = i / 24; t.push([1.75 - 0.95 * Math.sin(Math.min(1, h * 1.12) * Math.PI / 2) + 0.25 * Math.max(0, h - 0.75) * 4 * 0.35, h * 4.3]); }
  t.push([0.84, 4.32], [0.8, 3.4]); lathe(g, t, C.white, -3.9, 0, -0.5);
  // the transformer the line starts from
  box(g, 1, 0.9, 0.7, C.teal, 3.1, 0.1, 0.6); for (const x of [2.8, 3.1, 3.4]) lathe(g, [[0.07, 0], [0.12, 0.1], [0.07, 0.18], [0.12, 0.28], [0.05, 0.45], [0, 0.45]], C.copper, x, 1, 0.6);
  g.userData.out = V(3.1, 1.45, 0.6);
  return g;
}
function turbine(h = 5) { const g = new Group(); lathe(g, [[0.17, 0], [0.09, h]], C.white, 0, 0, 0); box(g, 0.3, 0.28, 0.7, C.white, 0, h - 0.05, 0.05, 0.1); g.userData.hub = V(0, h + 0.09, 0.45); return g; }
export function rotor(r = 2) {
  const g = new Group();
  for (let k = 0; k < 3; k++) { const b = new Group(); lathe(b, [[0.001, 0], [0.07, 0.05], [0.13, r * 0.22], [0.08, r * 0.6], [0.015, r]], C.white, 0, 0, 0).scale.z = 0.35; b.rotation.z = k * Math.PI * 2 / 3; g.add(b); }
  add(g, new IcosahedronGeometry(0.15, 3), C.white); return g;
}
function pylon(h = 4.6) {
  const g = new Group(), w = 0.72, m = C.steel, at = (sx, sz, y) => { const k = w * (1 - y / h * 0.8); return V(sx * k, y, sz * k); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, at(sx, sz, 0), at(sx, sz, h), 0.045, m);
  const ys = [0, 1.1, 2.1, 2.95, 3.65, h];
  for (let i = 0; i < ys.length - 1; i++) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { rod(g, at(...a, ys[i]), at(...b, ys[i + 1]), 0.024, m); rod(g, at(...b, ys[i]), at(...a, ys[i + 1]), 0.024, m); }
  for (const [y, l] of [[3.2, 1.25], [4.1, 0.95]]) { for (const s of [-1, 1]) { rod(g, V(0, y + 0.28, 0), V(s * l, y, 0), 0.035, m); rod(g, V(0, y, 0), V(s * l, y, 0), 0.035, m); rod(g, V(s * l, y, 0), V(s * l, y - 0.32, 0), 0.045, C.copper); } }
  return g;
}
export const ARMS = [[-1.25, 2.88], [1.25, 2.88], [-0.95, 3.78], [0.95, 3.78]];
function storage() { // containers of batteries and the control room that keeps supply and use level
  const g = new Group();
  for (let i = 0; i < 3; i++) { box(g, 1, 1.15, 2.6, C.white, -2.4 + i * 1.3, 0.1, 0, 0.06); box(g, 0.7, 0.16, 0.8, C.steel, -2.4 + i * 1.3, 1.25, -0.5, 0.03); box(g, 0.7, 0.16, 0.8, C.steel, -2.4 + i * 1.3, 1.25, 0.6, 0.03); for (let k = 0; k < 4; k++) box(g, 0.5, 0.13, 0.06, glow, -2.4 + i * 1.3, 0.3 + k * 0.21, 1.31, 0.01); }
  box(g, 2.5, 1.7, 2, C.cream, 2.2, 0, 0); box(g, 2.7, 0.18, 2.2, C.teal, 2.2, 1.7, 0); box(g, 1.9, 0.62, 0.08, glow, 2.2, 0.75, 1, 0.02);
  // a dial on the roof: the needle has to stay in the middle
  const d = add(g, new CylinderGeometry(0.95, 0.95, 0.22, 48), C.gold, 2.2, 2.85, 0.5); d.rotation.x = Math.PI / 2 - 0.25; const f = add(g, new CylinderGeometry(0.82, 0.82, 0.24, 48), C.white, 2.2, 2.86, 0.515); f.rotation.x = Math.PI / 2 - 0.25;
  const face = new Group(); face.position.set(2.2, 2.89, 0.645); face.rotation.x = -0.25; g.add(face);
  for (let k = -3; k <= 3; k++) { const a = k * 0.42, t = box(face, 0.05, k ? 0.14 : 0.2, 0.02, k ? C.dark : C.teal, 0, 0, 0, 0.005); t.position.set(Math.sin(a) * 0.65, Math.cos(a) * 0.65, 0); t.rotation.z = -a; }
  const n = box(face, 0.07, 0.72, 0.03, C.red, 0, 0, 0.02, 0.01); n.position.y = 0.26;
  box(g, 0.2, 0.3, 0.2, C.dark, 2.2, 1.8, 0.3);
  for (const x of [1.15, 3.25]) { rod(g, V(x, 1.85, -0.5), V(x, 2.35, -0.5), 0.07, C.copper); }
  g.userData.in = V(1.15, 2.4, -0.5); g.userData.out = V(3.25, 2.4, -0.5);
  return g;
}
function pole(h = 2.5) { const g = new Group(); rod(g, V(0, 0, 0), V(0, h, 0), 0.07, C.trunk); rod(g, V(-0.5, h - 0.25, 0), V(0.5, h - 0.25, 0), 0.05, C.trunk); for (const x of [-0.42, 0.42]) rod(g, V(x, h - 0.22, 0), V(x, h - 0.06, 0), 0.05, C.white); return g; }
function house(big, roof = C.roof, wall = C.cream) {
  const g = new Group(), s = big ? 1.55 : 1;
  box(g, 2 * s, 1.35 * s, 1.6 * s, wall, 0, 0, 0); gable(g, 2.3 * s, 0.95 * s, 1.95 * s, roof, 0, 1.35 * s, 0); box(g, 0.3 * s, 0.8 * s, 0.3 * s, C.clay, 0.6 * s, 1.55 * s, -0.25 * s);
  if (big) {
    box(g, 0.6, 1.15, 0.1, C.teal, 0.2, 0, 1.24, 0.02); window_(g, -0.6, 0.75, 1.24, 0.6, 0.75); window_(g, 1.02, 0.75, 1.24, 0.6, 0.75);
    // the meter, and the pole above it that the street's wire comes in on
    const m = add(g, new CylinderGeometry(0.27, 0.27, 0.16, 32), C.steel, -1.3, 1.1, 1.3); m.rotation.x = Math.PI / 2; const f = add(g, new CylinderGeometry(0.2, 0.2, 0.2, 32), C.gold, -1.3, 1.1, 1.31); f.rotation.x = Math.PI / 2;
    g.userData.in = V(-1.3, 3.3, 1.38); g.userData.meter = V(-1.3, 1.1, 1.42); rod(g, V(-1.3, 3.3, 1.38), V(-1.3, 1.3, 1.38), 0.05, C.steel);
  } else { box(g, 0.36, 0.7, 0.08, C.teal, 0, 0, 0.81, 0.02); window_(g, -0.6, 0.5, 0.8, 0.36, 0.4); window_(g, 0.6, 0.5, 0.8, 0.36, 0.4); }
  return g;
}
function hall() { // where the rules are made
  const g = new Group();
  for (let i = 0; i < 3; i++) box(g, 4.6 - i * 0.3, 0.16, 3 - i * 0.3, C.white, 0, i * 0.16, 0, 0.02);
  box(g, 3.3, 1.7, 1.7, C.cream, 0, 0.48, -0.25); for (let i = 0; i < 6; i++) lathe(g, [[0.17, 0], [0.13, 0.08], [0.11, 1.55], [0.17, 1.65], [0.17, 1.7]], C.white, -1.45 + i * 0.58, 0.48, 0.95);
  box(g, 3.7, 0.24, 2.5, C.white, 0, 2.18, 0.1, 0.03); const p = gable(g, 2.5, 0.62, 3.5, C.white, 0, 2.42, 0.1); p.rotation.y = Math.PI / 2;
  lathe(g, [[0.72, 0], [0.72, 0.5], [0.8, 0.52], [0.76, 0.75], [0.62, 1], [0.38, 1.2], [0.1, 1.3], [0.08, 1.6], [0, 1.62]], C.teal, 0, 2.75, -0.35);
  for (const x of [-0.87, -0.29, 0.29, 0.87]) box(g, 0.22, 0.8, 0.06, glow, x, 0.8, 0.62, 0.01);
  return g;
}
function ground_() { // a football ground with its floodlights
  const g = new Group(), w = 2.5, d = 1.7;
  box(g, w, 0.08, d, C.pitch, 0, 0, 0, 0.02);
  for (const s of [-1, 1]) { box(g, w + 0.8, 0.55, 0.34, C.red, 0, 0, s * (d / 2 + 0.25), 0.04); box(g, 0.34, 0.55, d, C.red, s * (w / 2 + 0.25), 0, 0, 0.04); box(g, 0.02, 0.03, d, C.white, s * 0, 0.07, 0, 0.004); box(g, w + 0.9, 0.08, 0.42, C.white, 0, 0.72, s * (d / 2 + 0.3), 0.02); }
  g.userData.lamps = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = V(x * (w / 2 + 0.5), 0, z * (d / 2 + 0.5)); rod(g, a, a.clone().setY(2), 0.04, C.steel); box(g, 0.4, 0.26, 0.08, C.white, a.x, 1.95, a.z, 0.02); g.userData.lamps.push(a.clone().setY(2.08)); }
  return g;
}
// a transformer in its yard: a tank with cooling fins, and tall insulators on top. The high side is the taller three.
function transformer(high = 1.1) {
  const g = new Group();
  box(g, 2.5, 0.16, 1.9, C.white, 0, 0, 0, 0.03); box(g, 1.7, 1.35, 1, C.teal, 0, 0.16, 0); box(g, 1.85, 0.12, 1.15, C.slate, 0, 1.5, 0, 0.03);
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
function tree(s, m) { const g = new Group(); rod(g, V(0, 0, 0), V(0, 0.4 * s, 0), 0.06 * s, C.trunk); const a = add(g, new IcosahedronGeometry(0.42 * s, 3), m, 0, 0.8 * s, 0); a.scale.y = 1.25; return g; }
function panels() { const g = new Group(); for (let r = 0; r < 3; r++) { const p = box(g, 2.6, 0.06, 0.62, C.panel, 0, 0, 0, 0.02); p.position.set(0, 0.42, r * 1.3); p.rotation.x = 0.55; box(g, 0.08, 0.4, 0.08, C.steel, -0.9, 0, r * 1.3); box(g, 0.08, 0.4, 0.08, C.steel, 0.9, 0, r * 1.3); } return g; }

// where everything stands: [x, z, turn]
export const LAYOUT = {
  tall: {
    size: [9, 11.7], eye: { el: 0.62, az: 0.0, target: [0, 0.9, 1.3], span: 19.4 },
    plant: [-2.7, -11.2, 0.3], turbines: [[3.7, -15.2, 4.2], [7.3, -13.8, 4.7]], panels: null,
    pylons: [[2.9, -9, 0.75], [6.9, -6.2, 0.15], [2.8, -3.4, -0.9]], storage: [-4.6, 1.2, 0.3], poles: [[1, 4.6, 0.8], [2.4, 7.7, 0.9]], house: [4.9, 11.3, -0.3], hall: [-4.3, 11.9, 0.35],
    homes: [], ground: [6.4, 4.2, 0.2, 0.9],
    trees: [[-8.7, -9.6, 1.2], [-8.7, -0.6, 1.1], [7.6, 9.2, 1], [-7.5, 9, 1.1], [-0.5, 8.6, 1.1], [0.2, 9.2, 0.8], [8.5, -8.8, 1.2], [7.8, -9.4, 0.9]],
    lands: [[-3.3, -10.8, 6, 3.3], [4.9, -6.2, 4.3, 4], [-4.5, 1.8, 4.5, 2.7], [4.8, 11.4, 3.2, 2.8], [-4.3, 12.2, 3.5, 2.8]],
    names: [[-5.6, -6.9], [4.9, -1.7], [-4.9, 5], [4.8, 14.9], [-4.3, 15.6]],
  },
  wide: {
    size: [20, 8.6], eye: { el: 0.48, az: 0.0, target: [0, 1.5, -1.2], span: 37 },
    plant: [-11.7, -4, 0.3], turbines: [[-7.6, -9.6, 4.4], [-4.6, -11, 4.4]], panels: [-9.9, -0.9, 0.3],
    pylons: [[-5.4, -2.4, 1.35], [-1.6, -4.4, 1.45], [2, -3, 1.15]], storage: [5.4, 0.2, 0.25], poles: [[9.5, 2.2, 1.4]], house: [13.4, 1.4, -0.3], hall: [11, -8.4, -0.3],
    homes: [], ground: [-5.2, 7.4, 0.25, 1],
    trees: [[-16.4, -1.8, 1.2], [-17, -1, 0.9], [15.9, 2.9, 1.2], [16.3, 2, 0.9], [-14.6, 6.4, 1.2], [-13.8, 7, 0.9], [1.3, 1, 1]],
    lands: [[-11.8, -2.6, 5.9, 4.3], [-1.6, -3.2, 5.2, 2.9], [5.4, 0.6, 4.6, 2.7], [13.4, 1.7, 3.7, 2.7], [11, -7.9, 4.2, 2.6]],
    names: [[-11.8, 3.2], [-1.2, 0.6], [5.5, 4.7], [13.4, 5.8], [5.9, -10.8]],
  },
};
const sag = (a, b, s, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * s * t * (1 - t), a.z + (b.z - a.z) * t); });

// One part on its own, for the band about it further down the page.
const LONE = { panels: null, turbines: [], homes: [], trees: [], names: [], size: [10, 8] };
Object.assign(LAYOUT, {
  make: { ...LONE, eye: { el: 0.42, az: 0, target: [0, 2.1, 0], span: 15.4 }, plant: [-0.6, -1, 0.3], panels: [1.7, 1.5, 0.3], turbines: [[4.6, -2.2, 4.6]], lands: [[-0.2, 0.2, 6.9, 4.6]], trees: [[-4.9, 2, 1.2], [-4.2, 2.7, 0.9]] },
  move: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.9, 0], span: 15.4 }, pylons: [[-4.7, 1.2, 1.05], [0.2, -0.6, 1.25], [4.9, -1.6, 1.35]], lands: [[0, 0, 6.9, 4]], trees: [[2.7, 1.7, 1.2], [3.5, 2.3, 0.9], [-2.2, -1.9, 1]] },
  keep: { ...LONE, eye: { el: 0.42, az: 0, target: [0, 1.2, 0], span: 11.4 }, storage: [-0.3, 0, 0.3], lands: [[0, 0.2, 5, 3.2]], trees: [[-4, 1.2, 0.9]] },
  pay: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.4, 0], span: 10 }, house: [0.6, 0, -0.3], poles: [[-3.3, 0.6, 1.4]], lands: [[-0.2, 0.2, 4.5, 3]], trees: [[3.3, -0.6, 1.2], [3.4, 0.6, 0.8]] },
  run: { ...LONE, eye: { el: 0.36, az: 0, target: [0, 1.7, 0], span: 10 }, hall: [0, 0, 0.35], lands: [[0, 0.2, 4.4, 3.2]], trees: [[-3.5, 0.6, 1.1], [3.3, -0.9, 1.2]] },
});

// The path page's six stops, all to one scale, so the tower looks as tall beside the house as it is.
const STOP = { ...LONE, size: [10, 7.4], eye: { el: 0.36, az: 0, target: [0, 1.95, 0], span: 9.6 }, lands: [[0, 0.2, 4.3, 2.8]] };
Object.assign(LAYOUT, {
  'stop-make': { ...STOP, eye: { ...STOP.eye, target: [-0.6, 2.35, 0], span: 11.4 }, plant: [0.5, -0.5, 0.25], lands: [[-0.5, 0, 5.2, 3.2]] },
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
  const plantG = L.plant && put(plant(), L.plant), pylons = (L.pylons ?? []).map((p) => put(pylon(), p)), st = L.storage && put(storage(), L.storage), poles = (L.poles ?? []).map((p) => put(pole(), p)), home = L.house && put(house(true), L.house), hallG = L.hall && put(hall(), L.hall);
  L.homes.forEach(([x, z, r, k]) => put(house(false, k ? C.slate : C.roof, k ? C.white : C.cream), [x, z, r])); if (L.panels) put(panels(), L.panels);
  L.lands.forEach(([x, z, a, b]) => { add(root, new CylinderGeometry(1, 1.015, 0.3, 128), C.land, x, -0.15, z).scale.set(a, 1, b); });
  L.trees.forEach(([x, z, s], i) => put(tree(s, i % 2 ? C.leaf : C.leaf2), [x, z]));
  const hubs = L.turbines.map(([x, z, h]) => w(put(turbine(h), [x, z, 0]), V(0, h + 0.09, 0.45)));
  const line = [];
  const string = (pts, r, m, keep) => { add(root, new TubeGeometry(new CatmullRomCurve3(pts), pts.length * 3, r, 6), m).receiveShadow = false; if (keep) line.push(...(line.length ? pts.slice(1) : pts)); };
  const between = (hang, i) => { for (let k = 0; k < hang.length - 1; k++) string(sag(hang[k], hang[k + 1], 0.45), i === 1 ? 0.035 : 0.022, i === 1 ? C.copper : C.steel, false); };
  if (!plantG || !home) { // a part on its own
    ARMS.forEach(([x, y], i) => between(pylons.map((p) => w(p, V(x, y, 0))), i));
    for (const h of hubs) { const r = rotor(1.75); r.position.copy(h); r.rotation.z = 0.3; root.add(r); }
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
  const boxed = (g) => { const b = []; g.traverse((o) => { if (o.material === glow) { o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) b.push(o.localToWorld(V(x, y, z))); } }); return b; };
  return { root, line, hubs, lit: { make: boxed(plantG), keep: boxed(st), pay: boxed(home), run: boxed(hallG) }, lands: L.lands.map(([x, z, a, b]) => [V(x - a, 0, z), V(x + a, 0, z), V(x, 0, z + b)]), tops: [plantG, pylons[0], st, home, hallG].map((g, i) => w(g, V(0, [5.8, 4.6, 3.8, 3.8, 4.4][i], 0))), names: L.names.map(([x, z]) => V(x, 0, z)), field: w(field, V(0, 0.4, 0)), floods: field.userData.lamps.map((p) => w(field, p)), home: w(home, V(0, 1.2, 1.6)), stops: { plant: start, pylon: w(pylons[1], V(1.25, 2.88, 0)), storage: end, meter: w(home, home.userData.meter) } };
}
