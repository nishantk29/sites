// A small digital room thermometer pulled apart, front to back: front with its display, circuit board with the sensor and radio,
// coin battery, and the back with its slots. Played, it closes, the air warms, the number climbs, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[104, 82], [272, 384], [292, 98], [366, 126], [566, 372]];
// a digit as the bars of a display: top, upper left, upper right, middle, lower left, lower right, bottom
const BARS = { 0: '1110111', 1: '0010010', 2: '1011101', 5: '1101011', 6: '1101111', 7: '1010010', 8: '1111111', 9: '1111011', 3: '1011011', 4: '0111010' };

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const warm = span(t, 0.28, 0.34) - span(t, 0.7, 0.76), number = 68 + Math.floor(span(t, 0.36, 0.64) * 6.99) * (t < 0.8 ? 1 : 0);
  const see = eye({ yaw: -0.92 + 0.46 * shut, pitch: 0.16, far: 32, scale: 112 + 24 * shut, at: [318, 240] });
  const s = sheet({ see, seed: 389, take, only, weight: 2.9, loose: 0.7 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.1, open = s.alone || apart > 0.06;
  const sq = (z, w, r, h = w) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  const block = (z, thick, w, r, wt = 1.2, h = w) => { const f = sq(z, w, r, h), all = hull(s.flat([...f, ...sq(z - thick, w, r, h)])); s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5); };
  const digit = (n, x, y, w, h, z, wt) => {
    const on = BARS[n], g = w * 0.12, l = x, r = x + w, a = y, b = y - h / 2, c = y - h;
    [[[l + g, a], [r - g, a]], [[l, a - g], [l, b + g]], [[r, a - g], [r, b + g]], [[l + g, b], [r - g, b]], [[l, b - g], [l, c + g]], [[r, b - g], [r, c + g]], [[l + g, c], [r - g, c]]].forEach((p, i) => { if (on[i] === '1') s.draw(p.map(([u, v]) => [u, v, z]), { w: wt, sway: 0, p: [1, 1], land: 2, lift: 2 }); });
  };

  // warm air rising past it
  s.part(null);
  if (!s.alone && warm > 0.05) for (const x of [70, 106, 142]) { const y = 330 - ((t * 420 + x) % 60); s.draw(Array.from({ length: 21 }, (_, i) => [x + Math.sin(i / 20 * Math.PI * 3) * 9, y - i * 5]), { w: 1.6 * warm, sway: 0, p: [0.3, 1, 0.3] }); }

  // the front and its display
  s.part(0);
  const fz = at(0.3, 2.0);
  digit(Math.floor(number / 10), -0.62, 0.62, 0.4, 0.78, fz, 2.6); digit(number % 10, -0.02, 0.62, 0.4, 0.78, fz, 2.6);
  s.draw(arc([0.58, 0.56, fz], X, Y, 0.07), { w: 1.3, sway: 0 });
  digit(4, -0.44, -0.4, 0.2, 0.36, fz, 1.7); digit(5, -0.1, -0.4, 0.2, 0.36, fz, 1.7);
  s.draw(arc([0.3, -0.48, fz], X, Y, 0.05), { w: 1, sway: 0 }); s.draw(arc([0.46, -0.68, fz], X, Y, 0.05), { w: 1, sway: 0 }); s.draw([[0.28, -0.72, fz], [0.48, -0.44, fz]], { w: 1, sway: 0 });
  s.draw([[-0.7, -0.27, fz], [0.7, -0.27, fz]], { w: 0.7 });
  s.draw(sq(fz, W - 0.18, 0.1), { w: 0.8 });
  block(fz, open ? 0.12 : 0.36, W, 0.24, 1.4);
  if (open) {
    const z = at(0.2, 0.75);
    // the sensor: a tiny chip with a hole in its lid, out on a tongue of the board away from the warm parts
    s.part(1);
    { const x = 0.66, y = -0.66; s.round({ near: [x, y, z + 0.1], far: [x, y, z + 0.09], r: 0.075, small: true }); s.box([x - 0.19, y - 0.19, z], [x + 0.19, y + 0.19, z + 0.1], { w: 1.2 }); }
    // the chip and its antenna
    s.part(2);
    s.draw([[0.02, 0.52, z], [0.02, 0.8, z], [0.18, 0.8, z], [0.18, 0.52, z], [0.34, 0.52, z], [0.34, 0.8, z], [0.5, 0.8, z], [0.5, 0.52, z], [0.66, 0.52, z], [0.66, 0.8, z]], { w: 1.4, sway: 0 });
    s.box([0.06, -0.16, z], [0.5, 0.28, z + 0.1], { w: 1.2 }); s.box([-0.54, 0.02, z], [-0.26, 0.3, z + 0.07], { w: 1, edge: 0.5 });
    s.draw([[0.28, 0.28, z], [0.02, 0.52, z]], { w: 0.6 }); for (const y of [0.1, 0.2]) s.draw([[-0.26, y, z], [0.06, y, z]], { w: 0.5 });
    s.part(null);
    if (!s.alone) { s.draw([[0.36, -0.16, z], [0.58, -0.47, z]], { w: 0.6 }); s.draw([[0.36, -0.92, z], [0.36, -0.5, z], [0.92, -0.5, z]].slice(0, 2), { w: 1 }); block(z, 0.06, W - 0.14, 0.14, 1.2); }
    // the coin battery
    s.part(3);
    { const q = at(0.1, -0.5); s.draw([[-0.12, 0, q], [0.12, 0, q]], { w: 1.4, sway: 0 }); s.draw([[0, 0.12, q], [0, -0.12, q]], { w: 1.4, sway: 0 }); s.draw(arc([0, 0, q], X, Y, 0.56), { w: 0.8 }); s.round({ near: [0, 0, q], far: [0, 0, q - 0.18], r: 0.66 }); }
  }
  // the back, with slots for the air
  s.part(4);
  const bz = at(0.1, -1.65);
  if (open) { s.draw(arc([0, 0, bz], X, Y, 0.7), { w: 0.9 }); s.draw(sq(bz, W - 0.1, 0.18), { w: 0.8 }); }
  for (let i = 0; i < 6; i++) s.draw([[W, -0.62 + i * 0.16, bz - 0.07], [W, -0.62 + i * 0.16, bz - 0.24]], { w: 1.3, sway: 0 });
  block(bz, 0.3, W, 0.24, 1.4);
  return s.pen;
}
