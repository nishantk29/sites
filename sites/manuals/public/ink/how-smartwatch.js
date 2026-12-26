// A smartwatch in layers: glass and screen, chip and buzzer on their board, battery, the case with its crown and straps, and
// the heart sensor from underneath. Played, it goes together, the pulse runs across the screen, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[84, 398], [206, 138], [226, 380], [314, 346], [506, 126], [574, 300]];

const TAU = Math.PI * 2, W = 0.94, H = 1.1;
// one heartbeat, left to right
const BEAT = [[0, 0], [0.18, 0], [0.24, 0.07], [0.3, 0], [0.38, 0], [0.42, -0.08], [0.48, 0.5], [0.55, -0.22], [0.6, 0], [0.7, 0.1], [0.8, 0], [1, 0]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const on = span(t, 0.24, 0.3) - span(t, 0.74, 0.79);
  const see = eye({ yaw: -0.98 + 0.42 * shut, pitch: 0.18, far: 30, scale: 92 + 18 * shut, at: [322 - 6 * shut, 242] });
  const s = sheet({ see, seed: 109, take, only, weight: 2.9, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const slab = (z, w = W, h = H, r = 0.36) => bend([[-w, h, z], [-w, -h, z], [w, -h, z], [w, h, z]], r, true);
  const block = (z, thick, w, h, r, wt = 1.2) => {
    const f = slab(z, w, h, r), b = slab(z - thick, w, h, r);
    const all = hull(s.flat([...f, ...b]));
    s.draw(f, { w: wt * 0.85 }); s.behind(f, () => s.draw(all, { w: wt * 1.05, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the glass, the time on it, and the pulse once it is worn
  s.part(0);
  const gz = at(0.42, 2.9);
  {
    const o = { sway: 0.1, land: 2, lift: 2 }, y = 0.34 * on;
    const c = [0, 0.1 + y, gz], k = 1 - 0.38 * on, tick = t * TAU;
    for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU; s.draw([0.6, 0.7].map((r) => [Math.cos(g) * r * k, c[1] + Math.sin(g) * r * k, gz]), { w: 1.1, ...o }); }
    s.draw([c, [0.3 * k, c[1] + 0.22 * k, gz]], { w: 1.7, ...o }); s.draw([c, [-0.32 * k, c[1] + 0.42 * k, gz]], { w: 1.4, ...o });
    s.draw([c, [Math.sin(tick) * 0.56 * k, c[1] + Math.cos(tick) * 0.56 * k, gz]], { w: 0.7, ...o });
    s.dot(c, 3);
    if (on > 0.1) {
      const run = s.flat(slab(gz, W - 0.16, H - 0.16, 0.26)), head = part01(t * 4) * 1.56 - 0.78;
      const pts = [0, 1].flatMap((n) => BEAT.map(([x, v]) => [-0.78 + (x + n) * 0.78, -0.62 + v * 0.62, gz]));
      s.draw(pts, { w: 1.4 * on, within: run, sway: 0, land: 1, lift: 3 });
      s.dot([head, -0.92, gz], 2.4 * on);
    }
  }
  s.draw(slab(gz, W - 0.12, H - 0.12, 0.28), { w: 0.6 });
  block(gz, 0.1, W - 0.02, H - 0.02, 0.35, 1.25);

  if (s.alone || apart > 0.06) {
    // the board: one sealed block does the thinking, with motion sensors inside it
    s.part(1);
    const bz = at(0.2, 1.5);
    s.draw([[-0.36, 0.5, bz + 0.13], [0.06, 0.5, bz + 0.13]], { w: 0.6 }); s.draw([[-0.36, 0.4, bz + 0.13], [-0.1, 0.4, bz + 0.13]], { w: 0.6 });
    for (let i = 0; i < 5; i++) { s.draw([[-0.4 + i * 0.13, -0.06, bz], [-0.4 + i * 0.13, 0.02, bz]], { w: 0.8, sway: 0, land: 1, lift: 1 }); s.draw([[-0.58, 0.1 + i * 0.13, bz], [-0.5, 0.1 + i * 0.13, bz]], { w: 0.8, sway: 0, land: 1, lift: 1 }); }
    s.box([-0.5, 0.02, bz], [0.24, 0.72, bz + 0.12], { w: 1.2 });
    s.box([0.38, 0.36, bz], [0.66, 0.66, bz + 0.08], { w: 0.9, edge: 0.5 });
    // the buzzer: a weight between two springs that a coil throws from side to side
    s.part(2);
    { const z = bz + 0.2, x = 0.05 * (s.alone ? 0 : Math.sin(TAU * t * 20) * apart);
      s.box([-0.2 + x, -0.66, bz + 0.04], [0.26 + x, -0.36, z], { w: 1.15 });
      s.spring([-0.58, -0.51, z - 0.06], [-0.22 + x, -0.51, z - 0.06], 4, 6, 0.8); s.spring([0.3 + x, -0.51, z - 0.06], [0.62, -0.51, z - 0.06], 4, 6, 0.8);
      s.draw(bend([[-0.62, -0.28, bz + 0.02], [-0.62, -0.74, bz + 0.02], [0.66, -0.74, bz + 0.02], [0.66, -0.28, bz + 0.02]], 0.08, true), { w: 1 }); }
    s.part(null);
    if (!s.alone) { s.draw([[0.24, 0.2, bz], [0.52, 0.2, bz], [0.52, -0.2, bz]], { w: 0.5 }); block(bz, 0.06, W - 0.12, H - 0.12, 0.28, 1.1); }

    // the battery
    s.part(3);
    const qz = at(0.12, 0.3);
    s.draw([[-0.4, 0.05, qz], [-0.12, 0.05, qz]], { w: 1.2 }); s.draw([[-0.26, 0.19, qz], [-0.26, -0.09, qz]], { w: 1.2 }); s.draw([[0.14, 0.05, qz], [0.38, 0.05, qz]], { w: 1.2 });
    s.box([-0.66, -0.66, qz - 0.26], [0.64, 0.74, qz], { w: 1.25 });
    s.draw(sweep([0.3, 0.74, qz - 0.1], [0.34, 0.92, qz], [0.2, 1.02, qz + 0.1]), { w: 0.8 });
  }

  // the crown: a knob on the side that turns and presses
  s.part(4);
  const cz = at(0.28, -0.95), mid = cz - 0.26;
  s.round({ near: [W + 0.24, 0.42, mid], far: [W + 0.06, 0.42, mid], u: [0, 0, 1], v: Y, r: 0.17, wall: 1.15, even: true, marks: () => { for (let i = 0; i < 9; i++) { const g = (i / 9) * TAU * 0.5 - 0.3, p = (x) => [x, 0.42 + Math.sin(g) * 0.17, mid + Math.cos(g) * 0.17]; s.draw([p(W + 0.08), p(W + 0.23)], { w: 0.6, sway: 0, land: 1, lift: 1 }); } } });
  if (s.alone) s.round({ near: [W + 0.06, 0.42, mid], far: [W - 0.4, 0.42, mid], u: [0, 0, 1], v: Y, r: 0.06, wall: 1, small: true });
  // the case
  s.part(null);
  if (!s.alone) {
    if (apart > 0.06) { const hole = slab(cz, W - 0.12, H - 0.12, 0.28); s.draw(hole, { w: 0.9 }); s.draw(slab(cz - 0.4, W - 0.12, H - 0.12, 0.28), { w: 0.6, within: s.flat(hole) }); s.draw(arc([0, 0, cz - 0.4], X, Y, 0.5), { w: 0.8, within: s.flat(hole) }); }
    s.draw(bend([[W, -0.05, mid + 0.06], [W, -0.5, mid + 0.06], [W, -0.5, mid - 0.06], [W, -0.05, mid - 0.06]], 0.04, true), { w: 0.8 });
    block(cz, at(0.5, 0.52), W, H, 0.36, 1.35);
    // the straps fall away behind, above and below
    for (const k of [1, -1]) {
      const edge = (x, e = 0) => sweep([x, k * (H - 0.06), cz - 0.2 - e], [x * 0.94, k * (H + 0.4), cz - 0.28 - e], [x * 0.88, k * (H + 0.7), cz - 0.48 - e], [x * 0.86, k * (H + 0.96), cz - 0.84 - e]);
      const a = edge(-0.72), b = edge(0.72), c = edge(0.72, 0.14);
      if (k < 0) for (let i = 0; i < 4; i++) s.draw(arc(a[8 + i * 4].map((v, j) => (v + b[8 + i * 4][j]) / 2), X, Y, 0.045), { w: 0.8, sway: 0 });
      s.draw(a, { w: 1.2 }); s.draw(b, { w: 1.1 }); s.draw([a.at(-1), b.at(-1)], { w: 1 }); s.cover([...a, ...[...b].reverse(), a[0]], 1.5);
      s.draw(c, { w: 0.9 }); s.cover([...b, ...[...c].reverse(), b[0]], 1);
    }
  }

  // the sensor that rests on the wrist: lamps in the middle, light catchers round them
  if (s.alone || apart > 0.06) {
    s.part(5);
    const hz = at(-0.3, -2.6), at2 = (g, r) => [Math.cos(g) * r, Math.sin(g) * r, hz];
    for (const [x, y] of [[-0.09, 0.09], [0.09, 0.09], [-0.09, -0.09], [0.09, -0.09]]) s.draw(bend([[x - 0.06, y + 0.06, hz], [x - 0.06, y - 0.06, hz], [x + 0.06, y - 0.06, hz], [x + 0.06, y + 0.06, hz]], 0.015, true), { w: 1, sway: 0 });
    s.draw(arc([0, 0, hz], X, Y, 0.24), { w: 0.7 });
    for (let i = 0; i < 4; i++) { const g = (i / 4 + 0.125) * TAU; s.draw([at2(g - 0.4, 0.32), at2(g - 0.32, 0.5), at2(g, 0.52), at2(g + 0.32, 0.5), at2(g + 0.4, 0.32), at2(g, 0.31), at2(g - 0.4, 0.32)], { w: 1 }); }
    s.round({ near: [0, 0, hz], far: [0, 0, hz - 0.12], r: 0.68, wall: 1.3, rim: 1, even: true });
    if (s.alone) for (let i = 0; i < 12; i++) { const g = (i / 12) * TAU; s.draw([at2(g, 0.8), at2(g, 0.94)], { w: 1, sway: 0 }); }
  }
  return s.pen;
}
