// A food processor pulled apart from top to bottom: lid with its tube and pusher, slicing disc, curved blade, bowl and motor base.
// Played, it goes together, a carrot goes down the tube, slices drop into the bowl, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[206, 88], [206, 176], [206, 236], [444, 290], [206, 418]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const go = span(t, 0.28, 0.34) - span(t, 0.72, 0.78), turn = 10 * span(t, 0.28, 0.78), feed = span(t, 0.34, 0.7);
  const see = eye({ yaw: -0.4, pitch: 0.32, far: 30, scale: 74 + 25 * shut, at: [322, 246 + 34 * shut] });
  const s = sheet({ see, seed: 449, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const can = (x, top, low, z, r, r2 = r, more = {}) => s.round({ near: [x, top, z], far: [x, low, z], r, r2, u: X, v: Z, even: true, ...more });
  const flat = (y, r, a = 0, b = 1) => arc([0, y, 0], X, Z, r, a, b), TX = 0.32;

  // the lid: pusher, tube, cover
  s.part(0);
  { const y = at(1.02, 1.96), push = at(1.36 - 0.42 * feed, 1.1);
    can(TX, y + push + 0.08, y + push, 0, 0.27); can(TX, y + push, y + 0.68, 0, 0.17);
    can(TX, y + 0.68, y + 0.04, 0, 0.23, 0.23);
    can(0, y + 0.06, y - 0.1, 0, 0.84, 0.88); }

  // the slicing disc: a slot with a raised edge, and its stem
  s.part(1);
  if (open) {
    const y = at(0.8, 1.22), g = 0.12 + turn, p = (r, a) => [Math.cos(a * TAU) * r, y, Math.sin(a * TAU) * r];
    s.draw([p(0.2, g), p(0.72, g)], { w: 1.8, sway: 0 }); s.draw([p(0.2, g + 0.06), p(0.72, g + 0.03)], { w: 0.8, sway: 0 }); s.draw([p(0.2, g), p(0.2, g + 0.06)], { w: 0.8, sway: 0 }); s.draw([p(0.72, g), p(0.72, g + 0.03)], { w: 0.8, sway: 0 });
    can(0, y + 0.12, y, 0, 0.13); can(0, y, y - 0.04, 0, 0.8); can(0, y - 0.04, y - 0.3, 0, 0.11);
  }

  // the curved blade: two arms, one low and one higher, on a tall hub
  const bladeAt = (y, a0) => {
    const arm = (h, a) => { const q = (r, d) => [Math.cos((a + d) * TAU) * r, y + h, Math.sin((a + d) * TAU) * r]; const f = [q(0.12, 0.02), q(0.36, 0.03), q(0.62, 0.0), q(0.7, -0.05), q(0.56, -0.07), q(0.34, -0.05), q(0.12, -0.1), q(0.12, 0.02)]; s.draw(f, { w: 1.2, sway: 0 }); s.cover(f, 1); };
    can(0, y + 0.5, y + 0.02, 0, 0.12, 0.15); arm(0.22, a0 + 0.5); arm(0.06, a0);
  };
  s.part(2);
  if (open) bladeAt(at(-0.1, 0.36), 0.08 + turn);

  // the bowl, clear, with a handle; closed, the disc and the slices show inside
  s.part(3);
  { const top = at(0.96, 0.06), low = at(-0.28, -0.98), r = 0.82, r2 = 0.74, h = (k) => top + (low - top) * k;
    s.hose([[r - 0.02, h(0.14), 0.12], [r + 0.22, h(0.12), 0.18], [r + 0.4, h(0.22), 0.2], [r + 0.4, h(0.6), 0.2], [r + 0.26, h(0.78), 0.16], [r2 + 0.02, h(0.8), 0.1]], 13, { w: 1.2 });
    for (let i = 0; i < 4; i++) { const y = h(0.3 + i * 0.16); s.draw(arc([0, y, 0], X, Z, r - 0.03, 0.36, 0.36 + (i % 2 ? 0.03 : 0.05)), { w: 0.9, sway: 0 }); }
    if (!s.alone && shut > 0.94) {
      const wall = hull(s.flat([...arc([0, top, 0], X, Z, r - 0.05), ...arc([0, low, 0], X, Z, r2 - 0.05)]));
      s.draw(flat(0.72, 0.74, 0, 0.5), { w: 1, sway: 0 }); { const g = part01(turn) * 0.5; s.draw([[Math.cos(g * TAU) * 0.2, 0.72, Math.sin(g * TAU) * 0.2], [Math.cos(g * TAU) * 0.72, 0.72, Math.sin(g * TAU) * 0.72]], { w: 1.4, sway: 0 }); }
      can(0, 0.68, low + 0.06, 0, 0.1, 0.13);
      if (go > 0.1) for (let i = 0; i < 4; i++) { const k = part01(t * 9 + i * 0.27); if (feed < 0.96) s.draw(arc([-0.45 + (i * 0.37) % 1, 0.6 - k * 0.7, 0.3], X, Z, 0.09), { w: 1, sway: 0 }); }
      for (let i = 0; i < Math.round(feed * 16) * (t < 0.8 ? 1 : 0); i++) { const g = i * 2.4, q = 0.14 + ((i * 0.31) % 0.46); s.draw(arc([Math.cos(g) * q, low + 0.1 + Math.floor(i / 6) * 0.07, Math.sin(g) * q], X, Z, 0.1), { w: 0.9, sway: 0, within: wall }); }
    }
    s.draw(flat(top, r, 0, 1), { w: 1, sway: 0 });
    if (open) s.draw(arc([0, low + 0.04, 0], X, Z, 0.14), { w: 0.8, sway: 0 });
    can(0, top, low, 0, r, r2); }

  // the base: the shaft that turns everything, and two buttons
  s.part(4);
  { const top = at(-0.3, -1.62), low = top - 0.74;
    if (open) { can(0, top + 0.4, top + 0.04, 0, 0.08); can(0, top + 0.04, top, 0, 0.18); s.draw(flat(top, 0.7), { w: 0.8 }); }
    for (const x of [-0.24, 0.12]) s.draw(bend([[x, low + 0.46, 0.84], [x, low + 0.28, 0.84], [x + 0.24, low + 0.28, 0.84], [x + 0.24, low + 0.46, 0.84]], 0.05, true), { w: 1, sway: 0 });
    const ring = (y, w) => bend([[-w, y, w], [-w, y, -w], [w, y, -w], [w, y, w]], 0.3, true), a = ring(top, 0.84), all = hull(s.flat([...a, ...ring(low, 0.92)]));
    s.draw(a, { w: 1 }); s.behind(a, () => s.draw(all, { w: 1.35, round: 0.5, open: 0 })); s.cover(all, 1.5); }
  return s.pen;
}
