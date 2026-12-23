// One object per device group, built from simple rounded solids. draw.js photographs them with a gloss finish.
// Parts are painted 'body' (white), 'ink' (charcoal) or, with mark, the accent.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const HALF = Math.PI / 2;
function kit() {
  const g = new THREE.Group();
  const add = (geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, mark = false, ink = false, parent = g } = {}) => {
    const m = new THREE.Mesh(geo);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.userData.paint = mark ? 'accent' : ink ? 'ink' : 'body'; parent.add(m); return m;
  };
  const box = (w, h, d, x, y, z, o = {}) => add(new RoundedBoxGeometry(w, h, d, 8, Math.min(o.r ?? 0.05, w / 2, h / 2, d / 2)), x, y, z, o);
  // A cylinder with rounded rims, turned from one profile so no hard step shows.
  const cyl = (r, h, x, y, z, o = {}) => {
    const top = o.top ?? r, e = Math.min(0.06, r / 3, top / 3, h / 3), pts = [new THREE.Vector2(0, -h / 2)];
    for (let i = 0; i <= 8; i++) { const a = -HALF + (i / 8) * HALF; pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, -h / 2 + e + Math.sin(a) * e)); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * HALF; pts.push(new THREE.Vector2(top - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e)); }
    pts.push(new THREE.Vector2(0, h / 2));
    return add(new THREE.LatheGeometry(pts, 96), x, y, z, o);
  };
  const ring = (r, t, x, y, z, o = {}) => add(new THREE.TorusGeometry(r, t, 32, 128, o.arc ?? Math.PI * 2), x, y, z, o);
  const ball = (r, x, y, z, o = {}) => add(new THREE.SphereGeometry(r, 64, 48), x, y, z, o);
  // A side profile pushed through a width.
  const slab = (points, depth, o = {}) => {
    const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const bevel = Math.min(o.bevel ?? 0.12, depth * 3);
    return add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel / 2, bevelThickness: bevel, bevelSegments: 8, curveSegments: 32 }), 0, 0, -depth / 2, o);
  };
  return { g, add, box, cyl, ring, ball, slab };
}

