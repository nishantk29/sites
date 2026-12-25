// A walk-behind mower taken apart: engine lifted off, the deck with its wheels, handle and bag, the blade dropped out below.
// Played, it goes together, the blade spins, cut grass flies up into the bag, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, along, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[196, 82], [424, 372], [84, 246], [374, 100], [566, 262], [420, 334]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const run = span(t, 0.24, 0.3) - span(t, 0.74, 0.79);
  // x runs back toward the person pushing it
  const see = eye({ yaw: 0.42, pitch: 0.26, far: 30, scale: 82 + 8 * shut, at: [268 - 8 * shut, 262 + 14 * shut] });
  const s = sheet({ see, seed: 239, take, only, weight: 2.8, loose: 0.65 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, y, a = 0, b = 1, x = 0, z = 0) => arc([x, y, z], X, Z, r, a, b);
  const drum = (y1, y0, r, o = {}, x = 0, z = 0) => s.round({ near: [x, y1, z], far: [x, y0, z], u: X, v: Z, r, wall: 1.25, rim: 1, even: true, ...o });

  // the engine: starter on top, fuel cap, exhaust guard, its shaft pointing straight down
  s.part(0);
  const ey = at(0.36, 1.18);
  for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU + (s.alone ? 0 : run * t * 90); s.draw([0.1, 0.24].map((r) => [Math.cos(g) * r, ey + 0.86, Math.sin(g) * r]), { w: 0.8, sway: 0 }); }
  drum(ey + 0.86, ey + 0.72, 0.34, { wall: 1.15 });
  drum(ey + 0.92, ey + 0.76, 0.13, { wall: 1 }, 0.5, 0.18);
  s.box([0.26, ey + 0.36, -0.12], [0.78, ey + 0.76, 0.46], { w: 1.15 });
  for (let i = 0; i < 4; i++) s.draw([[-0.66 + i * 0.09, ey + 0.52, 0.42], [-0.66 + i * 0.09, ey + 0.2, 0.42]], { w: 0.8, sway: 0 });
  s.box([-0.74, ey + 0.12, 0.0], [-0.3, ey + 0.6, 0.42], { w: 1.1 });
  drum(ey + 0.72, ey + 0.1, 0.56, { wall: 1.3, marks: () => { for (const d of [0.5, 0.42, 0.34, 0.26]) s.draw(ring(0.56, ey + d, 0.04, 0.46), { w: 0.7 }); } });
  drum(ey + 0.1, ey, 0.66, { wall: 1.15 });
  if (s.alone || apart > 0.06) drum(ey, ey - 0.42, 0.08, { wall: 1.05, small: true });

  // the handle, with the bar you hold down
  s.part(3);
  const grip = [2.75, 2.05], root = [0.98, 0.18], W = 0.72;
  { const bar = (z) => [[root[0], root[1], z], [2.2, 1.5, z], [grip[0], grip[1], z]];
    const top = bend([[2.2, 1.5, W], [grip[0], grip[1], W], [grip[0], grip[1], -W], [2.2, 1.5, -W]], 0.16);
    const squeeze = s.alone ? 0 : 0.16 * run, bail = bend([[2.36, 1.66, W - 0.06], [grip[0] - 0.24 + squeeze, grip[1] + 0.06 - squeeze * 0.1, W - 0.1], [grip[0] - 0.24 + squeeze, grip[1] + 0.06 - squeeze * 0.1, -W + 0.1], [2.36, 1.66, -W + 0.06]], 0.14);
    s.hose(bail, 5, { w: 0.9 }); s.hose(top, 9, { w: 1.1 });
    if (!s.alone || only === 3) { s.hose(bar(W).slice(0, 2), 8, { w: 1.1 }); }
    s.draw(sweep([2.3, 1.56, W], [1.9, 1.3, W + 0.06], [1.5, 0.9, W], [1.1, 0.5, W - 0.1]), { w: 0.7 });
    if (s.alone) s.hose(bar(-W).slice(0, 2), 8, { w: 1.1 }); }

  // the bag behind the deck, a flap at its mouth
  s.part(4);
  const bx = at(1.0, 1.75);
  { const y0 = -0.5, f = [[bx, 0.22, 0.6], [bx, y0 + 0.12, 0.6], [bx + 1.3, y0, 0.6], [bx + 1.42, 0.62, 0.6], [bx + 0.5, 0.62, 0.6]], b = f.map(([x, y]) => [x, y, -0.6]);
    const near = bend(f, 0.12, true), all = hull(s.flat([...near, ...bend(b, 0.12, true)]));
    for (let i = 1; i < 5; i++) s.draw([[bx + 0.1 + i * 0.26, 0.5, 0.6], [bx + 0.06 + i * 0.26, y0 + 0.16, 0.6]], { w: 0.45 });
    for (const y of [0.36, 0.12, -0.12]) s.draw([[bx + 0.22, y, 0.6], [bx + 1.3, y, 0.6]], { w: 0.45 });
    s.draw(near, { w: 1 }); s.behind(near, () => s.draw(all, { w: 1.3, round: 0.5, open: 0 })); s.cover(all); }

  // four wheels
  s.part(5);
  const wheel = (x, z, r, alone) => {
    const roll = alone ? 0 : -run * t * TAU * 2, y = -0.52 + r;
    s.draw(arc([x, y, z + 0.12], X, Y, r * 0.24), { w: 0.9 });
    for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + roll; s.draw([0.34, 0.62].map((k) => [x + Math.cos(g) * r * k, y + Math.sin(g) * r * k, z + 0.12]), { w: 0.8, sway: 0 }); }
    s.draw(arc([x, y, z + 0.12], X, Y, r * 0.7), { w: 0.8 });
    s.round({ near: [x, y, z + 0.12], far: [x, y, z - 0.08], u: X, v: Y, r, wall: 1.3, rim: 1, even: true });
  };
  if (s.alone) wheel(-1.0, 1.0, 0.32, true);
  else { wheel(-1.05, 0.96, 0.3); wheel(0.95, 0.96, 0.36); }

  // the deck: a steel hood, its back opening into the bag
  s.part(2);
  { const top = bend([[-1.1, 0.12, 0.86], [-1.36, 0.12, 0.3], [-1.36, 0.12, -0.3], [-1.1, 0.12, -0.86], [1.0, 0.12, -0.86], [1.0, 0.12, 0.86]], 0.3, true), low = top.map(([x, , z]) => [x * 1.05, -0.36, z * 1.05]);
    const all = hull(s.flat([...top, ...low]));
    if (s.alone || apart > 0.3) { s.draw(ring(0.2, 0.12, 0, 1, 0, 0), { w: 0.9 }); for (const g of [0.1, 0.43, 0.76]) s.draw(ring(0.045, 0.12, 0, 1, Math.cos(g * TAU) * 0.48, Math.sin(g * TAU) * 0.48), { w: 0.8, sway: 0 }); }
    s.draw(ring(0.72, 0.12, 0.03, 0.47), { w: 0.6 });
    s.draw(top, { w: 1 }); s.behind(top, () => { s.draw(low.map(([x, , z]) => [x, -0.27, z]), { w: 0.6 }); s.draw(all, { w: 1.4, round: 0.5, open: 0 }); }); s.cover(all);
    if (!s.alone) { s.part(3); s.hose([[root[0], root[1], -W], [2.2, 1.5, -W]], 8, { w: 1 }); s.part(5); wheel(-1.05, -1.0, 0.3); } }

  // grass going round and back into the bag
  if (run > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 14; i++) { const x = -1.9 + i * 0.07 + part01(i * 0.38) * 0.05; s.draw([[x, -0.54, 0.95], [x - 0.03 + part01(i * 0.7) * 0.06, -0.2 + part01(i * 0.3) * 0.12, 0.95]], { w: 1, p: [1, 0.3], sway: 0.1 }); }
    const path = sweep([0.9, 0.1, 0.4], [1.3, 0.86, 0.5], [1.75, 1.0, 0.5], [2.2, 0.8, 0.4]);
    for (let i = 0; i < 9; i++) { const p = along(path, part01(t * 7 + i / 9)), k = part01(i * 0.38) * 0.2; s.pen.draw(s.flat([[p[0], p[1] + k, p[2]], [p[0] + 0.08, p[1] + k + 0.05, p[2]]]), { w: 1.2 * run, sway: 0 }); }
  }

  // the blade: sharp at both tips, the back edge bent up like a fan
  s.part(1);
  if (s.alone || apart > 0.06) {
    const y = at(-0.2, -1.42), g = 0.24, u = [Math.cos(g), 0, Math.sin(g)], v = [-Math.sin(g), 0, Math.cos(g)], p = (a, b, h = 0) => [u[0] * a + v[0] * b, y + h, u[2] * a + v[2] * b];
    s.round({ near: [0, y + 0.1, 0], far: [0, y + 0.02, 0], u: X, v: Z, r: 0.12, wall: 1, small: true });
    for (const k of [1, -1]) {
      const wing = [p(k * 0.82, -k * 0.13), p(k * 0.86, -k * 0.24, 0.2), p(k * 1.3, -k * 0.24, 0.2), p(k * 1.32, -k * 0.13), p(k * 0.82, -k * 0.13)];
      s.draw(wing, { w: 1.1 }); s.cover(wing, 0);
      s.draw([p(k * 0.84, k * 0.07), p(k * 1.32, k * 0.07)], { w: 0.7 });
    }
    const flat = [p(-1.32, -0.13), p(-1.32, 0.13), p(1.32, 0.13), p(1.32, -0.13), p(-1.32, -0.13)];
    s.draw(flat, { w: 1.3, sway: 0.4 }); s.cover(flat, 0);
    s.draw(flat.slice(1, 3).map(([x, yy, z]) => [x, yy - 0.05, z]), { w: 1 });
    if (s.alone) for (const k of [0, 0.5]) s.draw(ring(1.55, y, k + 0.06, k + 0.2), { w: 1, p: [0.2, 1, 0.5] });
  }
  s.part(null);
  return s.pen;
}
