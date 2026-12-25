// A Wi-Fi router with its lid lifted: internet port, processor, memory, radios, antennas and the wired ports.
// Played, it closes up, waves go out to a laptop and a phone and come back, and it opens again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[110, 335], [312, 270], [404, 300], [178, 284], [172, 95], [430, 404]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.18) + span(t, 0.82, 0.97), shut = 1 - apart;
  const on = span(t, 0.2, 0.26) - span(t, 0.74, 0.8);
  const see = eye({ yaw: -0.36, pitch: 0.46, far: 22, scale: 84 + 8 * shut, at: [318, 330 - 34 * shut] });
  const s = sheet({ see, seed: 71, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.9, D = 1.05, flat = (x0, x1, z0, z1, y, r = 0.12) => bend([[x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]], r, true);

  // waves from the antennas
  const by = 0, ly = at(0.34, 1.65), ax = [-1.62, -0.56, 0.56, 1.62], az = -D - 0.08, tall = 1.45;
  if (!s.alone && on > 0.05) {
    s.part(null);
    for (const x of [ax[0], ax[3]]) for (let i = 0; i < 3; i++) {
      const k = part01(t * 8 + i / 3), left = x < 0;
      s.draw(arc([x, ly + tall - 0.2, az], X, Y, 0.25 + 0.75 * k, left ? 0.4 : -0.08, left ? 0.6 : 0.12), { w: 1.3 * on * Math.sin(Math.PI * Math.min(1, k + 0.1)), p: [0.3, 1, 0.3], sway: 0.3 });
    }
  }

  // the lid with its slots, and the antennas hinged along its back
  s.part(null);
  if (!s.alone) {
    for (let i = 0; i < 9; i++) s.draw([[-0.8 + i * 0.2, ly, -0.55], [-0.8 + i * 0.2, ly, 0.05]], { w: 1, sway: 0.2 });
    for (let i = 0; i < 5; i++) { const lit = on > 0.3 && Math.sin((t * 14 + i * 0.37) * Math.PI * 2) > 0; s.draw(arc([-0.32 + i * 0.16, ly, 0.68], X, Z, 0.032), { w: lit ? 1.5 : 0.7, sway: 0.1 }); }
    const top = flat(-W, W, -D, D, ly), low = top.map(([x, , z]) => [x, ly - 0.16, z]);
    s.draw(top, { w: 1.3 }); s.cover(top, 1.5); s.draw(low, { w: 1.1 }); s.cover(low, 1.5);
  }
  s.part(4);
  for (const x of ax) {
    const lean = x * 0.09, r = 0.105, p = (y, d) => [x + (lean * y) / tall + d, ly - 0.02 + y, az];
    const blade = bend([p(0.16, -r), p(tall, -r * 0.75), p(tall, r * 0.75), p(0.16, r)], 0.07, true);
    s.draw([p(0.3, 0.03), p(tall - 0.16, 0.03)], { w: 0.5 });
    s.draw(blade, { w: 1.2 }); s.cover(blade, 1.5);
    s.round({ near: [x, ly - 0.04, az + 0.12], far: [x, ly - 0.04, az - 0.06], r: 0.13, wall: 1, small: true });
    if (s.alone) for (const q of x === ax[0] ? [0.3, 0.5, 0.7] : x === ax[3] ? [0.3, 0.5, 0.7] : []) s.draw(arc([x, ly + tall - 0.2, az], X, Y, q, x < 0 ? 0.42 : -0.08, x < 0 ? 0.58 : 0.08), { w: 1, p: [0.3, 1, 0.3] });
  }

  // shut, the lid's corners come down to the base
  s.part(null);
  if (!s.alone && shut > 0.9) for (const [x, z] of [[-W + 0.03, D - 0.03], [W - 0.03, D - 0.03], [W - 0.03, -D + 0.03]]) s.draw([[x, ly - 0.16, z], [x, -0.1, z]], { w: 1, sway: 0.1 });

  const inside = s.alone || apart > 0.08;
  const chip = (x, z, w, d, h = 0.1, wt = 1) => s.box([x, by, z - d], [x + w, by + h, z], { w: wt, edge: 0.7 });
  // the ports stand along the near edge; the first is the way in
  const port = (x, step, w = 0.42) => {
    s.part(step);
    const z = D + 0.02, y0 = by, y1 = by + 0.32;
    const mouth = [[x + 0.06, y1 - 0.06, z], [x + 0.06, y0 + 0.05, z], [x + w - 0.06, y0 + 0.05, z], [x + w - 0.06, y1 - 0.06, z], [x + 0.06, y1 - 0.06, z]];
    for (let i = 0; i < 5; i++) s.draw([[x + 0.11 + i * 0.05, y1 - 0.07, z], [x + 0.11 + i * 0.05, y1 - 0.14, z]], { w: 0.7, sway: 0, land: 1, lift: 1 });
    s.draw(mouth, { w: 0.9 }); s.box([x, y0, z - 0.42], [x + w, y1, z], { w: 1.1 });
  };
  // cables: from the wall into the first port, and one to a computer
  const cable = (path, step, plug) => {
    s.part(step);
    const [x, y, z] = plug;
    s.draw([[x - 0.06, y + 0.12, z + 0.06], [x - 0.02, y + 0.17, z + 0.3]], { w: 0.8 });
    s.box([x - 0.13, y - 0.1, z], [x + 0.13, y + 0.1, z + 0.38], { w: 1.1 });
    s.hose(path, 8, { w: 0.85, drops: s.alone ? 0 : 4, at: t * 6, r: 2.4 });
  };
  const gap = at(0, 0.42), py = by + 0.15;
  cable(sweep([-1.45, py, D + 0.4 + gap], [-1.5, py - 0.05, D + 0.85 + gap], [-1.9, py - 0.2, D + 1.0 + gap], [-2.6, py - 0.2, D + 0.7 + gap], [-3.1, py - 0.2, D + 0.4 + gap]), 0, [-1.45, py, D + 0.02 + gap]);
  cable(sweep([0.62, py, D + 0.4 + gap], [0.66, py - 0.05, D + 0.8 + gap], [1.1, py - 0.2, D + 1.0 + gap], [1.9, py - 0.2, D + 0.85 + gap], [2.7, py - 0.2, D + 0.9 + gap]), 5, [0.62, py, D + 0.02 + gap]);
  port(-1.66, 0);
  for (let i = 0; i < 4; i++) port(-0.12 + i * 0.44, 5);

  if (inside) {
    // the radios under their metal shields, wired to the antennas
    s.part(3);
    for (const z of [0.34, -0.36]) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s.draw(arc([-1.44 + i * 0.17, by + 0.12, z - 0.32 + j * 0.2], X, Z, 0.03), { w: 0.6, sway: 0.1 });
      chip(-1.62, z, 0.7, 0.52, 0.12, 1.15);
    }
    // the processor with its cooling fins
    s.part(1);
    for (let i = 0; i < 6; i++) { const z = 0.42 - i * 0.12; s.box([-0.42, by + 0.08, z - 0.04], [0.34, by + 0.32, z], { w: 0.8, edge: 0.4 }); }
    chip(-0.5, 0.5, 0.92, 0.8, 0.08, 1.1);
    // the memory
    s.part(2);
    for (const z of [0.36, -0.06]) { for (let i = 0; i < 4; i++) for (const e of [0, 1]) s.draw([[0.86 + i * 0.12, by, z + 0.05 - e * 0.36], [0.86 + i * 0.12, by, z - e * 0.26]], { w: 0.7, sway: 0, land: 1, lift: 1 }); chip(0.8, z, 0.5, 0.26, 0.08, 1); }
    s.part(null);
    if (!s.alone) {
      for (const p of [[[-1.45, 0.62], [-1.45, 0.48], [-0.7, 0.48], [-0.7, 0.3], [-0.52, 0.3]], [[0.44, 0.24], [0.78, 0.24]], [[0.1, 0.6], [0.1, 0.5]], [[0.54, 0.6], [0.54, 0.4], [0.44, 0.4]], [[-0.92, 0.1], [-0.52, 0.1]], [[-0.92, -0.6], [-0.3, -0.6], [-0.3, -0.32]]]) s.draw(p.map(([x, z]) => [x, by, z]), { w: 0.6 });
      for (const [x, z] of [[1.6, 0.3], [1.6, -0.1], [1.3, -0.7]]) s.round({ near: [x, by + 0.18, z], far: [x, by, z], r: 0.1, u: X, v: Z, wall: 0.8, small: true });
      const board = flat(-W + 0.1, W - 0.1, -D + 0.08, D - 0.04, by, 0.06), rim = board.map(([x, y, z]) => [x, y - 0.05, z]);
      s.draw(board, { w: 1.2 }); s.cover(board, 1.5); s.draw(rim, { w: 0.8 }); s.cover(rim, 1.5);
      // thin wires up to the antennas
      for (const [i, x] of ax.entries()) { const from = [[-1.4, by, -0.8], [-1.1, by, -0.8], [-0.4, by, -0.8], [-0.2, by, -0.75]][i]; s.draw(sweep(from, [(from[0] + x) / 2, by + 0.15, -D - 0.05], [x, by + 0.7, az], [x, ly - 0.16, az]), { w: 0.75 }); }
    }
  }
  if (s.alone) return s.pen;
  // the base
  s.part(null);
  const uy = at(0.16, -0.62), foot = at(0.3, 0.18);
  const top = flat(-W, W, -D, D, uy), low = top.map(([x, , z]) => [x, uy - foot, z]);
  s.draw(top, { w: 1.2 }); s.cover(top, 1.5); s.draw(low, { w: 1.1 }); s.cover(low, 1.5);
  return s.pen;
}
