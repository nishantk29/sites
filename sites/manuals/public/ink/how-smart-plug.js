// A smart plug opened between a lamp's plug and the wall outlet: front, relay, Wi-Fi board, power supply, meter, button, prongs.
// Played, it closes up and goes into the wall, a signal reaches it, the relay clicks over and its light comes on.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[260, 128], [196, 124], [222, 378], [284, 386], [312, 106], [456, 128]];

const TAU = Math.PI * 2, W = 1.0, H = 1.12;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.24) + span(t, 0.8, 0.98), shut = 1 - apart;
  const call = span(t, 0.28, 0.32) - span(t, 0.44, 0.48), lit = span(t, 0.46, 0.5) - span(t, 0.74, 0.79);
  const see = eye({ yaw: -0.96 + 0.3 * shut, pitch: 0.2, far: 30, scale: 90 + 28 * shut, at: [318 + 10 * shut, 244] });
  const s = sheet({ see, seed: 97, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.26) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = slab(z, w, h, r), b = slab(z - thick, w, h, r);
    const all = hull(s.flat([...f, ...b]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  // two slots and a round hole, the left slot longer
  const socket = (y, z, k = 1) => {
    s.draw(bend([[-0.32 * k, y + 0.28 * k, z], [-0.32 * k, y - 0.1 * k, z], [-0.24 * k, y - 0.1 * k, z], [-0.24 * k, y + 0.28 * k, z]], 0.02, true), { w: 1, sway: 0 });
    s.draw(bend([[0.24 * k, y + 0.24 * k, z], [0.24 * k, y - 0.06 * k, z], [0.32 * k, y - 0.06 * k, z], [0.32 * k, y + 0.24 * k, z]], 0.02, true), { w: 1, sway: 0 });
    s.draw(arc([0, y - 0.32 * k, z], X, Y, 0.1 * k), { w: 1, sway: 0 });
  };

  // the signal coming in
  if (call > 0.05 && !s.alone) {
    s.part(null);
    for (let i = 0; i < 3; i++) { const k = part01(-t * 7 + i / 3); s.draw(arc([0.4, 1.0, 1.4], X, Y, 0.35 + 0.95 * k, 0.12, 0.36), { w: 1.4 * call * (1 - k * 0.5), p: [0.3, 1, 0.3] }); }
  }

  // the front, with the outlet the lamp plugs into
  s.part(null);
  const fz = at(1.0, 2.75);
  if (!s.alone) {
    socket(0.12, fz, 1.15);
    s.draw(arc([0, 0.08, fz], X, Y, 0.62), { w: 0.7, open: 0 });
    s.dot([0.76, 0.88, fz], 2.6 + 3 * lit);
    if (lit > 0.05) for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; s.draw([0.09, 0.18].map((r) => [0.76 + Math.cos(g) * r, 0.88 + Math.sin(g) * r, fz]), { w: 1.1 * lit, sway: 0 }); }
    block(fz, at(0.95, 0.3), W, H, 0.3, 1.35);
  }

  if (s.alone || apart > 0.06) {
    const bz = at(0.3, 0.95), box = (x, y, w, h, d, wt = 1.1) => s.box([x, y, bz], [x + w, y + h, bz + d], { w: wt, edge: 0.7 });
    // the relay: a coil that pulls a switch shut. By itself it is shown with its case off
    s.part(0);
    if (s.alone) {
      s.draw([[0.62, 0.92, bz + 0.3], [0.62, 0.72, bz + 0.3]], { w: 1.2 }); s.dot([0.62, 0.68, bz + 0.3], 5); s.dot([0.62, 0.52, bz + 0.3], 5);
      s.draw([[0.62, 0.48, bz + 0.3], [0.62, 0.2, bz + 0.3]], { w: 1.2 });
      s.draw([[-0.1, 0.72, bz + 0.3], [0.16, 0.74, bz + 0.3], [0.62, 0.7, bz + 0.3]], { w: 1.5 });
      for (let i = 0; i < 8; i++) s.draw(sweep([0.0, 0.2 + i * 0.05, bz + 0.3], [0.17, 0.18 + i * 0.05, bz + 0.36], [0.34, 0.2 + i * 0.05, bz + 0.3]), { w: 1 });
      s.box([0.06, 0.14, bz], [0.28, 0.66, bz + 0.26], { w: 1, edge: 0.5 });
      s.draw([[-0.1, 0.72, bz + 0.3], [-0.1, 0.1, bz + 0.3], [0.4, 0.1, bz + 0.3]], { w: 1.3 });
    } else { s.draw([[0.14, 0.42, bz + 0.56], [0.6, 0.42, bz + 0.56]], { w: 0.6 }); s.draw([[0.14, 0.32, bz + 0.56], [0.46, 0.32, bz + 0.56]], { w: 0.6 }); box(0.02, 0.16, 0.72, 0.66, 0.55, 1.3); }
    // the small board that talks to Wi-Fi, its antenna a folded track
    s.part(1);
    { const z = bz + 0.1; s.draw([-0.72, -0.72, -0.62, -0.62, -0.52, -0.52, -0.42, -0.42, -0.32, -0.32].map((x, i) => [x, [0.68, 0.84, 0.84, 0.68][i % 4], z]), { w: 1, sway: 0.1 });
      s.box([-0.72, 0.18, z], [-0.32, 0.56, z + 0.06], { w: 0.95, edge: 0.5 });
      s.box([-0.8, 0.1, bz], [-0.22, 0.92, z], { w: 1.05, edge: 0.6 });
      if (s.alone) for (const r of [0.2, 0.36, 0.52]) s.draw(arc([-0.5, 0.96, z], X, Y, r, 0.1, 0.4), { w: 1.1, p: [0.3, 1, 0.3] }); }
    // the power supply: a transformer and two cans
    s.part(2);
    for (let i = 0; i < 5; i++) s.draw([[-0.72, -0.66 + i * 0.07, bz + 0.36], [-0.32, -0.66 + i * 0.07, bz + 0.36]], { w: 0.6, sway: 0.1 });
    box(-0.72, -0.72, 0.4, 0.42, 0.35, 1.15);
    for (const y of [-0.38, -0.7]) s.round({ near: [-0.08, y, bz + 0.38], far: [-0.08, y, bz], r: 0.12, wall: 1, even: true });
    // the meter: a thick metal strip the current runs through, and the chip that watches it
    s.part(3);
    s.draw([[0.24, -0.3, bz + 0.02], [0.24, -0.3, bz + 0.24], [0.74, -0.3, bz + 0.24], [0.74, -0.3, bz + 0.02]], { w: 1.6 }); s.draw([[0.24, -0.4, bz + 0.02], [0.24, -0.4, bz + 0.24], [0.74, -0.4, bz + 0.24], [0.74, -0.4, bz + 0.02]], { w: 1.1 });
    for (let i = 0; i < 4; i++) for (const y of [-0.52, -0.84]) s.draw([[0.33 + i * 0.1, y, bz], [0.33 + i * 0.1, y - 0.05, bz]], { w: 0.8, sway: 0, land: 1, lift: 1 });
    box(0.28, -0.84, 0.42, 0.28, 0.08, 1);
    // the button on the side, for when the phone is not at hand
    s.part(4);
    s.round({ near: [0.82, 0.92, bz + 0.2], far: [0.82, 0.92, bz + 0.08], r: 0.09, wall: 1, small: true });
    box(0.7, 0.8, 0.24, 0.24, 0.08, 1);
    s.part(null);
    if (!s.alone) { s.draw([[-0.22, 0.3, bz], [0.02, 0.3, bz]], { w: 0.5 }); s.draw([[-0.5, 0.1, bz], [-0.5, -0.28, bz]], { w: 0.5 }); block(bz, 0.07, W - 0.02, H - 0.04, 0.2, 1.15); }
  }

  // the back, with the prongs that carry the power. Seen from the front, they reach away to the wall
  s.part(5);
  const kz = at(0.05, -0.7), prongs = () => {
    for (const x of [-0.3, 0.3]) s.box([x - 0.05, 0.02, kz - 0.95], [x + 0.05, 0.36, kz - 0.16], { w: 1.15, edge: 0.7 });
    s.round({ near: [0, -0.34, kz - 0.16], far: [0, -0.34, kz - 1.0], r: 0.1, wall: 1.1, even: true });
  };
  if (s.alone) { for (const x of [-0.3, 0.3]) s.dot([x, 0.19, kz - 0.9], 0.1); prongs(); }
  else {
    if (apart > 0.06) { const inner = slab(kz, W - 0.1, H - 0.1, 0.2); s.draw(inner, { w: 0.8 }); s.draw(slab(kz - 0.14, W - 0.1, H - 0.1, 0.2), { w: 0.6, within: s.flat(inner) }); for (const [x, y] of [[-0.3, 0.19], [0.3, 0.19], [0, -0.34]]) s.box([x - 0.12, y - 0.14, kz - 0.14], [x + 0.12, y + 0.14, kz - 0.04], { w: 0.8, edge: 0.4 }); block(kz, 0.16, W, H, 0.3, 1.3); prongs(); }
    s.part(null);
    // the outlet in the wall
    const wz = at(-0.12, -3.0);
    const plate = slab(wz, 0.98, 1.7, 0.1);
    socket(0, wz + 0.01, 0.9);
    s.draw(arc([0, 0, wz], X, Y, 0.56), { w: 0.8, open: 0 });
    s.draw(plate, { w: 1.2 }); s.cover(plate, 1.5); s.draw(slab(wz - 0.07, 0.98, 1.7, 0.1), { w: 0.9 });
  }
  return s.pen;
}
