// A round air purifier stacked apart: vents and buttons, fan, the filter with its three layers pulled out of each other, and
// the base with its slots. Played, it closes, draws dusty air in low and blows it out clean at the top, and opens again.
import { eye, arc, span } from './pen.js';
import { sheet, sweep, along, part01, X, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[206, 62], [206, 140], [436, 322], [436, 262], [436, 206], [196, 420]];

const TAU = Math.PI * 2, R = 1;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const run = span(t, 0.24, 0.3) - span(t, 0.74, 0.8);
  const see = eye({ yaw: -0.3, pitch: 0.34, far: 28, scale: 74 + 22 * shut, at: [320, 246 + 16 * shut] });
  const s = sheet({ see, seed: 251, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, y, a = 0, b = 1) => arc([0, y, 0], X, Z, r, a, b);
  const drum = (y1, y0, r, o = {}) => s.round({ near: [0, y1, 0], far: [0, y0, 0], u: X, v: Z, r, wall: 1.3, rim: 1, even: true, ...o });
  const wall = (a, y, r) => [Math.cos(a * TAU) * r, y, Math.sin(a * TAU) * r];

  // clean air going up, dusty air coming in at the bottom
  if (run > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 5; i++) { const k = part01(t * 5 + i * 0.2), x = -0.6 + i * 0.3, y = 1.55 + k * 0.5; s.draw(sweep([x, y, 0], [x + 0.07, y + 0.16, 0], [x - 0.03, y + 0.34, 0], [x + 0.05, y + 0.5, 0]), { w: 1.3 * run * (1 - k * 0.7), p: [0.3, 1, 0.2] }); }
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const path = sweep([side * 2.5, -1.5 + part01(i * 0.38) * 1.1, 0.7], [side * 1.8, -1.2 + part01(i * 0.61) * 0.5, 0.7], [side * 0.98, -1.1 + part01(i * 0.27) * 0.4, 0.5]); s.dot(along(path, part01(t * 4 + i / 8)), 2.2 * run); }
  }

  // the top: a ring of buttons, and the vents round it
  s.part(0);
  const gy = at(1.4, 2.36);
  s.draw(ring(0.12, gy), { w: 0.9, sway: 0 });
  for (const a of [0.02, 0.16, 0.34, 0.48, 0.75]) s.dot([Math.cos(a * TAU) * 0.27, gy, Math.sin(a * TAU) * 0.27], 2);
  s.draw(ring(0.4, gy), { w: 0.9 });
  for (let i = 0; i < 26; i++) s.draw([wall(i / 26, gy, 0.5), wall(i / 26 + 0.022, gy, 0.82)], { w: 0.9, sway: 0 });
  drum(gy, gy - 0.16, 0.94, { wall: 1.25 });

  if (s.alone || apart > 0.06) {
    // the fan: air comes up its middle and is thrown out by the blades
    s.part(1);
    const fy = at(1.1, 1.72);
    drum(fy + 0.04, fy, 0.2, { wall: 1 });
    for (let i = 0; i < 18; i++) { const g = i / 18; s.draw([0, 0.5, 1].map((k) => wall(g + 0.06 * k * k, fy, 0.3 + 0.36 * k)), { w: 1, sway: 0.1 }); }
    drum(fy, fy - 0.32, 0.72, { marks: () => { for (let i = 1; i < 14; i++) s.draw([wall(i / 28, fy - 0.05, 0.72), wall(i / 28 + 0.015, fy - 0.28, 0.72)], { w: 0.7, sway: 0 }); } });

    // the filter, its layers pulled up out of each other: carbon inside, folded paper round it, mesh outside
    const y0 = at(-1.0, -1.12);
    s.part(4);
    { const y = at(0.5, 0.98);
      drum(y, s.alone ? y - 1 : at(y0, 0.46), 0.42, { bore: 0.26, wall: 1.2, marks: () => { for (let i = 0; i < 46; i++) { const a = part01(i * 0.5698) * 0.44 + 0.03; s.dot(wall(a, y - 0.05 - part01(i * 0.7549) * (s.alone ? 0.9 : 0.44), 0.42), 1.7); } } }); }
    s.part(3);
    { const y = at(0.45, 0.46), n = 44;
      const zig = Array.from({ length: n * 2 + 1 }, (_, i) => wall(i / (n * 2), y, i % 2 ? 0.52 : 0.68));
      s.draw(zig, { w: 0.8, sway: 0 });
      drum(y, s.alone ? y - 1 : at(y0, -0.04), 0.7, { bore: 0.46, rim: 0.6, marks: () => { for (let i = 1; i < 22; i++) s.draw([wall(i / 44, y - 0.02, 0.7), wall(i / 44, s.alone ? y - 0.98 : y - 0.5, 0.7)], { w: 0.7, sway: 0 }); } }); }
    s.part(2);
    { const y = at(0.4, -0.04), low = s.alone ? y - 1 : y0;
      drum(y, low, 0.86, { bore: 0.76, marks: () => { for (let i = 1; i < 16; i++) { s.draw([wall(i / 32, y - 0.04, 0.86), wall(i / 32 + 0.05, low + 0.04, 0.86)], { w: 0.45, sway: 0 }); s.draw([wall(i / 32, y - 0.04, 0.86), wall(i / 32 - 0.05, low + 0.04, 0.86)], { w: 0.45, sway: 0 }); } } }); }
  }

  // the base: slots all the way round for the air to come in
  s.part(5);
  const by = at(1.26, -1.5), low = at(-1.5, -2.36);
  drum(by, low, R, { wall: 1.4, ...(s.alone || apart > 0.06 ? { bore: 0.92, inside: (m) => s.draw(ring(0.9, by - 0.24), { w: 0.6, within: m }) } : {}),
    marks: () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 15; i++) { const a = 0.02 + i * 0.032 + (j % 2) * 0.016; if (a < 0.48) s.draw([wall(a, low + 0.14 + j * 0.15, R), wall(a, low + 0.24 + j * 0.15, R)], { w: 1, sway: 0 }); } if (shut > 0.9) s.draw(ring(R, low + 0.86, 0.02, 0.48), { w: 0.7 }); } });
  s.part(null);
  return s.pen;
}
