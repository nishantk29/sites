// The real machines from the seven machine pages, small enough to stand in the front page's picture: the same gas plant,
// wind turbines, solar rows and batteries a visitor meets when they tap a part.
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { FLOOR } from '../../film/src/scene.js';
import { LOOK } from '../src/gas.js';
import { buildParts } from '../src/parts.js';
import { N, PLANT_LOOK, buildPlant } from '../src/cc-scene.js';
import { AXIS, BLADE, HUB, WD, buildWind } from '../src/wd-scene.js';
import { BT, LEVELS, buildBattery } from '../src/bt-scene.js';
import { SL, buildSolar } from '../src/sl-scene.js';

const cells = Array.from({ length: LEVELS }, (_, k) => BT.CELL + k);
const LOOKS = {
  ...LOOK, ...PLANT_LOOK,
  [WD.BLADE]: [0xe6e4de, 0.04, 0.34], [WD.SHELL]: [0xd5d3cc, 0.08, 0.4], [WD.TOWER]: [0xcfcdc6, 0.1, 0.46],
  [BT.BOX]: [0xdcdad2, 0.15, 0.46], [BT.RACK]: [0x4a505a, 0.6, 0.5], [BT.SAND]: [0x8a8172, 0, 0.98], ...Object.fromEntries(cells.map((id) => [id, [0x101216, 0.1, 0.8]])),
  [SL.CELL]: [0x1c4a98, 0.4, 0.3], [SL.FRAME]: [0x8b929d, 1, 0.48], [SL.STRIP]: [0xdfe4ea, 1, 0.24], [SL.BACK]: [0xe8e6df, 0.02, 0.6], [SL.ROWGLASS]: [0x1c4a98, 0.4, 0.3],
};
// what lights up when its turn comes, and in what colour
const LIT = { [N.TUBEHOT]: [0xff7a2a, 0.9], [N.TUBEWARM]: [0xff7a2a, 0.35], ...Object.fromEntries(cells.map((id) => [id, [0x35f0a0, 1.3]])) };

const made = new Map();
const material = (id) => {
  if (!made.has(id)) {
    const [color, metalness, roughness] = LOOKS[id] ?? [0x6f7884, 0.85, 0.42], m = new MeshStandardMaterial({ color, metalness: Math.min(metalness, 0.8), roughness });
    if (LIT[id]) [m.userData.lit, m.userData.power] = LIT[id];
    made.set(id, m);
  }
  return made.get(id);
};
export const lights = () => [...made.values()].filter((m) => m.userData.lit);

/** Pieces of a machine as one three.js group standing on the ground, `size` times its own scale. */
function stand(parts, size, { cx = 0, cz = 0, mirror = false, turn = 0, lean = 0 } = {}) {
  const g = new Group(), inner = g.add(new Group()).children[0];
  for (const p of parts) {
    const by = p.groups ?? new Map();
    if (p.mesh) { const d = p.mesh.data(); for (let i = 0; i < d.length; i += 7) { let a = by.get(d[i + 6]); if (!a) by.set(d[i + 6], (a = [])); for (let k = 0; k < 6; k++) a.push(d[i + k]); } }
    const piece = new Group(); piece.position.set(...(p.at ?? [0, 0, 0])); if (p.tracks) piece.rotation.z = lean; inner.add(piece);
    for (const [id, a] of by) {
      const n = a.length / 6, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = a[i * 6 + k]; nor[i * 3 + k] = a[i * 6 + 3 + k]; }
      const geo = new BufferGeometry(); geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new Float32BufferAttribute(nor, 3));
      const m = new Mesh(geo, material(id)); m.castShadow = m.receiveShadow = true; piece.add(m);
    }
  }
  inner.position.set(-cx, -FLOOR, -cz);
  g.scale.set(mirror ? -size : size, size, size); g.rotation.y = turn;
  return new Group().add(g);
}

/** The combined-cycle gas plant, cut open as on its own page. Its transformer, where the line starts, is on the right. */
export const gasPlant = (size = 0.175) => stand([...buildParts({ stack: false }), ...buildPlant()], size, { cx: 5.3, cz: 2.6, mirror: true });
/** A turbine without its blades, facing us, its hub h above the ground. */
export function windTower(h) {
  const size = h / (AXIS - FLOOR), g = stand(buildWind().filter((p) => ['tower', 'nacelle'].includes(p.part)), size, { turn: Math.PI / 2 });
  const lid = new Mesh(new CylinderGeometry(1.6 * size, 1.95 * size, 0.7 * size, 48), material(WD.SHELL)); lid.rotation.x = Math.PI / 2; lid.position.set(0, h - 0.25 * size, 3.1 * size); lid.castShadow = true; g.add(lid); // closes the front, behind the hub
  g.userData.hub = [0, h, -HUB[0] * size + 0.05]; return g;
}
export const windBlades = (r) => { const g = stand(buildWind().filter((p) => p.part === 'blades').map((p) => ({ ...p, at: [0, FLOOR, 0] })), r / BLADE, { turn: Math.PI / 2 }); return g; };
export const batteries = (size = 0.2) => stand(buildBattery().filter((p) => ['racks', 'cells', 'cooling'].includes(p.part) && p.layer !== 'cover'), size, { cz: -3.6 });
export const solarRows = (size = 0.15) => stand(buildSolar().filter((p) => p.part === 'rows'), size, { cx: -4.5, cz: -5, turn: Math.PI / 2 + 0.12, lean: 0.22 });
