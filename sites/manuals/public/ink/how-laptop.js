// A laptop in layers: screen, keyboard deck, main board with its cooling, battery and base.
// Played, it comes together, the lid shuts and opens, and it comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, X, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[254, 302], [343, 341], [184, 264], [513, 306], [152, 432], [548, 92], [120, 200]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.8, 0.97), shut = 1 - apart;
  // the lid closes and opens once in the middle
  const lid = span(t, 0.24, 0.38) - span(t, 0.44, 0.58), on = 1 - span(t, 0.2, 0.26) + span(t, 0.56, 0.64);
  const see = eye({ yaw: -0.5, pitch: 0.5, far: 24, scale: 92 + 12 * shut, at: [322, 262 + 16 * shut] });
  const s = sheet({ see, seed: 29, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, run = t * 6;
  const W = 1.75, D = 1.15;
  const flat = (x0, x1, z0, z1, y, r = 0.1) => bend([[x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]], r, true);
  // a thin slab lying flat: its top, then its two near edges
  const slab = (y, h, w = 1.2, r = 0.14, hole = null) => {
    const top = flat(-W, W, -D, D, y, r), low = top.map(([x, , z]) => [x, y - h, z]);
    s.draw(top, { w }); s.cover(top, 1.5, hole);
    s.draw(low, { w: w * 0.9 }); for (const [x, z] of [[-W + 0.03, D - 0.03], [W - 0.03, D - 0.03], [W - 0.03, -D + 0.03]]) s.draw([[x, y, z], [x, y - h, z]], { w: w * 0.7, sway: 0.1, land: 1, lift: 1 });
    s.cover(low, 1.5);
  };

  // the screen, hinged at the back edge of the deck
  s.part(5);
  const dy = at(0.12, 0.95), g = 1.92 - 1.9 * lid, h0 = [dy + 0.05 + at(0, 0.18), -D + 0.02], p = (u, v, n = 0) => [u, h0[0] + Math.sin(g) * v + Math.cos(g) * n, h0[1] + Math.cos(g) * v - Math.sin(g) * n];
  const H = 2.15, face = bend([p(-W, H), p(-W, 0), p(W, 0), p(W, H)], 0.14, true), glass = bend([p(-W + 0.1, H - 0.1), p(-W + 0.1, 0.2), p(W - 0.1, 0.2), p(W - 0.1, H - 0.1)], 0.04, true);
  const back = face.map((_, i) => face[i].map((v, k) => v + [0, Math.cos(g) * -0.07, Math.sin(g) * -0.07][k]));
  if (lid < 0.92) {
    if (on > 0.2) {
      // on it: a page with a picture, a heading and some lines
      const f = Math.min(1, on);
      s.draw(bend([p(-1.35, 1.75), p(-1.35, 0.75), p(-0.1, 0.75), p(-0.1, 1.75)], 0.03, true), { w: 0.8 * f });
      s.draw(sweep(p(-1.32, 0.95), p(-1.0, 1.35), p(-0.75, 1.05), p(-0.45, 1.5), p(-0.13, 1.0)), { w: 0.8 * f });
      s.draw(arc(p(-1.05, 1.56), X, [0, Math.sin(g), Math.cos(g)], 0.09), { w: 0.7 * f });
      s.draw([p(0.15, 1.65), p(1.1, 1.65)], { w: 1.8 * f });
      for (let i = 0; i < 5; i++) s.draw([p(0.15, 1.4 - i * 0.16), p(1.35 - (i % 3) * 0.22, 1.4 - i * 0.16)], { w: 0.7 * f });
      for (let i = 0; i < 2; i++) s.draw([p(-1.35, 0.55 - i * 0.16), p(-0.3 - i * 0.3, 0.55 - i * 0.16)], { w: 0.7 * f });
    }
    s.dot(p(0, H - 0.05), 1.6);
    s.draw(glass, { w: 0.8 });
  }
  s.draw(face, { w: 1.3 }); s.cover(face, 1.5);
  s.draw(back, { w: 1 }); s.cover(back, 1.5);

  // the deck: keys and touchpad
  s.part(6);
  const key = (x, z, w) => s.draw(bend([[x, dy, z + 0.13], [x, dy, z], [x + w, dy, z], [x + w, dy, z + 0.13]], 0.02, true), { w: 0.6, sway: 0.1, land: 1, lift: 2 });
  if (lid < 0.85) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) key(-1.5 + i * 0.23 + j * 0.02, -0.85 + j * 0.2, 0.17);
    key(-1.5, -0.05, 0.4); key(-1.02, -0.05, 0.17); key(-0.79, -0.05, 1.32); key(0.6, -0.05, 0.17); key(0.83, -0.05, 0.62);
    s.draw(flat(-0.52, 0.52, 0.32, 0.98, dy, 0.06), { w: 0.9 });
  }
  slab(dy + 0.001, 0.06);

  // the board layer
  const by = at(0.05, -0.55), chip = (x, z, w, d, hgt = 0.07, wt = 1) => s.box([x, by, z - d], [x + w, by + hgt, z], { w: wt, edge: 0.7 });
  if (s.alone || apart > 0.08) {
    // fan and heat pipe
    s.part(3);
    const fx = 1.18, fz = -0.62;
    for (let i = 0; i < 13; i++) { const a = (i / 13 + run * 3) * TAU, q = (r, d) => [fx + Math.cos(a + d) * r, by + 0.12, fz + Math.sin(a + d) * r]; s.draw(sweep(q(0.13, 0), q(0.23, 0.12), q(0.33, 0.36)), { w: 0.75, sway: 0.1 }); }
    s.draw(arc([fx, by + 0.12, fz], X, Z, 0.12), { w: 0.9 }); s.draw(arc([fx, by + 0.12, fz], X, Z, 0.36), { w: 1 });
    s.box([fx - 0.44, by, fz - 0.42], [fx + 0.44, by + 0.12, fz + 0.42], { w: 1.15 });
    for (let i = 0; i < 9; i++) s.draw([[fx - 0.36 + i * 0.09, by + 0.12, -D + 0.02], [fx - 0.36 + i * 0.09, by + 0.12, -D - 0.06]], { w: 0.8, sway: 0.1, land: 1, lift: 1 });
    if (s.alone) for (let i = 0; i < 3; i++) s.draw(sweep([fx - 0.25 + i * 0.25, by + 0.2, -D - 0.1], [fx - 0.2 + i * 0.25, by + 0.28, -D - 0.25], [fx - 0.27 + i * 0.25, by + 0.4, -D - 0.35]), { w: 0.8, p: [0.3, 1, 0.3] });
    s.hose(sweep([-0.42, by + 0.14, -0.4], [0.0, by + 0.14, -0.4], [0.35, by + 0.14, -0.55], [0.5, by + 0.14, -0.85], [0.78, by + 0.14, -0.95]), 9, { w: 1 });
    // processor under the plate
    s.part(0);
    for (let i = 0; i < 4; i++) s.draw([[-0.72 + i * 0.12, by + 0.1, -0.2], [-0.72 + i * 0.12, by + 0.1, -0.5]], { w: 0.6, sway: 0.1 });
    chip(-0.8, -0.14, 0.56, 0.48, 0.1, 1.2);
    if (s.alone) { for (let i = 0; i < 6; i++) { s.draw([[-0.76 + i * 0.095, by, -0.1], [-0.76 + i * 0.095, by, -0.02]], { w: 0.8, sway: 0.1, land: 1, lift: 1 }); s.draw([[-0.2, by, -0.56 + i * 0.08], [-0.12, by, -0.56 + i * 0.08]], { w: 0.8, sway: 0.1, land: 1, lift: 1 }); } }
    // memory: a stick with four chips
    s.part(1);
    for (let i = 0; i < 4; i++) chip(-0.02 + i * 0.2, 0.08, 0.15, 0.2, 0.05, 0.8);
    for (let i = 0; i < 12; i++) s.draw([[0 + i * 0.065, by + 0.02, 0.2], [0 + i * 0.065, by + 0.02, 0.14]], { w: 0.6, sway: 0.1, land: 1, lift: 1 });
    s.draw(flat(-0.08, 0.82, -0.18, 0.2, by + 0.02, 0.02), { w: 1 }); s.cover(flat(-0.08, 0.82, -0.18, 0.2, by + 0.02, 0.02), 1);
    // storage: a longer, thinner stick
    s.part(2);
    chip(-1.5, -0.28, 0.24, 0.24, 0.05, 0.8); chip(-1.5, -0.62, 0.24, 0.24, 0.05, 0.8);
    s.draw([[-1.46, by + 0.03, 0.02], [-1.3, by + 0.03, 0.02]], { w: 0.6 });
    s.draw(flat(-1.56, -1.2, -0.96, 0.14, by + 0.02, 0.02), { w: 1.05 }); s.cover(flat(-1.56, -1.2, -0.96, 0.14, by + 0.02, 0.02), 1);
    s.part(null);
    if (!s.alone) {
      // tracks and the board itself
      s.draw([[-1.1, by, -0.7], [-0.9, by, -0.7], [-0.9, by, -0.35], [-0.82, by, -0.35]], { w: 0.5 }); s.draw([[-1.1, by, -0.8], [-0.6, by, -0.8], [-0.6, by, -0.64]], { w: 0.5 });
      s.draw([[0.5, by, -0.3], [0.5, by, -0.22]], { w: 0.5 });
      for (const [x, z] of [[-0.95, 0.08], [-0.3, -0.9], [0.55, -0.45]]) s.draw(arc([x, by, z], X, Z, 0.045), { w: 0.6 });
      const board = bend([[-W + 0.1, by, 0.26], [-W + 0.1, by, -D + 0.1], [W - 0.08, by, -D + 0.1], [W - 0.08, by, -0.08], [0.95, by, -0.08], [0.95, by, 0.26]], 0.05, true);
      s.draw(board, { w: 1.25 }); s.cover(board, 1.5);
      const rim = board.map(([x, y, z]) => [x, y - 0.05, z]); s.draw(rim, { w: 0.8 }); s.cover(rim, 1.5);
    }
  }

  // the battery: flat packs side by side in the base
  s.part(4);
  const uy = at(-0.02, -1.55);
  if (s.alone || apart > 0.08) for (let i = 0; i < 3; i++) {
    const x = -1.45 + i * 0.99;
    s.draw([[x + 0.12, uy + 0.12, 0.72], [x + 0.6, uy + 0.12, 0.72]], { w: 0.6 }); s.draw([[x + 0.12, uy + 0.12, 0.62], [x + 0.42, uy + 0.12, 0.62]], { w: 0.6 });
    if (i === 1) { s.draw([[x + 0.72, uy + 0.12, 0.4], [x + 0.72, uy + 0.12, 0.24]], { w: 1 }); s.draw([[x + 0.64, uy + 0.12, 0.32], [x + 0.8, uy + 0.12, 0.32]], { w: 1 }); }
    s.box([x, uy, 0.14], [x + 0.92, uy + 0.12, 0.94], { w: 1.15 });
  }
  if (s.alone) return s.pen;
  s.part(null);
  if (apart > 0.08) s.draw(flat(-W + 0.12, W - 0.12, -D + 0.12, D - 0.12, uy - 0.02, 0.1), { w: 0.7 });
  slab(uy + 0.02, 0.1);
  if (apart > 0.5) for (const [x, z] of [[-W + 0.06, D - 0.06], [W - 0.06, D - 0.06], [W - 0.06, -D + 0.06]]) s.draw([[x, dy - 0.12, z], [x, uy + 0.1, z]], { w: 0.4, sway: 0.2 });
  return s.pen;
}
