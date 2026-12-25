// A smart bulb pulled apart along its axis: frosted globe, disc of LEDs, radio board, metal body, power board, screw base.
// Played, it goes together, a signal reaches it, it lights up and dims, and it comes apart again.
import { eye, arc, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[110, 384], [228, 160], [280, 346], [352, 144], [466, 330], [548, 158]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const call = span(t, 0.26, 0.3) - span(t, 0.4, 0.44), lit = (span(t, 0.4, 0.46) - span(t, 0.74, 0.79)) * (1 - 0.5 * span(t, 0.56, 0.64));
  const see = eye({ yaw: -0.98 - 0.12 * shut, pitch: 0.16, far: 28, scale: 80 + 34 * shut, at: [346 - 6 * shut, 244] });
  const s = sheet({ see, seed: 131, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);

  // the signal coming in
  if (call > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 3; i++) { const k = part01(-t * 7 + i / 3); s.draw(arc([0, 1.0, -0.4], X, Y, 0.4 + 1.0 * k, 0.08, 0.4), { w: 1.4 * call * (1 - k * 0.5), p: [0.3, 1, 0.3] }); } }
  const gz = at(0.5, 3.0);
  // the globe: a dome whose far side is an open mouth
  s.part(0);
  {
    const dome = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 0.5; return ring(Math.cos(a) * 0.98 + 0.001, gz + Math.sin(a) * 1.05); });
    const all = hull([...s.flat(dome.flat()), ...s.flat(ring(0.74, gz - 0.36))]);
    s.draw(sweep([-0.52, 0.5, gz + 0.7], [-0.68, 0.2, gz + 0.68], [-0.66, -0.1, gz + 0.72]), { w: 1.1, p: [0.2, 1, 0.2] });
    s.draw(sweep([-0.34, 0.68, gz + 0.68], [-0.4, 0.62, gz + 0.72]), { w: 1, p: [0.3, 1, 0.3] });
    s.draw(all, { w: 1.4, round: 0.7, open: 0.05 }); s.cover(all);
  }
  if (lit > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 14; i++) { const g = (i / 14) * TAU, a = 1.24, b = a + 0.2 + 0.42 * lit * (i % 2 ? 0.7 : 1); s.draw([a, b].map((r) => [Math.cos(g) * r, Math.sin(g) * r, gz + 0.35 + (r - a) * 0.5]), { w: 1.4 * lit, sway: 0.2 }); }
  }

  if (s.alone || apart > 0.06) {
    // the LEDs: small yellow squares on a metal disc
    s.part(1);
    const lz = at(0.14, 1.55), led = (x, y, k = 0.075) => s.draw([[x - k, y + k, lz], [x - k, y - k, lz], [x + k, y - k, lz], [x + k, y + k, lz], [x - k, y + k, lz]], { w: 1, sway: 0, land: 1, lift: 1 });
    for (let i = 0; i < 9; i++) { const g = (i / 9) * TAU; led(Math.cos(g) * 0.5, Math.sin(g) * 0.5); }
    for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + 0.5; led(Math.cos(g) * 0.2, Math.sin(g) * 0.2, 0.06); }
    s.round({ near: [0, 0, lz], far: [0, 0, lz - 0.07], r: 0.74, wall: 1.25, rim: 1, even: true });

    // the radio: a small board standing up, its antenna at the end nearest the globe
    s.part(2);
    { const z = 0.72, y = -0.05;
      s.draw([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-0.3 + Math.floor(i / 2) * 0.16, y + ((i % 4) === 1 || (i % 4) === 2 ? 0.52 : 0.34), at(0.0, z) + 0.05]), { w: 1, sway: 0.1 });
      s.box([-0.28, y - 0.28, at(0, z)], [0.16, y + 0.16, at(0, z) + 0.09], { w: 1.05, edge: 0.6 });
      for (let i = 0; i < 4; i++) s.draw([[-0.22 + i * 0.11, y - 0.4, at(0, z)], [-0.22 + i * 0.11, y - 0.29, at(0, z)]], { w: 0.7, sway: 0, land: 1, lift: 1 });
      s.box([-0.4, y - 0.44, at(0, z) - 0.06], [0.36, y + 0.62, at(0, z)], { w: 1.15 });
      if (s.alone) for (const r of [0.2, 0.36, 0.52]) s.draw(arc([0, y + 0.72, z], X, Y, r, 0.08, 0.42), { w: 1.1, p: [0.3, 1, 0.3] }); }
  }

  // the metal body: carries the heat away through its ribbed side
  s.part(3);
  const bz = at(0.12, -0.05), len = 1.25;
  s.round({
    near: [0, 0, bz], far: [0, 0, bz - len], r: 0.84, r2: 0.46, bore: 0.72, wall: 1.35, rim: 1, even: true,
    inside: (m) => { s.draw(ring(0.5, bz - 0.7), { w: 0.6, within: m }); for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([[Math.cos(g) * 0.7, Math.sin(g) * 0.7, bz - 0.08], [Math.cos(g) * 0.5, Math.sin(g) * 0.5, bz - 0.7]], { w: 0.5, within: m }); } },
    marks: () => { for (let i = 0; i < 40; i++) { const g = (i / 40) * TAU, p = (z, r) => [Math.cos(g) * r, Math.sin(g) * r, z]; s.draw([p(bz - 0.16, 0.8), p(bz - len + 0.2, 0.52)], { w: 0.6, sway: 0.1, land: 2, lift: 4 }); } },
  });

  if (s.alone || apart > 0.06) {
    // the power board: a coil and a can, with a leg to each side of the base
    s.part(4);
    const pz = at(-0.5, -2.05);
    s.round({ near: [-0.18, 0.12, pz + 0.42], far: [-0.18, 0.12, pz], r: 0.17, wall: 1.1, even: true });
    s.round({ near: [0.2, -0.16, pz + 0.24], far: [0.2, -0.16, pz], r: 0.18, bore: 0.07, wall: 1, even: true, inside: () => s.draw(arc([0.2, -0.16, pz + 0.24], X, Y, 0.12), { w: 0.5 }) });
    s.box([0.06, 0.12, pz], [0.32, 0.3, pz + 0.12], { w: 0.9, edge: 0.5 });
    for (const x of [-0.2, 0.2]) s.draw(sweep([x, -0.3, pz - 0.06], [x * 1.1, -0.36, pz - 0.3], [x * 0.7, -0.3, pz - 0.5]), { w: 1 });
    s.round({ near: [0, 0, pz], far: [0, 0, pz - 0.06], r: 0.46, wall: 1.15, rim: 1, even: true });
  }

  // the base: a thread for one side of the power, a point at the end for the other
  s.part(5);
  const sz = at(-1.13, -3.0);
  s.round({
    near: [0, 0, sz], far: [0, 0, sz - 0.72], r: 0.43, r2: 0.39, wall: 1.3, rim: 1, even: true, ...(apart > 0.06 ? { bore: 0.36, inside: (m) => s.draw(ring(0.34, sz - 0.3), { w: 0.6, within: m }) } : {}),
    marks: () => { for (let i = 1; i < 5; i++) s.draw(arc([0, 0, sz - i * 0.145], X, Y, 0.43, -0.3, 0.3), { w: 1.2, sway: 0.1 }); },
  });
  s.round({ near: [0, 0, sz - 0.72], far: [0, 0, sz - 0.92], r: 0.37, r2: 0.14, wall: 1.1 });
  s.part(null);
  return s.pen;
}
