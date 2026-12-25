// A fridge freezer with its near side taken off: compressor, condenser, narrow tube, cold coils, fan, door seal, drip pan.
// Played, the doors shut and the coil slides home, the refrigerant goes round, and it comes apart again.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[420, 424], [542, 196], [450, 402], [412, 108], [294, 62], [76, 262], [222, 420]];

const TAU = Math.PI * 2, D = 0.95;

export function draw(when, take, only = null) {
  const t = when % 1;
  const out = 1 - span(t, 0.03, 0.2) + span(t, 0.8, 0.97), go = span(t, 0.22, 0.28) - span(t, 0.72, 0.78);
  const see = eye({ yaw: -0.4, pitch: 0.16, far: 26, scale: 84 + 4 * (1 - out), at: [318 + 6 * (1 - out), 240] });
  const s = sheet({ see, seed: 71, take, only, weight: 2.8, loose: 0.6 });
  const run = t * 6, live = s.alone ? 1 : go;
  // inside measures: L is the open front, R the back wall; the freezer sits above the shelf at `mid`
  const L = -1.1, R = 0.85, top = 2.42, mid = 1.0, low = -1.62, base = -2.36, wall = 0.17;
  const dx = L - 0.1 - out * 0.85, back = R + wall + 0.12 + out * 0.95;

  const flow = (path, n, w = 2) => { for (let i = 0; i < n; i++) s.dot(at(path, part01(i / n + run)), w); };
  function at(path, k) {
    const f = k * (path.length - 1), i = Math.min(Math.floor(f), path.length - 2), g = f - i;
    return path[i].map((v, j) => v + (path[i + 1][j] - v) * g);
  }

  // doors: a slab each, the inner face with its rubber seal and shelves of bottles
  s.part(5);
  const slab = (y0, y1, fill) => {
    const x1 = dx, x0 = dx - 0.3, z = D + wall;
    fill(x1);
    const seal = bend([[x1 + 0.05, y0 + 0.08, z - 0.08], [x1 + 0.05, y1 - 0.08, z - 0.08], [x1 + 0.05, y1 - 0.08, -z + 0.08], [x1 + 0.05, y0 + 0.08, -z + 0.08]], 0.1, true);
    const seal2 = bend([[x1 + 0.05, y0 + 0.18, z - 0.18], [x1 + 0.05, y1 - 0.18, z - 0.18], [x1 + 0.05, y1 - 0.18, -z + 0.18], [x1 + 0.05, y0 + 0.18, -z + 0.18]], 0.08, true);
    s.draw(seal, { w: 1.5 }); s.draw(seal2, { w: 0.7 });
    s.draw([[x1 + 0.06, y0 + 0.1, z - 0.06], [x1 + 0.06, y1 - 0.1, z - 0.06]], { w: 1.6, sway: 0.2 });
    s.box([x0, y0, -z], [x1, y1, z], { w: 1.25 });
    s.draw(bend([[x0, y0 + (y1 - y0) * 0.3, z - 0.1], [x0 - 0.13, y0 + (y1 - y0) * 0.3, z - 0.1], [x0 - 0.13, y0 + (y1 - y0) * 0.75, z - 0.1], [x0, y0 + (y1 - y0) * 0.75, z - 0.1]], 0.06), { w: 1.3 });
  };
  const bottle = (x, y, z, r, h) => {
    const n = h * 0.3;
    s.draw(arc([x, y + h, z], X, Z, r * 0.42), { w: 0.7 });
    s.draw(sweep([x + r, y, z], [x + r, y + h - n * 1.5, z], [x + r * 0.42, y + h - n * 0.7, z], [x + r * 0.42, y + h, z]), { w: 0.95 });
    s.draw(sweep([x - r, y, z], [x - r, y + h - n * 1.5, z], [x - r * 0.42, y + h - n * 0.7, z], [x - r * 0.42, y + h, z]), { w: 0.8 });
    s.draw([[x - r, y + h * 0.22, z], [x + r, y + h * 0.22, z]], { w: 0.5 }); s.draw([[x - r, y + h * 0.5, z], [x + r, y + h * 0.5, z]], { w: 0.5 });
    s.cover([[x - r, y, z], [x - r, y + h * 0.6, z], [x - r * 0.42, y + h, z], [x + r * 0.42, y + h, z], [x + r, y + h * 0.6, z], [x + r, y, z], [x - r, y, z]], 1);
  };
  const bin = (x, y, items) => {
    s.box([x + 0.06, y, -D + 0.2], [x + 0.36, y + 0.2, D - 0.2], { w: 0.85 });
    for (const [z, r, h] of items) bottle(x + 0.2, y + 0.02, z, r, h);
  };
  slab(mid + 0.02, top + wall, (x) => bin(x, mid + 0.4, [[0.5, 0.1, 0.35], [0.1, 0.1, 0.42]]));
  // Close up, one door is enough to see the seal.
  if (!s.alone) slab(low - wall, mid - 0.04, (x) => { bin(x, -1.35, [[0.45, 0.12, 0.85], [0.05, 0.12, 0.9], [-0.4, 0.11, 0.7]]); bin(x, -0.1, [[0.4, 0.1, 0.42], [0, 0.1, 0.5]]); });

  // condenser: a long pipe folded back and forth, tied to thin wires, on the back of the cabinet
  s.part(1);
  const zig = [], c1 = 2.1, c0 = s.alone ? 0.57 : -1.35, rows = s.alone ? 5 : 10;
  for (let i = 0; i < rows; i++) {
    const y = c1 - ((c1 - c0) * i) / (rows - 1), side = i % 2 ? -1 : 1, z = 0.8;
    zig.push([back, y, -side * z], [back, y, side * z]);
    if (i < rows - 1) { const h = (c1 - c0) / (rows - 1) / 2; for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; zig.push([back, y - h + Math.cos(a) * h, side * (z + Math.sin(a) * h)]); } }
  }
  if (live > 0.1) flow(zig, 26, 2.2);
  s.hose(zig, 6.5);
  for (let i = 0; i < 15; i++) { const z = -0.76 + i * 0.1086; s.draw([[back + 0.03, c1 + 0.08, z], [back + 0.03, c0 - 0.08, z]], { w: 0.42, sway: 0.2 }); }
  if (live > 0.3) for (let i = 0; i < 4; i++) { const y = s.alone ? 0.7 + i * 0.36 : 0.1 + i * 0.52, k = 0.05 * Math.sin(TAU * (run + i / 4)); s.draw(sweep([back + 0.2, y, 0.1], [back + 0.34, y + 0.08 + k, 0.1], [back + 0.48, y - 0.02 - k, 0.1], [back + 0.62, y + 0.08, 0.1]), { w: 0.8, p: [0.2, 1, 0.3] }); }

  // compressor: a sealed steel pot on rubber feet
  s.part(0);
  const cx = 0.62, cy = -2.0, cz = 0.42;
  const ring = (y, r) => arc([cx, y, cz], X, Z, r);
  s.draw(sweep([cx - 0.14, cy + 0.34, cz], [cx, cy + 0.4, cz], [cx + 0.14, cy + 0.34, cz]), { w: 0.5 });
  s.draw(arc([cx, cy, cz], X, Z, 0.42, 0, 0.5), { w: 1.2 }); s.draw(arc([cx, cy - 0.05, cz], X, Z, 0.44, 0, 0.5), { w: 0.9 });
  const dome = sweep([cx - 0.42, cy, cz], [cx - 0.4, cy + 0.2, cz], [cx - 0.26, cy + 0.36, cz], [cx, cy + 0.42, cz], [cx + 0.26, cy + 0.36, cz], [cx + 0.4, cy + 0.2, cz], [cx + 0.42, cy, cz]);
  const pot = [[cx - 0.4, cy, cz], [cx - 0.38, cy - 0.2, cz], ...arc([cx, cy - 0.2, cz], X, Z, 0.36, 0.5, 0), [cx + 0.38, cy - 0.2, cz], [cx + 0.4, cy, cz]];
  s.draw(dome, { w: 1.3 }); s.draw(pot, { w: 1.3 });
  s.box([cx + 0.3, cy - 0.08, cz + 0.3], [cx + 0.5, cy + 0.14, cz + 0.42], { w: 0.9 });
  s.cover([...dome, ...[...pot].reverse()]);
  if (s.alone || go > 0.3) for (const k of [0, 1]) { const j = 0.02 * Math.sin(TAU * (run * 4 + k / 2)); s.draw(sweep([cx - 0.52 - k * 0.1, cy + 0.2 + j, cz], [cx - 0.56 - k * 0.1, cy + 0.02, cz], [cx - 0.52 - k * 0.1, cy - 0.16 - j, cz]), { w: 0.7, p: [0.2, 1, 0.2] }); }
  for (const x of [cx - 0.3, cx + 0.3]) s.draw([[x, cy - 0.16, cz + 0.2], [x, base - 0.02, cz + 0.2]], { w: 2, sway: 0.2, land: 1, lift: 1 });
  // hot gas out to the top of the condenser, along the back
  const hot = sweep([cx + 0.2, cy + 0.36, cz - 0.1], [cx + 0.26, cy + 0.6, cz - 0.1], [back - 0.05, cy + 0.72, -0.5], [back, cy + 1.1, -0.98], [back, 0.5, -1.02], [back, c1 - 0.2, -1.0], zig[0]);
  const lead = s.alone ? hot.slice(0, 13) : hot;
  if (live > 0.1) flow(lead, s.alone ? 2 : 6, 2.2);
  s.hose(lead, 6);

  // the narrow tube: from the foot of the condenser, a few loops, up to the cold coils
  s.part(2);
  const e0 = [R - 0.2, 1.12, 0.55], end = zig[zig.length - 1];
  const loops = []; for (let i = 0; i <= 72; i++) { const a = (i / 72) * 4 * TAU; loops.push([R + 0.42 + out * 0.32 + Math.cos(a) * 0.16, -1.42 + i * 0.004, 0.75 + Math.sin(a) * 0.16]); }
  const thin = [...sweep(end, [back - 0.05, -1.52, 0.95], loops[0]), ...loops, ...sweep(loops[loops.length - 1], [R + 0.3, -0.6, 0.72], [R + 0.27, 0.4, 0.62], [R + 0.2, 1.0, 0.56], e0)];
  const tube = s.alone ? thin.slice(0, 104) : thin;
  if (live > 0.1) flow(tube, s.alone ? 4 : 9, 1.6);
  s.draw(tube, { w: 1.05, p: [1, 1, 1], sway: 0.3 });

  // cold coils behind the freezer's back panel, with fins
  s.part(3);
  const cold = [], ex = R - 0.2;
  for (let i = 0; i < 6; i++) {
    const y = 1.16 + i * 0.17, side = i % 2 ? 1 : -1, z = 0.62;
    cold.push([ex, y, -side * z], [ex, y, side * z]);
    if (i < 5) for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; cold.push([ex, y + 0.085 - Math.cos(a) * 0.085, side * (z + Math.sin(a) * 0.085)]); }
  }
  if (live > 0.1) flow(cold, 16, 2);
  s.hose(cold, 6);
  for (let i = 0; i < 17; i++) { const z = -0.56 + i * 0.07; s.draw([[ex - 0.02, 1.08, z], [ex - 0.02, 2.1, z]], { w: 0.42, sway: 0.2 }); }
  // the wide pipe that takes the gas home to the compressor
  const home = sweep(cold[cold.length - 1], [ex + 0.05, 2.12, -0.75], [R + 0.26, 1.9, -0.8], [R + 0.26, 0.4, -0.6], [R + 0.26, -1.2, -0.2], [cx + 0.02, -1.45, 0.2], [cx - 0.05, cy + 0.4, cz]);
  const away = s.alone ? home.slice(0, 18) : home;
  if (live > 0.1) flow(away, s.alone ? 2 : 8, 2.2);
  s.hose(away, 7);

  // fan, duct and flap
  s.part(4);
  const fx = R - 0.55, fy = 2.0;
  for (let i = 0; i < 4; i++) { const a = (i / 4 + run * 5) * TAU, p = (r, g) => [fx, fy + Math.cos(a + g) * r, Math.sin(a + g) * r]; s.draw(sweep(p(0.05, 0), p(0.18, 0.5), p(0.27, 0.35), p(0.24, 0), p(0.05, 0)), { w: 0.85, sway: 0.1 }); }
  s.draw(arc([fx, fy, 0], Y, Z, 0.05), { w: 0.8 }); s.draw(arc([fx, fy, 0], Y, Z, 0.31), { w: 1.05 });
  s.draw([[fx, mid + 0.02, D], [fx, top - 0.1, D], [fx, top - 0.1, -D]], { w: 0.75 }); s.draw([[fx, mid + 0.02, D], [fx, mid + 0.02, -D], [fx, top - 0.1, -D]], { w: 0.5 });
  // the flap in the floor of the freezer, tipping open over the duct
  const tip = 0.5 + 0.35 * live, fl = [R - 0.5, mid - 0.18, 0];
  s.draw([[fl[0], fl[1], 0.3], [fl[0] + Math.cos(tip) * 0.34, fl[1] - Math.sin(tip) * 0.34, 0.3], [fl[0] + Math.cos(tip) * 0.34, fl[1] - Math.sin(tip) * 0.34, -0.3], [fl[0], fl[1], -0.3], [fl[0], fl[1], 0.3]], { w: 1.1 });
  if (live > 0.15) {
    const puff = (path, i) => { const k = part01(run * 1.5 + i * 0.29), a = path.slice(Math.floor(k * path.length * 0.7), Math.floor((k * 0.7 + 0.3) * path.length)); if (a.length > 3) s.draw(a, { w: 0.85 * live, p: [0.2, 1, 0.3], sway: 0.3 }); };
    puff(sweep([fx - 0.1, fy + 0.12, 0.1], [-0.2, fy + 0.2, 0.2], [-0.8, fy + 0.05, 0.2], [-0.95, fy - 0.45, 0.2]), 0);
    puff(sweep([fx - 0.1, fy - 0.1, 0.1], [-0.2, fy - 0.05, 0.2], [-0.6, fy - 0.3, 0.2], [-0.5, fy - 0.7, 0.2]), 1);
    if (!s.alone) puff(sweep([R - 0.16, mid - 0.3, 0.2], [R - 0.18, 0.1, 0.2], [0.1, 0.05, 0.2], [-0.7, 0.15, 0.2], [-0.95, -0.4, 0.2]), 2);
    if (!s.alone) puff(sweep([R - 0.16, 0.3, 0.2], [R - 0.18, -0.6, 0.2], [0.1, -0.62, 0.2], [-0.7, -0.55, 0.2], [-0.95, -1.0, 0.2]), 3);
  }

  // defrost: a heater under the cold coils, a drain down the back, a pan over the warm compressor
  s.part(6);
  s.draw(bend([[ex - 0.1, 1.07, D - 0.2], [ex - 0.1, 1.07, -D + 0.2], [ex + 0.06, 1.07, -D + 0.2], [ex + 0.06, 1.07, D - 0.2]], 0.05), { w: 1.3 });
  const drain = sweep([ex + 0.1, 1.0, 0], [R + 0.08, 0.8, 0.1], [R + 0.08, -0.4, 0.2], [R + 0.05, -1.5, 0.3], [0.1, -1.9, 0.3], [-0.2, -2.05, 0.3]);
  for (let i = 0; i < 3; i++) s.dot(at(drain, part01(i / 3 + run * 0.5)), 1.8);
  s.hose(drain, 4);
  s.box([-0.75, -2.3, -0.4], [0.05, -2.14, 0.72], { w: 1.05 });
  if (s.alone) return s.pen;

  // food, shelves and the cabinet with its near side off
  s.part(null);
  const shelf = (y, x1 = R - 0.02) => { s.draw([[L + 0.1, y, D], [x1, y, D]], { w: 1.05 }); s.draw([[L + 0.1, y - 0.04, D], [x1, y - 0.04, D]], { w: 0.5 }); s.draw([[L + 0.1, y, D], [L + 0.1, y, -D], [x1, y, -D]], { w: 0.55 }); };
  // freezer: two tubs and a bag; fridge: a pan, a bowl of fruit, a jug, and a drawer of greens
  s.box([-0.85, mid + 0.04, 0.1], [-0.35, mid + 0.34, 0.7], { w: 0.85 }); s.box([-0.8, mid + 0.34, 0.15], [-0.4, mid + 0.58, 0.65], { w: 0.85 });
  for (const [x, z, r] of [[-0.62, 0.35, 0.13], [-0.4, 0.4, 0.13], [-0.52, 0.5, 0.12]]) { const o = arc([x, 0.16 + r * 1.6 + (z === 0.5 ? 0.1 : 0), z], X, Y, r); s.draw(o, { w: 0.85, round: 0.6, open: 0 }); s.cover(o, 1); }
  const bowl = sweep([-0.92, 0.34, 0.4], [-0.84, 0.14, 0.4], [-0.62, 0.06, 0.4], [-0.4, 0.06, 0.4], [-0.18, 0.14, 0.4], [-0.1, 0.34, 0.4]);
  s.draw(bowl, { w: 1.05 }); s.draw([[-0.92, 0.34, 0.4], [-0.1, 0.34, 0.4]], { w: 0.8 }); s.cover(bowl, 1);
  bottle(0.2, 0.06, 0.3, 0.13, 0.62);
  s.round({ near: [-0.5, -0.3, 0.3], far: [-0.5, -0.58, 0.3], r: 0.34, u: X, v: Z, wall: 1 }); s.draw(arc([-0.5, -0.22, 0.3], X, Z, 0.07), { w: 0.9 });
  s.box([0.0, -0.58, 0.1], [0.45, -0.2, 0.6], { w: 0.85 });
  s.box([L + 0.14, low + 0.04, -0.7], [R - 0.1, low + 0.56, D - 0.1], { w: 0.95 });
  s.draw([[L + 0.6, low + 0.42, D - 0.09], [R - 0.6, low + 0.42, D - 0.09]], { w: 1.1 });
  shelf(0.02); shelf(-0.62); shelf(low + 0.62);
  // walls: an inner and an outer line, filled with insulation strokes
  const T = top + wall, W = R + wall, B = low - wall;
  const hatch = (a, b, n) => { for (let i = 0; i < n; i++) { const k = (i + 0.4) / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; s.draw([[x, y, D], [x + 0.1, y + 0.1, D]], { w: 0.5, sway: 0.2 }); } };
  hatch([L, top + 0.03], [W - 0.1, top + 0.03], 20); hatch([R + 0.03, low], [R + 0.03, top], 36); hatch([L, B + 0.03], [R, B + 0.03], 18); hatch([L, mid - 0.13], [R - 0.62, mid - 0.13], 12);
  s.draw([[L, top, D], [R, top, D]], { w: 0.95 }); s.draw([[R, top, D], [R, low, D]], { w: 0.95 }); s.draw([[R, low, D], [L, low, D]], { w: 0.95 });
  s.draw([[L, mid, D], [R - 0.55, mid, D]], { w: 0.95 }); s.draw([[L, mid - 0.16, D], [R - 0.55, mid - 0.16, D]], { w: 0.95 });
  s.draw([[L, B, D], [L, T, D]], { w: 1.4 }); s.draw([[L, T, D], [W, T, D]], { w: 1.6 }); s.draw([[W, T, D], [W, B + 0.6, D]], { w: 1.6 }); s.draw([[W, B, D], [L, B, D]], { w: 1.4 });
  s.draw([[L, B, D], [L, base, D], [W, base, D]], { w: 1.4 });
  for (const y of [top, mid, low]) s.draw([[L, y, D], [L, y, -D]], { w: 0.6 });
  s.draw([[L, T, D], [L, T, -D], [W, T, -D], [W, T, D]], { w: 0.9 });
  s.draw([[W, T, -D], [W, base, -D], [W, base, D]], { w: 0.6 });
  s.draw([[L, T, -D], [L, low, -D], [R, low, -D]], { w: 0.5 });
  return s.pen;
}
