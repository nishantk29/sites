// A smartphone in layers: touch glass, picture, metal frame with board, battery and antennas, cameras, charging coil, back.
// Played, it goes together, a finger taps it, a photo comes up, and it comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[62, 462], [172, 446], [290, 60], [276, 334], [334, 448], [388, 62], [462, 348]];

const TAU = Math.PI * 2, W = 1.0, H = 1.95;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.24) + span(t, 0.78, 0.98), shut = 1 - apart;
  const tap = span(t, 0.3, 0.38) - span(t, 0.42, 0.5), photo = span(t, 0.39, 0.46) - span(t, 0.7, 0.77);
  // the screen is lit only while the phone is together
  const on = span(t, 0.22, 0.27) - span(t, 0.75, 0.79);
  const see = eye({ yaw: -0.98 + 0.5 * shut, pitch: 0.17, far: 30, scale: 86 + 14 * shut, at: [318, 246] });
  const s = sheet({ see, seed: 53, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.2) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  // a rounded sheet with a little thickness
  const layer = (z, thick, w = 1.1) => {
    const f = slab(z), b = slab(z - thick);
    s.draw(f, { w }); s.cover(f, 1.5);
    if (thick) { s.draw(b, { w: w * 0.9 }); for (const [x, y] of [[-W + 0.05, H - 0.04], [W - 0.05, H - 0.04], [W - 0.05, -H + 0.04]]) s.draw([[x, y, z], [x, y, z - thick]], { w: 0.6, sway: 0.1, land: 1, lift: 1 }); s.cover(b, 1.5); s.cover([[-W, H - 0.1, z], [W, H - 0.1, z], [W, -H + 0.1, z], [W, -H + 0.1, z - thick], [W, H - 0.1, z - thick]], 0); }
  };

  // the finger that taps
  const gz = at(0.16, 3.3);
  if (tap > 0.02 && !s.alone) {
    s.part(null);
    const d = 0.55 * (1 - tap), p = (x, y, z) => [x, y, gz + z + d];
    const f = sweep(p(0.42, -2.3, 1.3), p(0.36, -1.2, 0.62), p(0.2, -0.62, 0.12), p(0.02, -0.36, 0.02), p(-0.16, -0.5, 0.06), p(-0.12, -0.95, 0.4), p(-0.06, -1.6, 0.9), p(-0.02, -2.35, 1.4));
    s.draw(sweep(p(0.12, -0.52, 0.1), p(0.0, -0.44, 0.1), p(-0.08, -0.58, 0.14)), { w: 0.7 });
    s.draw(f, { w: 1.3 }); s.cover(f, 2);
  }

  // the glass, with a fine grid of see-through wires that feels a finger
  s.part(0);
  const show = (z, k) => {
    // the picture: a hill, the sun and rows of round buttons under it
    const face = s.flat(slab(z, W - 0.08, H - 0.08)), o = { within: face };
    if (k > 0.05) {
      const near = sweep([-W, -0.7, z], [-0.5, -0.1, z], [0, -0.55, z], [0.5, 0.15, z], [W, -0.4, z]);
      s.draw(near, { w: 1 * k, ...o }); s.draw(sweep([-W, -1.2, z], [-0.2, -0.95, z], [W, -1.25, z]), { w: 0.8 * k, ...o });
      s.draw(arc([0.3, 0.85, z], X, Y, 0.3), { w: 1 * k, ...o });
      s.draw(sweep([-0.8, 1.0, z], [-0.6, 1.14, z], [-0.4, 1.02, z], [-0.2, 1.1, z]), { w: 0.7 * k, ...o });
    }
    if (k < 0.95) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) s.draw(bend([[-0.62 + i * 0.44, 1.2 - j * 0.52, z], [-0.62 + i * 0.44, 0.88 - j * 0.52, z], [-0.28 + i * 0.44, 0.88 - j * 0.52, z], [-0.28 + i * 0.44, 1.2 - j * 0.52, z]], 0.08, true), { w: 0.8 * (1 - k), sway: 0.2 });
    if (k < 0.95) { s.draw([[-0.72, -1.3, z], [0.72, -1.3, z]], { w: 0.6 * (1 - k) }); for (let i = 0; i < 3; i++) s.draw(arc([-0.45 + i * 0.45, -1.55, z], X, Y, 0.14), { w: 0.8 * (1 - k) }); }
  };
  if (s.alone || apart > 0.12) {
    const face = s.flat(slab(gz, W - 0.08, H - 0.08));
    // a finger's touch changes the field where the wires cross
    for (const r of [0.16, 0.3]) s.draw(arc([0.1, 0.35, gz], X, Y, r), { w: 1.1 });
    s.dot([0.1, 0.35, gz], 3.4);
    s.cover(arc([0.1, 0.35, gz], X, Y, 0.34), 1);
    for (let i = 1; i < 8; i++) s.draw([[-W + i * 0.25, -H, gz], [-W + i * 0.25, H, gz]], { w: 0.45, within: face, sway: 0.2 });
    for (let j = 1; j < 16; j++) s.draw([[-W, -H + j * 0.244, gz], [W, -H + j * 0.244, gz]], { w: 0.45, within: face, sway: 0.2 });
  } else if (on > 0.1) show(gz, photo);
  layer(gz, 0.05, 1.2);

  // the picture sheet
  s.part(1);
  const pz = at(0.1, 2.0);
  if (s.alone || apart > 0.08) { s.draw(arc([0, H - 0.2, pz], X, Y, 0.05), { w: 0.7 }); show(pz, 0); layer(pz, 0.04); }

  // the frame: board up top and down one side, the battery beside it
  const fz = at(0.04, 0.55), h = 0.1;
  const chip = (x, y, w, d, hgt = h, wt = 1) => s.box([x, y, fz], [x + w, y + d, fz + hgt], { w: wt, edge: 0.6 });
  if (s.alone || apart > 0.08) {
    s.part(2);
    chip(-0.32, 0.92, 0.5, 0.5, 0.1, 1.2);
    for (let i = 0; i < 5; i++) { s.draw([[-0.26 + i * 0.1, 0.86, fz], [-0.26 + i * 0.1, 0.92, fz]], { w: 0.7, sway: 0, land: 1, lift: 1 }); s.draw([[-0.38, 0.98 + i * 0.1, fz], [-0.32, 0.98 + i * 0.1, fz]], { w: 0.7, sway: 0, land: 1, lift: 1 }); }
    chip(0.34, 1.12, 0.34, 0.3, 0.07, 0.8); chip(-0.74, 1.2, 0.26, 0.24, 0.07, 0.8); chip(-0.74, 0.84, 0.2, 0.22, 0.07, 0.8);
    s.draw([[0.24, 1.2, fz], [0.3, 1.2, fz], [0.3, 1.0, fz], [0.62, 1.0, fz], [0.62, 0.8, fz]], { w: 0.5 });
    const board = bend([[-0.84, 1.58, fz], [-0.84, 0.72, fz], [0.8, 0.72, fz], [0.8, 1.58, fz]], 0.05, true);
    s.draw(board, { w: 0.9 }); s.cover(board, 1);
    s.part(3);
    s.draw([[-0.36, -0.2, fz + h], [0.0, -0.2, fz + h]], { w: 1.2 }); s.draw([[-0.18, -0.02, fz + h], [-0.18, -0.38, fz + h]], { w: 1.2 }); s.draw([[0.2, -0.2, fz + h], [0.44, -0.2, fz + h]], { w: 1.2 });
    s.draw([[-0.5, -0.9, fz + h], [0.4, -0.9, fz + h]], { w: 0.5 }); s.draw([[-0.5, -1.0, fz + h], [0.1, -1.0, fz + h]], { w: 0.5 });
    chip(-0.74, -1.24, 1.44, 1.84, h, 1.25);
    // the frame itself, cut in four places so its lengths can be antennas
    s.part(4);
    const f = slab(fz), hole = slab(fz, W - 0.08, H - 0.08, 0.14), back = slab(fz - 0.2);
    for (let i = 0; i < 7; i++) s.draw([[-0.3 + i * 0.1, -1.5, fz], [-0.3 + i * 0.1, -1.62, fz]], { w: 0.9, sway: 0 });
    s.draw(hole, { w: 0.8 });
    s.draw(f, { w: 1.2 });
    for (const [x, y] of [[W, 1.35], [W, -1.35]]) for (const d of [0, 0.06]) s.draw([[x, y + d, fz], [x, y + d, fz - 0.2]], { w: 0.9, sway: 0 });
    for (const [x, y] of [[-W, 1.35], [-W, -1.35], [W, 1.35], [W, -1.35]]) for (const d of [0, 0.06]) s.draw([[x, y + d, fz], [x * 0.92, y + d, fz]], { w: 0.8, sway: 0 });
    s.cover(f, 1.5, s.alone ? hole : null);
    s.draw(back, { w: 1 }); s.cover(back, 1.5, s.alone ? hole : null);
    if (s.alone) for (const [x, y, a] of [[1.02, 1.95, 0.02], [-1.02, 1.95, 0.27]]) for (const r of [0.22, 0.38, 0.54]) s.draw(arc([x, y, fz], X, Y, r, a, a + 0.2), { w: 0.9, p: [0.3, 1, 0.3] });

    // the cameras: three small lenses on one block
    s.part(5);
    const cz = at(0, -0.8);
    for (const [x, y, r] of [[-0.5, 1.45, 0.23], [-0.5, 0.86, 0.23], [0.06, 1.15, 0.2]]) s.round({ near: [x, y, cz], far: [x, y, cz - 0.26], r, bore: r * 0.62, wall: 1.1, even: true, inside: (m) => { s.draw(arc([x, y, cz], X, Y, r * 0.35), { w: 0.7, within: m }); s.dot([x, y, cz], 1.8); } });
    s.box([-0.84, 0.52, cz - 0.4], [0.36, 1.8, cz - 0.26], { w: 1.2 });

    // the coil for charging without a plug
    s.part(6);
    const lz = at(-0.05, -1.95);
    for (let i = 0; i < 6; i++) s.draw(arc([0, -0.35, lz], X, Y, 0.72 - i * 0.055, 0.1 + i * 0.01, 1.1 + i * 0.01), { w: 0.75, sway: 0.2, open: 0 });
    s.draw([[0.42, 0.24, lz], [0.42, 0.95, lz]], { w: 0.8 }); s.draw([[0.5, 0.18, lz], [0.5, 0.95, lz]], { w: 0.8 });
    s.box([0.3, 0.95, lz - 0.02], [0.62, 1.1, lz], { w: 0.8 });
  }
  // the back cover, with a window for the cameras
  s.part(null);
  const kz = at(-0.18, -2.2);
  if (!s.alone) {
    if (apart > 0.12) s.draw(bend([[-0.86, 1.8, kz], [-0.86, 0.5, kz], [0.34, 0.5, kz], [0.34, 1.8, kz]], 0.16, true), { w: 0.8 });
    layer(kz, 0.06, 1.15);
  }
  return s.pen;
}
