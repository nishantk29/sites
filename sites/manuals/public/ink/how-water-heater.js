// A gas water heater with a window cut in the tank: the cold water pipe and the metal rod taken out to the sides, the relief valve and
// the gas control pulled off, the burner dropped out in front. Played, it goes together, the burner lights, the water moves, and it opens.
import { eye, arc, hull, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[96, 60], [150, 460], [464, 454], [504, 46], [578, 166]];
const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.22) + span(t, 0.82, 0.98), shut = 1 - apart;
  const fire = span(t, 0.28, 0.34) - span(t, 0.7, 0.76), flow = span(t, 0.36, 0.42) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -0.3, pitch: 0.2, far: 30, scale: 96 + 8 * shut, at: [322, 246] });
  const s = sheet({ see, seed: 461, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart, open = s.alone || apart > 0.06;
  const R = 0.92, top = 1.55, low = -1.85, can = (c, y1, y0, r, r2 = r, more = {}) => s.round({ near: [c[0], y1, c[1]], far: [c[0], y0, c[1]], r, r2, u: X, v: Z, even: true, ...more });

  // the gas control on the front, low down, and its pipe
  s.part(2);
  { const x = at(0.5, 1.72), y = at(-1.3, -1.12), z = at(R - 0.12, 0.9), k = open ? 1 + 0.35 * (s.alone ? 1 : apart) : 1;
    s.draw([[x, y + 0.02 * k, z + 0.34 * k], [x, y + 0.13 * k, z + 0.34 * k]], { w: 1.3, sway: 0 });
    s.round({ near: [x, y, z + 0.34 * k], far: [x, y, z + 0.2 * k], r: 0.15 * k, even: true });
    s.box([x - 0.2 * k, y - 0.24 * k, z - 0.05], [x + 0.2 * k, y + 0.24 * k, z + 0.2 * k], { w: 1.25 });
    if (open) s.hose([[x - 0.2 * k, y + 0.1, z], [x - 0.2 * k - 0.4, y + 0.1, z - 0.1]], 6, { w: 1, sway: 0 }); 
    s.hose(sweep([x + 0.2 * k, y - 0.08, z + 0.05], [x + 0.5, y - 0.08, z], [x + 0.62, y - 0.3, z - 0.05], [x + 0.62, y - 0.62, z - 0.05]), 8, { w: 1.1 }); }

  // the burner: a flat ring of small flames on a feed pipe
  const flames = (c, y, r, n, k) => { for (let i = 0; i < n; i++) { const g = (i / n) * 0.5 * TAU + 0.12, x = c[0] + Math.cos(g) * r, z = c[1] + Math.sin(g) * r, h = (0.2 + 0.05 * Math.sin(t * 160 + i * 2.1)) * k; s.draw([[x - 0.045, y, z], [x - 0.05, y + h * 0.45, z], [x, y + h, z], [x + 0.05, y + h * 0.45, z], [x + 0.045, y, z]], { w: 1.1, sway: 0 }); } };
  if (open) {
    s.part(1);
    const c = [at(0, -1.55), at(0, 0.9)], y = at(-1.62, -1.6);
    flames(c, y + 0.04, 0.4, 7, 1);
    s.draw(arc([c[0], y + 0.02, c[1]], X, Z, 0.28), { w: 0.8 });
    can(c, y, y - 0.12, 0.5, 0.42);
    can(c, y - 0.12, y - 0.24, 0.13);
    s.hose([[c[0], y - 0.2, c[1]], [c[0] + 0.95, y - 0.2, c[1] + 0.1]], 8, { w: 1.1, sway: 0 });
  }

  // the relief valve near the top, with its lever and the pipe that points down
  s.part(4);
  { const x = at(R * 0.92, 1.95), y = at(1.12, 1.0), z = 0.3, k = open ? 1.25 : 1;
    s.draw([[x + 0.12 * k, y + 0.24 * k, z], [x + 0.42 * k, y + 0.32 * k, z]], { w: 1.8, sway: 0 });
    s.round({ near: [x + 0.12 * k, y + 0.22 * k, z], far: [x + 0.12 * k, y - 0.1 * k, z], r: 0.11 * k, u: X, v: Z, small: true });
    s.round({ near: [x, y, z], far: [x - 0.22 * k, y, z], r: 0.075 * k, u: Z, v: Y, small: true });
    s.hose([[x + 0.12 * k, y - 0.1 * k, z], [x + 0.12 * k, open ? y - 0.75 : -1.4, z]], 9, { w: 1.1, sway: 0 }); }

  // the pipe that takes cold water to the bottom, and the rod that rusts first
  const dip = [at(-0.5, -1.95), at(0.1, 0.2)], rod = [at(0.5, 1.42), at(0.1, 0)], up = at(0, 0.28);
  const pipes = () => {
    s.part(0);
    { const y1 = 1.42 + up, y0 = -0.95 + up;
      if (!s.alone && flow > 0.05) for (let i = 0; i < 8; i++) s.dot([dip[0], y1 - part01(t * 5 + i / 8) * (y1 - y0), dip[1]], 2.6 * flow);
      if (open) { can(dip, y1 + 0.1, y1, 0.14); }
      s.hose([[dip[0], y1, dip[1]], [dip[0], y0, dip[1]]], 13, { w: 1.2, sway: 0 }); }
    s.part(3);
    { const y1 = 1.42 + up, y0 = -0.55 + up;
      if (open) { can(rod, y1 + 0.18, y1 + 0.04, 0.09); can(rod, y1 + 0.04, y1 - 0.04, 0.13); }
      for (const h of [0.3, 0.62, 1.05, 1.5]) s.dot([rod[0] + (h % 0.6 > 0.3 ? 0.03 : -0.03), y1 - h, rod[1]], 1.8);
      s.hose([[rod[0], y1 - 0.04, rod[1]], [rod[0], y0, rod[1]]], 15, { w: 1.2, sway: 0.5 }); }
  };
  if (open) pipes();

  // the tank, cut open in front
  s.part(null);
  if (!s.alone) {
    const face = (r, y1, y0, a, b) => [...arc([0, y1, 0], X, Z, r, a, b), ...arc([0, y0, 0], X, Z, r, b, a), arc([0, y1, 0], X, Z, r, a, b)[0]];
    const A = 0.1, B = 0.43, cut = face(R, 1.22, -1.0, A, B), fireDoor = face(R, -1.28, -1.7, 0.25, 0.4), wall = face(R, 1.22, -1.0, A + 0.012, B - 0.012);
    // pipes and the flue on top
    const stub = (x, z) => { can([x, z], top + 0.42, top, 0.08); };
    stub(-0.5, 0.1); stub(0.5, 0.1); can([0, 0], top + 0.5, top + 0.04, 0.2); can([0, 0], top + 0.1, top, 0.34);
    s.draw(arc([0, top, 0], X, Z, R), { w: 0.9 });
    s.draw(cut, { w: 1.2 }); s.draw(fireDoor, { w: 1 });
    const all = hull(s.flat([...arc([0, top, 0], X, Z, R), ...arc([0, low, 0], X, Z, R)]));
    s.behind(cut, () => s.behind(arc([0, top, 0], X, Z, R), () => { s.draw(arc([0, -1.14, 0], X, Z, R, 0, 0.5), { w: 0.7 }); s.draw(all, { w: 1.4, round: 0.5, open: 0 }); }));
    for (const x of [-0.6, 0.6]) can([x, 0.5], low, low - 0.14, 0.09);
    // what shows through the cut
    const n = s.pen.covers.length;
    s.cover(all, 1, cut);
    s.draw([...arc([0, 1.0, 0], X, Z, R * 0.94, A, B)], { w: 1, sway: 0.4 });
    if (!open) pipes();
    s.part(null);
    if (flow > 0.05) for (let i = 0; i < 10; i++) { const h = part01(t * 3 + i / 10), x = 0.28 * (i % 2 ? 1 : -1) * (0.9 + 0.2 * Math.sin(i * 2.3)); s.draw([[x, -0.9 + h * 1.7, 0.5], [x + 0.03, -0.84 + h * 1.7, 0.5], [x, -0.76 + h * 1.7, 0.5]], { w: 1.4 * flow, sway: 0 }); }
    s.hose([[0, 1.3, 0], [0, -1.1, 0]], 30, { w: 1, sway: 0 });
    for (let i = 0; i < 9; i++) s.draw([[-0.72 + (i % 3) * 0.55, 0.6 - i * 0.18, 0.4], [-0.6 + (i % 3) * 0.55, 0.6 - i * 0.18, 0.4]], { w: 0.8, sway: 0.1 });
    s.pen.covers.length = n;
    if (fire > 0.05) { s.behind([], () => flames([0, 0.4], -1.62, 0.36, 6, fire * 1.1)); }
  }
  return s.pen;
}
