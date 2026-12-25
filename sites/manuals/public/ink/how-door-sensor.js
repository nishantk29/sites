// A door sensor in layers beside its magnet: cover, board with a glass switch, chip and antenna, coin battery, sticky back.
// Played, it goes together with the door shut, the door opens and takes the magnet away, the signal goes out, and it opens up.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[584, 118], [272, 84], [240, 430], [354, 326], [440, 410]];

const TAU = Math.PI * 2, W = 0.72, H = 1.5;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const open = span(t, 0.34, 0.46) - span(t, 0.66, 0.78), call = span(t, 0.46, 0.5) - span(t, 0.64, 0.68);
  const see = eye({ yaw: -0.98 + 0.6 * shut, pitch: 0.17, far: 30, scale: 104, at: [330 - 44 * shut, 246] });
  const s = sheet({ see, seed: 179, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, wide) => closed + (wide - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.24, x = 0, y = 0) => bend([[x - w, y + h, z], [x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z]], r, true);
  const block = (z, thick, w, h, r, wt = 1.2, x = 0, y = 0) => {
    const f = slab(z, w, h, r, x, y), all = hull(s.flat([...f, ...slab(z - thick, w, h, r, x, y)]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  if (call > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 3; i++) { const k = part01(t * 8 + i / 3); s.draw(arc([0, H - 0.1, 0.4], X, Y, 0.3 + 0.9 * k, 0.12, 0.46), { w: 1.4 * call * (1 - k * 0.6), p: [0.3, 1, 0.3] }); } }

  // the cover, with a small light
  s.part(null);
  const cz = at(0.42, 2.5);
  if (!s.alone) { s.draw(bend([[-0.1, 1.2, cz], [-0.1, 1.12, cz], [0.1, 1.12, cz], [0.1, 1.2, cz]], 0.03, true), { w: 0.9 + call, sway: 0 }); block(cz, at(0.42, 0.24), W, H, 0.26, 1.35); }

  if (s.alone || apart > 0.06) {
    // the glass switch: two thin strips that a magnet pulls together
    const bz = at(0.22, 1.05);
    s.part(1);
    { const x = 0.42, z = bz + 0.16, y0 = -0.62, y1 = 0.72, r = 0.1;
      s.draw([[x, y1 + 0.24, bz], [x, y1 + 0.18, z], [x, 0.02, z], [x + 0.03, -0.02, z]], { w: 1.2, sway: 0 }); s.draw([[x, y0 - 0.24, bz], [x, y0 - 0.18, z], [x - 0.03, y0 + 0.3, z], [x - 0.04, 0.16, z]], { w: 1.2, sway: 0 });
      const tube = bend([[x - r, y1, z], [x - r, y0, z], [x + r, y0, z], [x + r, y1, z]], 0.09, true); s.draw(tube, { w: 1.1 }); s.cover(tube, 1);
      s.draw([[x - r * 0.5, y1 - 0.12, z], [x - r * 0.5, y1 - 0.4, z]], { w: 0.5 }); }
    // the chip, its antenna a bent track at the top
    s.part(2);
    { for (let i = 0; i < 4; i++) for (const e of [0, 1]) s.draw([[-0.42 + i * 0.12, -0.24 - e * 0.52, bz], [-0.42 + i * 0.12, -0.3 - e * 0.4, bz]], { w: 0.8, sway: 0, land: 1, lift: 1 });
      s.box([-0.5, -0.7, bz], [0.04, -0.3, bz + 0.09], { w: 1.15 });
      s.draw([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-0.52 + Math.floor(i / 2) * 0.17, i % 4 === 1 || i % 4 === 2 ? 1.24 : 0.96, bz]), { w: 1.3, sway: 0.1 });
      s.draw([[-0.52, 0.96, bz], [-0.52, 0.1, bz], [-0.3, 0.1, bz], [-0.3, -0.24, bz]], { w: 0.7 });
      if (s.alone) for (const r of [0.2, 0.38, 0.56]) s.draw(arc([-0.26, 1.3, bz], X, Y, r, 0.08, 0.42), { w: 1.1, p: [0.3, 1, 0.3] }); }
    s.part(null);
    if (!s.alone) { s.draw(arc([-0.1, 0.42, bz], X, Y, 0.1), { w: 0.8 }); block(bz, 0.07, W - 0.08, H - 0.1, 0.18, 1.15); }

    // the coin battery
    s.part(3);
    const qz = at(0.08, -0.15);
    s.draw([[-0.14, 0.05, qz], [0.14, 0.05, qz]], { w: 1.2 }); s.draw([[0, 0.19, qz], [0, -0.09, qz]], { w: 1.2 }); s.draw(arc([0, 0.05, qz], X, Y, 0.38), { w: 0.6, open: 0 });
    s.round({ near: [0, 0.05, qz], far: [0, 0.05, qz - 0.16], r: 0.5, wall: 1.3, rim: 1, even: true });

    // the back: a tray, and the sticky pad that holds it to the frame
    s.part(4);
    const kz = at(0.02, -1.45);
    s.draw(slab(kz, W - 0.1, H - 0.1, 0.18), { w: 0.7 }); s.draw(arc([0, 0.05, kz], X, Y, 0.52), { w: 0.8 });
    for (const y of [1.1, -1.1]) s.draw(sweep([-0.12, y, kz], [0, y + 0.06, kz], [0.12, y, kz]), { w: 0.8 });
    block(kz, 0.14, W, H, 0.24, 1.25);
    const f = [[-0.46, 1.2, kz - 0.44], [-0.46, -1.2, kz - 0.44], [0.46, -1.2, kz - 0.44], [0.46, 1.2, kz - 0.44], [-0.46, 1.2, kz - 0.44]];
    s.draw(f, { w: 1 }); s.cover(f, 1);
  }

  // the magnet on the door, close beside the sensor
  s.part(0);
  const mx = at(1.26, 0.95) + 1.0 * open, mz = at(0.42, -2.1) + 0.5 * open;
  if (s.alone || apart > 0.4) { s.draw([[mx - 0.12, 0.3, mz + 0.01], [mx - 0.12, 0.62, mz + 0.01], [mx + 0.12, 0.3, mz + 0.01], [mx + 0.12, 0.62, mz + 0.01]], { w: 1.2, sway: 0 }); s.draw(sweep([mx + 0.12, -0.36, mz + 0.01], [mx, -0.3, mz + 0.01], [mx - 0.1, -0.38, mz + 0.01], [mx, -0.47, mz + 0.01], [mx + 0.1, -0.56, mz + 0.01], [mx, -0.64, mz + 0.01], [mx - 0.12, -0.58, mz + 0.01]), { w: 1.2, sway: 0 }); s.draw([[mx - 0.24, 0, mz + 0.01], [mx + 0.24, 0, mz + 0.01]], { w: 0.8 }); }
  block(mz, 0.36, 0.26, 0.84, 0.1, 1.3, mx, 0);
  if (s.alone) return s.pen;
  // the frame's edge and the door's, side by side; the door swings away
  s.part(null);
  if (shut > 0.9) {
    const x = 0.86, y = 2.3;
    s.draw([[x, y, 0], [x, -y, 0]], { w: 1.1, sway: 1 });
    s.draw([[x + 0.08 + open * 0.95, y, open * 0.5], [x + 0.08 + open * 0.95, -y, open * 0.5]], { w: 1.1, sway: 1 });
    s.draw([[-1.25, y, 0], [-1.25, -y, 0]], { w: 0.8, sway: 1 });
  }
  return s.pen;
}
