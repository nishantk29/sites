// A microwave oven with its door open and the control panel slid off, so the works beside the oven show.
// Played, it closes, the waves bounce about, the plate turns, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[352, 392], [314, 212], [300, 112], [148, 136], [222, 356], [58, 214], [446, 250]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const out = 1 - span(t, 0.03, 0.18) + span(t, 0.8, 0.96), shut = 1 - out;
  const go = span(t, 0.2, 0.26) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.46, pitch: 0.24, far: 22, scale: 86 + 26 * shut, at: [262 + 50 * shut, 244 - 4 * shut] });
  const s = sheet({ see, seed: 91, take, only, weight: 2.8, loose: 0.6 });
  const live = s.alone ? 1 : go, run = t * 6;
  // L to M is the oven, M to R the space for the works
  const L = -1.75, M = 0.75, R = 1.75, B = -1.05, T = 1.05, F = 1.1, K = -1.1;

  // the door on its left hinge: a frame, a window, and a metal sheet full of holes
  s.part(5);
  const a = out * 2.15, hinge = [L - 0.04, F + 0.05], q = (u, y, n = 0) => [hinge[0] + Math.cos(a) * u - Math.sin(a) * n, y, hinge[1] + Math.sin(a) * u + Math.cos(a) * n];
  const W = M - L + 0.08, rect = (u0, u1, y0, y1, n = 0) => bend([q(u0, y1, n), q(u0, y0, n), q(u1, y0, n), q(u1, y1, n)], 0.09, true);
  const pane = rect(0.34, W - 0.42, B + 0.34, T - 0.34);
  const holes = () => { for (let i = 0; i < 22; i++) for (let j = 0; j < 13; j++) { const u = 0.46 + (i + (j % 2) / 2) * 0.08, y = B + 0.44 + j * 0.105; if (u < W - 0.5 && y < T - 0.4) s.dot(q(u, y, 0), 1); } };
  if (s.alone || out > 0.55 || out < 0.02) holes();
  s.draw(pane, { w: 1 });
  s.draw([q(W - 0.17, B + 0.4, 0.02), q(W - 0.17, T - 0.4, 0.02)], { w: 2.1, sway: 0.2 });
  const face = rect(0, W, B - 0.04, T + 0.04);
  s.draw(face, { w: 1.35 });
  s.cover(face, 1.5, pane);
  const edge = [q(W, B - 0.04), q(W, T + 0.04), q(W, T + 0.04, -0.14), q(W, B - 0.04, -0.14), q(W, B - 0.04)];
  if (out > 0.1) { s.draw(edge, { w: 0.9 }); s.cover(edge); }

  // the control panel, pulled forward
  if (!s.alone) {
    s.part(null);
    const pz = F + 0.05 + out * 0.3, px = out * 2.15, p = (x, y) => [x + px, y, pz];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) s.draw(bend([p(M + 0.2 + j * 0.22, 0.12 - i * 0.2), p(M + 0.2 + j * 0.22, 0.24 - i * 0.2), p(M + 0.36 + j * 0.22, 0.24 - i * 0.2), p(M + 0.36 + j * 0.22, 0.12 - i * 0.2)], 0.03, true), { w: 0.6, sway: 0.2 });
    s.draw(bend([p(M + 0.18, 0.5), p(M + 0.18, 0.8), p(R - 0.18, 0.8), p(R - 0.18, 0.5)], 0.04, true), { w: 0.9 });
    s.draw([p(M + 0.42, 0.72), p(M + 0.42, 0.58)], { w: 1 }); s.draw([p(M + 0.56, 0.72), p(M + 0.56, 0.58)], { w: 1 });
    s.draw(bend([p(M + 0.22, -0.88), p(M + 0.22, -0.68), p(R - 0.22, -0.68), p(R - 0.22, -0.88)], 0.05, true), { w: 0.9 });
    s.box([M + 0.05 + px, B - 0.04, pz - 0.12], [R + px, T + 0.04, pz], { w: 1.25 });
  }

  // power pack: an iron block with two windings, and a round capacitor
  s.part(0);
  const tx = M + 0.24, tz = 0.35;
  for (let k = 0; k < 6; k++) s.draw(bend([[tx + 0.08, B + 0.16, tz + 0.03 + k * 0.012], [tx + 0.08, B + 0.6 - k * 0.012, tz + 0.03], [tx + 0.6, B + 0.6 - k * 0.012, tz + 0.03], [tx + 0.6, B + 0.16, tz + 0.03]].map(([x, y, z], i) => [x + (i < 2 ? k * 0.035 : -k * 0.035), y - (i === 1 || i === 2 ? k * 0.03 : 0), z]), 0.05), { w: 0.6, sway: 0.2 });
  s.box([tx, B + 0.06, tz - 0.62], [tx + 0.68, B + 0.72, tz], { w: 1.25 });
  s.round({ near: [M + 0.3, B + 0.98, tz], far: [M + 0.3, B + 0.98, tz - 0.55], r: 0.17, wall: 1 });
  s.draw(sweep([tx + 0.5, B + 0.72, tz - 0.1], [tx + 0.56, B + 1.0, tz - 0.1], [tx + 0.62, B + 1.15, tz - 0.05], [M + 0.62, 0.34, tz - 0.1]), { w: 0.9 });

  // magnetron: a block of cooling fins with its aerial pointing up into the tunnel
  s.part(1);
  const mx = M + 0.32, my = 0.3, mz = 0.3;
  for (let i = 0; i < 6; i++) s.draw([[mx + 0.03, my + 0.06 + i * 0.055, mz], [mx + 0.55, my + 0.06 + i * 0.055, mz]], { w: 0.75, sway: 0.2 });
  s.box([mx, my, mz - 0.5], [mx + 0.58, my + 0.4, mz], { w: 1.25 });
  s.round({ near: [mx + 0.29, my + 0.62, mz - 0.25], far: [mx + 0.29, my + 0.4, mz - 0.25], r: 0.1, u: X, v: Z, rim: 0.7, wall: 1 });
  if (s.alone || go > 0.3) for (let i = 0; i < 3; i++) { const r = 0.16 + part01(run * 2 + i / 3) * 0.22; s.draw(arc([mx + 0.29, my + 0.62, mz - 0.25], X, Y, r, 0.1, 0.4), { w: 0.8, p: [0.3, 1, 0.3] }); }

  // the fan that cools it, at the back
  s.part(6);
  const fy = 0.1, fz = -0.78, fx = M + 0.6;
  for (let i = 0; i < 5; i++) { const g = (i / 5 + run * 4) * TAU, p = (r, d) => [fx + Math.cos(g + d) * r, fy + Math.sin(g + d) * r, fz]; s.draw(sweep(p(0.06, 0), p(0.2, 0.42), p(0.32, 0.34), p(0.3, -0.05), p(0.06, 0)), { w: 0.9, sway: 0.1 }); }
  s.draw(arc([fx, fy, fz], X, Y, 0.06), { w: 0.8 });
  s.round({ near: [fx, fy, fz], far: [fx, fy, fz - 0.14], r: 0.38, wall: 1.1 });
  if (s.alone) for (let i = 0; i < 3; i++) { const k = part01(run + i / 3) * 0.2; s.draw(sweep([fx - 0.25 + i * 0.25, fy + 0.1 - i * 0.1, fz + 0.3 + k], [fx - 0.2 + i * 0.25, fy + 0.16 - i * 0.1, fz + 0.6 + k], [fx - 0.25 + i * 0.25, fy + 0.1 - i * 0.1, fz + 0.9 + k]), { w: 0.7, p: [0.3, 1, 0.3] }); }

  // the tunnel that leads the waves from the magnetron over the oven's ceiling
  s.part(2);
  const wave = (from, to, n, amp, shift, up = Y) => Array.from({ length: n * 14 + 1 }, (_, i) => { const k = i / (n * 14); return from.map((v, j) => v + (to[j] - v) * k + up[j] * Math.sin((k * n - shift) * TAU) * amp); });
  const y0 = T - 0.02, y1 = T + 0.3, z0 = -0.25, z1 = 0.35, x0 = -0.9, x1 = M + 0.95;
  if (live > 0.1) s.draw(wave([x1 - 0.2, (y0 + y1) / 2, z1], [x0 + 0.2, (y0 + y1) / 2, z1], 4, 0.07, run * 3), { w: 0.9 * live, sway: 0.1, land: 2, lift: 4 });
  s.box([x0, y0, z0], [x1, y1, z1], { w: 1.2 });
  if (s.alone) s.draw([[x0 + 0.1, y0 - 0.05, z1], [x0 + 0.5, y0 - 0.05, z1]], { w: 1.6 });

  // the plate, its roller and motor, and the dinner on it
  s.part(4);
  const spin = run * TAU / 6 * 2, px = (L + M) / 2, py = B + 0.16;
  const dish = arc([px, py + 0.1, 0], X, Z, 0.62);
  const food = arc([px, py + 0.12, 0], X, Z, 0.34, 0, 0.5), top = sweep([px - 0.34, py + 0.12, 0], [px - 0.3, py + 0.34, 0], [px - 0.06, py + 0.46, 0], [px + 0.2, py + 0.4, 0], [px + 0.34, py + 0.12, 0]);
  for (let i = 0; i < 5; i++) { const g = part01(i / 5 + spin / TAU); if (g < 0.5) s.draw(sweep([px + Math.cos(g * TAU) * 0.3, py + 0.16, Math.sin(g * TAU) * 0.3], [px + Math.cos(g * TAU) * 0.24, py + 0.3, Math.sin(g * TAU) * 0.2], [px + Math.cos(g * TAU) * 0.1, py + 0.42, Math.sin(g * TAU) * 0.08]), { w: 0.6 }); }
  s.draw(top, { w: 1.15 }); s.draw(food, { w: 1.1 }); s.cover([...top, ...food], 1);
  s.draw(dish, { w: 1 }); s.cover(dish, 1);
  const glass = arc([px, py, 0], X, Z, 0.98);
  for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + spin / 2; s.draw([[px + Math.cos(g) * 0.78, py + 0.01, Math.sin(g) * 0.78], [px + Math.cos(g) * 0.9, py + 0.01, Math.sin(g) * 0.9]], { w: 0.7 }); }
  s.draw(glass, { w: 1.15, round: 0.4, open: 0 }); s.draw(arc([px, py - 0.04, 0], X, Z, 0.98, 0, 0.5), { w: 0.8 }); s.cover(glass, 1);
  if (s.alone) { s.round({ near: [px, py - 0.1, 0], far: [px, py - 0.34, 0], r: 0.12, u: X, v: Z, wall: 1 }); s.round({ near: [px, py - 0.4, 0], far: [px, py - 0.6, 0], r: 0.3, u: X, v: Z, wall: 1.1 }); }
  if (s.alone || go > 0.5) for (let i = 0; i < 3; i++) { const x = px - 0.16 + i * 0.16, y = py + 0.56 + 0.03 * Math.sin((run + i / 3) * TAU); s.draw(sweep([x, y, 0], [x + 0.05, y + 0.08, 0], [x - 0.03, y + 0.17, 0], [x + 0.03, y + 0.26, 0]), { w: 0.65, p: [0.3, 1, 0.3] }); }

  // the oven box: waves come through the ceiling and bounce off every wall
  s.part(3);
  if (live > 0.1) {
    const c = [[-0.5, T], [M, 0.1], [0.05, B + 0.62], [-0.9, T], [L, 0.0], [-0.95, B + 0.6]];
    for (const i of [0, 1, 3, 4]) { const [p, r] = [c[i], c[i + 1]], l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l, 0]; s.draw(wave([...p, 0.2], [...r, 0.2], Math.round(l / 0.3), 0.06, run * 2, n), { w: 0.75 * live, sway: 0.1, land: 2, lift: 4 }); }
  }
  const box = (x, y) => [[x, y, F], [x, y, K]];
  s.draw([[L, T, F], [M, T, F], [M, B, F], [L, B, F], [L, T, F]], { w: 1.3 });
  s.draw([[L, T, K], [M, T, K], [M, B, K], [L, B, K], [L, T, K]], { w: 0.6 });
  for (const [x, y] of [[L, T], [M, B], [L, B]]) s.draw(box(x, y), { w: 0.6 });
  if (s.alone) return s.pen;

  // the case
  s.part(null);
  s.draw([[M, B, F], [R, B, F], [R, B, K]], { w: 1.4 });
  s.draw([[R, T, F], [R, T, K], [L, T, K], [L, T, F]], { w: 0.9 });
  s.draw([[M, T, F], [R, T, F], [R, B, F]], { w: 0.9 }); s.draw([[R, T, K], [R, B, K]], { w: 0.9 });
  for (const [x, z] of [[L + 0.3, F - 0.2], [R - 0.25, F - 0.2], [R - 0.2, K + 0.25]]) s.draw([[x - 0.1, B - 0.1, z], [x + 0.1, B - 0.1, z]], { w: 2.2, sway: 0.2 });
  return s.pen;
}
