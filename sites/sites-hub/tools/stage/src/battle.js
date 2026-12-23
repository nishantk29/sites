// Battles: two armies of small pieces, one closing round the other in a crescent. They march in as they arrive.
import * as THREE from 'three';
import { std, mesh, out, clamp } from './kit.js';

export function battle() {
  const g = new THREE.Group();
  // One turned piece, body and head in a single smooth profile (a lathe), so no seam or flat step shows where they met.
  const prof = new THREE.SplineCurve([[0.098, 0.004], [0.106, 0.014], [0.098, 0.05], [0.078, 0.13], [0.058, 0.205], [0.05, 0.245], [0.062, 0.268], [0.073, 0.3], [0.072, 0.33], [0.055, 0.365], [0.026, 0.385], [0.001, 0.388]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(56);
  const piece = new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.09, 0), ...prof], 56);
  const glossy = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const red = glossy('#c8102e'), blue = glossy('#1d3f8f'), gold = glossy('#e0a21a');
  const men = [];
  const man = (mat, x, z, from) => {
    const p = new THREE.Group(); p.add(mesh(piece, mat));
    men.push({ p, x, z, from }); g.add(p);
  };
  // the block in the middle
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) man(red, (c - 3.5) * 0.23, (r - 1.5) * 0.23 + 0.1, [0, -1]);
  // the crescent round it: a centre that bends back and two horns that close in
  for (let r = 0; r < 2; r++) for (let i = 0; i < 19; i++) {
    const a = (i / 18 - 0.5) * 4.0, R = 1.35 + r * 0.24, end = i < 3 || i > 15;
    man(end ? gold : blue, Math.sin(a) * R, Math.cos(a) * R * 0.85 - 0.25, [Math.sin(a), Math.cos(a)]);
  }
  const place = (t) => men.forEach(({ p, x, z, from }) => {
    const k = 1 - out(clamp(t * 1.2));
    p.position.set(x + from[0] * k * 0.8, 0, z + from[1] * k * 0.8);
  });
  place(1);
  g.rotation.y = -0.35;
  return { group: g, act: place, height: 0.9 };
}
