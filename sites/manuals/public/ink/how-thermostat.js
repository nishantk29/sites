// A round smart thermostat taken off the wall in layers: dial, screen, board with sensor, chip and relays, battery,
// wall plate and wires. Played, it goes together, the dial turns the number up, the flame comes on, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[112, 384], [310, 360], [290, 142], [344, 176], [378, 304], [470, 342]];

const TAU = Math.PI * 2, R = 1.3;
// seven strokes make any digit
const SEG = { a: [[0, 2], [1, 2]], b: [[1, 2], [1, 1]], c: [[1, 1], [1, 0]], d: [[0, 0], [1, 0]], e: [[0, 1], [0, 0]], f: [[0, 2], [0, 1]], g: [[0, 1], [1, 1]] };
const DIGIT = { 6: 'afgedc', 7: 'abc', 0: 'abcdef', 1: 'bc', 8: 'abcdefg', 9: 'abfgcd', 2: 'abged' };

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const up = span(t, 0.3, 0.46) * (1 - span(t, 0.8, 0.84)), heat = span(t, 0.48, 0.54) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -0.98 + 0.42 * shut, pitch: 0.17, far: 28, scale: 78 + 26 * shut, at: [322 - 20 * shut, 242] });
  const s = sheet({ see, seed: 127, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  const twist = -up * 1.1;

  // what the screen says: 68 turned up to 72, with a flame when the heat is on
  const face = (z) => {
    const n = String(Math.round(68 + 4 * up));
    [...n].forEach((d, i) => { for (const k of DIGIT[d]) { const [a, b] = SEG[k]; const p = ([x, y]) => [-0.46 + i * 0.52 + x * 0.36, -0.26 + y * 0.34, z]; s.draw([p(a), p(b)], { w: 1.9, sway: 0.1, land: 2, lift: 2 }); } });
    s.draw(arc([0.62, 0.42, z], X, Y, 0.05), { w: 0.8, sway: 0, land: 1, lift: 1 });
    s.draw(ring(0.86, z, 0.63, 0.63 - (0.38 + 0.2 * up)), { w: 1.4 });
    if (heat > 0.05) { const f = 0.03 * Math.sin(t * TAU * 12); s.draw(sweep([0, -0.72, z], [-0.14, -0.62, z], [-0.08, -0.46, z], [0.01 + f, -0.36, z], [0.05, -0.48, z], [0.14, -0.58, z], [0, -0.72, z]), { w: 1.2 * heat }); }
  };

  // the screen drops into the dial from the front
  s.part(0);
  const sz = at(0.6, 3.3);
  face(sz + 0.01);
  s.round({ near: [0, 0, sz], far: [0, 0, sz - 0.14], r: R - 0.18, wall: 1.2, even: true });

  // the dial: a ribbed ring that turns round the screen
  const dz = at(0.62, 2.1);
  s.round({ near: [0, 0, dz], far: [0, 0, dz - 0.5], r: R, bore: R - 0.16, wall: 1.4, rim: 1, even: true, solid: false,
    inside: (m) => { if (apart > 0.05) { s.draw(ring(R - 0.16, dz - 0.5), { w: 0.8, within: m }); } },
    marks: () => { for (let i = 0; i < 60; i++) { const g = (i / 60) * TAU + twist; if (Math.cos(g - 0.2) < -0.05) continue; s.draw([[Math.cos(g) * R, Math.sin(g) * R, dz - 0.1], [Math.cos(g) * R, Math.sin(g) * R, dz - 0.42]], { w: 0.6, sway: 0, land: 1, lift: 1 }); } } });

  if (s.alone || apart > 0.06) {
    // the board: a sensor out at the edge away from the warm chips, a chip with its radio, two relays
    const bz = at(0.3, 0.45), chip = (x, y, w, h, d = 0.08, wt = 1) => s.box([x, y, bz], [x + w, y + h, bz + d], { w: wt, edge: 0.7 });
    s.part(1);
    s.round({ near: [0.62, -0.74, bz + 0.16], far: [0.62, -0.74, bz + 0.03], r: 0.11, wall: 1, small: true });
    s.draw([[0.52, -0.72, bz + 0.03], [0.4, -0.7, bz], [0.3, -0.6, bz]], { w: 0.8 }); s.draw([[0.52, -0.8, bz + 0.03], [0.36, -0.8, bz], [0.22, -0.66, bz]], { w: 0.8 });
    // a slot in the board keeps the chips' warmth off it
    s.draw(bend([[0.98, -0.46, bz], [0.42, -0.46, bz]], 0.08), { w: 1.6 });
    if (s.alone) { s.draw(sweep([0.86, -0.98, bz + 0.1], [0.94, -0.86, bz + 0.1], [0.86, -0.74, bz + 0.1], [0.94, -0.62, bz + 0.1]), { w: 1 }); }
    s.part(2);
    for (let i = 0; i < 5; i++) for (const e of [0, 1]) s.draw([[-0.5 + i * 0.13, 0.12 - e * 0.06 + e * 0.62, bz], [-0.5 + i * 0.13, 0.18 + e * 0.5, bz]], { w: 0.8, sway: 0, land: 1, lift: 1 });
    chip(-0.58, 0.16, 0.66, 0.5, 0.08, 1.2);
    s.draw([[-0.5, 0.92, bz], [-0.5, 1.02, bz], [-0.36, 1.02, bz], [-0.36, 0.92, bz], [-0.22, 0.92, bz], [-0.22, 1.02, bz], [-0.08, 1.02, bz], [-0.08, 0.92, bz], [0.06, 0.92, bz]], { w: 1.1, sway: 0.1 });
    if (s.alone) for (const r of [0.16, 0.3, 0.44]) s.draw(arc([0.12, 1.0, bz], X, Y, r, 0.0, 0.2), { w: 1, p: [0.3, 1, 0.3] });
    s.part(3);
    chip(0.3, 0.2, 0.42, 0.34, 0.24, 1.15); chip(0.3, -0.3, 0.42, 0.34, 0.24, 1.15);
    if (s.alone) { const z = bz + 0.25; for (const y of [0.37, -0.13]) { s.draw([[0.36, y, z], [0.46, y, z], [0.58, y + 0.09, z]], { w: 1.1, sway: 0 }); s.draw([[0.6, y, z], [0.68, y, z]], { w: 1.1, sway: 0 }); } }
    s.part(null);
    if (!s.alone) {
      s.draw([[0.08, 0.36, bz], [0.3, 0.36, bz]], { w: 0.6 }); s.draw([[0.08, 0.24, bz], [0.2, 0.24, bz], [0.2, -0.14, bz], [0.3, -0.14, bz]], { w: 0.6 });
      s.round({ near: [0, 0, bz], far: [0, 0, bz - 0.06], r: R - 0.14, wall: 1.2, rim: 1, even: true });
    }
    // the battery
    s.part(4);
    const qz = at(0.2, -0.7);
    s.draw([[-0.36, 0.05, qz], [-0.12, 0.05, qz]], { w: 1.2 }); s.draw([[-0.24, 0.17, qz], [-0.24, -0.07, qz]], { w: 1.2 }); s.draw([[0.14, 0.05, qz], [0.36, 0.05, qz]], { w: 1.2 });
    s.box([-0.6, -0.3, qz - 0.2], [0.6, 0.42, qz], { w: 1.25 });
  }

  // the wall plate: clamps on both sides, wires out of the hole in the middle
  s.part(5);
  const wz = at(0.12, -1.85);
  const ends = [[-0.72, 0.42], [-0.72, 0.08], [-0.72, -0.26], [0.72, 0.42], [0.72, 0.08], [0.72, -0.26]];
  if (s.alone || apart > 0.06) {
    ends.forEach(([x, y], i) => {
      const z = wz + 0.16, k = Math.sign(x);
      if (i !== 5) s.hose(sweep([k * 0.06, 0.02 - i * 0.03, wz - 0.1], [k * 0.16, y * 0.5, wz + 0.16], [k * 0.36, y * 0.95, wz + 0.26], [x - k * 0.14, y, z]), 5, { w: 0.8 });
      s.box([x - 0.16, y - 0.12, wz], [x + 0.16, y + 0.12, z], { w: 0.95 });
    });
    const hole = ring(0.26, wz); s.draw(hole, { w: 1 });
    for (const y of [0.85, -0.85]) s.draw(arc([0, y, wz], X, Y, 0.09), { w: 0.9 });
    s.round({ near: [0, 0, wz], far: [0, 0, wz - 0.12], r: R - 0.1, wall: 1.3, rim: 1, even: true });
  }
  if (s.alone) return s.pen;
  s.part(null);
  // the wall behind, a corner of it, and the cable inside it
  const vz = at(0, -2.5), V = 1.75;
  s.draw([[-V, V * 0.95, vz], [V, V * 0.95, vz], [V, -V * 0.95, vz], [-V, -V * 0.95, vz]], { w: 0.9, sway: 1 });
  if (apart > 0.1) s.draw(arc([0, 0, vz], X, Y, 0.3), { w: 0.9 });
  return s.pen;
}
