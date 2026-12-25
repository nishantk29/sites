// A clothes dryer pulled apart front to back: front with its door hole, lint screen, drum with its belt, motor with the fan, heater, and
// the back with the vent hose. Played, it closes, the clothes tumble, warm air leaves by the hose, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[52, 418], [270, 100], [344, 128], [326, 404], [604, 270]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const go = span(t, 0.27, 0.32) - span(t, 0.7, 0.76), turn = 4 * span(t, 0.26, 0.78);
  const see = eye({ yaw: -0.9 + 0.28 * shut, pitch: 0.22, far: 30, scale: 64 + 22 * shut, at: [362 - 50 * shut, 238] });
  const s = sheet({ see, seed: 419, take, only, weight: 2.8, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.5, H = 1.72, dy = 0.12;
  const ring = (r, z, a = 0, b = 1, x = 0, y = dy) => arc([x, y, z], X, Y, r, a, b);
  const pane = (z, w = W, h = H, r = 0.12) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);

  // the lint screen: fine mesh in a frame
  if (open) {
    s.part(0);
    { const z = at(1.3, 4.9), y0 = -1.75, y1 = -0.75, w = 0.52, f = bend([[-w, y1, z], [-w * 0.7, y0, z], [w * 0.7, y0, z], [w, y1, z]], 0.08, true);
      for (let i = 1; i < 8; i++) { const x = -w + (i * w * 2) / 8; s.draw([[x, y1 - 0.06, z], [x * 0.72, y0 + 0.08, z]], { w: 0.5, sway: 0 }); } for (let i = 1; i < 8; i++) { const y = y1 - i * 0.12, k = w * (1 - 0.3 * ((y1 - y) / (y1 - y0))) - 0.03; s.draw([[-k, y, z], [k, y, z]], { w: 0.5, sway: 0 }); }
      s.draw([[-0.2, y1 + 0.1, z], [0.2, y1 + 0.1, z]], { w: 1.6 }); const all = hull(s.flat([...f, ...f.map(([x, y]) => [x, y, z - 0.08])])); s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.25, round: 0.4, open: 0 })); s.cover(all, 1.5); }
  }
  // the front, with controls and the round opening
  s.part(null);
  const fz = at(1.3, 3.9);
  if (!s.alone) {
    s.draw(arc([0.9, 1.46, fz], X, Y, 0.15), { w: 1 }); s.draw([[0.9, 1.46, fz], [0.98, 1.57, fz]], { w: 1.1, sway: 0 }); s.draw([[-1.25, 1.46, fz], [-0.5, 1.46, fz]], { w: 1.2 }); for (const x of [0.2, 0.42]) s.dot([x, 1.46, fz], 2);
    s.draw([[-W, 1.24, fz], [W, 1.24, fz]], { w: 0.7 });
    s.draw(ring(0.92, fz), { w: 1.1 }); s.draw(ring(1.02, fz), { w: 1 });
    const f = pane(fz), edge = hull(s.flat([...f, ...pane(fz - (open ? 0.14 : 2.6))]));
    s.draw(f, { w: 1.1 }); s.behind(f, () => s.draw(edge, { w: 1.4, round: 0.4, open: 0 }));
    if (shut > 0.94) {
      // clothes going round behind the opening, over the top and dropping
      s.cover(edge, 2, ring(0.92, fz));
      for (let i = 0; i < 5; i++) { const g = part01(turn * 0.8 + i / 5), lift = g < 0.6, a = -0.4 + g * 4, r = 0.56, c = lift ? [Math.cos(a - 1.2) * r, dy + Math.sin(a - 1.2) * r] : [-0.45 + (g - 0.6) * 1.0, dy + 0.5 - ((g - 0.6) / 0.4) ** 2 * 1.0], q = Array.from({ length: 25 }, (_, k) => { const b = (k / 24) * TAU, rr = 0.2 + 0.045 * Math.sin(b * 3 + i * 2); return [c[0] + Math.cos(b) * rr, c[1] + Math.sin(b) * rr * 0.8, 0.9]; }); s.draw(q, { w: 1.3 }); s.cover(q, 1); }
      s.draw(ring(0.9, 0.2), { w: 0.6 }); for (const k of [0, 1, 2]) { const g = (k / 3 + turn) * TAU; s.draw([0.9, 0.72].map((r) => [Math.cos(g) * r, dy + Math.sin(g) * r, 0.4]), { w: 1.6, sway: 0 }); }
    } else s.cover(edge, 2, ring(0.92, fz));
  }
  if (open) {
    // the drum: fins inside, belt round it
    s.part(1);
    { const z0 = at(1.0, 2.35), z1 = at(-0.6, 0.75);
      s.round({ near: [0, dy, z0], far: [0, dy, z1], r: 1.16, bore: 1.06, solid: true, wall: 1.4,
        inside: (m) => { const n = s.pen.covers.length; s.cover([[-300, -300], [-300, 900], [1000, 900], [1000, -300], [-300, -300]], 1, m); for (const k of [0.12, 0.45, 0.79]) { const g = (k + turn) * TAU, e = (r, z, d = 0) => [Math.cos(g + d) * r, dy + Math.sin(g + d) * r, z], f = [e(1.05, z0), e(0.78, z0 - 0.1), e(0.78, z1 + 0.1), e(1.05, z1)]; s.draw(f, { w: 1 }); } s.draw(ring(1.0, z1), { w: 0.7 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const x = -0.6 + j * 0.15, y = dy - 0.3 + i * 0.15; if (Math.hypot(x, y - dy) < 0.62) s.dot([x, y, z1], 1.5); } s.pen.covers.length = n; s.cover(m, 1); },
        marks: () => { const z = (z0 + z1) / 2; s.draw(ring(1.16, z + 0.07, -0.3, 0.35), { w: 1 }); s.draw(ring(1.16, z - 0.07, -0.3, 0.35), { w: 1 }); } }); }
    // the motor, its small pulley, and the fan on its other end
    s.part(3);
    { const y = -1.42, x = 0.7, z = at(0.4, 0.95);
      s.round({ near: [x, y, z + 0.32], far: [x, y, z + 0.18], r: 0.12, small: true }); s.round({ near: [x, y, z + 0.18], far: [x, y, z - 0.4], r: 0.32, even: true, marks: () => { for (let i = 0; i < 5; i++) s.draw(arc([x, y, z + 0.08 - i * 0.1], X, Y, 0.32, -0.1, 0.24), { w: 0.8 }); } });
      const w = z - 0.55; for (let i = 0; i < 10; i++) { const g = (i / 10 + turn * 2) * TAU; s.draw([[x + Math.cos(g) * 0.2, y + Math.sin(g) * 0.2, w], [x + Math.cos(g + 0.2) * 0.42, y + Math.sin(g + 0.2) * 0.42, w]], { w: 1, sway: 0 }); } s.round({ near: [x, y, w], far: [x, y, w - 0.16], r: 0.46, even: true }); }
    // the heater: a box with a wire wound to and fro
    s.part(2);
    { const z = at(-0.7, -0.55), y = 0.35, zig = []; for (let i = 0; i < 9; i++) { const x = -0.56 + i * 0.14; zig.push(...(i % 2 ? [[x, y + 0.58, z], [x, y - 0.58, z]] : [[x, y - 0.58, z], [x, y + 0.58, z]])); }
      s.draw(zig, { w: 1.5, sway: 0 }); s.box([-0.76, y - 0.76, z - 0.24], [0.76, y + 0.76, z], { w: 1.3 }); }
  }
  // the back and its hose
  s.part(4);
  const bz = at(-1.3, -1.6), hy = -1.1;
  if (s.alone || shut < 0.94) {
    s.hose(sweep([0.7, hy, bz - 0.25], [1.1, hy, bz - 0.8], [1.5, hy + 0.4, bz - 1.2], [1.6, hy + 1.3, bz - 1.4]), 24, { w: 1.1 });
    if (s.alone) { const p = sweep([0.7, hy, bz - 0.25], [1.1, hy, bz - 0.8], [1.5, hy + 0.4, bz - 1.2], [1.6, hy + 1.3, bz - 1.4]); s.round({ near: [0.7, hy, bz], far: [0.7, hy, bz - 0.25], r: 0.24, even: true }); }
    s.part(null);
    if (!s.alone) { s.draw(arc([0.7, hy, bz], X, Y, 0.24), { w: 1.1 }); for (let i = 0; i < 5; i++) s.draw([[-1.1, -0.9 - i * 0.12, bz], [-0.4, -0.9 - i * 0.12, bz]], { w: 0.8 }); const f = pane(bz), all = hull(s.flat([...f, ...pane(bz - 0.14)])); s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.3, round: 0.4, open: 0 })); s.cover(all); }
  }
  // closed: warm air leaving at the side
  s.part(null);
  if (!s.alone && go > 0.05) for (let i = 0; i < 3; i++) { const x = 520 + part01(t * 6 + i / 3) * 60, y = 250 + i * 26; s.draw(Array.from({ length: 17 }, (_, k) => [x + k * 2.6, y + Math.sin(k * 0.75) * 6]), { w: 1.6 * go, sway: 0, p: [0.3, 1, 0.3] }); }
  return s.pen;
}
