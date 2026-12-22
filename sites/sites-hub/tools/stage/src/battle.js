// Battles: two armies of small pieces, one closing round the other in a crescent. They march in as they arrive.
import * as THREE from 'three';
import { std, mesh, out, clamp } from './kit.js';

export function battle() {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.07, 0.1, 0.24, 20), head = new THREE.SphereGeometry(0.07, 20, 14);
  const red = std('#c8102e', { roughness: 0.35 }), blue = std('#1d3f8f', { roughness: 0.35 }), gold = std('#e0a21a', { roughness: 0.35 });
  const men = [];
  const man = (mat, x, z, from) => {
    const p = new THREE.Group(); p.add(mesh(body, mat, 0, 0.12, 0), mesh(head, mat, 0, 0.3, 0));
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
