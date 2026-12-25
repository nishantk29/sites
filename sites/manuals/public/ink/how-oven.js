// An electric oven opened up: glass cooktop lifted off its burners, door down, and inside the two heating bars, the rack and the fan.
// Played, the door shuts, the bars glow, the loaf rises, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[548, 112], [232, 330], [270, 226], [150, 172], [104, 396]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.82, 0.98), shut = 1 - apart;
  const hot = span(t, 0.26, 0.32) - span(t, 0.72, 0.8), rise = span(t, 0.34, 0.66) * (1 - span(t, 0.95, 0.99)), turn = 6 * span(t, 0.24, 0.8);
  const see = eye({ yaw: -0.42, pitch: 0.2, far: 28, scale: 98 + 14 * shut, at: [334, 246 + 8 * shut] });
  const s = sheet({ see, seed: 409, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.25, D = 1.0;

  // the glass top
  s.part(null);
  const flat = (y, w, d, r) => bend([[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d]], r, true);
  const spots = [[-0.62, 0.42, 0.34], [0.62, 0.42, 0.26], [-0.62, -0.44, 0.24], [0.62, -0.44, 0.34]];
  const slab = (y, h, w, d, wt = 1.3) => { const f = flat(y, w, d, 0.08), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - h, z])])); s.draw(f, { w: wt * 0.75 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5); };
  if (!s.alone) { const y = at(1.38, 2.0); for (const [x, z, r] of spots) s.draw(arc([x, y, z], X, Z, r), { w: 0.8 }); slab(y, 0.07, W, D); }
  // the burners: a ribbon wound in a spiral
  if (open) { s.part(0); const y = at(1.32, 1.56); for (const [x, z, r] of [...spots].sort((a, b) => b[1] - a[1])) { s.draw(Array.from({ length: 81 }, (_, i) => { const a = (i / 80) * TAU * 2.2, q = r * (0.2 + 0.66 * (i / 80)); return [x + Math.cos(a) * q, y + 0.06, z + Math.sin(a) * q]; }), { w: 0.7, sway: 0 }); s.round({ near: [x, y + 0.06, z], far: [x, y - 0.02, z], r, u: X, v: Z, even: true }); } }

  // the door, hinged at the bottom
  const hy = -0.98, a = apart * 1.42, H = 1.72, p = (x, h, out = 0) => [x, hy + h * Math.cos(a) - out * Math.sin(a), D + h * Math.sin(a) + out * Math.cos(a)];
  const quad = (x0, h0, x1, h1, o = 0) => [p(x0, h1, o), p(x0, h0, o), p(x1, h0, o), p(x1, h1, o), p(x0, h1, o)];
  s.part(4);
  const pane = quad(-0.8, 0.42, 0.8, 1.24), slabDoor = (cover) => {
    // shut we see its outside; down, its inside
    const near = a < 0.8 ? 0.12 : 0, far = a < 0.8 ? 0 : 0.12, f = quad(-W, 0, W, H, near), all = hull(s.flat([...f, ...quad(-W, 0, W, H, far)]));
    if (a < 0.8) { s.box([-0.95, hy + 1.45 * Math.cos(a), D + 1.45 * Math.sin(a) + 0.12], [0.95, hy + 1.53 * Math.cos(a), D + 1.45 * Math.sin(a) + 0.24], { w: 1.1 }); }
    s.draw(quad(-0.8, 0.42, 0.8, 1.24, near), { w: 1.1 });
    if (a >= 0.8) { s.draw(quad(-0.72, 0.5, 0.72, 1.16, near), { w: 0.7 }); s.draw([p(-0.5, 0.62, near), p(-0.2, 1.04, near)], { w: 0.8, p: [0.2, 1, 0.2] }); s.draw([p(-0.3, 0.6, near), p(0.02, 1.06, near)], { w: 0.8, p: [0.2, 1, 0.2] }); s.draw(quad(-1.12, 0.1, 1.12, 1.6, near), { w: 0.6 }); }
    s.draw(f, { w: 1 }); s.behind(f, () => s.draw(all, { w: 1.3, round: 0.4, open: 0 })); s.cover(all, 2, cover);
  };
  slabDoor(a < 0.5 ? quad(-0.8, 0.42, 0.8, 1.24, 0.12) : null);

  // the control panel, and the thin sensor inside that it reads
  const F = D + 0.001, inside = [[-1.0, 0.74, F], [-1.0, -0.98, F], [1.0, -0.98, F], [1.0, 0.74, F], [-1.0, 0.74, F]];
  s.part(3);
  for (const x of [-1.0, -0.7, 0.7, 1.0]) { s.draw([[x, 1.06, F + 0.12], [x, 1.14, F + 0.12]], { w: 1, sway: 0 }); s.round({ near: [x, 1.06, F + 0.12], far: [x, 1.06, F], r: 0.105, small: true }); }
  s.draw(bend([[-0.42, 1.2, F], [-0.42, 0.93, F], [0.42, 0.93, F], [0.42, 1.2, F]], 0.04, true), { w: 1 });
  for (const [x, on] of [[-0.24, 1], [-0.06, 1], [0.14, 1]]) if (on) s.draw([[x - 0.05, 1.12, F], [x + 0.04, 1.12, F], [x + 0.04, 1.01, F], [x - 0.05, 1.01, F], [x - 0.05, 1.12, F]], { w: 1, sway: 0 });
  if (s.alone) s.box([-W, 0.84, D - 0.3], [W, 1.3, F], { w: 1.3 });
  s.part(null);
  if (!s.alone) { s.draw(inside, { w: 1.1 }); s.draw([[-W, 0.84, F], [W, 0.84, F]], { w: 0.7 }); s.draw([[-W, -1.1, F], [W, -1.1, F]], { w: 0.8 }); s.draw([[-0.5, -1.24, F], [0.5, -1.24, F]], { w: 1.4 });
    const box = hull(s.flat([[-W, 1.31, D], [W, 1.31, D], [W, -1.5, D], [-W, -1.5, D], [W, 1.31, -D], [W, -1.5, -D], [-W, 1.31, -D]]));
    s.draw([[W, 1.31, D], [W, -1.5, D]], { w: 0.9 }); s.draw([[-W, 1.31, D], [W, 1.31, D], [W, 1.31, -D]], { w: 0.9 }); s.draw(box, { w: 1.4, round: 0.4, open: 0 }); s.cover(box, 2, inside); }

  // inside, front to back: the loaf on its rack, the bars, then the fan in the back wall
  s.part(null);
  if (!s.alone) {
    const y = -0.5, h = 0.3 + 0.2 * rise; const loaf = hull(s.flat([...arc([-0.02, y + h * 0.55, 0.45], X, Y, 0.24 + 0.05 * rise), ...arc([0.5, y + h * 0.55, 0.45], X, Y, 0.24 + 0.05 * rise), [-0.22, y + 0.03, 0.45], [0.7, y + 0.03, 0.45]]));
    for (const x of [0.02, 0.24, 0.46]) s.draw([[x - 0.05, y + h * 0.75, 0.5], [x + 0.07, y + h * 0.75 + 0.13, 0.5]], { w: 1.3 });
    s.draw(loaf, { w: 1.3, round: 0.5, open: 0 }); s.cover(loaf, 1);
    for (let i = 0; i < 9; i++) s.draw([[-0.94 + i * 0.235, y, 0.86], [-0.94 + i * 0.235, y, -0.7]], { w: 0.6, sway: 0 });
    s.draw([[-0.98, y, 0.86], [0.98, y, 0.86]], { w: 1 }); s.draw([[-0.98, y, -0.7], [0.98, y, -0.7]], { w: 0.7 });
  }
  s.part(1);
  const bar = (y, k) => { const p2 = []; for (let i = 0; i < k; i++) { const x = -0.8 + (1.6 * i) / (k - 1); p2.push(...(i % 2 ? [[x, y, 0.7], [x, y, -0.6]] : [[x, y, -0.6], [x, y, 0.7]])); } return p2; };
  for (const [y, k] of [[0.5, 6], [-0.84, 6]]) { s.draw(bar(y, k), { w: 1.25 + hot * 1.2, sway: 0 }); }
  if (hot > 0.05 && !s.alone) for (const y of [-0.72, 0.26]) for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.35; s.draw(Array.from({ length: 9 }, (_, k) => [x + Math.sin(k * 0.8 + t * 60) * 0.03, y + k * 0.018, 0.5]), { w: 1.1 * hot, sway: 0 }); }
  s.part(2);
  { const z = -0.86, c = [-0.36, 0.2]; for (let i = 0; i < 6; i++) { const g = (i / 6 + turn) * TAU; s.draw(Array.from({ length: 7 }, (_, k) => { const r = 0.09 + k * 0.045, q = g + k * 0.09; return [c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r, z]; }), { w: 1.4, sway: 0 }); }
    s.round({ near: [...c, z + 0.03], far: [...c, z], r: 0.08, small: true }); s.draw(arc([...c, z], X, Y, 0.42), { w: 1.1 }); s.draw(arc([...c, z], X, Y, 0.5), { w: 0.8 }); if (s.alone) s.round({ near: [...c, z - 0.02], far: [...c, z - 0.3], r: 0.5, even: true }); }
  s.part(null);
  if (!s.alone) { const B = -0.9; s.draw([[-1, 0.74, B], [-1, -0.98, B], [1, -0.98, B], [1, 0.74, B], [-1, 0.74, B]], { w: 0.7 }); for (const [x, y] of [[-1, 0.74], [-1, -0.98], [1, -0.98], [1, 0.74]]) s.draw([[x, y, D], [x, y, B]], { w: 0.6 }); }
  return s.pen;
}
