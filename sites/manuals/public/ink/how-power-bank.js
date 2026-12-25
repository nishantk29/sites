// A power bank pulled apart: lid with its lights, three cells side by side, the circuit board with its sockets, and the tray.
// Played, it closes, a cable goes in, the lights count down as it empties, and it opens again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, sweep, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[110, 230], [526, 178], [540, 306], [340, 42], [178, 408]];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.8, 0.98), shut = 1 - apart;
  const plug = span(t, 0.28, 0.36) - span(t, 0.7, 0.77);
  const see = eye({ yaw: -0.5, pitch: 0.46, far: 30, scale: 104 + 8 * shut, at: [300, 246 - 10 * shut] });
  const s = sheet({ see, seed: 359, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 1.62, D = 0.88;
  const ring = (y, w, d, r) => bend([[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d]], r, true);
  const slab = (y, thick, w, d, r, wt = 1.25) => {
    const f = ring(y, w, d, r), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };

  // the lid: a button and four lights
  s.part(3);
  { const y = at(0.36, 1.45), left = plug > 0.5 ? 4 - Math.floor(span(t, 0.38, 0.68) * 3.99) : 4;
    s.draw(arc([1.2, y, 0.44], X, Z, 0.14), { w: 1.1 }); s.draw(arc([1.2, y, 0.44], X, Z, 0.08), { w: 0.7, sway: 0 });
    for (let i = 0; i < 4; i++) { const x = 0.1 + i * 0.24; s.draw(arc([x, y, 0.44], X, Z, 0.07), { w: 0.9, sway: 0 }); if (i < left) s.dot([x, y, 0.44], 4.2); }
    slab(y, 0.16, W, D, 0.26, 1.35); }
  const ty = at(0.2, -0.72), low = ty - at(0.4, 0.42), m = (ty + low) / 2;
  if (s.alone || apart > 0.06) {
    // the board stands across the end, sockets facing out
    const bx = at(1.3, 2.05), by = at(0, 0.28);
    s.part(2);
    const jack = (z, a, h, r) => { const f = bend([[bx + 0.2, by + h, z + a], [bx + 0.2, by - h, z + a], [bx + 0.2, by - h, z - a], [bx + 0.2, by + h, z - a]], r, true); s.draw(f, { w: 1, sway: 0 }); s.draw([[bx + 0.2, by - h * 0.1, z + a * 0.6], [bx + 0.2, by - h * 0.1, z - a * 0.6]], { w: 1, sway: 0 }); const all = hull(s.flat([...f, ...f.map(([, q, r2]) => [bx, q, r2])])); s.draw(all, { w: 1.1, round: 0.4, open: 0 }); s.cover(all, 1.5); };
    jack(0.42, 0.22, 0.13, 0.03); jack(-0.12, 0.16, 0.08, 0.07);
    s.part(1);
    { const f = [[bx, by + 0.3, 0.8], [bx, by - 0.3, 0.8], [bx, by - 0.3, -0.8], [bx, by + 0.3, -0.8], [bx, by + 0.3, 0.8]];
      s.box([bx, by - 0.12, -0.68], [bx + 0.08, by + 0.14, -0.42], { w: 1, edge: 0.5 });
      if (s.alone) { s.box([bx, by - 0.12, -0.3], [bx + 0.08, by + 0.14, -0.04], { w: 1, edge: 0.5 }); s.round({ near: [bx + 0.16, by, 0.4], far: [bx, by, 0.4], r: 0.16, u: Z, v: Y, bore: 0.09, small: true }); }
      s.draw(f, { w: 1, land: 1 }); const all = hull(s.flat([...f, ...f.map(([a, b, c]) => [a - 0.06, b, c])])); s.behind(f, () => s.draw(all, { w: 1.2, round: 0.4, open: 0 })); s.cover(all, 1.5); }
    // three cells
    s.part(0);
    for (let i = 0; i < 3; i++) { const z = 0.55 - i * 0.55, y = at(0, 0.28);
      s.round({ near: [1.36, y, z], far: [1.26, y, z], r: 0.1, u: Z, v: Y, small: true, wall: 1, rim: 0.9 });
      s.round({ near: [1.26, y, z], far: [-1.3, y, z], r: 0.255, u: Z, v: Y, even: true, marks: () => { s.draw(arc([1.1, y, z], Z, Y, 0.255, -0.02, 0.42), { w: 0.8 }); if (i === 0) { s.draw([[0.7, y + 0.1, z + 0.236], [0.94, y + 0.1, z + 0.236]], { w: 1.2, sway: 0 }); s.draw([[0.82, y + 0.21, z + 0.15], [0.82, y - 0.02, z + 0.256]], { w: 1.2, sway: 0 }); s.draw([[-1.1, y + 0.1, z + 0.236], [-0.88, y + 0.1, z + 0.236]], { w: 1.2, sway: 0 }); } } }); }
  }
  // the cable, and the sockets in the closed end
  if (!s.alone && shut > 0.94) {
    s.part(null);
    if (plug > 0.03) { const x = W + 0.02 + (1 - plug) * 0.7; s.box([x, m - 0.13, 0.22], [x + 0.36, m + 0.13, 0.62], { w: 1.2 }); s.hose(sweep([x + 0.36, m, 0.42], [x + 0.7, m - 0.05, 0.5], [x + 0.9, m - 0.6, 1.1], [x + 0.2, m - 0.95, 2.2]), 8, { w: 1 }); }
    for (const [z, a, h] of [[0.42, 0.2, 0.1], [-0.14, 0.15, 0.06]]) s.draw(bend([[W, m + h, z + a], [W, m - h, z + a], [W, m - h, z - a], [W, m + h, z - a]], h * 0.6, true), { w: 1, sway: 0 });
  }
  // the tray
  s.part(4);
  if (s.alone || apart > 0.06) { s.draw(ring(ty, W - 0.09, D - 0.09, 0.2), { w: 0.8 }); for (const z of [-0.26, 0.28]) s.draw([[-1.3, ty, z], [1.2, ty, z]], { w: 0.6 }); }
  slab(ty, ty - low, W, D, 0.26, 1.35);
  return s.pen;
}
