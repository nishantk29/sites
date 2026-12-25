// A dishwasher with its near side taken off: door down, racks rolled out, spray arms, filter, pump, heater, float.
// Played, the racks roll in, the door shuts, it washes, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[62, 312], [116, 200], [438, 158], [296, 366], [348, 414], [512, 352], [552, 424]];

const TAU = Math.PI * 2, D = 1.05;

export function draw(when, take, only = null) {
  const t = when % 1;
  const out = 1 - span(t, 0.03, 0.17) + span(t, 0.84, 0.98), open = 1 - span(t, 0.15, 0.27) + span(t, 0.74, 0.86);
  const go = span(t, 0.28, 0.33) - span(t, 0.68, 0.73), shut = 1 - open;
  const see = eye({ yaw: -0.36, pitch: 0.24, far: 22, scale: 92 + 8 * shut, at: [388 - 78 * shut, 222 + 14 * shut] });
  const s = sheet({ see, seed: 57, take, only, weight: 2.8, loose: 0.6 });
  const spin = t * 6, wet = s.alone ? 1 : go;
  const L = -1.3, R = 1.3, floor = -1.22, top = 1.75, base = -2.0;

  // jets of water: thin broken lines that climb from an arm
  const jet = (x, y, z, dx, high, i) => {
    if (wet < 0.1) return;
    const k = part01(t * 18 + i * 0.37), a = high * (0.15 + 0.55 * k);
    s.draw([[x + dx * a, y + a, z], [x + dx * (a + 0.22), y + a + 0.22, z]], { w: 0.7 * wet, p: [0.3, 1, 0.4], sway: 0.2 });
    s.draw([[x + dx * 0.05, y + 0.06, z], [x + dx * 0.05 + dx * high * 0.14, y + 0.06 + high * 0.14, z]], { w: 0.6 * wet, p: [0.6, 1, 0.3], sway: 0.2 });
  };
  // a spray arm: a flat bar turning on a hub, seen as it turns
  const arm = (y, len, a, high) => {
    const c = Math.cos(a), d = Math.sin(a), at = (u, v, h = 0) => [0.05 + c * u - d * v, y + h, d * u * 0.92 + c * v];
    for (let i = 0; i < 6; i++) jet(...at(-len * 0.9 + (i * 1.8 * len) / 5, 0, 0.05), i % 2 ? 0.18 : -0.12, high, i);
    const bar = [at(-len, 0.06), at(-0.2, 0.14), at(0.2, 0.14), at(len, 0.06), at(len, -0.06), at(0.2, -0.14), at(-0.2, -0.14), at(-len, -0.06), at(-len, 0.06)];
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) s.dot(at(-len * 0.9 + (i * 1.8 * len) / 5, 0), 1.7);
    s.draw(arc([0.05, y + 0.05, 0], X, Z, 0.13), { w: 0.8 });
    s.draw(bend(bar.slice(0, -1), 0.04, true), { w: 1.15 });
    s.cover(bar);
    s.round({ near: [0.05, y, 0], far: [0.05, y - 0.16, 0], r: 0.1, u: X, v: Z, rim: 0.5, wall: 0.9 });
  };
  // a wire basket: near side first
  const basket = (x0, x1, y0, y1, n) => {
    for (const [z, w] of [[D - 0.12, 1], [-D + 0.12, 0.6]]) {
      s.draw([[x0, y1, z], [x1, y1, z]], { w: 1.15 * w }); s.draw([[x0, y0, z], [x1, y0, z]], { w: w });
      s.draw([[x0, (y0 + y1) / 2, z], [x1, (y0 + y1) / 2, z]], { w: 0.55 * w });
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; s.draw([[x, y0, z], [x, y1, z]], { w: 0.6 * w, sway: 0.2 }); }
      if (z > 0) for (const x of [x0 + 0.2, x1 - 0.2]) { s.draw(arc([x, y0 - 0.08, z + 0.02], X, Y, 0.08), { w: 0.9 }); }
    }
    for (const x of [x0, x1]) for (const y of [y0, y1]) s.draw([[x, y, D - 0.12], [x, y, -D + 0.12]], { w: 0.85 });
    for (let i = 1; i < 5; i++) { const z = -D + 0.12 + (i * 2 * (D - 0.12)) / 5; s.draw([[x0, y0, z], [x0, y1, z]], { w: 0.55, sway: 0.2 }); }
  };
  const plate = (x, y, z, r, lean = 0.12) => {
    const p = arc([x, y, z], [lean, 0.99, 0], Z, r), ring = arc([x - 0.02, y, z], [lean, 0.99, 0], Z, r * 0.66);
    s.draw(ring, { w: 0.55 }); s.draw(p, { w: 1.05, round: 0.4, open: 0 }); s.cover(p, 1.5);
  };
  const glass = (x, y, z, r, h) => {
    const u = arc([x, y + h, z], X, Z, r * 0.8), b = arc([x, y, z], X, Z, r);
    s.draw([[x - r * 0.45, y + h * 0.78, z + r * 0.4], [x - r * 0.55, y + h * 0.25, z + r * 0.5]], { w: 0.5, p: [0.3, 1, 0.3] });
    s.draw(u, { w: 0.8 }); s.cover(u, 1); s.draw(b, { w: 0.6 });
    s.draw([[x - r * 0.8, y + h, z], [x - r, y, z]], { w: 0.95 }); s.draw([[x + r * 0.8, y + h, z], [x + r, y, z]], { w: 1.1 });
    s.cover([[x - r * 0.8, y + h, z], [x + r * 0.8, y + h, z], [x + r, y, z], [x - r, y, z], [x - r * 0.8, y + h, z]], 1);
  };

  // the door swings on the bottom front edge; its inner face carries the soap cup
  s.part(0);
  const a = (Math.PI / 2) * shut, H = 2.85, q = (u, n, z) => [L - 0.04 - Math.cos(a) * u + Math.sin(a) * -n, floor - 0.02 + Math.sin(a) * u + Math.cos(a) * n, z];
  const inner = [q(0.06, 0, D), q(H, 0, D), q(H, 0, -D), q(0.06, 0, -D)];
  const door = () => {
    if (open > 0.25) {
      s.draw(bend([q(1.1, 0.02, 0.42), q(1.75, 0.02, 0.42), q(1.75, 0.02, -0.42), q(1.1, 0.02, -0.42)], 0.05, true), { w: 0.95 });
      s.draw(bend([q(1.18, 0.02, 0.32), q(1.67, 0.02, 0.32), q(1.67, 0.02, -0.05), q(1.18, 0.02, -0.05)], 0.05, true), { w: 0.75 });
      s.draw(arc(q(1.42, 0.02, -0.24), [1, 0, 0], [0, Math.sin(a), Math.cos(a)], 0.09), { w: 0.75 });
      s.draw(bend([q(0.2, 0.01, D - 0.14), q(H - 0.16, 0.01, D - 0.14), q(H - 0.16, 0.01, -D + 0.14), q(0.2, 0.01, -D + 0.14)], 0.12, true), { w: 0.55 });
      s.draw([...inner, inner[0]], { w: 1.1 });
      s.cover([...inner, inner[0]]);
    }
    const slab = [q(0.02, 0, D), q(H, 0, D), q(H, -0.22, D), q(0.02, -0.22, D), q(0.02, 0, D)];
    s.draw(slab, { w: 1.3 }); s.cover(slab);
    const end = [q(H, 0, D), q(H, 0, -D), q(H, -0.22, -D), q(H, -0.22, D), q(H, 0, D)];
    s.draw(end, { w: 1 }); s.cover(end);
  };

  // the cut edge of the back wall is nearest of all, so it hides what runs behind it
  if (!s.alone) {
    s.part(null);
    for (let i = 0; i < 26; i++) s.draw([[R + 0.02, floor - 0.6 + i * 0.137, D], [R + 0.1, floor - 0.54 + i * 0.137, D]], { w: 0.5, sway: 0.2 });
    s.draw([[R, floor, D], [R, top, D]], { w: 1.4 });
    s.draw([[R + 0.12, base, D], [R + 0.12, top + 0.12, D]], { w: 1.6 });
    s.cover([[R, floor - 0.7, D], [R, top, D], [R + 0.12, top, D], [R + 0.12, floor - 0.7, D], [R, floor - 0.7, D]], 1);
  }

  // dishes and racks, rolled out over the door
  const roll = out * 1.75;
  s.part(1);
  const low = -0.78, x0 = -1.12 - roll, x1 = 1.12 - roll;
  for (let i = 0; i < 3; i++) glass(-0.82 + i * 0.52 - roll * 0.72, 0.72, 0.5, 0.2, 0.52);
  glass(0.76 - roll * 0.72, 0.72, 0.5, 0.19, 0.4);
  basket(-1.12 - roll * 0.72, 1.12 - roll * 0.72, 0.68, 1.08, 9);
  for (let i = 0; i < 3; i++) glass(-0.6 + i * 0.5 - roll * 0.72, 0.72, -0.35, 0.18, 0.45);
  for (let i = 0; i < 7; i++) plate(x0 + 0.24 + i * 0.29, low + 0.56, 0.18, 0.55 - (i % 3 === 2 ? 0.1 : 0));
  basket(x0, x1, low, low + 0.42, 10);
  s.part(0);
  door();

  // arms: one under each rack
  s.part(2);
  arm(0.5, 0.95, spin * TAU + 0.35, 1.0);
  s.draw([[0.05, 0.52, 0], [0.05, 0.68, 0]], { w: 0.8 });
  s.hose(sweep([0.12, 0.42, -0.1], [0.7, 0.36, -0.5], [1.12, 0.2, -0.8], [1.16, -0.4, -0.85], [1.16, floor, -0.85]), 8);
  arm(-1.0, 1.0, -spin * TAU + 0.55, 0.9);

  // heater: a loop on the floor
  s.part(5);
  const loop = [...arc([0.05, floor + 0.07, 0], X, Z, 0.95, 0.06, 0.94), [1.28, floor + 0.07, -0.3]];
  s.draw([[1.28, floor + 0.07, 0.3], ...loop], { w: 1.5, sway: 0.5 });
  s.draw([[1.24, floor + 0.12, 0.3], ...arc([0.05, floor + 0.12, 0], X, Z, 0.9, 0.06, 0.94), [1.24, floor + 0.12, -0.3]], { w: 0.5, sway: 0.5 });
  if (s.alone || go > 0.3) for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.42, y = floor + 0.24 + 0.03 * Math.sin(TAU * (t * 6 + i / 4)); s.draw(sweep([x, y, 0.5], [x + 0.05, y + 0.08, 0.5], [x - 0.03, y + 0.16, 0.5], [x + 0.03, y + 0.24, 0.5]), { w: 0.6, p: [0.3, 1, 0.3] }); }

  // float: a cap that rises with the water and shuts the valve
  s.part(6);
  const lift = 0.1 * wet;
  s.round({ near: [0.98, floor + 0.34 + lift, 0.72], far: [0.98, floor + 0.06 + lift, 0.72], r: 0.15, r2: 0.17, u: X, v: Z, wall: 1.1 });
  s.draw([[0.98, floor + 0.05 + lift, 0.72], [0.98, floor - 0.2 + lift, 0.72]], { w: 0.9 });
  s.box([0.84, floor - 0.42, 0.6], [1.12, floor - 0.22, 0.84], { w: 1 });
  s.hose(sweep([1.1, floor - 0.32, 0.6], [1.35, floor - 0.32, 0.5], [1.6, floor - 0.5, 0.4], [1.75, floor - 0.72, 0.4]), 6);

  // filter: a cup of mesh in the low point of the floor
  s.part(3);
  const fy = floor + 0.03, fx = -0.2, fz = 0.62;
  s.draw(arc([fx, fy + 0.1, fz], X, Z, 0.08), { w: 0.8 });
  s.round({
    near: [fx, fy + 0.02, fz], far: [fx, fy - 0.42, fz], r: 0.27, r2: 0.22, u: X, v: Z, wall: 1.15,
    marks: () => {
      for (let i = 1; i < 6; i++) s.draw(arc([fx, fy - i * 0.07, fz], X, Z, 0.27 - i * 0.008, 0.0, 0.5), { w: 0.45, sway: 0.2 });
      for (let i = 1; i < 10; i++) { const g = (i / 20) * TAU; s.draw([[fx + Math.cos(g) * 0.27, fy, fz + Math.sin(g) * 0.27], [fx + Math.cos(g) * 0.22, fy - 0.42, fz + Math.sin(g) * 0.22]], { w: 0.45, sway: 0.2 }); }
    },
  });
  s.draw(arc([fx, fy, fz], X, Z, 0.42), { w: 0.8 });

  // pump and its motor, under the floor, with the pipe up to the arms
  s.part(4);
  const px = 0.28, py = -1.72;
  for (let i = 0; i < 5; i++) { const g = (i / 5 + t * 14) * TAU; s.draw(sweep([px, py, 0.72], [px + Math.cos(g + 0.3) * 0.11, py + Math.sin(g + 0.3) * 0.11, 0.72], [px + Math.cos(g) * 0.2, py + Math.sin(g) * 0.2, 0.72]), { w: 0.85, sway: 0.1 }); }
  s.round({ near: [px, py, 0.72], far: [px, py, 0.45], r: 0.27, wall: 1.2 });
  s.round({ near: [px + 0.02, py, 0.45], far: [px + 0.02, py, -0.35], r: 0.2, wall: 1.1 });
  s.hose([[fx + 0.02, fy - 0.42, fz], [fx + 0.03, py + 0.02, fz], [px - 0.24, py, fz]].slice(0), 9, { drops: 3, at: t * 18, r: 2 });
  s.hose(sweep([px + 0.05, py + 0.24, 0.55], [px - 0.02, py + 0.36, 0.3], [0.06, floor + 0.02, 0.02], [0.05, floor + 0.12, 0]), 9, { drops: 3, at: t * 18, r: 2 });
  if (s.alone) return s.pen;

  // the tub and its case, near side off
  s.part(null);
  const water = floor + 0.1;
  if (go > 0.05) s.draw([[L + 0.05, water, D], [R - 0.05, water, D]], { w: 0.7 * go, sway: 1.5 });
  s.draw([[L, top, D], [R, top, D]], { w: 1.4 }); s.draw([[R, floor, D], [L, floor, D]], { w: 1.4 });
  s.draw([[L, top, -D], [R, top, -D], [R, floor, -D]], { w: 0.6 });
  s.draw([[L, floor, -D], [R, floor, -D]], { w: 0.5 });
  s.draw([[L, top, -D], [L, floor, -D]], { w: 0.6 });
  for (const [x, y] of [[L, top], [R, top], [R, floor], [L, floor]]) s.draw([[x, y, D], [x, y, -D]], { w: 0.75 });
  s.draw(bend([[L - 0.02, floor - 0.24, D], [L - 0.02, base, D], [R + 0.12, base, D]], 0.05), { w: 1.6 });
  s.draw(bend([[R + 0.12, top + 0.12, D], [L - 0.02, top + 0.12, D], [L - 0.02, top, D]], 0.05), { w: 1.6 });
  s.draw([[L - 0.02, top + 0.12, D], [L - 0.02, top + 0.12, -D], [R + 0.12, top + 0.12, -D], [R + 0.12, top + 0.12, D]], { w: 0.8 });
  s.draw([[R + 0.12, top + 0.12, -D], [R + 0.12, base, -D], [R + 0.12, base, D]], { w: 0.8 });
  return s.pen;
}
