// An inkjet printer with its lid off: paper and rollers, carriage on its rail and belt, cartridges, print head, clear
// strip and parking pad. Played, it closes up, the head runs back and forth, the page comes out, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[462, 164], [192, 240], [198, 172], [214, 306], [482, 232], [480, 306]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.18) + span(t, 0.84, 0.98);
  const run = span(t, 0.2, 0.24) - span(t, 0.78, 0.82), done = span(t, 0.24, 0.78) * (1 - span(t, 0.84, 0.9));
  const see = eye({ yaw: -0.42, pitch: 0.46, far: 26, scale: 84, at: [306, 334] });
  const s = sheet({ see, seed: 139, take, only, weight: 2.8, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 2.05, D = 1.1, T = 0.85, B = -0.35;

  // the lid
  s.part(null);
  if (!s.alone) {
    const y = at(T + 0.32, 3.4), top = bend([[-W, y, D], [-W, y, -D], [W, y, -D], [W, y, D]], 0.12, true), low = top.map(([x, , z]) => [x, y - 0.3, z]);
    // a window to see the carriage through while it runs
    const win = bend([[-1.45, y, 0.7], [-1.45, y, -0.55], [1.45, y, -0.55], [1.45, y, 0.7]], 0.08, true);
    if (apart < 0.5) {
      const cx = 1.15 * Math.sin(TAU * t * 7) * run, o = { within: s.flat(win) };
      s.draw([[cx - 0.4, y, 0.4], [cx - 0.4, y, -0.2], [cx + 0.4, y, -0.2], [cx + 0.4, y, 0.4], [cx - 0.4, y, 0.4]], { w: 1.1, ...o });
      for (let i = 1; i < 4; i++) s.draw([[cx - 0.4 + i * 0.2, y, 0.4], [cx - 0.4 + i * 0.2, y, -0.2]], { w: 0.8, ...o });
      s.draw([[-1.45, y, 0.02], [cx - 0.42, y, 0.02]], { w: 0.8, ...o }); s.draw([[cx + 0.42, y, 0.02], [1.45, y, 0.02]], { w: 0.8, ...o });
    }
    s.draw(win, { w: 0.9 });
    s.draw(top, { w: 1.3 }); s.cover(top, 1.5); s.draw(low, { w: 1.1 }); for (const [x, z] of [[-W + 0.04, D - 0.04], [W - 0.04, D - 0.04], [W - 0.04, -D + 0.04]]) s.draw([[x, y, z], [x, y - 0.3, z]], { w: 1, sway: 0.1 }); s.cover(low, 1.5);
  }

  // the page, coming out of the front with its picture
  const out = 0.35 + 1.35 * done, py = 0.12;
  if (!s.alone) {
    const e = D + out, q = (x, z) => [x, py - 0.1 * (z - D), z], sheetOut = [q(-1.05, D), q(-1.05, e), q(1.05, e), q(1.05, D)], o = { within: s.flat([...sheetOut, sheetOut[0]]) };
    // what is on the page rides out with it
    const b = (z) => z + out - 1.7;
    s.draw(sweep(q(-0.85, b(D + 1.1)), q(-0.4, b(D + 0.45)), q(-0.05, b(D + 0.9)), q(0.35, b(D + 0.3)), q(0.85, b(D + 1.1))), { w: 1.1, ...o });
    s.draw(arc(q(-0.55, b(D + 0.4)), X, [0, 0.1, 1], 0.14), { w: 1, ...o });
    for (let i = 0; i < 2; i++) s.draw([q(-0.85, b(D + 1.3 + i * 0.18)), q(0.85 - i * 0.5, b(D + 1.3 + i * 0.18))], { w: 0.9, ...o });
    s.draw(sheetOut, { w: 1.15 }); s.cover([...sheetOut, sheetOut[0]], 1.5);
  }

  const inside = s.alone || apart > 0.06;
  if (inside) {
    const lift = at(0, 1), cx = -0.35, z0 = -0.15, z1 = 0.5;
    // the cartridges, up out of the carriage
    s.part(2);
    const iy = 0.75 + 0.95 * lift;
    for (let i = 0; i < 4; i++) {
      const x = cx - 0.46 + i * 0.235;
      s.draw(sweep([x + 0.1, iy + 0.36, z1], [x + 0.04, iy + 0.2, z1], [x + 0.1, iy + 0.13, z1], [x + 0.16, iy + 0.2, z1], [x + 0.1, iy + 0.36, z1]), { w: 0.8 });
      if (i) for (let k = 0; k < i; k++) s.draw([[x + 0.03, iy + 0.46 + k * 0.05, z1], [x + 0.17, iy + 0.46 + k * 0.05, z1]], { w: 0.8, sway: 0 });
      s.box([x, iy, z0 + 0.1], [x + 0.2, iy + 0.62, z1], { w: 1.05, edge: 0.6 });
    }
    // the carriage: a cradle that slides on the rail, pulled by a toothed belt
    s.part(1);
    const cy = 0.55 + 0.42 * lift;
    s.box([cx - 0.56, cy, z0], [cx + 0.56, cy + 0.42, z1 + 0.06], { w: 1.25 });
    // the head: a small plate full of nozzles, with drops leaving it
    s.part(3);
    const hy = 0.48 + 0.16 * lift;
    if (s.alone) {
      // seen from below, tipped up, so the nozzles show
      const p = (u, v) => [cx + u, hy + v * 0.75, z1 - v * 0.2];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) s.dot(p(-0.4 + i * 0.1, -0.15 + j * 0.13), 1.5);
      const f = bend([p(-0.52, 0.34), p(-0.52, -0.26), p(0.52, -0.26), p(0.52, 0.34)], 0.05, true);
      s.draw(f, { w: 1.2 });
      for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const x = cx - 0.35 + i * 0.14, y = hy - 0.32 - k * 0.15 - (i % 2) * 0.07; s.draw([[x, y, z1], [x, y - 0.06, z1]], { w: 1.5, sway: 0, land: 1, lift: 1 }); }
    } else {
      for (let i = 0; i < 5; i++) { const x = cx - 0.32 + i * 0.16, k = part01(t * 12 + i * 0.4); s.draw([[x, hy - 0.05 - k * 0.12, z1], [x, hy - 0.1 - k * 0.12, z1]], { w: 1.2, sway: 0, land: 1, lift: 1 }); }
      s.box([cx - 0.44, hy, z0 + 0.15], [cx + 0.44, hy + 0.12, z1], { w: 1 });
    }
  }

  // the box: front wall with its slot, and the near side
  s.part(null);
  if (!s.alone) {
    const slot = [[-1.2, py + 0.14, D], [-1.2, py - 0.08, D], [1.2, py - 0.08, D], [1.2, py + 0.14, D], [-1.2, py + 0.14, D]];
    s.draw(slot, { w: 1.1 });
    for (let i = 0; i < 3; i++) s.draw(arc([1.5 + i * 0.18, 0.62, D], X, Y, 0.05), { w: 0.9, sway: 0, land: 1, lift: 1 });
    const front = bend([[-W, T, D], [-W, B, D], [W, B, D], [W, T, D]], 0.05, true);
    s.draw(front, { w: 1.3 }); s.cover(front, 1.5);
    const side = [[W, T, D], [W, B, D], [W, B, -D], [W, T, -D], [W, T, D]];
    s.draw([[W, B, D], [W, B, -D], [W, T, -D], [W, T, D]], { w: 1.2 }); s.cover(side, 1.5);
  }
  if (inside) {
    // the pad where the head parks
    s.part(5);
    for (let i = 0; i < 3; i++) s.draw([[1.28, 0.62, 0.42 - i * 0.14], [1.72, 0.62, 0.42 - i * 0.14]], { w: 0.7 });
    s.box([1.2, 0.4, 0.0], [1.8, 0.62, 0.5], { w: 1.15 });
    // the clear strip of fine lines
    s.part(4);
    const ez = -0.2, ey = 0.98, strip = [[-W + 0.15, ey + 0.09, ez], [-W + 0.15, ey - 0.07, ez], [W - 0.15, ey - 0.07, ez], [W - 0.15, ey + 0.09, ez], [-W + 0.15, ey + 0.09, ez]];
    for (let i = 1; i < 74; i++) s.draw([[-W + 0.15 + i * 0.05, ey - 0.06, ez], [-W + 0.15 + i * 0.05, ey + 0.08, ez]], { w: 0.4, sway: 0, land: 1, lift: 1 });
    s.draw(strip, { w: 0.9 }); s.cover(strip, 1);
    // the rail and the belt go with the carriage
    s.part(1);
    s.round({ near: [W - 0.12, 0.78, -0.3], far: [-W + 0.12, 0.78, -0.3], r: 0.065, u: Z, v: Y, wall: 1, small: true });
    const bx = W - 0.35, belt = [...arc([bx, 0.62, -0.42], X, Z, 0.13, 0.75, 1.25), ...arc([-bx, 0.62, -0.42], X, Z, 0.13, 0.25, 0.75)];
    s.draw([...belt, belt[0]], { w: 1.1 }); s.draw([...belt, belt[0]].map(([x, y, z]) => [x, y - 0.08, z]), { w: 0.7 });
    if (s.alone) for (const x of [bx, -bx]) s.draw(arc([x, 0.62, -0.42], X, Z, 0.07), { w: 0.9 });
    // the rollers, and the paper that goes down behind them
    s.part(0);
    const rz = -0.68;
    for (const x of [-0.75, 0, 0.75]) s.round({ near: [x + 0.16, 0.62, rz], far: [x - 0.16, 0.62, rz], r: 0.17, u: Z, v: Y, wall: 1.1, small: true, marks: () => { for (let i = 0; i < 5; i++) { const g = (0.05 + i * 0.09) * TAU; s.draw([[x + 0.14, 0.62 + Math.sin(g) * 0.17, rz + Math.cos(g) * 0.17], [x - 0.14, 0.62 + Math.sin(g) * 0.17, rz + Math.cos(g) * 0.17]], { w: 0.6, sway: 0 }); } } });
    s.round({ near: [1.5, 0.62, rz], far: [-1.5, 0.62, rz], r: 0.05, u: Z, v: Y, wall: 0.9, small: true });
  }
  // the stack of paper leaning at the back
  s.part(0);
  if (!s.alone || only === 0) for (let i = 0; i < 3; i++) {
    const d = i * 0.05, p = (x, k) => [x + d * 0.5, 0.55 + k * 1.35 + d, -D + 0.15 - k * 0.5 - d], page = [p(-1.05, 0), p(-1.05, 1), p(1.05, 1), p(1.05, 0)];
    s.draw(page, { w: 1.05 }); s.cover([...page, page[0]], 1.5);
  }
  if (s.alone) return s.pen;
  s.part(null);
  // the far rim of the box
  s.draw([[-W, T, D], [-W, T, -D], [W, T, -D]], { w: 1.2 });
  if (apart > 0.1) s.draw([[-W + 0.1, T - 0.05, D - 0.1], [-W + 0.1, T - 0.05, -D + 0.1], [W - 0.1, T - 0.05, -D + 0.1]], { w: 0.6 });
  return s.pen;
}
