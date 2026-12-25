// A flatbed scanner opened up: lid and glass lifted, then the light bar, the mirrors with their lens and the sensor taken off the
// carriage, and the tray with the motor and belt. Played, it closes up, the bar crosses under the glass and the picture arrives a row
// at a time; then it comes apart.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[492, 176], [176, 264], [176, 306], [176, 348], [470, 440]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const go = span(t, 0.3, 0.68), lit = span(t, 0.24, 0.3) - span(t, 0.7, 0.76), back = span(t, 0.7, 0.8);
  const see = eye({ yaw: -0.4, pitch: 0.5, far: 30, scale: 72 + 28 * shut, at: [318 - 50 * shut, 290 + 20 * shut] });
  const s = sheet({ see, seed: 443, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const W = 1.3, D = 1.45, ty = at(0, -1.5), gy = at(0.03, 1.62), zc = -1.1 + 2.2 * (go - back) * shut;
  const plate = (w, d, y) => [[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]];

  // the picture as the computer gets it, one row after another
  s.part(null);
  if (!s.alone && go > 0.02 && t < 0.86) {
    const k = 1 - span(t, 0.8, 0.86), [x0, y0, x1, y1] = [486, 40, 606, 186], row = y0 + 6 + (y1 - y0 - 12) * go;
    const down = (p, w) => { let run = []; for (const q of [...p, null]) { if (q && q[1] <= row) run.push(q); else { if (run.length > 2) s.draw(run, { w: w * k, sway: 0 }); run = []; } } };
    const run = (p) => p.slice(1).flatMap((b, i) => Array.from({ length: 12 }, (_, j) => [p[i][0] + (b[0] - p[i][0]) * j / 12, p[i][1] + (b[1] - p[i][1]) * j / 12]));
    s.draw([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], { w: 1.1 * k, sway: 0 });
    down(arc([578, 68], [1, 0], [0, 1], 11), 1.2);
    down(run([[542, 62], [542, 142], [506, 134], [542, 62], [576, 130], [548, 138]]), 1.3);
    down(run([[502, 146], [586, 146], [570, 162], [516, 162], [502, 146]]), 1.4);
    down(run([[494, 172], [510, 168], [526, 173], [544, 168], [562, 173], [580, 168], [598, 172]]), 1.1);
    if (go < 0.99) s.draw([[x0 - 8, row], [x1 + 8, row]], { w: 1.8 * k, sway: 0 });
  }

  // the glass in its frame, and the lid standing open behind it
  s.part(0);
  s.draw(plate(W - 0.2, D - 0.2, gy), { w: 1 });
  if (open) for (const [x, z] of [[-0.6, 0.5], [-0.2, 0.7]]) s.draw([[x, gy, z], [x + 0.42, gy, z - 0.66]], { w: 0.8, p: [0.2, 1, 0.2] });
  { const all = hull(s.flat([...plate(W, D, gy), ...plate(W, D, gy - 0.07)])); s.draw(plate(W, D, gy), { w: 0.8 }); s.draw(all, { w: 1.3, round: 0.4, open: 0 }); s.cover(all, 2, plate(W - 0.2, D - 0.2, gy)); }
  if (!s.alone) {
    s.part(null);
    const a = 2.0, p = (x, h, o = 0) => [x, gy + 0.06 + h * Math.sin(a) + o * Math.cos(a), -D + h * Math.cos(a) - o * Math.sin(a)], H = 1.75;
    const q = (w, h0, h1, o = 0) => [p(-w, h0, o), p(-w, h1, o), p(w, h1, o), p(w, h0, o), p(-w, h0, o)];
    s.draw(bend(q(W - 0.16, 0.16, H - 0.14).slice(0, 4), 0.06, true), { w: 0.8 });
    const f = q(W, 0, H), all = hull(s.flat([...f, ...q(W, 0, H, 0.14)])); s.draw(f, { w: 0.8 }); s.draw(all, { w: 1.35, round: 0.4, open: 0 }); s.cover(all);
  }

  // the light bar
  const tube = (y, z, r = 0.075) => { for (const x of [-1.02, 1.02]) s.round({ near: [x + 0.09, y, z], far: [x - 0.09, y, z], r: r * 1.5, u: Z, v: Y, small: true }); s.hose([[-0.95, y, z], [0.95, y, z]], s.alone || open ? 13 : 9, { w: 1.1, sway: 0 }); };
  s.part(1);
  { const y = at(-0.06, 0.42), z = at(zc, 0.5), n = s.alone ? 1 : Math.max(lit, 0);
    if (n > 0.05) for (let i = 0; i < 8; i++) { const x = -0.84 + i * 0.24; s.draw([[x, y + 0.13, z], [x, y + 0.13 + 0.13 * n, z]], { w: 1.3 * n, sway: 0 }); }
    tube(y, z); }

  if (open) {
    // two long mirrors and the lens
    s.part(2);
    { const y = at(-0.1, -0.1), z = at(zc, 0.4);
      s.round({ near: [0, y - 0.1, z + 0.52], far: [0, y - 0.1, z + 0.24], r: 0.15, bore: 0.09, even: true });
      for (const [dy, dz, k] of [[0.02, 0.12, 1], [0.2, -0.3, -1]]) { const m = [[-1.0, y + dy + 0.09, z + dz - 0.08 * k], [-1.0, y + dy - 0.09, z + dz + 0.08 * k], [1.0, y + dy - 0.09, z + dz + 0.08 * k], [1.0, y + dy + 0.09, z + dz - 0.08 * k], [-1.0, y + dy + 0.09, z + dz - 0.08 * k]];
        for (const x of [-0.7, 0.5]) s.draw([[x, y + dy - 0.06, z + dz + 0.05 * k], [x + 0.14, y + dy + 0.06, z + dz - 0.05 * k]], { w: 0.8, sway: 0 });
        s.draw(m, { w: 1.2, sway: 0 }); s.cover(m); } }
    // the row of sensors on its little board
    s.part(3);
    { const y = at(-0.14, -0.74), z = at(zc, 0.4);
      for (let i = 0; i < 25; i++) { const x = -0.66 + i * 0.055; s.draw([[x, y + 0.06, z + 0.03], [x, y + 0.06, z - 0.06]], { w: 0.9, sway: 0 }); }
      s.draw([[-0.72, y + 0.06, z + 0.06], [0.72, y + 0.06, z + 0.06], [0.72, y + 0.06, z - 0.09], [-0.72, y + 0.06, z - 0.09], [-0.72, y + 0.06, z + 0.06]], { w: 0.9, sway: 0 });
      s.box([-0.95, y - 0.02, z - 0.18], [0.95, y + 0.06, z + 0.18], { w: 1.2 }); }
  }

  // the tray: carriage on its rail, belt and motor
  const fy = ty - 0.3, inner = plate(W - 0.1, D - 0.1, ty);
  if (!s.alone) { s.part(null); const all = hull(s.flat([...plate(W, D, ty), ...plate(W, D, ty - 0.42)]));
    s.behind(inner, () => { s.draw([[-W, ty, D], [W, ty, D], [W, ty, -D]], { w: 0.8 }); s.draw([[W, ty, D], [W, ty - 0.42, D]], { w: 0.8 }); s.draw(all, { w: 1.4, round: 0.4, open: 0 });
      s.round({ near: [0.98, ty - 0.2, D + 0.02], far: [0.98, ty - 0.2, D], r: 0.08, small: true }); });
    s.draw(inner, { w: 1 }); s.cover(all, 2, inner); }
  if (!s.alone) s.box([-1.06, fy + 0.02, zc - 0.17], [1.06, ty - 0.1, zc + 0.17], { w: 1.2 });
  s.part(4);
  { const bx = s.alone ? 0.3 : 0.62, y = fy + 0.1, z0 = -D + 0.34, z1 = D - 0.3, turn = go * 5 - back * 5;
    for (const z of [z1, z0]) { s.draw([[bx, y, z], [bx + Math.cos(turn * TAU) * 0.1, y, z + Math.sin(turn * TAU) * 0.1]], { w: 1.2, sway: 0 }); s.draw(arc([bx, y, z], X, Z, 0.11), { w: 1.1, sway: 0 }); }
    for (const k of [-1, 1]) s.draw([[bx + 0.13 * k, y, z1], [bx + 0.13 * k, y, z0]], { w: 1.3, sway: 0 });
    s.draw(arc([bx, y, z1], X, Z, 0.13, 0, 0.5), { w: 1.3, sway: 0 }); s.draw(arc([bx, y, z0], X, Z, 0.13, 0.5, 1), { w: 1.3, sway: 0 });
    if (s.alone) s.round({ near: [bx, y - 0.04, z0], far: [bx, y - 0.4, z0], r: 0.26, u: X, v: Z, even: true });
    s.hose([[bx - 0.5, y, z1 + 0.05], [bx - 0.5, y, z0]], 7, { w: 1, sway: 0 }); }
  return s.pen;
}
