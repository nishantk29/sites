// A two-way speaker with its parts pulled out of the front: woofer cone, voice coil and magnet, the tweeter above them, and
// the amplifier board out of the back. Played, it goes together, the cone pumps, sound spreads out, and it opens again.
import { eye, arc, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[150, 418], [226, 366], [322, 386], [260, 114], [452, 430], [600, 338]];

const TAU = Math.PI * 2, W = 0.98, H = 1.62, D = 1.5;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.78, 0.97), shut = 1 - apart;
  const on = span(t, 0.26, 0.32) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.96 + 0.32 * shut, pitch: 0.16, far: 28, scale: 88 + 16 * shut, at: [380 - 82 * shut, 244 - 4 * shut] });
  const s = sheet({ see, seed: 61, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const low = -0.52, high = 0.95, R = 0.78, r = 0.4;
  const ring = (y, rad, z, a = 0, b = 1) => arc([0, y, z], X, Y, rad, a, b);
  // a slow shake for the big cone, a quick small one for the tweeter
  const pump = 0.07 * on * Math.sin(TAU * t * 16), buzz = 0.025 * on * Math.sin(TAU * t * 41);

  // sound leaving the front: wide slow rings low down, small close ones up top
  if (on > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 3; i++) { const k = part01(t * 7 + i / 3); s.draw(ring(low, 0.5 + 0.55 * k, 0.4 + k * 1.7, 0.3, 0.72), { w: 1.2 * on * Math.sin(Math.PI * Math.min(1, k + 0.1)), p: [0.3, 1, 0.3], sway: 0.2 }); }
    for (let i = 0; i < 4; i++) { const k = part01(t * 13 + i / 4); s.draw(ring(high, 0.22 + 0.22 * k, 0.3 + k * 1.1, 0.3, 0.7), { w: 0.9 * on * Math.sin(Math.PI * Math.min(1, k + 0.1)), p: [0.3, 1, 0.3], sway: 0.1 }); }
  }

  // the woofer: a rubber edge, a paper cone and a dust cap in the middle
  s.part(0);
  const cz = at(0.06, 3.05);
  s.draw(ring(low, 0.1, cz + pump + 0.02, 0.3, 0.55), { w: 0.6, p: [0.3, 1, 0.3] });
  s.draw(ring(low, 0.2, cz + pump - 0.06), { w: 1 }); s.cover(ring(low, 0.2, cz + pump - 0.06), 1);
  for (let i = 0; i < 26; i++) { const g = (i / 26) * TAU; s.draw([[Math.cos(g) * 0.27, low + Math.sin(g) * 0.27, cz + pump - 0.12], [Math.cos(g) * 0.52, low + Math.sin(g) * 0.52, cz]], { w: 0.5, sway: 0.1, land: 1, lift: 4 }); }
  s.draw(ring(low, 0.58, cz), { w: 0.8 }); s.draw(ring(low, 0.66, cz + 0.03), { w: 0.7, open: 0 });
  for (let i = 0; i < 6; i++) { const g = ((i + 0.5) / 6) * TAU; s.dot([Math.cos(g) * 0.72, low + Math.sin(g) * 0.72, cz], 2); }
  s.round({ near: [0, low, cz], far: [0, low, cz - 0.08], r: R, wall: 1.3, rim: 1, even: true });

  if (s.alone || apart > 0.06) {
    // behind it the cone narrows to the coil: fine wire on a tube, with two leads
    s.part(1);
    const oz = at(-0.2, 2.1);
    s.round({ near: [0, low, oz], far: [0, low, oz - 0.42], r: 0.32, bore: 0.26, wall: 1.15, solid: false, inside: (m) => s.draw(ring(low, 0.26, oz - 0.42), { w: 0.7, within: m }), marks: () => { for (let i = 2; i < 10; i++) s.draw(ring(low, 0.32, oz - i * 0.042, -0.27, 0.3), { w: 0.65, sway: 0.1 }); } });
    s.draw(sweep([0.3, low - 0.12, oz - 0.38], [0.42, low - 0.34, oz - 0.36], [0.3, low - 0.5, oz - 0.44], [0.42, low - 0.66, oz - 0.5]), { w: 0.8 });
    s.draw(sweep([0.22, low - 0.22, oz - 0.38], [0.26, low - 0.42, oz - 0.36], [0.14, low - 0.56, oz - 0.44], [0.22, low - 0.72, oz - 0.5]), { w: 0.8 });

    // the magnet: a thick ring on a steel plate, with a post that the coil slides over
    s.part(2);
    const mz = at(-0.4, 1.2);
    s.round({ near: [0, low, mz + 0.1], far: [0, low, mz], r: 0.22, wall: 0.9, even: true });
    s.round({ near: [0, low, mz], far: [0, low, mz - 0.4], r: 0.6, bore: 0.36, wall: 1.35, inside: (m) => { for (let i = 0; i < 8; i++) s.draw(ring(low, 0.36 - i * 0.008, mz - 0.02 * i, 0.02, 0.98), { w: 0.35, within: m }); }, marks: () => s.draw(ring(low, 0.6, mz - 0.1, -0.27, 0.3), { w: 0.7 }) });
    s.round({ near: [0, low, mz - 0.4], far: [0, low, mz - 0.48], r: 0.68, wall: 1.1 });
  }

  // the tweeter: a small dome on its own plate
  s.part(3);
  const uz = at(0.06, 1.75);
  s.draw(ring(high, 0.09, uz + 0.1 + buzz, 0.3, 0.58), { w: 0.6, p: [0.3, 1, 0.3] });
  s.round({ near: [0, high, uz + 0.08 + buzz], far: [0, high, uz], r: 0.12, r2: 0.18, wall: 1, rim: 0.5, even: true });
  s.draw(ring(high, 0.25, uz), { w: 0.7, open: 0 });
  for (let i = 0; i < 4; i++) { const g = ((i + 0.5) / 4) * TAU; s.dot([Math.cos(g) * 0.33, high + Math.sin(g) * 0.33, uz], 1.7); }
  s.round({ near: [0, high, uz], far: [0, high, uz - 0.07], r, wall: 1.15, rim: 1, even: true });
  if (s.alone || apart > 0.06) s.round({ near: [0, high, uz - 0.07], far: [0, high, uz - 0.36], r: 0.24, wall: 1 });

  // the box: holes for both, and a round port low in the corner that lets the deep notes out
  s.part(4);
  if (s.alone || apart > 0.06) for (const [y, rad] of [[low, 0.64], [high, 0.3]]) {
    const hole = s.flat(ring(y, rad, 0));
    s.draw(ring(y, rad, 0), { w: 1 }); s.draw(ring(y, rad, -0.12), { w: 0.7, within: hole });
    for (let i = 0; i < 7; i++) s.draw([[-rad, y - rad + i * rad * 0.3, -0.2], [rad, y - rad + i * rad * 0.3 + 0.18, -0.2]], { w: 0.4, within: hole });
    s.cover(ring(y, rad, 0), 0);
  }
  { const p = [0.74, -1.36, 0], hole = s.flat(arc(p, X, Y, 0.15)); s.draw(arc(p, X, Y, 0.15), { w: 1 }); s.draw(arc([p[0], p[1], -0.14], X, Y, 0.13), { w: 0.6, within: hole }); }
  s.box([-W, -H, -D], [W, H, 0], { w: 1.4, edge: 0.95 });

  // the board out of the back: amplifier chip with fins, crossover coil and capacitors, radio
  if (!s.alone && apart <= 0.06) return s.pen;
  s.part(5);
  const bz = at(-D + 0.1, -D - 1.35), chip = (x, y, w, h, d, wt = 1) => s.box([x, y, bz], [x + w, y + h, bz + d], { w: wt, edge: 0.6 });
  for (let i = 0; i < 5; i++) chip(0.1 + i * 0.14, 0.2, 0.06, 0.62, 0.3, 0.8);
  s.round({ near: [-0.36, 0.52, bz + 0.2], far: [-0.36, 0.52, bz], r: 0.26, bore: 0.12, wall: 1.05, even: true, inside: () => { for (const k of [0.16, 0.2]) s.draw(arc([-0.36, 0.52, bz + 0.2], X, Y, k), { w: 0.5 }); } });
  for (const x of [-0.46, -0.12]) s.round({ near: [x, -0.18, bz + 0.34], far: [x, -0.18, bz], r: 0.14, wall: 1, even: true });
  chip(0.22, -0.42, 0.46, 0.36, 0.08);
  for (let i = 0; i < 4; i++) s.draw([[0.28 + i * 0.11, -0.5, bz], [0.28 + i * 0.11, -0.42, bz]], { w: 0.7, sway: 0, land: 1, lift: 1 });
  s.draw([[-0.5, -0.6, bz], [-0.5, -0.76, bz], [0.1, -0.76, bz], [0.1, -0.24, bz], [0.22, -0.24, bz]], { w: 0.5 });
  s.box([-0.8, -0.95, bz - 0.06], [0.84, 0.98, bz], { w: 1.2 });
  s.part(null);
  return s.pen;
}
