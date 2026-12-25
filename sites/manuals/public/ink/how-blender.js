// A blender pulled apart from top to bottom: lid, jar, blades on their collar, the coupling, the motor, and the base with its dial.
// Played, it goes together, the fruit goes round and turns smooth, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[236, 44], [420, 112], [408, 226], [232, 268], [414, 318], [214, 420]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const go = span(t, 0.3, 0.36) - span(t, 0.68, 0.76), turn = 12 * span(t, 0.3, 0.76);
  const see = eye({ yaw: -0.4, pitch: 0.3, far: 30, scale: 82 + 34 * shut, at: [322, 240 - 6 * shut] });
  const s = sheet({ see, seed: 397, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const can = (top, low, r, r2 = r, more = {}) => s.round({ near: [0, top, 0], far: [0, low, 0], r, r2, u: X, v: Z, even: true, ...more });

  // the lid with its small cap
  s.part(0);
  { const y = at(1.62, 2.42); can(y + 0.26, y + 0.12, 0.2); can(y + 0.12, y - 0.08, 0.68, 0.66); }

  // the jar: spout, handle, marks for measuring
  s.part(1);
  const jt = at(1.52, 1.92), jl = at(-0.12, 0.3), jr = (y) => 0.44 + 0.2 * ((y - jl) / (jt - jl));
  const front = (y, a) => [Math.cos(a) * jr(y), y, Math.sin(a) * jr(y)];
  for (let i = 0; i < 5; i++) { const y = jl + 0.3 + i * 0.24; s.draw(Array.from({ length: 7 }, (_, k) => front(y, 1.95 - k * 0.05 * (i % 2 ? 1 : 0.6))), { w: 1, sway: 0 }); }
  if (shut > 0.94) {
    s.part(null);
    // whole fruit first, then a whirl
    if (go < 0.95) for (const [a, y, r] of [[1.0, 0.24, 0.13], [1.5, 0.2, 0.11], [0.6, 0.5, 0.1], [1.3, 0.52, 0.14], [1.75, 0.46, 0.09]]) if (t < 0.5) s.draw(arc([Math.cos(a) * 0.32, y, Math.sin(a) * 0.32], X, Y, r), { w: 1.2 * (1 - go), sway: 0 });
    if (go > 0.05) for (let i = 0; i < 6; i++) { const y = 0.12 + i * 0.17, a = part01(turn * 0.37 + i * 0.29) * 1.2 + 0.4; s.draw(Array.from({ length: 13 }, (_, k) => front(y + k * 0.008, a + k * 0.09)).map(([x, q, z]) => [x * 0.93, q, z * 0.93]), { w: 1.6 * go, sway: 0, p: [0.3, 1, 0.3] }); }
    s.part(1);
  }
  s.hose(sweep([0.56, jt - 0.2, 0.1], [0.98, jt - 0.22, 0.12], [1.04, jt - 0.6, 0.12], [0.94, jl + 0.36, 0.1], [0.48, jl + 0.28, 0.08]), 11, { w: 1.1 });
  can(jt, jl, 0.64, 0.44, apart > 0.06 || s.alone ? { bore: 0.58 } : {});

  if (s.alone || apart > 0.06) {
    // the blades: two bent up, two bent down
    s.part(2);
    { const y = at(0, 0.02);
      for (const [a, up] of [[0.35, 0.16], [0.35 + Math.PI, 0.16], [0.35 + Math.PI / 2, -0.02], [0.35 - Math.PI / 2, -0.02]]) {
        const p = (r, w, h) => [Math.cos(a) * r - Math.sin(a) * w, y + h, Math.sin(a) * r + Math.cos(a) * w];
        const f = [p(0.05, 0.07, 0.04), p(0.24, 0.07, 0.04), p(0.4, 0, 0.04 + up), p(0.24, -0.07, 0.04), p(0.05, -0.07, 0.04)];
        s.draw(f, { w: 1.2, sway: 0 }); s.cover(f, 1);
      }
      can(y + 0.02, y - 0.1, 0.09); can(y - 0.1, y - 0.3, 0.44, 0.46, { marks: () => { for (let i = 0; i < 12; i++) { const a = 0.1 + i * 0.26; s.draw([[Math.cos(a) * 0.44, y - 0.14, Math.sin(a) * 0.44], [Math.cos(a) * 0.46, y - 0.26, Math.sin(a) * 0.46]], { w: 0.7, sway: 0 }); } } }); }
    // the coupling, a toothed wheel
    s.part(3);
    { const y = at(-0.2, -0.62), star = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * TAU, r = Math.floor(i / 2) % 2 ? 0.26 : 0.18; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
      s.draw(arc([0, y, 0], X, Z, 0.07), { w: 0.9, sway: 0 }); const all = hull(s.flat([...star, ...star.map(([a, , b]) => [a, y - 0.13, b])])); s.draw(star, { w: 1, sway: 0, land: 1, lift: 1 }); s.behind(s.flat(star), () => s.draw(all, { w: 1.2, round: 0.3, open: 0 })); s.cover(all, 1); }
    // the motor: shaft, windings, casing
    s.part(4);
    { const y = at(-0.5, -0.98); can(y + 0.12, y, 0.06);
      can(y, y - 0.5, 0.36, 0.36, { marks: () => { for (let i = 0; i < 9; i++) { const a = 0.15 + i * 0.34; s.draw([[Math.cos(a) * 0.36, y - 0.08, Math.sin(a) * 0.36], [Math.cos(a) * 0.36, y - 0.42, Math.sin(a) * 0.36]], { w: 1.5, sway: 0 }); } } }); }
  }
  // the base
  s.part(5);
  { const y = at(-0.16, -1.68), l = y - at(1.0, 0.8), c = (h, w) => bend([[-w, h, w], [-w, h, -w], [w, h, -w], [w, h, w]], 0.16, true), top = c(y, 0.52), all = hull(s.flat([...top, ...c(l, 0.74)]));
    const m = (y + l) / 2, z = 0.66;
    s.draw(arc([0, m, z], X, Y, 0.2), { w: 1.2 }); s.draw([[0, m, z], [0.1 * Math.sin(go * 2), m + 0.17 - go * 0.04, z]], { w: 1.4, sway: 0 });
    for (const x of [-0.42, 0.42]) s.draw([[x - 0.08, m, z], [x + 0.08, m, z]], { w: 1.1, sway: 0 });
    if (s.alone || apart > 0.06) s.draw(arc([0, y, 0], X, Z, 0.32), { w: 0.9 });
    s.draw(top, { w: 1 }); s.behind(top, () => s.draw(all, { w: 1.35, round: 0.4, open: 0 })); s.cover(all); }
  s.part(null);
  return s.pen;
}
