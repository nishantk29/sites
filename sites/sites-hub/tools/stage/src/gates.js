// City Hall Explained: a relief of a river coming down through four pairs of gates and spreading out at the bottom. As it arrives the
// water runs down and each pair swings open in turn.
import * as THREE from 'three';
import { canvasTexture, mesh, clamp, smooth } from './kit.js';

const H = 2.5, ROWS = 96;
// Four sheets of land, each cut back further from the water than the one below, in the site's own colours.
const LAND = [['#d98a12', 0], ['#ff9f0f', 0.05], ['#ffb524', 0.15], ['#ffc933', 0.29]], THICK = 0.085;
const GATES = [0.17, 0.35, 0.53, 0.7]; // how far down the river each pair stands

// By distance down the river, 0 at the top and 1 at the foot: its middle, and half its width.
const middle = (v) => Math.sin(v * 6.1 + 2.5) * 0.4 * (1 - v * 0.35) - 0.02;
const half = (v) => 0.23 + smooth((v - 0.72) / 0.3) * 0.32;
const row = (k) => (1 - Math.cos(Math.PI * k / ROWS)) / 2; // closer together at both ends, where the corners are round
const height = (v) => H / 2 - v * H;
// Where the land ends on one side (-1 left, 1 right): a coast that follows the river, never a straight edge or a square corner.
const coast = (side, v) => {
  const along = Math.abs(v * 2 - 1), wide = 1.2 * Math.sqrt(Math.max(0, 1 - along ** 2.4));
  return middle(v) * (0.35 + 0.65 * along ** 3) + side * wide * (1 + 0.07 * Math.sin(v * 11 + side * 1.7) + 0.035 * Math.sin(v * 23 + side));
};

function outline(points) {
  const s = new THREE.Shape();
  points.forEach(([x, y], k) => s[k ? 'lineTo' : 'moveTo'](x, y));
  s.closePath();
  return s;
}

// One sheet of land on one side: set back from the water by `wide` and from the coast by `inset`.
function bank(side, wide, inset) {
  const inner = [], outer = [];
  for (let k = 0; k <= ROWS; k++) {
    const v = row(k), back = wide * (1 - 0.5 * smooth((v - 0.7) / 0.3)), shore = side * coast(side, v) - inset;
    const edge = side * middle(v) + half(v) + back + Math.sin(v * 9 + side + wide * 14) * back * 0.22;
    if (shore - edge < 0.05) continue; // no room left here between the water and the coast
    inner.push([side * edge, height(v)]); outer.push([side * shore, height(v)]);
  }
  return outline([...inner, ...outer.reverse()]);
}

// Long strokes of light and deep blue running with the water, as on the site.
const strokes = () => canvasTexture(512, 1024, (c, w, h) => {
  c.fillStyle = '#1c3fd8'; c.fillRect(0, 0, w, h);
  let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = any() * w, y = any() * h * 1.1 - 60, long = 60 + any() * 210, sway = (any() - 0.5) * 50;
    c.strokeStyle = ['#0f1f9c', '#13229f', '#4f7cff', '#2f59f2', '#dfe9ff'][Math.floor(any() * 4.35)]; c.lineWidth = 5 + any() * 15;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + sway, y + long * 0.3, x - sway, y + long * 0.7, x, y + long); c.stroke();
  }
});

function river() {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  const across = 10; // enough columns that the strokes bend smoothly where the water spreads
  for (let k = 0; k <= ROWS; k++) for (let j = 0; j <= across; j++) {
    const v = row(k), u = j / across, x = middle(v) + (u * 2 - 1) * (half(v) + 0.03);
    pos.push(Math.max(coast(-1, v), Math.min(coast(1, v), x)), height(v), 0); uv.push(u, 1 - v);
  }
  for (let k = 0; k < ROWS; k++) for (let j = 0; j < across; j++) { const a = k * (across + 1) + j, b = a + across + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: strokes(), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
}

export function gates() {
  const relief = new THREE.Group(), bevel = 0.022;
  LAND.forEach(([colour, back], i) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const cut = { depth: THICK - bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4 };
    if (!i) { // the bed is one whole block, with nothing cut out of it
      const left = [], right = [];
      for (let k = 0; k <= ROWS; k++) { const v = row(k); left.push([coast(-1, v), height(v)]); right.push([coast(1, v), height(v)]); }
      const s = outline([...left, ...right.reverse().slice(1, -1)]);
      relief.add(mesh(new THREE.ExtrudeGeometry(s, { ...cut, depth: THICK * 2 }), mat, 0, 0, -THICK));
      return;
    }
    for (const side of [-1, 1]) relief.add(mesh(new THREE.ExtrudeGeometry(bank(side, back, i * 0.05), cut), mat, 0, 0, i * THICK));
  });
  const water = river(); water.position.z = THICK + 0.05; water.receiveShadow = true; relief.add(water);

  const red = new THREE.MeshPhysicalMaterial({ color: '#d92d24', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const pairs = GATES.map((v) => {
    const e = 0.01, slope = Math.atan2(middle(v + e) - middle(v - e), 2 * e * H); // stand square to the water
    const pair = new THREE.Group(); pair.position.set(middle(v), height(v), THICK * 2 + 0.09); pair.rotation.z = slope;
    const leaves = [-1, 1].map((side) => {
      const hinge = new THREE.Group(), long = half(v) + 0.05; hinge.position.x = side * long;
      hinge.add(mesh(new THREE.CapsuleGeometry(0.052, long - 0.12, 8, 20).rotateZ(Math.PI / 2), red, -side * long / 2, 0, 0));
      pair.add(hinge);
      return { hinge, side };
    });
    relief.add(pair);
    return { v, leaves };
  });
  relief.rotation.x = -0.42;
  relief.position.y = H / 2 * Math.cos(0.42) + 0.09;
  const g = new THREE.Group(); g.add(relief); g.rotation.y = -0.34;
  const act = (t) => {
    const front = t >= 1 ? 1 : 0.1 + t * 1.02;
    water.geometry.setDrawRange(0, Math.ceil(Math.acos(1 - 2 * clamp(front)) / Math.PI * ROWS) * 60);
    for (const { v, leaves } of pairs) { const open = smooth((front - v + 0.1) / 0.16); for (const { hinge, side } of leaves) hinge.rotation.z = side * open * 0.5; }
  };
  act(1);
  return { group: g, act, height: 2.4, depth: 0 }; // it lies back against its own tilt, so it needs no room to turn
}
