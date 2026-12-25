// A drip coffee maker opened up: lid, filter basket and jug pulled forward, the water tank cut open to show the pipe, and the
// heater dropped out of the base. Played, it closes, the water climbs and drips through, the jug fills, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[556, 214], [500, 440], [530, 88], [196, 74], [120, 300]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const brew = span(t, 0.28, 0.72), run = span(t, 0.26, 0.3) - span(t, 0.7, 0.74);
  const see = eye({ yaw: -0.72, pitch: 0.24, far: 30, scale: 78 + 30 * shut, at: [386 - 70 * shut, 216 + 26 * shut] });
  const s = sheet({ see, seed: 401, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const can = (c, top, low, r, r2 = r, more = {}) => s.round({ near: [c[0], top, c[1]], far: [c[0], low, c[1]], r, r2, u: X, v: Z, even: true, ...more });
  const W = 0.92;

  // the jug, with coffee in it
  s.part(4);
  { const z = at(0.34, 2.5), top = at(0.36, 0.36), low = -1.22, full = low + 0.12 + 0.75 * Math.max(1 - span(t, 0.03, 0.2), brew);
    const side = (y) => 0.66 - 0.24 * Math.max(0, (y + 0.3) / 0.66) ** 2;
    if (full > low + 0.2) { const r = side(full) * 0.97; s.draw(arc([0, full, z], X, Z, r, -0.02, 0.52), { w: 1, sway: 0 }); for (let i = 0; i < 5; i++) { const y = low + 0.1 + i * 0.15; if (y < full - 0.06) s.draw(arc([0, y, z], X, Z, side(y) * 0.95, 0.12 + (i % 2) * 0.04, 0.4), { w: 1.5, sway: 0.1 }); } }
    s.hose(sweep([-0.44, 0.3, z + 0.1], [-0.92, 0.28, z + 0.3], [-1.04, -0.2, z + 0.36], [-0.96, -0.7, z + 0.34], [-0.6, -0.86, z + 0.2]), 11, { w: 1.1 });
    can([0, z], top + 0.12, top, 0.44, 0.44);
    const prof = Array.from({ length: 13 }, (_, i) => top + ((low - top) * i) / 12), all = hull(s.flat(prof.flatMap((y) => arc([0, y, z], X, Z, side(y)).filter((_, i) => i % 4 === 0))));
    s.draw(all, { w: 1.35, round: 0.6, open: 0 }); s.cover(all); }
  // drops falling into it
  if (!s.alone && run > 0.05) { s.part(null); for (let i = 0; i < 3; i++) { const y = 0.62 - part01(t * 9 + i / 3) * 0.1; s.dot([0, y, 1.3], 2.2 * run); } }

  // the basket with its paper filter and the coffee
  if (open) {
    s.part(3);
    { const z = at(0.34, 2.0), y = at(1.0, 1.72);
      s.hose([[-0.5, y - 0.12, z + 0.25], [-0.78, y - 0.12, z + 0.55]], 9, { w: 1.1 });
      can([0, z], y, y - 0.56, 0.58, 0.36, { bore: 0.5, inside: (m) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.4 * Math.sqrt((i + 0.5) / 26); s.dot([Math.cos(a) * r, y - 0.06, z + Math.sin(a) * r], 2.1); } s.cover(m, 1); }, marks: () => { for (let i = 0; i < 14; i++) { const a = 0.05 + i * 0.23; s.draw([[Math.cos(a) * 0.55, y - 0.06, z + Math.sin(a) * 0.55], [Math.cos(a) * 0.38, y - 0.48, z + Math.sin(a) * 0.38]], { w: 0.7, sway: 0 }); } } });
      can([0, z], y - 0.56, y - 0.64, 0.1); }
  }

  // the lid, then the arm that holds the shower
  s.part(null);
  const slab = (y, h, z0, z1, wt = 1.3) => { const f = bend([[-W, y, z1], [-W, y, z0], [W, y, z0], [W, y, z1]], 0.14, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - h, z])])); s.draw(f, { w: wt * 0.75 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5); };
  if (!s.alone) { const y = at(1.42, 2.12); slab(y, 0.12, -1.1, 0.98); }

  // the pipe, seen through the cut side of the tank, and the shower head at its end
  const cut = (y, z) => [W + 0.01, y, z];
  s.part(2);
  { const p = [cut(-1.5, -0.42), cut(0.9, -0.42), cut(1.12, -0.3), cut(1.14, 0.3)];
    if (run > 0.05) for (let i = 0; i < 9; i++) { const y = -1.4 + part01(t * 5 + i / 9) * 2.3; s.dot(cut(y, -0.42), 2.8 * run); }
    s.hose(sweep(...p), 13, { w: 1.1 });
    if (s.alone) can([W, 0.44], 1.18, 1.06, 0.3, 0.34); else for (const z of [0.2, 0.34, 0.48, 0.62]) s.draw([cut(1.06, z), cut(0.94, z)], { w: 1.2, sway: 0 }); }
  // the tank behind the same cut
  s.part(0);
  { const lv = 0.7 - 1.5 * (brew - span(t, 0.8, 0.97)), wave = Array.from({ length: 21 }, (_, i) => cut(lv + Math.sin(i * 1.1 + t * 30) * 0.022, -1.0 + i * 0.024));
    s.draw(wave, { w: 1.3, sway: 0 }); for (let i = 0; i < 4; i++) { const y = lv - 0.24 - i * 0.3; if (y > -1.2) s.draw([cut(y, -0.94 + (i % 2) * 0.1), cut(y, -0.7 + (i % 2) * 0.1)], { w: 0.9, sway: 0.1 }); }
    const w = bend([cut(1.04, -1.02), cut(-1.3, -1.02), cut(-1.3, -0.52), cut(1.04, -0.52)], 0.07, true); s.draw(w, { w: 1 });
    if (s.alone) s.box([-0.1, -1.36, -1.08], [W, 1.1, -0.46], { w: 1.3 }); }

  // arm, base and tower
  s.part(null);
  if (!s.alone) {
    s.draw(arc([0, -1.35, 0.3], X, Z, 0.62), { w: 1 }); s.draw(arc([0, -1.35, 0.3], X, Z, 0.5), { w: 0.6 });
    s.round({ near: [-0.6, -1.52, 1.02], far: [-0.6, -1.52, 1.0], r: 0.09, small: true });
    const u = [[0.62], [1.3]];
    s.box([-W, 0.62, -0.24], [W, 1.3, 0.98], { w: 1.3 });
    s.box([-W, -1.72, -1.12], [W, -1.36, 1.0], { w: 1.35 });
    s.box([-W, -1.36, -1.12], [W, 1.3, -0.24], { w: 1.35 });
  }
  // the heater under the base: one loop, a rod that gets hot beside a tube that carries water
  if (open) {
    s.part(1);
    const y = at(-1.6, -2.75), loop = (r) => [[0.7, y, -0.62 + (0.6 - r)], ...arc([-0.05, y, 0.1], X, Z, r, -0.2, -0.78).map(([x, q, z]) => [x, q, z]), [0.7, y, 0.82 - (0.6 - r)]];
    s.hose(loop(0.6), 11, { w: 1.1 }); s.hose(loop(0.42), 7, { w: 1 });
    s.part(null);
  }
  return s.pen;
}
