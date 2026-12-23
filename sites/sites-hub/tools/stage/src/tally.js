// Policy Receipts: a wall of blocks, one for each promise, coloured by where it stands. It builds itself as it arrives.
import * as THREE from 'three';
import { std, mesh, out, clamp } from './kit.js';

// Same order as the scorecard rows and the key in site.css (.key).
const COLOURS = ['#14955a', '#2563d9', '#eb9500', '#d81e3a', '#68707d'];
const COLS = 12, SIZE = 0.21, STEP = 0.25;

export function tally({ rows = [] }) {
  const g = new THREE.Group();
  const box = new THREE.BoxGeometry(SIZE, SIZE, SIZE);
  const blocks = [];
  rows.forEach(([, n], status) => {
    const mat = std(COLOURS[status], { roughness: 0.38 });
    for (let k = 0; k < n; k++) {
      const i = blocks.length;
      // finished ones stand a little proud of the wall
      const home = { x: (i % COLS - (COLS - 1) / 2) * STEP, y: SIZE / 2 + Math.floor(i / COLS) * STEP, z: status === 0 ? 0.14 : (i * 7 % 5) * 0.012 };
      const b = mesh(box, mat, home.x, home.y, home.z);
      blocks.push({ b, home });
      g.add(b);
    }
  });
  const place = (t) => blocks.forEach(({ b, home }, i) => {
    const k = out(clamp(t * 1.8 - i / blocks.length * 0.8));
    b.position.set(home.x, home.y + (1 - k) * 1.6, home.z);
    b.visible = k > 0;
  });
  place(1);
  g.rotation.y = -0.42;
  return { group: g, act: place, height: 1.9 };
}
