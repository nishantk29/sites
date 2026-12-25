// A drum machine pulled apart: top panel with screen and knobs, the rubber pads, the sheet of sensors under them, the main board,
// and the case with its sockets. Played, it closes, a beat runs along the pads, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[530, 110], [176, 214], [508, 242], [118, 306], [230, 458]];
const BEAT = [[0, 5], [2], [1, 7], [2], [0], [0, 2], [1, 6], [2, 4]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const on = t > 0.28 && t < 0.76 ? Math.floor((t - 0.28) / 0.06) : -1, hit = on >= 0 && (t - 0.28) % 0.06 < 0.04 ? BEAT[on % 8] : [];
  const see = eye({ yaw: -0.44, pitch: 0.62, far: 30, scale: 94 + 16 * shut, at: [322, 240 + 6 * shut] });
  const s = sheet({ see, seed: 383, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.62, D = 1.02;
  const rect = (y, x0, z0, x1, z1, r) => bend([[x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]], r, true);
  const slab = (y, thick, w, d, r, wt = 1.25) => {
    const f = rect(y, -w, -d, w, d, r), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  // eight pads in two rows on the right, controls on the left
  const pads = Array.from({ length: 8 }, (_, i) => [-0.42 + (i % 4) * 0.5, i < 4 ? 0.52 : 0.02]);
  const py = at(0.4, 0.9);

  // sound marks above a pad that is hit
  s.part(null);
  if (!s.alone) for (const i of hit) { const [x, z] = pads[i]; for (const d of [-0.14, 0, 0.14]) s.draw([[x + d, py + 0.28, z], [x + d * 1.8, py + 0.5, z]], { w: 1.6, sway: 0 }); }

  // screen and knobs on the top panel, and holes for the pads
  s.part(0);
  const y = at(0.36, 1.78);
  for (const x of [-1.36, -1.02]) { s.draw([[x, y + 0.14, 0.52], [x + 0.06, y + 0.14, 0.44]], { w: 1.1, sway: 0 }); s.round({ near: [x, y + 0.14, 0.52], far: [x, y, 0.52], r: 0.13, u: X, v: Z, even: true }); }
  s.draw(rect(y, -1.5, -0.24, -0.88, 0.2, 0.03), { w: 1.1 }); for (let i = 0; i < 4; i++) s.draw([[-1.4 + i * 0.12, y, 0.12], [-1.4 + i * 0.12, y, 0.12 - [0.16, 0.26, 0.1, 0.22][i]]], { w: 1.7, sway: 0 });
  for (const x of [-0.3, 0.1, 0.5, 0.9, 1.3]) { s.draw([[x, y + 0.12, -0.62], [x + 0.05, y + 0.12, -0.7]], { w: 0.9, sway: 0 }); s.round({ near: [x, y + 0.12, -0.62], far: [x, y, -0.62], r: 0.1, u: X, v: Z, small: true }); }
  const drawPads = (h) => pads.forEach(([x, z], i) => {
    const low = hit.includes(i) ? 0.05 : 0, f = rect(h - low, x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0.05), all = hull(s.flat([...f, ...f.map(([a, , c]) => [a, h - 0.1, c])]));
    if (hit.includes(i)) for (let k = 0; k < 5; k++) s.draw([[x - 0.14, h - low, z - 0.14 + k * 0.07], [x + 0.14, h - low, z - 0.14 + k * 0.07]], { w: 1.8, sway: 0 });
    s.draw(f, { w: 0.9 }); s.behind(f, () => s.draw(all, { w: 1.15, round: 0.4, open: 0 })); s.cover(all, 1);
  });
  const open = s.alone || apart > 0.06;
  if (!open) { s.part(null); drawPads(y + 0.08); s.part(0); } else for (const [x, z] of pads) s.draw(rect(y, x - 0.21, z - 0.21, x + 0.21, z + 0.21, 0.04), { w: 0.9 });
  slab(y, 0.08, W, D, 0.1, 1.35);
  if (open) {
    // the pads, one sheet of rubber
    s.part(1);
    drawPads(py + 0.1);
    { const f = rect(py, -0.7, -0.26, 1.36, 0.8, 0.06), all = hull(s.flat([...f, ...f.map(([a, , c]) => [a, py - 0.05, c])])); s.draw(f, { w: 0.9 }); s.behind(f, () => s.draw(all, { w: 1.2, round: 0.5, open: 0 })); s.cover(all, 1.5); }
    // a sensor under each
    s.part(2);
    { const q = at(0.2, 0.2); for (const [x, z] of pads) { s.draw(arc([x, q, z], X, Z, 0.15), { w: 1, sway: 0 }); s.draw(arc([x, q, z], X, Z, 0.08), { w: 0.8, sway: 0 }); s.draw([[x, q, z - 0.15], [x + 0.06, q, z - 0.24]], { w: 0.6, sway: 0 }); }
      const f = rect(q, -0.7, -0.26, 1.36, 0.8, 0.04), all = hull(s.flat([...f, ...f.map(([a, , c]) => [a, q - 0.03, c])])); s.draw(f, { w: 0.8 }); s.behind(f, () => s.draw(all, { w: 1.1, round: 0.5, open: 0 })); s.cover(all, 1.5); }
    // the main board
    s.part(3);
    { const q = at(0.1, -0.5); s.draw(rect(q + 0.1, -1.16, 0.06, -0.8, 0.42, 0.03), { w: 0.7 }); s.box([-1.24, q, -0.02], [-0.72, q + 0.1, 0.5], { w: 1.2 });
      for (let i = 0; i < 2; i++) s.box([-0.5 + i * 0.44, q, 0.1], [-0.18 + i * 0.44, q + 0.07, 0.5], { w: 1, edge: 0.6 });
      s.box([0.6, q, 0.1], [0.94, q + 0.08, 0.44], { w: 1.05, edge: 0.6 }); for (const x of [1.14, 1.32]) s.round({ near: [x, q + 0.18, 0.3], far: [x, q, 0.3], r: 0.08, u: X, v: Z, small: true });
      for (const z of [0.2, 0.3, 0.4]) s.draw([[-0.72, q, z], [-0.5, q, z]], { w: 0.5 }); slab(q, 0.05, W - 0.12, D - 0.08, 0.05, 1.2); }
  }
  // the case, with sockets in the edge that faces us
  const ty = at(0.28, -1.16), low = ty - at(0.4, 0.42), m = (ty + low) / 2 - 0.01;
  s.part(4);
  const z = D;
  for (const x of [-1.2, -0.84, -0.48]) { s.draw(arc([x, m, z], X, Y, 0.11), { w: 1.1, sway: 0 }); s.draw(arc([x, m, z], X, Y, 0.055), { w: 1, sway: 0 }); }
  s.draw(bend([[0.5, m + 0.06, z], [0.5, m - 0.06, z], [0.82, m - 0.06, z], [0.82, m + 0.06, z]], 0.05, true), { w: 1.1, sway: 0 });
  if (open) s.draw(rect(ty, -W + 0.08, -D + 0.08, W - 0.08, D - 0.08, 0.06), { w: 0.7 });
  slab(ty, ty - low, W, D, 0.1, 1.35);
  return s.pen;
}
