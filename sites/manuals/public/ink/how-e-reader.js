// An e-reader in layers: glass that feels a finger, a sheet that spreads light, the ink screen, circuit board and battery,
// back cover. Played, it closes, the page goes black and comes back as the next page, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[108, 78], [242, 86], [328, 418], [452, 60], [404, 392]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const black = span(t, 0.42, 0.46) - span(t, 0.5, 0.54), next = t > 0.48, light = span(t, 0.26, 0.32) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -0.98 + 0.46 * shut, pitch: 0.15, far: 32, scale: 92 + 22 * shut, at: [318, 244] });
  const s = sheet({ see, seed: 331, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.12, H = 1.56;
  const slab = (z, w = W, h = H, r = 0.12, dy = 0) => bend([[-w, h + dy, z], [-w, -h + dy, z], [w, -h + dy, z], [w, h + dy, z]], r, true);
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = slab(z, w, h, r), all = hull(s.flat([...f, ...slab(z - thick, w, h, r)]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  const w = 0.94, h = 1.26, up = 0.12;
  const page = (z, other) => {
    // a heading, then lines of words with gaps in them
    s.draw([[-0.72, 1.12, z], [other ? 0.1 : 0.34, 1.12, z]], { w: 1.9, sway: 0.1 });
    for (let i = 0; i < 13; i++) {
      const y = 0.88 - i * 0.145; if (i === (other ? 4 : 8)) continue;
      const end = part01(i * 0.38 + (other ? 0.5 : 0.1)) > 0.75 ? 0.2 : 0.74, cut = -0.5 + part01(i * 0.618 + (other ? 0.3 : 0)) * 0.6;
      s.draw([[-0.74, y, z], [cut, y, z]], { w: 1.05, sway: 0.1 }); s.draw([[cut + 0.09, y, z], [end, y, z]], { w: 1.05, sway: 0.1 });
    }
  };

  // the glass and frame, with a finger's ring of touch on it
  s.part(0);
  const gz = at(0.3, 2.3);
  if (s.alone || apart > 0.06) {
    for (const r of [0.1, 0.2, 0.3]) s.draw(arc([0.4, -0.3, gz], X, Y, r), { w: 1.1 - r, sway: 0 });
    s.draw([[-0.76, 0.98, gz], [-0.4, 1.24, gz]], { w: 0.7, p: [0.2, 1, 0.2] }); s.draw([[-0.76, 0.7, gz], [-0.1, 1.2, gz]], { w: 0.7, p: [0.2, 1, 0.2] });
    s.draw(slab(gz, w, h, 0.03, up), { w: 0.8 });
    block(gz, 0.1, W, H, 0.14, 1.3);

    // the light sheet: small lamps along the bottom edge, dots that let the light out
    s.part(1);
    const lz = at(0.2, 1.2);
    for (let i = 0; i < 6; i++) { const x = -0.7 + i * 0.28; s.box([x - 0.05, -1.3, lz], [x + 0.05, -1.22, lz + 0.04], { w: 0.9, edge: 0.3 }); for (const d of [-0.07, 0, 0.07]) s.draw([[x + d, -1.14, lz], [x + d * 2, -0.92, lz]], { w: 0.9, p: [1, 0.3], sway: 0 }); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) s.dot([-0.72 + j * 0.24 + (i % 2) * 0.06, -0.7 + i * 0.23, lz], 1.4);
    block(lz, 0.05, w + 0.04, h + 0.12, 0.05, 1.15);

    // the ink screen
    s.part(2);
    const iz = at(0.12, 0.1);
    page(iz, false);
    block(iz, 0.06, w, h, 0.03, 1.25);

    // the board, narrow, and the battery beside it
    s.part(4);
    const bz = at(0.02, -1.0);
    s.draw([[-0.1, 0.32, bz + 0.14], [0.2, 0.32, bz + 0.14]], { w: 1.2 }); s.draw([[0.05, 0.47, bz + 0.14], [0.05, 0.17, bz + 0.14]], { w: 1.2 }); s.draw([[-0.1, -0.9, bz + 0.14], [0.2, -0.9, bz + 0.14]], { w: 1.2 });
    s.box([-0.56, -1.24, bz], [0.66, 0.7, bz + 0.14], { w: 1.25 });
    s.part(3);
    s.box([-0.42, 0.98, bz + 0.05], [-0.06, 1.28, bz + 0.11], { w: 1, edge: 0.5 }); s.box([0.08, 0.98, bz + 0.05], [0.34, 1.2, bz + 0.1], { w: 0.9, edge: 0.4 }); s.box([0.5, 1.0, bz + 0.05], [0.7, 1.24, bz + 0.1], { w: 0.9, edge: 0.4 });
    s.draw([[-0.06, 1.1, bz + 0.05], [0.08, 1.1, bz + 0.05]], { w: 0.5 });
    s.box([-0.8, 0.82, bz], [0.86, 1.4, bz + 0.05], { w: 1.15, edge: 0.6 });
  }
  if (s.alone) return s.pen;

  // the back cover; closed, it is the whole reader with its page showing
  s.part(null);
  const vz = at(0.3, -2.1);
  if (shut > 0.94) {
    if (light > 0.05) for (let i = 0; i < 14; i++) { const g = (i / 14) * Math.PI * 2, c = Math.cos(g), d = Math.sin(g), k = Math.min(1.3 / Math.abs(c || 1e-6), 1.76 / Math.abs(d || 1e-6)); s.draw([1, 1.1].map((m) => [c * k * m, d * k * m, vz]), { w: 1.2 * light, sway: 0 }); }
    if (black > 0.02) for (let i = 0; i < 40; i++) { const y = -h + up + 0.05 + i * 0.062; s.draw([[-w + 0.03, y, vz], [w - 0.03, y, vz]], { w: 3.2 * black, p: [1, 1], sway: 0, land: 1, lift: 1 }); }
    else page(vz, next);
    s.draw(slab(vz, w, h, 0.03, up), { w: 0.9 });
    block(vz, 0.3, W, H, 0.14, 1.4);
  } else {
    s.draw(slab(vz, W - 0.08, H - 0.08, 0.1), { w: 0.8 });
    block(vz, 0.16 + 0.14 * shut, W, H, 0.14, 1.35);
  }
  return s.pen;
}
