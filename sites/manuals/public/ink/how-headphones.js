// Wireless headphones with one ear cup pulled apart along its axis: cushion, diaphragm, coil, magnet, board, battery, shell.
// Played, the cup goes together, sound comes out of both sides, and it comes apart again.
import { eye, arc, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[236, 434], [304, 412], [352, 378], [402, 392], [600, 300], [440, 214], [488, 392]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.78, 0.97), shut = 1 - apart;
  const on = span(t, 0.26, 0.32) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -1.0, pitch: 0.16, far: 26, scale: 86 + 16 * shut, at: [326 + 4 * shut, 312 + 4 * shut] });
  const s = sheet({ see, seed: 47, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const gap = at(1.55, 2.75), R = 0.95;
  const ring = (r, z, a = 0, b = 1) => arc([0, 0, z], X, Y, r, a, b);
  // the diaphragm and its coil shake together, many times for each note
  const shake = (s.alone ? 0 : 0.05) * Math.sin(TAU * t * 24) * apart;

  // the headband: a padded strip over the top, its near side facing us
  s.part(null);
  const top = 1.9, band = (r, x) => Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI; return [x, 0.8 + Math.sin(a) * (top + r), Math.cos(a) * (gap + 0.12 + r)]; });
  const half = 0.24;
  const headband = () => {
    const out = band(0.1, half), pad = band(-0.12, half), side = [...out, ...[...pad].reverse(), out[0]];
    for (let i = 14; i <= 46; i += 4) s.draw([pad[i], pad[i].map((v, k) => v + (out[i][k] - v) * 0.5)], { w: 0.5, sway: 0.1, land: 1, lift: 2 });
    s.draw(out, { w: 1.3 }); s.draw(pad, { w: 1 }); s.cover(side, 1.5);
    const far = band(0.1, -half), under = band(-0.12, -half);
    s.draw(far, { w: 1.1 }); s.cover([...out, ...[...far].reverse(), out[0]], 1.5);
    s.draw(under, { w: 0.9 }); s.cover([...pad, ...[...under].reverse(), pad[0]], 1.5);
  };

  // the near cup, whole: we see its outside
  if (!s.alone) {
    s.draw(ring(0.3, gap + 0.36, 0.3, 0.52), { w: 0.6, p: [0.3, 1, 0.3] });
    s.round({ near: [0, 0, gap + 0.34], far: [0, 0, gap + 0.22], r: 0.62, r2: R - 0.08, wall: 1, rim: 0.8 });
    // the arm that holds the cup
    s.draw(sweep([0.16, 0.92, gap + 0.24], [0.2, 0.7, gap + 0.34], [0.18, 0.45, gap + 0.36]), { w: 0.9 }); s.draw(sweep([-0.16, 0.92, gap + 0.24], [-0.2, 0.7, gap + 0.34], [-0.18, 0.45, gap + 0.36]), { w: 0.9 });
    s.round({ near: [0, 0, gap + 0.22], far: [0, 0, gap - 0.08], r: R - 0.08, wall: 1.3 });
    s.round({ near: [0, 0, gap - 0.08], far: [0, 0, gap - 0.42], r: R, wall: 1.2, marks: () => { for (let i = 0; i < 9; i++) { const g = (-0.2 + i * 0.055) * TAU; s.draw([[Math.cos(g) * R, Math.sin(g) * R, gap - 0.14], [Math.cos(g) * R, Math.sin(g) * R, gap - 0.24]], { w: 0.5, sway: 0.1 }); } } });
    headband();
  }

  // sound, between the cups
  if (on > 0.05 && !s.alone) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const k = part01(t * 8 + i / 3), z = side * (gap - 0.5 - k * 0.95);
    s.draw(ring(0.28 + 0.4 * k, z, side > 0 ? -0.2 : 0.28, side > 0 ? 0.24 : 0.72), { w: 1.1 * on * Math.sin(Math.PI * Math.min(1, k + 0.12)), p: [0.3, 1, 0.3], sway: 0.2 });
  }

  // the cushion: a soft ring
  s.part(0);
  const cz = at(-gap + 0.42, 1.45);
  s.round({
    near: [0, 0, cz], far: [0, 0, cz - 0.34], r: R, bore: 0.56, wall: 1.3, rim: 0.7, solid: apart < 0.1 && !s.alone,
    inside: (m) => { s.draw(ring(0.56, cz - 0.3), { w: 0.7, within: m }); if (shut > 0.9) for (let i = -4; i < 5; i++) s.draw([[-0.6, i * 0.12, cz - 0.2], [0.6, i * 0.12, cz - 0.2]], { w: 0.4, within: m }); },
    marks: () => { for (let i = 0; i < 11; i++) { const g = (-0.24 + i * 0.055) * TAU, h = 0.07 + 0.05 * part01(i * 0.61); s.draw([[Math.cos(g) * R, Math.sin(g) * R, cz - 0.03], [Math.cos(g) * R, Math.sin(g) * R, cz - h - 0.05]], { w: 0.55, sway: 0.2 }); } },
  });
  s.draw(ring(0.76, cz + 0.02, 0.28, 0.6), { w: 0.6, p: [0.3, 1, 0.3] });

  if (s.alone || apart > 0.06) {
    // the diaphragm: a thin dished skin with ribs round its edge
    s.part(1);
    const dz = at(-gap + 0.2, 0.52) + shake;
    s.draw(ring(0.3, dz + 0.1, 0.3, 0.62), { w: 0.6, p: [0.3, 1, 0.3] });
    s.round({ near: [0, 0, dz + 0.06], far: [0, 0, dz], r: 0.36, wall: 0.9, rim: 0.8 });
    for (let i = 0; i < 30; i++) { const g = (i / 30) * TAU; s.draw([[Math.cos(g) * 0.42, Math.sin(g) * 0.42, dz], [Math.cos(g + 0.16) * 0.7, Math.sin(g + 0.16) * 0.7, dz]], { w: 0.55, sway: 0.1, land: 1, lift: 3 }); }
    s.round({ near: [0, 0, dz], far: [0, 0, dz - 0.05], r: 0.78, wall: 1.15, rim: 1 });

    // the coil: fine wire on a short tube
    s.part(2);
    const oz = at(-gap + 0.16, -0.12) + shake;
    s.round({ near: [0, 0, oz], far: [0, 0, oz - 0.3], r: 0.36, bore: 0.3, wall: 1.1, solid: false, inside: (m) => s.draw(ring(0.3, oz - 0.3), { w: 0.7, within: m }), marks: () => { for (let i = 1; i < 7; i++) s.draw(ring(0.36, oz - i * 0.043, -0.27, 0.3), { w: 0.65, sway: 0.1 }); } });
    s.draw(sweep([0.34, -0.12, oz - 0.28], [0.5, -0.34, oz - 0.3], [0.42, -0.6, oz - 0.36], [0.52, -0.72, oz - 0.44]), { w: 0.8 });

    // the magnet in its steel cup, with a round slot for the coil
    s.part(3);
    const mz = at(-gap + 0.1, -0.82);
    s.draw(ring(0.24, mz + 0.01, 0.3, 0.5), { w: 0.5, p: [0.3, 1, 0.3] });
    s.round({ near: [0, 0, mz], far: [0, 0, mz - 0.06], r: 0.31, wall: 0.9 });
    s.round({ near: [0, 0, mz], far: [0, 0, mz - 0.34], r: 0.56, bore: 0.39, wall: 1.3, inside: (m) => { for (let i = 0; i < 9; i++) s.draw(ring(0.39 - i * 0.007, mz - 0.02 * i, 0.02, 0.98), { w: 0.35, within: m }); } });

    // the board with the radio and sound chips, and the battery beside it
    s.part(5);
    const bz = at(-gap + 0.05, -1.5);
    for (const [x, y, w, h] of [[-0.34, 0.1, 0.42, 0.36], [0.2, 0.22, 0.26, 0.26], [-0.2, -0.36, 0.3, 0.2]]) {
      for (let i = 0; i < 4; i++) s.draw([[x + w * (0.15 + i * 0.23), y - 0.06, bz + 0.01], [x + w * (0.15 + i * 0.23), y, bz + 0.01]], { w: 0.6, sway: 0, land: 1, lift: 1 });
      s.box([x, y, bz], [x + w, y + h, bz + 0.07], { w: 1 });
    }
    s.draw([[0.1, -0.2, bz], [0.36, -0.2, bz], [0.36, 0.14, bz]], { w: 0.5 }); s.draw([[-0.4, 0.0, bz], [-0.4, -0.3, bz], [-0.24, -0.3, bz]], { w: 0.5 });
    s.draw(sweep([0.3, -0.4, bz + 0.01], [0.36, -0.46, bz + 0.01], [0.26, -0.52, bz + 0.01], [0.36, -0.58, bz + 0.01]), { w: 0.6 });
    s.round({ near: [0, 0, bz], far: [0, 0, bz - 0.06], r: 0.76, wall: 1.15, rim: 1 });
    s.part(6);
    const pz = at(-gap + 0.02, -2.12);
    s.draw([[-0.2, -0.3, pz], [0.02, -0.3, pz]], { w: 1 }); s.draw([[-0.09, -0.19, pz], [-0.09, -0.41, pz]], { w: 1 }); s.draw([[0.16, -0.3, pz], [0.32, -0.3, pz]], { w: 1 });
    s.box([-0.36, -0.62, pz - 0.18], [0.44, 0.08, pz], { w: 1.2 });
    s.draw(sweep([0.3, 0.08, pz - 0.1], [0.34, 0.3, pz - 0.02], [0.2, 0.42, pz + 0.12]), { w: 0.8 });
  }

  // the shell with its microphone holes
  s.part(4);
  const sz = at(-gap + 0.08, -gap - 0.02);
  if (s.alone || apart > 0.06) for (const a of [0.12, 0.4]) {
    const c = [Math.cos(a * TAU) * 0.62, Math.sin(a * TAU) * 0.62, sz - 0.12];
    s.round({ near: c, far: [c[0], c[1], c[2] - 0.1], r: 0.13, bore: 0.05, wall: 0.9, even: true });
  }
  s.round({
    near: [0, 0, sz], far: [0, 0, sz - 0.34], r: R - 0.06, r2: R - 0.2, bore: R - 0.14, wall: 1.3,
    inside: (m) => { s.draw(ring(R - 0.26, sz - 0.26), { w: 0.7, within: m }); for (let i = 0; i < 4; i++) s.draw([[-0.12 + i * 0.09, -0.3, sz - 0.28], [-0.12 + i * 0.09, -0.44, sz - 0.28]], { w: 0.6, within: m }); },
  });
  return s.pen;
}
