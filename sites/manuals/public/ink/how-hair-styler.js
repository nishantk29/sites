// A hair styler that curls with air, pulled apart along its length: dust cage, fan and motor, heater, handle with its buttons,
// and the barrel with its slots. Played, it closes, air winds a lock of hair round the barrel, and it comes apart again.
import { eye, arc, span } from './pen.js';
import { sheet, sweep, part01, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[78, 128], [150, 280], [228, 144], [320, 314], [530, 208]];

const TAU = Math.PI * 2, LOCK = [-0.09, -0.045, 0, 0.045, 0.09];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const blow = span(t, 0.24, 0.28) - span(t, 0.74, 0.79), wind = span(t, 0.28, 0.52) - span(t, 0.68, 0.8);
  const see = eye({ yaw: -0.6, pitch: 0.22, far: 32, scale: 86 + 8 * shut, at: [312 + 16 * shut, 238] });
  const s = sheet({ see, seed: 359, take, only, weight: 2.9, loose: 0.65 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (x, r, a = 0, b = 1) => arc([x, 0, 0], Z, Y, r, a, b);
  const tube = (x1, x0, r, o = {}) => s.round({ near: [x1, 0, 0], far: [x0, 0, 0], u: Z, v: Y, r, wall: 1.3, rim: 1, even: true, ...o });
  const p = (x, a, r) => [x, Math.sin(a * TAU) * r, Math.cos(a * TAU) * r];

  // the barrel: long slots that all blow the same way round
  const b0 = at(0.75, 1.75), b1 = b0 + 1.75, R = 0.4;
  if (!s.alone && blow > 0.05) {
    s.part(null);
    // a lock of hair hanging in front, then wound on
    const n = 90, turns = 2.6 * wind;
    if (wind > 0.02) for (const d of LOCK) {
      const hair = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, a = 0.62 - k * turns; return p(b0 + 0.45 + k * 0.85 * wind + d, a, R + 0.05); }).filter(([, y, z]) => z * 0.8 + y * 0.2 > -0.06);
      let run = []; for (const q of [...hair, null]) { if (q && (!run.length || Math.hypot(...q.map((v, j) => v - run.at(-1)[j])) < 0.2)) run.push(q); else { if (run.length > 3) s.draw(run, { w: 1.5, sway: 0.1 }); run = q ? [q] : []; } }
    }
    const len = 1.9 * (1 - 0.72 * wind);
    for (const d of LOCK) s.draw(sweep([b0 + 0.45 + d - 0.12, 1.55, 0.3], [b0 + 0.45 + d - 0.04, 0.9, 0.42], [b0 + 0.45 + d, 0.3, 0.45], [b0 + 0.45 + d + 0.02, 0.3 - len * 0.5, 0.46], [b0 + 0.45 + d * 1.6 + 0.04, 0.3 - len, 0.42]), { w: 1.4 });
    for (let i = 0; i < 4; i++) { const x = b0 + 0.2 + i * 0.42, k = part01(t * 8 + i * 0.3); s.draw(arc([x, 0, 0], Z, Y, R + 0.14 + 0.05 * (i % 2), 0.02 + k * 0.1, 0.12 + k * 0.1), { w: 1.3 * blow, p: [0.2, 1, 0.3] }); }
  }
  s.part(4);
  s.draw(ring(b1, 0.14), { w: 0.9 });
  tube(b1, b0, R, { marks: () => { for (let i = 0; i < 9; i++) { const a = i / 9 + 0.02; s.draw([p(b1 - 0.14, a, R), p(b0 + 0.24, a + 0.02, R)], { w: 1.3, sway: 0.1 }); } s.draw(ring(b0 + 0.12, R, -0.3, 0.3), { w: 0.8 }); } });
  if (s.alone || apart > 0.06) tube(b0, b0 - 0.14, 0.28, { wall: 1.1 });

  // the handle and its buttons
  const h0 = at(-2.1, -0.75), h1 = at(0.75, 1.15);
  s.part(3);
  tube(h1, h0, 0.36, { ...(s.alone || apart > 0.06 ? { bore: 0.28 } : {}), marks: () => {
    const c = (x, r) => Array.from({ length: 21 }, (_, i) => { const g = (i / 20) * TAU; return [x + Math.cos(g) * r, 0.05 + Math.sin(g) * r, 0.36]; });
    s.draw(c(h1 - 0.38, 0.1), { w: 1, sway: 0 }); s.draw([[h1 - 0.38, 0.05, 0.36], [h1 - 0.38, 0.13, 0.36]], { w: 1, sway: 0 });
    for (const d of [0.72, 0.98]) { s.draw(c(h1 - d, 0.08), { w: 1, sway: 0 }); s.dot([h1 - d, 0.05, 0.36], 1.6); }
    s.draw(ring(h1 - 0.12, 0.36, -0.3, 0.3), { w: 0.7 });
  } });
  if (s.alone || apart > 0.06) {
    // the heater: wire wound on a frame, a sensor in the middle of the air
    s.part(2);
    { const x1 = at(0.2, -1.15), x0 = x1 - 0.55; s.dot([x1, 0, 0], 2.6); s.draw([[x1, 0.27, 0], [x1, -0.27, 0]], { w: 0.9 }); s.draw([p(x1, 0, 0.27), p(x1, 0.5, 0.27)], { w: 0.9 });
      tube(x1, x0, 0.3, { marks: () => { for (let i = 0; i < 7; i++) s.draw(ring(x0 + 0.06 + i * 0.075, 0.3, -0.32, 0.32).map(([x, y, z], k) => [x + (k % 4 < 2 ? 0.02 : -0.02), y, z]), { w: 0.9, sway: 0 }); } }); }
    // the fan on its motor
    s.part(1);
    { const x1 = at(-1.0, -2.0); tube(x1 + 0.05, x1, 0.1, { wall: 0.9 }); for (let i = 0; i < 13; i++) { const a = i / 13; s.draw([0.12, 0.2, 0.27].map((r, k) => p(x1, a + k * 0.03, r)), { w: 1, sway: 0 }); }
      tube(x1, x1 - 0.16, 0.3, { wall: 1.2 }); tube(x1 - 0.16, x1 - 0.55, 0.2, { wall: 1.2, marks: () => { for (const d of [0.26, 0.42]) s.draw(ring(x1 - d, 0.2, -0.3, 0.3), { w: 0.7 }); } }); }
  }
  // the cage at the end that keeps hair and dust out
  s.part(0);
  { const x1 = at(-2.1, -2.95), x0 = x1 - 0.5; tube(x1, x0, 0.37, { ...(s.alone || apart > 0.06 ? { bore: 0.3 } : {}), marks: () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) s.dot(p(x0 + 0.08 + i * 0.09, -0.24 + j * 0.06 + (i % 2) * 0.03, 0.37), 1.9); } }); }
  if (!s.alone && shut > 0.9) { s.part(null); const c = at(-2.6, -3.4); s.hose(sweep([c, 0, 0], [c - 0.3, -0.05, 0], [c - 0.5, -0.4, 0], [c - 0.5, -1.0, 0]), 7, { w: 0.9 }); }
  s.part(null);
  return s.pen;
}
