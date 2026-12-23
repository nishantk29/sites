// Power: the rotor of a gas turbine, on two bearings. It spins up as it arrives and coasts to a stop.
import * as THREE from 'three';
import { std, metal, mesh, clamp } from './kit.js';

function blade(len, chord, twist, thick) {
  // a thin curved aerofoil that twists from root to tip
  const nu = 10, nv = 8, pos = [], idx = [];
  for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, x = (u - 0.5) * chord * (1 - v * 0.15), t = thick * 4 * Math.sqrt(u) * (1 - u) * (1 - v * 0.6), cam = 0.22 * chord * 4 * u * (1 - u);
    const a = twist[0] + (twist[1] - twist[0]) * v, y = cam + s * t / 2; pos.push(x * Math.cos(a) - y * Math.sin(a), v * len, x * Math.sin(a) + y * Math.cos(a));
  }
  const n = (nu + 1) * (nv + 1), at = (i, j, k) => k * n + j * (nu + 1) + i;
  for (let k = 0; k < 2; k++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k)]; k ? idx.push(q[0], q[1], q[2], q[1], q[3], q[2]) : idx.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function rotor() {
  const g = new THREE.Group(), spin = new THREE.Group();
  const steel = metal('#cfd3d6', 0.26), bright = metal('#e4e6e7', 0.18, { side: THREE.DoubleSide }), hot = metal('#c58a5c', 0.3, { side: THREE.DoubleSide }), dark = metal('#6d7378', 0.38);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), S = new THREE.Vector3(1, 1, 1);
  const stage = (x, hub, tip, count, chord, twist, mat, w) => {
    const d = mesh(new THREE.CylinderGeometry(hub, hub, w, 72), dark, x, 0, 0); d.rotation.z = Math.PI / 2; spin.add(d);
    const b = new THREE.InstancedMesh(blade(tip - hub, chord, twist, chord * 0.11), mat, count); b.castShadow = b.receiveShadow = true;
    for (let i = 0; i < count; i++) { Q.setFromAxisAngle(X, i / count * Math.PI * 2 + x); const p = new THREE.Vector3(0, hub - 0.01, 0).applyQuaternion(Q); p.x = x; b.setMatrixAt(i, M.compose(p, Q, S)); }
    spin.add(b);
  };
  // compressor: many small stages, shrinking as the air is squeezed
  const N = 11; for (let i = 0; i < N; i++) { const t = i / (N - 1); stage(-1.62 + t * 1.55, 0.38 + t * 0.2, 0.96 - t * 0.2, Math.round(24 + t * 22), 0.17 - t * 0.075, [0.65, 1.05], bright, 0.085 - t * 0.02); }
  // turbine: few large stages, growing as the gas expands
  for (let i = 0; i < 4; i++) stage(0.78 + i * 0.27, 0.56 - i * 0.03, 0.82 + i * 0.09, 46 - i * 5, 0.17 + i * 0.012, [-0.35, -0.95], hot, 0.13);
  const prof = [[0.12, -2.35], [0.12, -2.2], [0.24, -2.2], [0.24, -2.08], [0.13, -2.08], [0.13, -1.85], [0.3, -1.76], [0.33, -1.7], [0.33, -1.6], [0.52, -0.05], [0.42, 0.06], [0.36, 0.16], [0.36, 0.55], [0.44, 0.68], [0.44, 1.65], [0.3, 1.75], [0.13, 1.85], [0.13, 2.25], [0, 2.25]].map(([r, y]) => new THREE.Vector2(r, y));
  const shaft = mesh(new THREE.LatheGeometry(prof, 80), steel); shaft.rotation.z = -Math.PI / 2; spin.add(shaft);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), dark, -2.14, Math.cos(a) * 0.19, Math.sin(a) * 0.19); b.rotation.z = Math.PI / 2; spin.add(b); }
  spin.position.y = 1.2; g.add(spin);
  // bearings
  const iron = std('#143c39', { roughness: 0.45, metalness: 0.35 });
  for (const x of [-1.96, 2.02]) {
    const s = new THREE.Shape(); s.moveTo(-0.42, 0); s.lineTo(0.42, 0); s.lineTo(0.42, 0.1); s.lineTo(0.26, 0.16); s.lineTo(0.23, 1.2); s.absarc(0, 1.2, 0.23, 0, Math.PI); s.lineTo(-0.26, 0.16); s.lineTo(-0.42, 0.1); const o = new THREE.Path(); o.absarc(0, 1.2, 0.135, 0, Math.PI * 2, true); s.holes.push(o);
    const p = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 32 }), iron, x - 0.07, 0, 0); p.rotation.y = Math.PI / 2; g.add(p);
  }
  g.scale.setScalar(0.9); g.rotation.y = -0.62;
  return { group: g, height: 2.1, act: (t) => { spin.rotation.x = 9 * (1 - (1 - clamp(t)) ** 3); } };
}
