// A coin-sized tracker pulled apart along its middle: steel cover, battery, circuit board, speaker, antennas and plastic shell.
// Played, it closes up, calls out by radio, and comes apart again.
import { eye, arc, span } from './pen.js';
import { sheet, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[92, 150], [196, 358], [266, 134], [346, 332], [408, 116], [474, 356]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const call = span(t, 0.28, 0.32) - span(t, 0.72, 0.77);
  const see = eye({ yaw: -0.95 + 0.25 * shut, pitch: 0.16, far: 32, scale: 92 + 24 * shut, at: [320 - 6 * shut, 244] });
  const s = sheet({ see, seed: 293, take, only, weight: 2.9, loose: 0.65 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  const disc = (z, thick, r, o = {}) => s.round({ near: [0, 0, z], far: [0, 0, z - thick], r, wall: 1.3, rim: 1, even: true, ...o });
  const p = (r, a, z) => [Math.cos(a * TAU) * r, Math.sin(a * TAU) * r, z];

  // calling out
  if (call > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 3; i++) { const k = part01(t * 4 + i / 3), r = 1.2 + k * 0.75; for (const a of [0.06, 0.4]) s.draw(ring(r, 0.1, a - 0.045, a + 0.085), { w: 1.7 * call * (1 - k * 0.75), p: [0.3, 1, 0.3] }); } }

  // the steel cover, three tabs on its edge; press and turn to take it off
  s.part(0);
  { const z = at(0.24, 2.62);
    s.draw(ring(0.62, z, 0.3, 0.42), { w: 0.7, p: [0.2, 1, 0.2] }); s.draw(ring(0.5, z, 0.32, 0.39), { w: 0.6, p: [0.2, 1, 0.2] });
    if (s.alone || apart > 0.4) for (const a of [0.12, 0.45, 0.8]) s.draw([p(0.86, a - 0.03, z - 0.1), p(0.95, a - 0.03, z - 0.1), p(0.95, a + 0.03, z - 0.1), p(0.86, a + 0.03, z - 0.1)], { w: 0.9, sway: 0 });
    disc(z, 0.1, 0.86); }

  if (s.alone || apart > 0.06) {
    // the coin battery, plus side out
    s.part(1);
    { const z = at(0.12, 1.66); s.draw([[-0.12, 0.1, z], [0.12, 0.1, z]], { w: 1.3 }); s.draw([[0, 0.22, z], [0, -0.02, z]], { w: 1.3 }); s.draw([[-0.22, -0.2, z], [0.22, -0.2, z]], { w: 0.8 }); s.draw([[-0.16, -0.3, z], [0.16, -0.3, z]], { w: 0.8 }); s.draw(ring(0.62, z), { w: 0.7 }); disc(z, 0.16, 0.72); }

    // the board: a ring with chips on it and a hole in the middle for the speaker
    s.part(2);
    { const z = at(0.02, 0.72), chip = (x, y, w, h) => s.box([x, y, z], [x + w, y + h, z + 0.05], { w: 0.95, edge: 0.4 });
      chip(-0.2, 0.5, 0.36, 0.26); chip(0.42, 0.14, 0.26, 0.24); chip(-0.72, 0.02, 0.24, 0.32); chip(-0.4, -0.72, 0.28, 0.2); chip(0.2, -0.66, 0.24, 0.18);
      s.draw(ring(0.58, z, 0.12, 0.2), { w: 0.6 }); s.draw(ring(0.62, z, 0.55, 0.62), { w: 0.6 }); s.draw(ring(0.6, z, 0.82, 0.96), { w: 0.6 });
      for (const a of [0.05, 0.38, 0.71]) s.draw(arc(p(0.76, a, z), X, Y, 0.05), { w: 0.8, sway: 0 });
      disc(z, 0.06, 0.86, { bore: 0.36, solid: false }); }

    // the speaker: a coil round a magnet, which shakes the shell itself
    s.part(3);
    { const z = at(-0.04, -0.12); disc(z + 0.12, 0.1, 0.17, { wall: 1.1 }); for (const r of [0.24, 0.29, 0.34]) s.draw(ring(r, z), { w: 0.8 }); disc(z, 0.2, 0.4, { marks: () => { for (const d of [0.05, 0.1, 0.15]) s.draw(ring(0.4, z - d), { w: 0.6 }); } }); }

    // the antennas: thin metal tracks round a plastic tray
    s.part(4);
    { const z = at(-0.1, -1.0);
      for (const [r, a, b] of [[0.78, 0.03, 0.3], [0.7, 0.03, 0.3], [0.78, 0.4, 0.62], [0.7, 0.4, 0.62], [0.78, 0.7, 0.93], [0.7, 0.7, 0.93]]) s.draw(ring(r, z, a, b), { w: 1.3, sway: 0.1 });
      for (const a of [0.03, 0.3, 0.4, 0.62, 0.7, 0.93]) s.draw([p(0.7, a, z), p(0.78, a, z)], { w: 1.3, sway: 0 });
      for (let i = 0; i < 3; i++) s.draw(ring(0.44 + i * 0.05, z), { w: 0.6 });
      disc(z, 0.08, 0.87, { bore: 0.36, solid: false }); }
  }

  // the shell: white plastic, domed at the back
  s.part(5);
  { const z = at(0.16, -1.86), deep = 0.34;
    s.round({ near: [0, 0, z], far: [0, 0, z - deep], r: 1, r2: 0.8, wall: 1.4, rim: 1, even: true, ...(s.alone || apart > 0.06 ? { bore: 0.9, inside: (m) => { s.draw(ring(0.6, z - 0.2), { w: 0.7, within: m }); s.draw(ring(0.14, z - 0.2), { w: 0.8, within: m }); s.draw(ring(0.84, z - 0.12, 0.8, 1.2), { w: 0.6, within: m }); } } : {}) }); }
  s.part(null);
  return s.pen;
}
