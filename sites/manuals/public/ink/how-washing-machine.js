// A front-loading washing machine taken apart along the drum's axle: door, front panel, drum, tub, pulley and motor.
// Played, it goes together, washes, spins and comes apart again. t = 0 and t = 1 are the same picture.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01 as part, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;

const TAU = Math.PI * 2;
// Where each number sits, in sheet units, in the order of the steps on the page.
export const MARKS = [[48, 389], [270, 176], [456, 326], [296, 132], [552, 176], [418, 160], [345, 393]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.24) + span(t, 0.78, 0.98);
  const go = span(t, 0.25, 0.3) - span(t, 0.7, 0.76);
  // the drum rocks to and fro to wash, then spins; it ends a whole number of turns on
  const wash = 0.55 * Math.sin(TAU * Math.min(1, Math.max(0, (t - 0.27) / 0.24)) * 1.5) * span(t, 0.27, 0.3);
  const turn = t < 0.51 ? wash : wash * (1 - span(t, 0.51, 0.56)) + 9 * span(t, 0.5, 0.78);
  const water = 0.5 * (span(t, 0.22, 0.3) - span(t, 0.48, 0.55));
  const shake = 0.035 * go * Math.sin(TAU * t * 40) * span(t, 0.52, 0.58);
  // closed, it is smaller, so the eye steps in and moves across
  const shut = 1 - apart, see = eye({ yaw: -0.92, pitch: 0.26, far: 30, scale: 61 + 12 * shut, at: [388 - 105 * shut, 246] });
  const s = sheet({ see, seed: 23, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1, x = 0, y = 0) => arc([x, y, z], X, Y, r, a, b);

  // the door: a deep bowl of glass in a ring, with its handle
  s.part(0);
  const dz = at(0.76, 5.9);
  s.draw(ring(0.62, dz + 0.02, 0.3, 0.48), { w: 0.7, p: [0.3, 1, 0.3] });
  s.draw(ring(0.5, dz + 0.02, 0.33, 0.42), { w: 0.5, p: [0.3, 1, 0.3] });
  s.draw([[0.86, 0.2, dz + 0.02], [0.8, 0, dz + 0.04], [0.86, -0.2, dz + 0.02]], { w: 1.4 });
  s.round({ near: [0, 0, dz], far: [0, 0, dz - 0.16], r: 0.96, bore: 0.74, solid: false, wall: 1.3 });
  if (apart > 0.12) {
    // its glass, bulging back toward the drum
    s.draw(ring(0.56, dz - 0.5, -0.24, 0.3), { w: 0.7 });
    const glass = s.flat([...ring(0.74, dz - 0.16), ...ring(0.56, dz - 0.5)]);
    s.round({ near: [0, 0, dz - 0.16], far: [0, 0, dz - 0.5], r: 0.74, r2: 0.56, rim: 0.4, wall: 0.95, solid: false, bore: 0.7 });
    if (!s.alone) s.cover([...glass.slice(0, 61)], 1);
  }

  // the front panel: porthole and rubber seal, soap drawer, dial
  s.part(null);
  const fz = at(0.6, 4.3);
  const panel = bend(s.pane(1.5, 2.15, fz).slice(0, 4), 0.14, true).map(([x, y, z]) => [x, y + 0.05, z]);
  if (!s.alone) {
    for (const r of [0.84, 0.92]) s.draw(ring(r, fz + 0.01, 0.33, 1.35), { w: 0.75, round: 0.5, open: 0 });
    s.draw(bend([[-1.3, 2.02, fz], [-1.3, 1.6, fz], [-0.32, 1.6, fz], [-0.32, 2.02, fz]], 0.05, true), { w: 0.8 });
    s.draw([[-1.0, 1.72, fz], [-0.62, 1.72, fz]], { w: 1.1 });
    s.draw(arc([0.4, 1.81, fz], X, Y, 0.18), { w: 0.9 });
    s.draw([[0.4, 1.84, fz], [0.4, 1.97, fz]], { w: 0.9 });
    for (let i = 0; i < 3; i++) s.dot([0.82 + i * 0.19, 1.81, fz], 1.6);
    s.draw([[-1.48, 1.42, fz], [1.48, 1.42, fz]], { w: 0.55 });
    s.draw(panel, { w: 1.3, round: 0.4, open: 0 });
    s.cover(panel, 2, ring(0.84, fz));
    // the turned edge of the steel
    const edge = panel.map(([x, y, z]) => [x, y, z - 0.18]);
    s.draw(edge, { w: 0.8 });
    s.cover(edge, 1.5, ring(0.84, fz));
  }

  // the drum: steel full of holes, paddles inside, washing in it
  s.part(1);
  const tz = 0.42, tb = -0.98, R = 1.22;
  const wz = at(0.4, 2.8), wb = wz - 1.15, o = [shake, shake];
  const inDrum = (mouth) => {
    // washing: three crumpled pieces lifted by the paddles and dropped
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.62 + (Math.abs(turn) > 1.2 ? turn * TAU : wash * 2.4), r = 0.62, c = [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r, wz - 0.45 - 0.12 * i];
      const n = [Math.cos(a + 1.57), Math.sin(a + 1.57), 0], m = [Math.cos(a), Math.sin(a), 0];
      const p = (u, v) => c.map((k, j) => k + n[j] * u + m[j] * v);
      const lump = sweep(p(-0.3, 0.16), p(-0.26, -0.08), p(-0.12, -0.2), p(0.02, -0.12), p(0.14, -0.24), p(0.29, -0.06), p(0.3, 0.16));
      s.draw(lump, { w: 0.95, within: mouth });
      s.draw(sweep(p(-0.14, -0.1), p(-0.08, 0.02), p(-0.1, 0.12)), { w: 0.55, within: mouth });
      s.draw(sweep(p(0.12, -0.14), p(0.1, 0), p(0.16, 0.12)), { w: 0.55, within: mouth });
      s.cover([...lump, lump[0]], 1.5);
    }
    // paddles
    for (let i = 0; i < 3; i++) {
      const a = (i / 3 + turn + 0.08) * TAU, q = (r, d, z) => [o[0] + Math.cos(a + d) * r, o[1] + Math.sin(a + d) * r, z];
      const fin = [q(0.94, -0.13, wz - 0.1), q(0.7, 0, wz - 0.16), q(0.7, 0, wb + 0.1), q(0.94, -0.13, wb)];
      s.draw(fin, { w: 0.75, within: mouth });
      s.cover([...fin, fin[0]], 1);
    }
    // holes in the far wall
    s.draw(ring(0.95, wb, 0, 1, ...o), { w: 0.55, within: mouth });
    if (Math.abs(turn) < 1.2 || turn > 8.5) for (const [r, n] of [[0.3, 7], [0.55, 13], [0.78, 19]]) for (let i = 0; i < n; i++) {
      const a = (i / n + turn) * TAU, q = [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r, wb];
      s.dot(q, 1.25, mouth);
    }
    else for (const r of [0.3, 0.55, 0.78]) s.draw(ring(r, wb, turn, turn + 0.7, ...o), { w: 0.4, within: mouth });
  };
  // Whatever part of it is already in the tub only shows through its own mouth.
  s.round({
    near: [...o, wz], far: [...o, Math.max(wb, Math.min(tz, wz - 0.01))], r: 1, bore: 0.94, wall: 1.3, inside: inDrum,
    marks: () => { for (let k = 0; k < 6; k++) for (let i = 0; i < 40; i++) {
      const a = part((i + (k % 2) / 2) / 40 + turn); if (a > 0.3 && a < 0.82) continue;
      const z = wz - 0.16 - k * 0.17;
      if (z > tz) s.dot([Math.cos(a * TAU), Math.sin(a * TAU), z], 1.15);
    } },
  });
  // its axle
  if (wb - 0.5 > tz) s.round({ near: [0, 0, wb], far: [0, 0, wb - 0.5], r: 0.09, rim: 0.4, wall: 0.8 });

  // hoses and the soap drawer's box, over the tub
  s.part(3);
  const flow = t * 24;
  s.hose(sweep([-0.62, 1.62, 0.12], [-0.62, 1.5, 0.12], [-0.52, 1.32, 0.05], [-0.45 + shake, 1.12, 0]), 9, { drops: 4, at: flow, r: 2 });
  s.draw([[-1.1, 1.8, 0.5], [-0.32, 1.8, 0.5]], { w: 0.6 });
  s.box([-1.2, 1.6, -0.3], [-0.22, 1.98, 0.5]);
  s.hose(sweep([-0.22, 1.8, 0.1], [0.1, 1.86, -0.1], [0.4, 1.84, -0.55], [0.6, 1.84, -0.75]), 8, { drops: 4, at: -flow, r: 1.9 });
  s.box([0.5, 1.68, -1.05], [0.95, 2.0, -0.7]);
  s.round({ near: [0.6, 2.18, -0.88], far: [0.6, 2.0, -0.88], r: 0.09, u: X, v: Z, rim: 0.5, wall: 0.8 });
  s.round({ near: [0.8, 2.18, -0.88], far: [0.8, 2.0, -0.88], r: 0.09, u: X, v: Z, rim: 0.5, wall: 0.8 });

  // springs above, dampers below
  s.part(5);
  for (const x of [-1.15, 1.2]) {
    s.spring([x, 1.72, -0.3], [x * 0.8 + shake, 0.84, -0.3], 7, 6, 0.85);
    s.draw([[x - 0.18, 1.76, -0.3], [x + 0.22, 1.76, -0.3]], { w: 1.5 });
  }
  if (s.alone) s.behind([], () => s.round({ near: [0, 0, tz], far: [0, 0, tb], r: R, bore: 1.1, wall: 0.8, rim: 0.6 }));
  for (const x of [-0.72, 0.95]) {
    const a = [x * 0.8 + shake, -1.0, -0.25], b = [x * 1.12, -2.1, -0.25], m = a.map((v, i) => v + (b[i] - v) * 0.45);
    s.hose([m, b], 13, { w: 1 });
    s.hose([a, m], 5, { w: 0.8 });
    s.draw([[b[0] - 0.2, -2.12, -0.25], [b[0] + 0.2, -2.12, -0.25]], { w: 1.5 });
  }

  // the drain pump and its hoses
  s.part(6);
  s.hose(sweep([-0.1 + shake, -1.18, 0.0], [-0.14, -1.36, 0.05], [-0.36, -1.5, 0.15], [-0.5, -1.62, 0.2]), 10, { drops: 3, at: flow, r: 2.2 });
  for (let i = 0; i < 4; i++) { const a = (i / 4 + t * 12) * TAU; s.draw([[-0.62, -1.8, 0.62], [-0.62 + Math.cos(a) * 0.19, -1.8 + Math.sin(a) * 0.19, 0.62]], { w: 0.8 }); }
  s.round({ near: [-0.62, -1.8, 0.62], far: [-0.62, -1.8, 0.05], r: 0.27, wall: 1.15 });
  s.hose(sweep([-0.42, -1.86, 0.1], [0.3, -2.0, -0.4], [1.0, -1.85, -1.0], [1.45, -1.2, -1.3], [1.5, 0.9, -1.35]), 8, { drops: 7, at: flow, r: 2 });

  // the tub, with water in the bottom and the heater under it
  s.part(2);
  const level = -1.1 + 1.05 * water + 0.28;
  s.round({
    near: [shake, shake, tz], far: [shake, shake, tb], r: R, bore: 1.1, wall: 1.35,
    inside: (mouth) => {
      const half = Math.sqrt(1.1 ** 2 - level ** 2);
      s.draw([[-half, level, tz], [half, level, tz]], { w: 0.9, within: mouth, sway: 1.4 });
      for (const [x, z] of [[-0.3, 0.1], [0.24, -0.2]]) s.draw([[x - 0.16, level, z], [x + 0.16, level, z]], { w: 0.5, p: [0.3, 1, 0.3], within: mouth });
      s.draw(sweep([0.5, -0.99, -0.2], [-0.1, -1.0, 0.02], [-0.46, -0.94, 0], [-0.44, -0.93, -0.2], [0, -0.98, -0.42], [0.5, -0.96, -0.5]), { w: 1.1, within: mouth });
      s.draw(ring(1.1, tb, 0, 1), { w: 0.6, within: mouth });
      s.draw(ring(0.24, tb), { w: 0.8, within: mouth });
      s.draw(ring(0.12, tb), { w: 0.7, within: mouth });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.draw([[Math.cos(a) * 0.3, Math.sin(a) * 0.3, tb], [Math.cos(a) * 1.0, Math.sin(a) * 1.0, tb]], { w: 0.45, within: mouth }); }
    },
    marks: () => { for (const z of [0.05, -0.62]) s.draw(ring(R, z, 0.8, 1.3), { w: 0.7 }); },
  });

  // as it closes, the thin line of the case comes back round it
  s.part(null);
  if (apart < 0.5) {
    const deep = fz - 2.3 * (1 - apart * 2), c = [[-1.5, 2.2], [1.5, 2.2], [1.5, -2.1]];
    for (const [x, y] of c) s.draw([[x, y, fz], [x, y, deep]], { w: 0.6 });
    if (apart < 0.05) s.draw(c.map(([x, y]) => [x, y, deep]), { w: 0.6 });
  }

  // pulley, belt and motor on the back
  s.part(4);
  const pz = at(-1.2, -2.35), mx = 0.1, my = -1.62;
  if (apart > 0.05) s.round({ near: [0, 0, pz + 0.55 * apart], far: [0, 0, pz], r: 0.09, rim: 0.4, wall: 0.8 });
  for (let i = 0; i < 5; i++) { const a = (i / 5 + turn) * TAU; for (const d of [-0.07, 0.07]) s.draw([[Math.cos(a + d * 2) * 0.17, Math.sin(a + d * 2) * 0.17, pz], [Math.cos(a + d) * 0.74, Math.sin(a + d) * 0.74, pz]], { w: 0.6 }); }
  s.draw(ring(0.17, pz), { w: 0.8 });
  s.draw(ring(0.76, pz), { w: 0.6 });
  const wheel = ring(0.88, pz);
  const pinion = arc([mx, my, pz], X, Y, 0.15);
  s.draw(arc([mx, my, pz], X, Y, 0.06), { w: 0.6 });
  // the belt wraps both wheels
  const belt = [...arc([0, 0, pz], X, Y, 0.92, -0.02, 0.5), ...arc([mx, my, pz], X, Y, 0.19, 0.52, 0.98)];
  s.draw([...belt, belt[0]], { w: 1.4 });
  s.draw(wheel, { w: 0.6 });
  s.draw(pinion, { w: 0.6 });
  s.cover([...belt, belt[0]]);
  s.round({ near: [mx, my, pz - 0.12], far: [mx, my, pz - 1.05], r: 0.42, wall: 1.25, marks: () => { for (let i = 0; i < 6; i++) { const a = (0.84 + i * 0.075) * TAU; s.draw([[mx + Math.cos(a) * 0.42, my + Math.sin(a) * 0.42, pz - 0.3], [mx + Math.cos(a) * 0.42, my + Math.sin(a) * 0.42, pz - 0.85]], { w: 0.6 }); } } });
  return s.pen;
}
