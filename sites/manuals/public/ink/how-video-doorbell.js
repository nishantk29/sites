// A video doorbell in layers: face, then lens, night lights, motion sensor, button and speaker on their board, battery, and
// the wall plate with two wires. Played, it goes together, a finger rings it, the light and sound come on, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[184, 110], [300, 64], [192, 236], [192, 313], [196, 392], [374, 384], [530, 206]];

const TAU = Math.PI * 2, W = 0.74, H = 1.86;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const press = span(t, 0.3, 0.38) - span(t, 0.42, 0.5), ring = span(t, 0.38, 0.42) - span(t, 0.7, 0.76);
  const see = eye({ yaw: -0.98 + 0.4 * shut, pitch: 0.16, far: 30, scale: 92 + 14 * shut, at: [330 - 10 * shut, 244] });
  const s = sheet({ see, seed: 83, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.3) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  const EYE = 1.12, PIR = 0.2, BTN = -0.62, TALK = -1.42;
  // a rounded block, its far side showing down the right
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = slab(z, w, h, r), b = slab(z - thick, w, h, r);
    const all = hull(s.flat([...f, ...b]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the finger that rings, and the chime
  const fz = at(0.62, 2.95);
  if (press > 0.02 && !s.alone) {
    s.part(null);
    const d = 0.6 * (1 - press), p = (x, y, z) => [x, BTN + y, fz + z + d];
    s.draw(sweep(p(0.12, -0.12, 0.1), p(0.0, -0.02, 0.1), p(-0.08, -0.16, 0.14)), { w: 0.7 });
    const f = sweep(p(0.42, -1.9, 1.3), p(0.36, -0.8, 0.62), p(0.2, -0.22, 0.12), p(0.02, 0.04, 0.02), p(-0.16, -0.1, 0.06), p(-0.12, -0.55, 0.4), p(-0.06, -1.2, 0.9), p(-0.02, -1.95, 1.4));
    s.draw(f, { w: 1.3 }); s.cover(f, 2);
  }
  if (ring > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 3; i++) { const k = part01(t * 8 + i / 3); s.draw(arc([0, TALK, fz + 0.3 + k * 1.2], X, Y, 0.2 + 0.4 * k, 0.32, 0.7), { w: 1.1 * ring * Math.sin(Math.PI * Math.min(1, k + 0.1)), p: [0.3, 1, 0.3], sway: 0.2 }); }
  }

  // the face: a hole for the lens, a dark window, the ring round the button, and slots for sound
  s.part(null);
  if (!s.alone) {
    const lens = arc([0, EYE, fz], X, Y, 0.38), gap = arc([0, BTN, fz], X, Y, 0.3);
    if (shut > 0.94) { s.draw(arc([0, EYE, fz], X, Y, 0.2), { w: 0.9 }); s.draw(arc([0, EYE, fz], X, Y, 0.27), { w: 0.5 }); s.dot([-0.05, EYE + 0.05, fz], 3); s.draw(arc([0, EYE, fz], X, Y, 0.13, 0.3, 0.5), { w: 0.7 }); s.draw(arc([0, BTN, fz], X, Y, 0.22), { w: 0.9 }); }
    s.draw(lens, { w: 1 }); s.draw(gap, { w: 1 + 0.9 * ring });
    if (ring > 0.05) for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU; s.draw([0.37, 0.47].map((r) => [Math.cos(g) * r, BTN + Math.sin(g) * r, fz]), { w: 1 * ring, sway: 0 }); }
    s.draw(bend([[-0.3, PIR + 0.16, fz], [-0.3, PIR - 0.16, fz], [0.3, PIR - 0.16, fz], [0.3, PIR + 0.16, fz]], 0.1, true), { w: 0.8 });
    for (let i = 0; i < 5; i++) s.draw([[-0.2 + i * 0.1, TALK + 0.1, fz], [-0.2 + i * 0.1, TALK - 0.1, fz]], { w: 1.1, sway: 0 });
    s.cover(lens, 0); s.cover(gap, 0);
    block(fz, at(0.6, 0.22), W, H, 0.34, 1.3);
  }

  const inner = s.alone || apart > 0.06;
  if (inner) {
    const bz = at(0.2, 1.0);
    // the lens: a stack of glass in a barrel
    s.part(0);
    const lz = bz + 0.5;
    s.round({ near: [0, EYE, lz], far: [0, EYE, bz + 0.16], r: 0.25, bore: 0.17, wall: 1.2, even: true, inside: (m) => { s.draw(arc([0, EYE, lz - 0.04], X, Y, 0.1), { w: 0.7, within: m }); s.dot([0, EYE, lz], 2.6); }, marks: () => s.draw(arc([0, EYE, lz - 0.12], X, Y, 0.25, -0.27, 0.3), { w: 0.6 }) });
    s.box([-0.28, EYE - 0.28, bz], [0.28, EYE + 0.28, bz + 0.16], { w: 1.1 });
    // lamps either side whose light only the camera sees
    s.part(1);
    for (const [x, y] of [[-0.48, EYE + 0.34], [0.48, EYE + 0.34], [-0.48, EYE - 0.36], [0.48, EYE - 0.36]]) {
      s.round({ near: [x, y, bz + 0.14], far: [x, y, bz], r: 0.09, bore: 0.045, wall: 0.95, small: true });
      if (s.alone) for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([0.15, 0.24].map((r) => [x + Math.cos(g) * r, y + Math.sin(g) * r, bz + 0.1]), { w: 0.8, sway: 0 }); }
    }
    // the motion sensor under its ribbed dome
    s.part(2);
    { const dome = (r, z) => arc([0, PIR, z], X, Y, r);
      for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU; s.draw([[Math.cos(g) * 0.07, PIR + Math.sin(g) * 0.07, bz + 0.24], [Math.cos(g) * 0.23, PIR + Math.sin(g) * 0.23, bz + 0.12]], { w: 0.55, sway: 0 }); }
      s.draw(dome(0.07, bz + 0.24), { w: 0.6 }); s.draw(dome(0.17, bz + 0.18), { w: 0.55 });
      s.round({ near: [0, PIR, bz + 0.12], far: [0, PIR, bz], r: 0.25, wall: 1.1, even: true }); }
    // the button, its spring switch and the ring of light round it
    s.part(3);
    s.round({ near: [0, BTN, bz + 0.34], far: [0, BTN, bz + 0.18], r: 0.2, wall: 1.15, even: true });
    s.round({ near: [0, BTN, bz + 0.18], far: [0, BTN, bz + 0.06], r: 0.1, wall: 0.9, small: true });
    for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU, x = Math.cos(g) * 0.31, y = BTN + Math.sin(g) * 0.31; s.box([x - 0.035, y - 0.035, bz], [x + 0.035, y + 0.035, bz + 0.04], { w: 0.7, edge: 0.4 }); }
    // a small speaker, and a microphone beside it
    s.part(4);
    s.round({ near: [-0.12, TALK, bz + 0.14], far: [-0.12, TALK, bz], r: 0.26, bore: 0.1, wall: 1.1, even: true, inside: () => s.draw(arc([-0.12, TALK, bz + 0.14], X, Y, 0.19), { w: 0.6 }) });
    s.box([0.28, TALK - 0.1, bz], [0.48, TALK + 0.1, bz + 0.08], { w: 0.95 }); s.dot([0.38, TALK, bz + 0.08], 2);
    s.part(null);
    if (!s.alone) { s.draw([[0.3, PIR, bz], [0.52, PIR, bz], [0.52, -0.3, bz]], { w: 0.5 }); s.draw([[-0.5, 0.5, bz], [-0.5, -0.9, bz]], { w: 0.5 }); block(bz, 0.07, W - 0.1, H - 0.1, 0.26, 1.1); }

    // the battery
    s.part(5);
    const qz = at(0.1, -0.35);
    s.draw([[-0.2, 0.5, qz], [0.2, 0.5, qz]], { w: 1.2 }); s.draw([[0, 0.7, qz], [0, 0.3, qz]], { w: 1.2 }); s.draw([[-0.2, -0.5, qz], [0.2, -0.5, qz]], { w: 1.2 });
    s.box([-0.48, -1.2, qz - 0.32], [0.48, 1.2, qz], { w: 1.25 });
    for (const x of [-0.24, 0.1]) s.box([x, 1.2, qz - 0.2], [x + 0.16, 1.28, qz - 0.1], { w: 0.8, edge: 0.4 });

    // the wall plate: two screws, and two wires from the old bell
    s.part(6);
    const wz = at(0.05, -1.65);
    for (const [x, y] of [[-0.26, -0.16], [0.26, -0.16]]) { s.draw([[x - 0.07, y - 0.05, wz + 0.1], [x + 0.07, y + 0.05, wz + 0.1]], { w: 0.9, sway: 0 }); s.round({ near: [x, y, wz + 0.1], far: [x, y, wz], r: 0.13, wall: 1, small: true }); }
    for (const k of [-1, 1]) s.hose(sweep([k * 0.05, 0.52, wz - 0.1], [k * 0.12, 0.42, wz + 0.2], [k * 0.3, 0.2, wz + 0.22], [k * 0.27, -0.06, wz + 0.05]), 5, { w: 0.8 });
    s.draw(arc([0, 0.56, wz], X, Y, 0.2), { w: 1 });
    for (const y of [1.35, -1.35]) s.draw(arc([0, y, wz], X, Y, 0.09), { w: 0.9 });
    block(wz, 0.08, W - 0.06, H - 0.06, 0.28, 1.2);
  }
  if (s.alone) return s.pen;
  // the edge of the door frame behind
  s.part(null);
  const vz = at(-0.02, -2.4);
  s.draw([[-1.15, 2.3, vz], [-1.15, -2.3, vz]], { w: 0.9, sway: 1 }); s.draw([[1.15, 2.3, vz], [1.15, -2.3, vz]], { w: 0.9, sway: 1 });
  return s.pen;
}
