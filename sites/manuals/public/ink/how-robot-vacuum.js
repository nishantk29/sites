// A robot vacuum stacked apart: cover with its laser turret, dust bin and battery on the body with its bumper and wheels, and
// the two brushes underneath. Played, it goes together, looks round the room, sets off sweeping, and comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[318, 34], [506, 290], [196, 214], [442, 266], [116, 312], [204, 438], [494, 420]];

const TAU = Math.PI * 2, R = 1.72;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const scan = span(t, 0.22, 0.26) - span(t, 0.78, 0.82), roll = span(t, 0.36, 0.56) - span(t, 0.6, 0.8);
  const see = eye({ yaw: -0.34, pitch: 0.42, far: 30, scale: 82 + 20 * shut, at: [318 - 40 * roll, 270] });
  const s = sheet({ see, seed: 223, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, y, a = 0, b = 1, x = 0, z = 0) => arc([x, y, z], X, Z, r, a, b);
  const disc = (y1, y0, r, o = {}, x = 0, z = 0) => s.round({ near: [x, y1, z], far: [x, y0, z], u: X, v: Z, r, wall: 1.3, rim: 1, even: true, ...o });

  // the turret: a laser spinning inside, measuring to every wall
  s.part(0);
  const cy = at(0.36, 2.0), g = t * TAU * 6;
  if ((s.alone || scan > 0.05)) for (let i = 0; i < 3; i++) { const a = g + i * 0.16; s.draw([[Math.cos(a) * 0.42, cy + 0.2, -0.3 + Math.sin(a) * 0.42], [Math.cos(a) * 1.5, cy + 0.2, -0.3 + Math.sin(a) * 1.5]], { w: 1 * (s.alone ? 1 : scan) * (1 - i * 0.3), p: [1, 0.6, 0.2], sway: 0 }); }
  disc(cy + 0.32, cy + 0.26, 0.34, { wall: 1.1 }, 0, -0.3);
  for (let i = 0; i < 4; i++) s.draw([[Math.cos(i * 0.8 + 0.4) * 0.3, cy + 0.26, -0.3 + Math.sin(i * 0.8 + 0.4) * 0.3], [Math.cos(i * 0.8 + 0.4) * 0.3, cy + 0.12, -0.3 + Math.sin(i * 0.8 + 0.4) * 0.3]], { w: 0.8, sway: 0 });
  disc(cy + 0.12, cy, 0.36, { wall: 1.1 }, 0, -0.3);
  // the cover
  s.part(null);
  if (!s.alone) {
    for (const x of [-0.16, 0.16]) s.draw(ring(0.09, cy, 0, 1, x, 1.2), { w: 0.9, sway: 0 });
    s.draw(ring(R - 0.2, cy, 0.28, 0.46), { w: 0.6, p: [0.3, 1, 0.3] });
    disc(cy, cy - 0.1, R, { wall: 1.3 });
  }

  // the bumper: a loose arc round the front that feels a knock
  const by = at(0.24, 0.02), deep = 0.46, front = [0.03, 0.47];
  s.part(1);
  { const o = 0.05 + 0.2 * apart, a = ring(R + o, by - 0.04, ...front), b = ring(R + o, by - deep + 0.04, ...front), in1 = ring(R + o - 0.09, by - 0.04, ...front);
    s.draw(a, { w: 1.2 }); s.draw(b, { w: 1.3 }); s.draw([a[0], b[0]], { w: 1.1 }); s.draw([a.at(-1), b.at(-1)], { w: 1.1 });
    if (s.alone || apart > 0.3) { s.draw(in1, { w: 0.7 }); s.draw([a[0], in1[0]], { w: 0.7 }); s.draw([a.at(-1), in1.at(-1)], { w: 0.7 }); }
    s.draw(bend([ring(R + o, by - 0.16, 0.2, 0.3)[0], ring(R + o, by - 0.28, 0.2, 0.3)[0], ring(R + o, by - 0.28, 0.2, 0.3).at(-1), ring(R + o, by - 0.16, 0.2, 0.3).at(-1)], 0.02, true), { w: 0.7 });
    s.cover([...a, ...[...b].reverse(), a[0]], 1); if (s.alone || apart > 0.3) s.cover([...a, ...[...in1].reverse(), a[0]], 0); }

  if (s.alone || apart > 0.06) {
    // the dust bin at the back with its filter, the fan beside it
    s.part(2);
    { const z = [-1.36, -0.7], y = at(by, by + 0.18);
      for (let i = 0; i < 9; i++) s.draw([[-0.66 + i * 0.09, y + 0.16, z[1]], [-0.66 + i * 0.09, y - 0.02, z[1]]], { w: 0.6, sway: 0 });
      s.draw([[-0.1, y + 0.22, -0.92], [0.12, y + 0.22, -0.92]], { w: 1 });
      s.box([-0.74, y - 0.1, z[0]], [0.24, y + 0.22, z[1]], { w: 1.25 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; s.draw([0.08, 0.2].map((r) => [0.7 + Math.cos(a + r * 2) * r, y + 0.14, -1.0 + Math.sin(a + r * 2) * r]), { w: 0.8, sway: 0 }); }
      disc(y + 0.14, y - 0.06, 0.27, { wall: 1.1 }, 0.7, -1.0); }
    // the battery
    s.part(3);
    { const y = by + 0.2; s.draw([[0.36, y, 0.18], [0.36, y, 0.36]], { w: 1 }); s.draw([[0.27, y, 0.27], [0.45, y, 0.27]], { w: 1 }); s.draw([[0.84, y, 0.27], [1.02, y, 0.27]], { w: 1 });
      s.box([0.16, y - 0.2, 0.02], [1.2, y, 0.54], { w: 1.2 }); }
    s.part(null);
    if (!s.alone) {
      const y = by; for (const [x, z, w, h] of [[-0.86, 0.1, 0.36, 0.3], [-0.36, 0.2, 0.26, 0.2], [-0.8, 0.56, 0.24, 0.18]]) s.box([x, y - 0.02, z], [x + w, y + 0.06, z + h], { w: 0.95, edge: 0.5 });
      s.draw([[-0.5, y, 0.24], [-0.36, y, 0.24]], { w: 0.5 }); s.draw([[-0.1, y, 0.3], [0.16, y, 0.3]], { w: 0.5 });
    }
  }
  // the wheels, on springs, one each side
  s.part(4);
  for (const k of [-1, 1]) {
    if (!s.alone && (k > 0 || apart < 0.06)) continue;
    const x = k * (R - (s.alone ? 0.7 : 0.2)) - (s.alone ? 0 : 0.26 * apart), y = by - deep + 0.02;
    if (s.alone) s.round({ near: [x + 0.4, y, -0.1], far: [x + 0.12, y, -0.1], u: Z, v: Y, r: 0.15, wall: 1, small: true });
    s.round({ near: [x + 0.12, y, -0.1], far: [x - 0.12, y, -0.1], u: Z, v: Y, r: 0.3, wall: 1.2, rim: 1, even: true, marks: () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; s.draw([[x + 0.1, y + Math.sin(a) * 0.3, -0.1 + Math.cos(a) * 0.3], [x - 0.1, y + Math.sin(a + 0.1) * 0.3, -0.1 + Math.cos(a + 0.1) * 0.3]], { w: 0.7, sway: 0 }); } } });
    if (s.alone) { s.spring([x, y + 0.3, -0.1], [x, y + 0.72, -0.1], 4, 8, 0.9); }
  }
  // the body
  s.part(null);
  if (!s.alone) disc(by, by - deep, R, { wall: 1.4 });

  // underneath: the roller that lifts the dirt, and the little brush that sweeps edges toward it
  const uy = at(by - deep + 0.05, -1.62);
  s.part(5);
  if (s.alone || apart > 0.06) {
    const c = [-0.35, uy, 0.1], twist = t * TAU * 3, p = (x, a, r = 0.22) => [x, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r];
    s.round({ near: [c[0] + 1.02, c[1], c[2]], far: [c[0] + 0.86, c[1], c[2]], u: Z, v: Y, r: 0.09, wall: 0.9, small: true });
    s.round({ near: [c[0] + 0.86, c[1], c[2]], far: [c[0] - 0.86, c[1], c[2]], u: Z, v: Y, r: 0.22, wall: 1.25, rim: 1, even: true, marks: () => { for (let j = 0; j < 6; j++) { const line = Array.from({ length: 21 }, (_, i) => p(c[0] - 0.84 + i * 0.084, (j / 6) * TAU + Math.abs(i - 10) * 0.09 - twist)).filter((q) => q[2] > c[2] - 0.1 || q[1] > c[1]); if (line.length > 2) s.draw(line, { w: 0.9, sway: 0.1 }); }; } });
  }
  s.part(6);
  {
    const spin = t * TAU * 5, c = s.alone || apart > 0.06 ? [1.25, uy, 0.75] : [1.2, by - deep, 1.12];
    for (let k = 0; k < 3; k++) for (const d of [-0.12, -0.04, 0.04, 0.12]) { const a = (k / 3) * TAU + spin + 0.3; s.draw([[c[0] + Math.cos(a) * 0.1, c[1], c[2] + Math.sin(a) * 0.1], [c[0] + Math.cos(a + d) * 0.58, c[1] - 0.04, c[2] + Math.sin(a + d) * 0.58]], { w: 0.8, sway: 0.1, lift: 6 }); }
    if (s.alone || apart > 0.06) disc(c[1] + 0.12, c[1], 0.13, { wall: 1.1 }, c[0], c[2]);
  }
  if (s.alone) return s.pen;
  // crumbs on the floor in its way
  s.part(null);
  if (scan > 0.05) for (let i = 0; i < 9; i++) { const x = 1.6 + part01(i * 0.38) * 1.0, z = 1.3 + part01(i * 0.61) * 0.7; if (part01(i * 0.27) > roll) s.dot([x, by - deep - 0.06, z], 2 * scan); }
  return s.pen;
}