export const OBJECTS = {
  cars() {
    const k = kit();
    k.slab([[-2, 0.45], [-2, 0.95], [-1.35, 1.05], [-0.7, 1.08], [0.9, 1.05], [1.95, 0.85], [2.05, 0.45]], 1.5);
    k.slab([[-1.45, 1.05], [-1.05, 1.68], [0.25, 1.68], [0.95, 1.05]], 1.36);
    for (const z of [0.74, -0.74]) {
      k.slab([[-1.2, 1.14], [-0.94, 1.56], [-0.38, 1.56], [-0.38, 1.14]], 0.02, { ink: true, bevel: 0.02 }).position.z = z + Math.sign(z) * 0.03;
      k.slab([[-0.22, 1.14], [-0.22, 1.56], [0.2, 1.56], [0.66, 1.14]], 0.02, { ink: true, bevel: 0.02 }).position.z = z + Math.sign(z) * 0.03;
      for (const x of [-1.3, 1.3]) { k.cyl(0.46, 0.3, x, 0.42, z + Math.sign(z) * 0.1, { rx: HALF, ink: true }); k.cyl(0.24, 0.34, x, 0.42, z + Math.sign(z) * 0.11, { rx: HALF }); k.cyl(0.07, 0.38, x, 0.42, z + Math.sign(z) * 0.11, { rx: HALF, ink: true }); }
    }
    for (const z of [0.5, -0.5]) k.box(0.1, 0.16, 0.34, 2.08, 0.74, z, { mark: true });
    return { g: k.g, view: [0.9, 0.5, 1.5] };
  },
  phones() {
    const k = kit();
    k.box(1.5, 3, 0.16, -0.35, 0, 0, { r: 0.08 }); k.box(1.34, 2.72, 0.04, -0.35, 0, 0.1, { r: 0.02, ink: true }); k.box(0.42, 0.1, 0.04, -0.35, 1.22, 0.13);
    k.box(0.06, 0.4, 0.1, 0.43, 0.5, 0);
    k.cyl(0.62, 0.3, 1.05, -0.85, 0.3, { rx: HALF }); k.cyl(0.5, 0.06, 1.05, -0.85, 0.48, { rx: HALF, mark: true });
    k.box(0.6, 0.6, 0.12, 1.05, 0.0, 0.28, { ink: true }); k.box(0.6, 0.6, 0.12, 1.05, -1.7, 0.28, { ink: true });
    return { g: k.g, view: [0.5, 0.25, 1.7] };
  },
  computers() {
    const k = kit();
    k.box(3.2, 0.16, 2.1, 0, 0, 0);
    const lid = new THREE.Group(); lid.position.set(0, 0.08, -1.02); lid.rotation.x = -0.22; k.g.add(lid);
    k.box(3.2, 2.05, 0.1, 0, 1.02, 0, { parent: lid }); k.box(2.95, 1.8, 0.03, 0, 1.04, 0.07, { parent: lid, ink: true });
    k.box(0.9, 0.12, 0.03, -0.65, 1.55, 0.1, { parent: lid, mark: true });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) k.box(0.2, 0.05, 0.2, -1.3 + c * 0.26, 0.1, -0.66 + r * 0.27, { r: 0.015, ink: true });
    k.box(1.1, 0.02, 0.5, 0, 0.09, 0.68);
    return { g: k.g, view: [0.7, 0.8, 1.5] };
  },
  tv() {
    const k = kit();
    k.box(3.5, 2.05, 0.14, 0, 0.45, 0); k.box(3.3, 1.85, 0.03, 0, 0.45, 0.09, { ink: true });
    k.box(0.14, 0.4, 0.1, 0, -0.75, 0); k.box(1.4, 0.08, 0.55, 0, -0.96, 0);
    k.box(1.3, 0.56, 0.34, 0.65, -0.78, 1.15, { r: 0.24, mark: false });
    k.box(0.1, 0.32, 0.06, 0.3, -0.76, 1.35, { ink: true }); k.box(0.32, 0.1, 0.06, 0.3, -0.76, 1.35, { ink: true });
    for (const [x, y] of [[0.98, -0.66], [1.1, -0.78], [0.86, -0.78], [0.98, -0.9]]) k.cyl(0.055, 0.06, x, y, 1.35, { rx: HALF, mark: true });
    return { g: k.g, view: [0.5, 0.35, 1.7] };
  },
  audio() {
    const k = kit();
    k.ring(1.15, 0.12, 0, 0.35, 0, { arc: Math.PI });
    for (const s of [-1, 1]) {
      k.cyl(0.07, 0.7, s * 1.15, 0.05, 0);
      k.cyl(0.66, 0.42, s * 1.12, -0.5, 0, { rz: HALF });
      k.ring(0.55, 0.17, s * 0.86, -0.5, 0, { ry: HALF, ink: true });
      k.cyl(0.42, 0.06, s * 1.36, -0.5, 0, { rz: HALF, mark: true });
    }
    return { g: k.g, view: [0.75, 0.3, 1.5] };
  },
  dj() {
    const k = kit();
    k.box(4, 0.35, 2.2, 0, 0, 0, { r: 0.1 });
    for (const x of [-1.25, 1.25]) { k.cyl(0.7, 0.12, x, 0.24, 0.05); k.cyl(0.55, 0.05, x, 0.33, 0.05, { ink: true }); k.cyl(0.16, 0.08, x, 0.39, 0.05, { mark: true }); }
    for (const x of [-0.24, 0.24]) { k.box(0.07, 0.03, 0.8, x, 0.19, 0.45); k.box(0.24, 0.14, 0.12, x, 0.25, x > 0 ? 0.6 : 0.3, { ink: true }); for (let i = 0; i < 3; i++) k.cyl(0.11, 0.18, x, 0.26, -0.8 + i * 0.32, { ink: true }); }
    for (const x of [-1.95, -1.62, 1.62, 1.95]) k.box(0.24, 0.06, 0.2, x * 0.95, 0.2, 0.92, { ink: true });
    return { g: k.g, view: [0.35, 1.2, 1.3] };
  },
  cameras() {
    const k = kit();
    k.box(2.8, 1.6, 0.7, 0, 0, 0, { r: 0.14 }); k.box(1.0, 0.45, 0.6, -0.1, 0.98, 0, { r: 0.08 });
    k.box(0.55, 1.6, 0.35, -1.1, 0, 0.45, { r: 0.16, ink: true });
    k.cyl(0.8, 0.45, 0.25, -0.05, 0.56, { rx: HALF }); k.cyl(0.66, 0.5, 0.25, -0.05, 0.98, { rx: HALF, ink: true }); k.ring(0.66, 0.05, 0.25, -0.05, 1.02); k.cyl(0.42, 0.06, 0.25, -0.05, 1.26, { rx: HALF });
    k.cyl(0.2, 0.12, -1.0, 0.87, 0, { mark: true }); k.cyl(0.26, 0.2, 0.9, 0.9, 0, { ink: true });
    return { g: k.g, view: [0.65, 0.4, 1.5] };
  },
  kitchen() {
    const k = kit();
    k.box(1.9, 3.4, 1.3, 0, 0, 0, { r: 0.1 });
    k.box(0.91, 2.05, 0.08, -0.47, 0.6, 0.68, { r: 0.04 }); k.box(0.91, 2.05, 0.08, 0.47, 0.6, 0.68, { r: 0.04 }); k.box(1.86, 1.15, 0.08, 0, -1.08, 0.68, { r: 0.04 });
    for (const x of [-0.12, 0.12]) k.box(0.07, 1.3, 0.1, x, 0.55, 0.8, { r: 0.03, ink: true });
    k.box(1.3, 0.07, 0.1, 0, -0.66, 0.8, { r: 0.03, ink: true });
    k.box(0.4, 0.62, 0.05, -0.56, 0.7, 0.73, { mark: true });
    return { g: k.g, view: [0.8, 0.3, 1.5] };
  },
  cleaning() {
    const k = kit();
    k.cyl(1.35, 0.4, 0, 0, 0); k.cyl(1.2, 0.1, 0, 0.25, 0); k.cyl(0.36, 0.22, 0, 0.4, -0.3, { ink: true }); k.cyl(0.2, 0.05, 0, 0.33, 0.55, { mark: true });
    k.ring(1.37, 0.07, 0, 0.02, 0, { rx: HALF, arc: Math.PI, rz: 0, ink: true });
    for (let i = 0; i < 3; i++) k.box(1.0, 0.04, 0.1, 1.15 + Math.cos(i * 2.1) * 0.25, -0.22, 0.95 + Math.sin(i * 2.1) * 0.25, { ry: -i * 2.1, ink: true });
    return { g: k.g, view: [0.5, 0.9, 1.3] };
  },
  smarthome() {
    const k = kit();
    k.cyl(1.0, 0.45, -0.55, 0.1, 0, { rx: HALF }); k.ring(1.0, 0.09, -0.55, 0.1, 0.22); k.cyl(0.78, 0.06, -0.55, 0.1, 0.27, { rx: HALF, ink: true }); k.box(0.08, 0.34, 0.04, -0.55, 0.62, 0.32, { mark: true });
    k.box(0.72, 2.3, 0.4, 1.15, 0, 0, { r: 0.2 }); k.cyl(0.22, 0.16, 1.15, 0.7, 0.24, { rx: HALF, ink: true }); k.cyl(0.1, 0.2, 1.15, 0.7, 0.26, { rx: HALF }); k.cyl(0.24, 0.14, 1.15, -0.6, 0.24, { rx: HALF, mark: true });
    return { g: k.g, view: [0.55, 0.25, 1.6] };
  },
  networking() {
    const k = kit();
    k.box(3, 0.5, 1.6, 0, 0, 0, { r: 0.14 });
    for (const [x, t] of [[-1.3, 0.22], [-0.45, 0.05], [0.45, -0.05], [1.3, -0.22]]) k.cyl(0.09, 1.7, x, 0.95, -0.72, { rz: t, top: 0.06, ink: true });
    for (let i = 0; i < 6; i++) k.cyl(0.06, 0.05, -0.9 + i * 0.36, 0, 0.82, { rx: HALF, mark: i < 3 });
    return { g: k.g, view: [0.6, 0.55, 1.5] };
  },
  tools() {
    const k = kit();
    k.cyl(0.55, 1.9, 0, 0.6, 0, { rz: HALF }); k.cyl(0.42, 0.3, 1.1, 0.6, 0, { rz: HALF }); k.cyl(0.26, 0.45, 1.45, 0.6, 0, { rz: HALF, top: 0.2, ink: true }); k.cyl(0.07, 0.9, 2.1, 0.6, 0, { rz: HALF, mark: true });
    k.box(0.55, 1.4, 0.45, -0.25, -0.45, 0, { rz: -0.18, r: 0.16 }); k.box(1.25, 0.55, 0.7, -0.35, -1.3, 0, { r: 0.1, ink: true });
    k.box(0.12, 0.3, 0.2, 0.14, 0, 0, { rz: -0.18, mark: true });
    for (let i = 0; i < 4; i++) k.box(0.07, 0.5, 0.06, -0.7 + i * 0.18, 0.6, 0.53, { ink: true });
    return { g: k.g, view: [0.35, 0.3, 1.7] };
  },
  // The front page's lead picture: several of them standing together.
  hero() {
    const g = new THREE.Group();
    const put = (name, scale, x, y, z, ry = 0) => {
      const o = OBJECTS[name]().g; o.scale.setScalar(scale); o.position.set(x, y, z); o.rotation.y = ry;
      const box = new THREE.Box3().setFromObject(o); o.position.y += y - box.min.y; g.add(o);
    };
    put('tv', 0.95, 0.1, 0, -1.3, -0.05);
    put('audio', 0.95, -2.55, 0, 0.1, 0.35);
    put('cameras', 0.7, -0.75, 0, 0.85, 0.15);
    put('tools', 0.66, 2.35, 0, 0.25, -0.35);
    put('phones', 0.62, 1.0, 0, 0.95, -0.2);
    return { g, view: [0.18, 0.36, 1.6] };
  },
};
