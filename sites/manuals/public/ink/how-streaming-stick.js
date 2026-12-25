// A streaming stick with its layers lifted apart: lid, metal plate, circuit board with its chips and radio, tray with the plug,
// and the remote in front. Played, it closes, the remote calls it, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[98, 236], [226, 190], [508, 232], [144, 136], [522, 308], [118, 424]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const tap = (a) => span(t, a, a + 0.03) - span(t, a + 0.1, a + 0.16);
  const call = tap(0.34) + tap(0.56);
  const see = eye({ yaw: -0.4, pitch: 0.5, far: 30, scale: 100 + 12 * shut, at: [330, 236 - 14 * shut] });
  const s = sheet({ see, seed: 347, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (y, thick, w, d, r, wt = 1.25, [cx, cz] = [0, 0]) => {
    const f = bend([[cx - w, y, cz + d], [cx - w, y, cz - d], [cx + w, y, cz - d], [cx + w, y, cz + d]], r, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  const W = 1.62, D = 0.52;

  // the remote, lying in front
  s.part(5);
  { const z = 1.62, x = -0.35, y = at(-0.62, -1.02) + 0.1, L = 1.35;
    s.draw(arc([x - 0.72, y, z], X, Z, 0.21), { w: 1.1 }); s.draw(arc([x - 0.72, y, z], X, Z, 0.09), { w: 0.9 });
    s.draw(arc([x - 1.16, y, z], X, Z, 0.07), { w: 0.9, sway: 0 });
    for (let i = 0; i < 3; i++) for (const d of [-0.13, 0.13]) s.draw(arc([x - 0.28 + i * 0.27, y, z + d], X, Z, 0.07), { w: 0.9, sway: 0 });
    for (const d of [-0.12, 0.12]) s.draw(bend([[x + 0.62, y, z + d + 0.07], [x + 0.62, y, z + d - 0.07], [x + 1.02, y, z + d - 0.07], [x + 1.02, y, z + d + 0.07]], 0.05, true), { w: 0.9 });
    slab(y, 0.16, L, 0.3, 0.2, 1.3, [x, z]); }
  // it calls the stick
  if (call > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 3; i++) s.draw(arc([-1.55, -0.45, 1.45], X, Y, 0.3 + i * 0.2, 0.16, 0.34), { w: 1.8 * call * (1 - i * 0.22), p: [0.3, 1, 0.3] }); }

  // the lid
  s.part(null);
  if (!s.alone) { const y = at(0.2, 1.62); s.draw(bend([[-0.3, y, 0.16], [-0.3, y, -0.16], [0.3, y, -0.16], [0.3, y, 0.16]], 0.14, true), { w: 0.8 }); slab(y, 0.14, W, D, 0.16, 1.35); }
  if (s.alone || apart > 0.06) {
    // the plate that spreads the heat
    s.part(3);
    { const y = at(0.1, 0.98); for (const [x, z] of [[-1.25, 0.28], [1.25, 0.28], [-1.25, -0.28], [1.25, -0.28]]) s.draw(arc([x, y, z], X, Z, 0.06), { w: 0.8, sway: 0 }); s.draw(bend([[-0.75, y, 0.3], [-0.75, y, -0.3], [0.35, y, -0.3], [0.35, y, 0.3]], 0.06, true), { w: 0.8 }); for (let i = 0; i < 4; i++) s.draw([[-0.6 + i * 0.25, y, 0.18], [-0.45 + i * 0.25, y, -0.18]], { w: 0.6 }); slab(y, 0.05, W - 0.14, D - 0.08, 0.08, 1.2); }
    // the processor and its memory
    const y = at(0.04, 0.26);
    s.part(1);
    { s.draw(bend([[-0.62, y + 0.1, 0.14], [-0.62, y + 0.1, -0.2], [-0.24, y + 0.1, -0.2], [-0.24, y + 0.1, 0.14]], 0.04, true), { w: 0.7 }); s.box([-0.72, y, -0.28], [-0.14, y + 0.1, 0.24], { w: 1.2 }); s.box([0.04, y, -0.24], [0.42, y + 0.08, 0.2], { w: 1.05, edge: 0.6 }); }
    // the radio and its antenna, a bent track at the far end
    s.part(2);
    { s.box([0.6, y, -0.18], [0.86, y + 0.07, 0.12], { w: 1, edge: 0.5 }); const z = [0.3, 0.16, 0.02, -0.12, -0.26]; s.draw(z.flatMap((q, i) => (i % 2 ? [[1.4, y, q], [1.04, y, q]] : [[1.04, y, q], [1.4, y, q]])), { w: 1.5, sway: 0 }); s.draw([[0.86, y, -0.02], [1.04, y, -0.26]], { w: 0.7 }); }
    s.part(null);
    if (!s.alone) { for (const z of [-0.12, 0, 0.12]) s.draw([[-0.14, y, z], [0.04, y, z]], { w: 0.5 }); for (const z of [-0.2, -0.1, 0, 0.1]) s.draw([[-0.72, y, z], [-1.4, y, z * 0.8]], { w: 0.5 }); slab(y, 0.05, W - 0.14, D - 0.08, 0.06, 1.2); }
  }
  // the power socket in the right-hand end
  const ty = at(0.06, -0.34), low = ty - at(0.26, 0.24);
  s.part(4);
  { const x = s.alone ? 1.3 : W, m = (ty + low) / 2, f = bend([[x, m + 0.055, 0.16], [x, m - 0.055, 0.16], [x, m - 0.055, -0.16], [x, m + 0.055, -0.16]], 0.05, true); s.draw(f, { w: 1.1, sway: 0 }); s.draw([[x, m, 0.09], [x, m, -0.09]], { w: 1.1, sway: 0 });
    if (s.alone) { const g = bend([[x, m + 0.1, 0.22], [x, m - 0.1, 0.22], [x, m - 0.1, -0.22], [x, m + 0.1, -0.22]], 0.08, true); s.draw(g, { w: 1 }); s.draw(hull(s.flat([...g, ...g.map(([a, b, c]) => [a - 0.4, b, c])])), { w: 1.2, round: 0.5, open: 0 }); } }
  // the tray
  s.part(null);
  if (!s.alone) {
    if (apart > 0.06) { const inn = s.flat(bend([[-W + 0.08, ty, D - 0.07], [-W + 0.08, ty, -D + 0.07], [W - 0.08, ty, -D + 0.07], [W - 0.08, ty, D - 0.07]], 0.12, true)); s.draw(inn, { w: 0.7 }); }
    slab(ty, ty - low, W, D, 0.16, 1.35);
  }
  // the plug that goes into the TV
  s.part(0);
  { const x0 = -W - 0.52, x1 = s.alone ? -W + 0.1 : -W, m = (ty + low) / 2 + 0.02; s.draw([[x0 + 0.12, m + 0.09, 0.14], [x0 + 0.12, m + 0.09, 0.04], [x0 + 0.26, m + 0.09, 0.04], [x0 + 0.26, m + 0.09, 0.14], [x0 + 0.12, m + 0.09, 0.14]], { w: 0.7, sway: 0 }); s.draw([[x0 + 0.12, m + 0.09, -0.08], [x0 + 0.12, m + 0.09, -0.18], [x0 + 0.26, m + 0.09, -0.18], [x0 + 0.26, m + 0.09, -0.08], [x0 + 0.12, m + 0.09, -0.08]], { w: 0.7, sway: 0 }); s.box([x0, m - 0.09, -0.27], [x1, m + 0.09, 0.27], { w: 1.25 }); }
  s.part(null);
  return s.pen;
}
