// A cordless vacuum pulled apart along its tube: head and brush, bin, small cyclones, motor, filter, battery.
// Played, it goes together, picks up dirt and comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[478, 158], [96, 262], [250, 172], [362, 158], [590, 196], [512, 376]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.78, 0.97), go = span(t, 0.24, 0.3) - span(t, 0.7, 0.76), shut = 1 - apart;
  const see = eye({ yaw: -0.95, pitch: 0.22, far: 30, scale: 70 + 12 * shut, at: [366 + 14 * shut, 222 - 20 * shut] });
  const s = sheet({ see, seed: 37, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  const live = s.alone ? 1 : go, spin = t * 12;

  // the head: a low box with a roller of bristles in its mouth
  s.part(1);
  const hz = at(3.7, 4.6), hy = -1.05, wide = 1.15;
  const roll = (x0, x1) => {
    const c = [0, hy - 0.02, hz + 0.42], r = 0.27;
    for (let k = 0; k < 3; k++) {
      const line = []; for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40, g = (k / 3 + i / 40 * 0.9 + spin) * TAU; line.push([x, c[1] + Math.sin(g) * r, c[2] + Math.cos(g) * r, Math.cos(g - 0.5) > 0]); }
      let seg = []; const flush = () => { if (seg.length > 2) { s.draw(seg.map((p) => p.slice(0, 3)), { w: 1.1, sway: 0.2 }); for (const p of seg.filter((_, i) => i % 2)) { const d = [0, p[1] - c[1], p[2] - c[2]]; s.draw([p.slice(0, 3), [p[0], p[1] + d[1] * 0.35, p[2] + d[2] * 0.35]], { w: 0.6, sway: 0.2, land: 1, lift: 2 }); } } seg = []; };
      for (const p of line) { if (p[3]) seg.push(p); else flush(); } flush();
    }
    s.round({ near: [x1, c[1], c[2]], far: [x0, c[1], c[2]], r, u: Z, v: Y, wall: 1.1 });
  };
  roll(-wide + 0.08, wide - 0.08);
  const hood = [[-wide, hy + 0.36, hz + 0.3], [wide, hy + 0.36, hz + 0.3], [wide, hy + 0.3, hz - 0.5], [-wide, hy + 0.3, hz - 0.5]];
  s.draw(bend(hood, 0.08, true), { w: 1.2 }); s.cover(bend(hood, 0.08, true));
  const side = [[wide, hy + 0.36, hz + 0.3], [wide, hy + 0.3, hz - 0.5], [wide, hy - 0.3, hz - 0.5], [wide, hy - 0.3, hz + 0.1], [wide, hy + 0.36, hz + 0.3]];
  s.draw(side, { w: 1.1 }); s.cover(side);
  const front = [[-wide, hy + 0.36, hz + 0.3], [-wide, hy - 0.3, hz + 0.1]];
  s.draw(front, { w: 1.1 });
  s.draw([[-wide, hy - 0.3, hz + 0.1], [wide, hy - 0.3, hz + 0.1]], { w: 0.9 });
  // dirt on the floor, drawn in when it runs
  for (let i = 0; i < 9; i++) { const k = s.alone || go > 0.2 ? part01(i * 0.37 + t * 9) : i / 9; s.dot([-0.9 + part01(i * 0.618) * 1.8, hy - 0.33 + 0.1 * k, hz + 1.35 - 0.75 * k], 1.3 + (i % 3) * 0.6); }
  // its neck
  const nz = at(2.95, 3.55);
  s.hose(sweep([0, hy + 0.3, hz - 0.15], [0, hy + 0.55, hz - 0.35], [0, -0.32, nz + 0.35], [0, 0, nz]), 17, { w: 1.05, drops: live > 0.2 ? 4 : 0, at: -t * 20, r: 2 });

  // the bin: clear, with a spinning ring of dust round a mesh drum
  s.part(2);
  const bz = at(2.9, 3.0), be = bz - 1.45, r0 = 0.72;
  for (let i = 0; i < 26; i++) { const g = (part01(i * 0.618) + spin * 0.7) * TAU, z = be + 0.25 + part01(i * 0.7548 - t * 3) * 1.05; if (live > 0.1 && Math.cos(g - 0.8) > -0.3) s.dot([Math.cos(g) * 0.61, Math.sin(g) * 0.61, z], 1.2 + (i % 3) * 0.5); }
  if (live > 0.1) for (let i = 0; i < 4; i++) s.draw(arc([0, 0, bz - 0.3 - i * 0.28], X, Y, 0.63, i * 0.21 + spin, i * 0.21 + spin + 0.3), { w: 0.75 * live, p: [0.2, 1, 0.2] });
  // a ball of fluff at the bottom: one tangled line
  s.draw(Array.from({ length: 60 }, (_, i) => { const k = i / 59, g = k * 5 * TAU; return [-0.34 + 0.68 * k + 0.09 * Math.cos(g), -0.44 + 0.08 * Math.sin(g) + 0.1 * Math.sin(k * Math.PI), bz - 0.25]; }), { w: 0.75, sway: 0.4 });
  for (let i = 0; i < 12; i++) s.dot([-0.35 + part01(i * 0.618) * 0.7, -0.45 - part01(i * 0.38) * 0.08, bz - 0.15 - part01(i * 0.75) * 0.5], 1.4);
  s.round({ near: [0, 0, bz - 0.55], far: [0, 0, be], r: 0.36, wall: 0.95, marks: () => { for (let k = 0; k < 9; k++) for (let i = 0; i < 22; i++) { const g = (i + (k % 2) / 2) / 22; if (g > 0.32 && g < 0.8) continue; s.dot([Math.cos(g * TAU) * 0.36, Math.sin(g * TAU) * 0.36, bz - 0.62 - k * 0.095], 0.9); } } });
  s.round({ near: [0, 0, bz], far: [0, 0, be], r: r0, bore: 0.17, wall: 1.3, solid: false });
  s.draw(ring(r0, bz - 0.12, -0.25, 0.3), { w: 0.6 });
  if (!s.alone) s.cover([...s.flat(ring(r0, bz)), s.flat([[r0, 0, bz]])[0]].slice(0, 61), 1, s.flat(ring(r0 * 0.98, bz)));

  // small cyclones: a ring of cones
  s.part(3);
  const cz = at(1.4, 0.7), n = 10;
  const cones = Array.from({ length: n }, (_, i) => i / n + 0.02).sort((p, q) => Math.cos((q - 0.05) * TAU) - Math.cos((p - 0.05) * TAU));
  for (const g of cones) {
    const c = [Math.cos(g * TAU) * 0.56, Math.sin(g * TAU) * 0.56];
    s.round({ near: [c[0] * 0.72, c[1] * 0.72, cz + 0.5], far: [...c, cz - 0.2], r: 0.07, r2: 0.18, rim: 0.7, wall: 0.9, even: true });
  }
  s.round({ near: [0, 0, cz - 0.2], far: [0, 0, cz - 0.42], r: 0.74, wall: 1.2 });

  // motor and fan
  s.part(0);
  const mz = at(0.7, -0.75);
  const blades = (mouth) => { for (let i = 0; i < 11; i++) { const g = (i / 11 + spin * 2) * TAU, p = (r, d) => [Math.cos(g + d) * r, Math.sin(g + d) * r, mz - 0.04]; s.draw(sweep(p(0.14, 0), p(0.3, 0.12), p(0.47, 0.42)), { w: 0.9, sway: 0.1, within: mouth }); } s.draw(ring(0.14, mz), { w: 0.9 }); };
  s.round({ near: [0, 0, mz], far: [0, 0, mz - 0.3], r: 0.58, bore: 0.5, inside: blades, wall: 1.25 });
  s.round({ near: [0, 0, mz - 0.3], far: [0, 0, mz - 0.95], r: 0.42, wall: 1.15, marks: () => { for (let i = 0; i < 9; i++) { const g = (-0.22 + i * 0.065) * TAU; s.draw([[Math.cos(g) * 0.42, Math.sin(g) * 0.42, mz - 0.42], [Math.cos(g) * 0.42, Math.sin(g) * 0.42, mz - 0.82]], { w: 0.9, sway: 0.2 }); } } });

  // filter: pleated paper round the back
  s.part(4);
  const fz = at(-0.35, -2.55);
  s.round({ near: [0, 0, fz], far: [0, 0, fz - 0.62], r: 0.74, bore: 0.52, wall: 1.25, marks: () => { for (let i = 0; i < 30; i++) { const g = (-0.26 + i * 0.022) * TAU; s.draw([[Math.cos(g) * 0.74, Math.sin(g) * 0.74, fz - 0.06], [Math.cos(g) * 0.74, Math.sin(g) * 0.74, fz - 0.56]], { w: 0.6, sway: 0.2 }); } } });
  if (s.alone || go > 0.3) for (let i = 0; i < 3; i++) { const k = part01(t * 12 + i / 3) * 0.2, y = 0.45 - i * 0.4; s.draw(sweep([0.6, y, fz - 0.75 - k], [0.62, y + 0.06, fz - 1.0 - k], [0.6, y, fz - 1.25 - k]), { w: 0.75, p: [0.3, 1, 0.3] }); }

  // handle, trigger and battery under the motor
  s.part(5);
  const gy = at(-1.25, -1.7), gz = at(-0.25, -0.95);
  for (let i = 0; i < 3; i++) s.draw([[-0.14 + i * 0.13, gy - 0.72, gz + 0.02], [-0.06 + i * 0.13, gy - 0.72, gz + 0.02]], { w: 1.5, sway: 0.1 });
  s.box([-0.34, gy - 1.02, gz - 1.0], [0.34, gy - 0.5, gz], { w: 1.25 });
  s.box([-0.2, gy - 0.5, gz - 0.85], [0.2, gy - 0.36, gz - 0.15], { w: 1 });
  if (s.alone) return s.pen;
  s.part(null);
  // the handle, with its trigger, joins the battery to the motor
  const up = -0.5, tilt = 0.18, h0 = gy - 0.34;
  s.draw(sweep([0, up - 0.3, gz + 0.02 + tilt], [0, up - 0.38, gz + 0.16 + tilt], [0, up - 0.56, gz + 0.02 + tilt]), { w: 1.2 });
  s.hose([[0, up, gz - 0.3 + tilt], [0, h0, gz - 0.45]], 24, { w: 1.2 });
  // the line it all sits on
  if (apart > 0.4) for (const [a, b] of [[be - 0.05, cz + 0.6], [cz - 0.5, mz + 0.05], [mz - 1.0, fz + 0.05]]) if (a - b > 0.12) s.draw([[0, 0, a], [0, 0, b]], { w: 0.5, sway: 0.2 });
  return s.pen;
}
