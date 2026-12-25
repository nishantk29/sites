// A four-cylinder petrol engine with its near side cut away: pistons, rods and crankshaft, valves under a camshaft, spark
// plugs, the chain that ties top to bottom, the flywheel and the oil pan. Played, it runs slowly through its four strokes.
import { eye, arc, hull } from './pen.js';
import { sheet, sweep, part01, X, Y, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const MARKS = [[278, 200], [330, 28], [488, 150], [420, 370], [70, 262], [574, 300], [130, 424]];

const TAU = Math.PI * 2, AT = [-1.38, -0.46, 0.46, 1.38], R = 0.36, THROW = 0.34, ROD = 1.02, CRANK = -1.12, HEAD = 0.64, CAM = 1.42;
// how far into its own four strokes each cylinder is: they fire 1, 3, 4, 2
const AHEAD = [0, 0.25, 0.75, 0.5];

export function draw(when, take, only = null) {
  // two whole cycles, so the crank turns four times
  const run = (when % 1) * 2;
  const see = eye({ yaw: 0.52, pitch: 0.2, far: 26, scale: 93, at: [312, 232] });
  const s = sheet({ see, seed: 191, take, only, weight: 2.7, loose: 0.55 });
  const part = (i) => s.part(...(s.alone && only === 0 && i === 3 ? [] : [i]));
  // where a cylinder is in its cycle: 0 in, 1 squeeze, 2 bang, 3 out
  const cyc = (i) => part01(run + 0.36 + AHEAD[i]) * 4;
  const crank = (i) => (cyc(i) / 2) * TAU;
  const lift = (c, from) => { const k = part01((c - from) / 4) * 4; return k < 1 ? Math.sin(k * Math.PI) * 0.16 : 0; };

  AT.forEach((x, i) => {
    const a = crank(i), py = CRANK + THROW * Math.cos(a), pz = THROW * Math.sin(a), wrist = py + Math.sqrt(ROD * ROD - pz * pz), c = cyc(i);
    const one = !s.alone || i === 1;

    // the spark plug between them, and its spark
    if (part(2) && one) {
      const y = HEAD - 0.02;
      s.draw([[x - 0.03, y - 0.06, 0.14], [x + 0.03, y - 0.06, 0.14], [x + 0.03, y, 0.14]], { w: 0.8, sway: 0 });
      s.box([x - 0.045, y, 0.1], [x + 0.045, y + 0.22, 0.18], { w: 0.8, edge: 0.4 });
      s.box([x - 0.07, y + 0.22, 0.08], [x + 0.07, y + 0.32, 0.2], { w: 0.9, edge: 0.4 });
      s.box([x - 0.04, y + 0.32, 0.1], [x + 0.04, y + 0.62, 0.18], { w: 0.9, edge: 0.4 });
      if (s.alone) s.draw(sweep([x, y + 0.62, 0.14], [x + 0.02, y + 0.8, 0.14], [x + 0.2, y + 0.9, 0.14]), { w: 1.3 });
      if (s.alone || (c > 1.95 && c < 2.35)) for (let k = 0; k < 9; k++) { const g = (k / 9) * TAU; s.draw([0.06, k % 2 ? 0.14 : 0.2].map((r) => [x + Math.cos(g) * r, y - 0.1 + Math.sin(g) * r * 0.7, 0.14]), { w: 1.2, sway: 0 }); }
    }
    // valves: in on the left, out on the right, each pushed down by its own bump on the shaft
    if (part(1)) {
      for (const [dx, from] of [[-0.23, 0], [0.23, 3]]) {
        const v = one ? lift(c, from) : 0, y = HEAD - v;
        if (!one) continue;
        s.round({ near: [x + dx, CAM - 0.3 - v, 0.12], far: [x + dx, CAM - 0.36 - v, 0.12], u: X, v: Z, r: 0.09, wall: 0.8, small: true });
        s.spring([x + dx, CAM - 0.36 - v, 0.12], [x + dx, HEAD + 0.34, 0.12], 4, 7, 0.7);
        s.draw([[x + dx - 0.022, HEAD + 0.34, 0.12], [x + dx - 0.022, y + 0.06, 0.12]], { w: 0.7, sway: 0 }); s.draw([[x + dx + 0.022, HEAD + 0.34, 0.12], [x + dx + 0.022, y + 0.06, 0.12]], { w: 0.7, sway: 0 });
        s.round({ near: [x + dx, y + 0.05, 0.12], far: [x + dx, y, 0.12], u: X, v: Z, r: 0.06, r2: 0.14, wall: 0.95, small: true });
      }
    }
    if (!s.alone) {
      s.part(null);
      // fuel and air coming in, burnt gas going out
      const top = wrist + 0.22, room = HEAD - top;
      if (c < 1) for (let k = 0; k < 6; k++) s.dot([x - 0.26 + part01(k * 0.38) * 0.5, HEAD - 0.06 - part01(k * 0.61 + run * 6) * (room - 0.24), 0.2], 1.9);
      if (c >= 1 && c < 2) for (let k = 0; k < 6; k++) s.dot([x - 0.26 + part01(k * 0.38) * 0.5, HEAD - 0.05 - part01(k * 0.61) * (room - 0.24), 0.2], 1.9);
      if (c >= 3) for (let k = 0; k < 3; k++) s.draw(sweep([x - 0.16 + k * 0.14, top + 0.08, 0.2], [x - 0.1 + k * 0.12, top + room * 0.5, 0.2], [x + 0.08 + k * 0.05, HEAD - 0.06, 0.2]), { w: 0.6, p: [0.2, 1, 0.3] });
    }

    // the piston: rings round its top, sliding in its cylinder
    if (part(0) && one) {
      s.round({ near: [x, wrist + 0.22, 0], far: [x, wrist - 0.2, 0], u: X, v: Z, r: R - 0.02, wall: 1.3, rim: 0.9, even: true, marks: () => { for (const d of [0.13, 0.07]) s.draw(arc([x, wrist + d, 0], X, Z, R - 0.02, 0.02, 0.48), { w: 0.8, sway: 0.1 }); s.draw(arc([x, wrist - 0.07, R - 0.03], X, Y, 0.075), { w: 0.9, sway: 0 }); } });
      if (s.alone) {
        const y0 = -0.62;
        s.draw(arc([x, HEAD, 0], X, Z, R), { w: 1 });
        for (const k of [-1, 1]) s.draw([[x + k * R, HEAD, 0], [x + k * R, y0, 0]], { w: 1.3 });
        s.draw(arc([x, y0, 0], X, Z, R, 0, 0.5), { w: 1 });
      }
    }
    // the rod down to the crank
    if (part(3)) {
      const d = 0.07;
      const big = arc([x, py, pz], X, Y, 0.15); s.draw(big, { w: 1.1 }); s.draw(arc([x, py, pz], X, Y, 0.09), { w: 0.7 }); s.cover(big, 1);
      s.draw([[x - d, py + 0.12, pz], [x - d * 0.7, wrist - 0.06, 0]], { w: 1 }); s.draw([[x + d, py + 0.12, pz], [x + d * 0.7, wrist - 0.06, 0]], { w: 1 });
      s.cover([[x - d, py + 0.1, pz], [x - d * 0.7, wrist, 0], [x + d * 0.7, wrist, 0], [x + d, py + 0.1, pz], [x - d, py + 0.1, pz]], 0);
      if (s.alone) { const top = arc([x, wrist, 0], X, Y, 0.1); s.draw(top, { w: 1 }); }
    }
  });

  // the crankshaft: webs that hold each rod off to one side, with weights opposite
  if (part(3)) {
    AT.forEach((x, i) => {
      const a = crank(i);
      for (const k of [-1, 1]) {
        const xx = x + k * 0.2, p = (r, g) => [xx, CRANK + r * Math.cos(a + g), r * Math.sin(a + g)];
        const web = [p(0.46, -0.22), p(0.5, 0), p(0.46, 0.22), p(0.2, 1.2), p(0.36, 2.3), p(0.42, 2.8), p(0.42, 3.5), p(0.36, 4), p(0.2, 5.1), p(0.46, -0.22)];
        const thick = web.map(([, y, z]) => [xx + 0.08, y, z]);
        s.draw(web, { w: 0.9, sway: 0.2 }); s.behind(web, () => s.draw(hull(s.flat([...web, ...thick])), { w: 1, sway: 0.2 })); s.cover(hull(s.flat([...web, ...thick])), 1);
      }
    });
    const ends = [-1.95, ...AT.slice(0, 3).map((x) => x + 0.28), 1.66], to = [-1.58, ...AT.slice(1).map((x) => x - 0.2), 2.02];
    ends.forEach((x, i) => s.round({ near: [x, CRANK, 0], far: [to[i], CRANK, 0], u: Z, v: Y, r: 0.13, wall: 1, small: true }));
  }

  // the camshaft over the valves
  if (part(1)) {
    AT.forEach((x, i) => { if (s.alone && i !== 1) return; for (const [dx, from] of [[-0.23, 0], [0.23, 3]]) {
      const c = cyc(i), g = ((c - from - 0.5) / 4) * TAU, egg = (xx) => Array.from({ length: 25 }, (_, k) => { const b = (k / 24) * TAU, r = 0.13 + 0.15 * Math.max(0, Math.cos(b - g)) ** 4; return [xx, CAM - Math.cos(b) * r, Math.sin(b) * r + 0.12]; });
      const near = egg(x + dx - 0.06), all = hull(s.flat([...near, ...egg(x + dx + 0.06)]));
      s.draw(near, { w: 0.8, sway: 0.1 }); s.behind(near, () => s.draw(all, { w: 1.1, sway: 0.1 })); s.cover(all, 1);
    } });
    const a = s.alone ? AT[1] - 0.45 : -1.95, b = s.alone ? AT[1] + 0.45 : 1.8;
    s.round({ near: [a, CAM, 0.12], far: [b, CAM, 0.12], u: Z, v: Y, r: 0.08, wall: 1, small: true });
  }

  // the chain at the end: the wheel on the camshaft has twice the teeth, so it turns at half the speed
  part(4);
  {
    const x = -2.06, r1 = 0.2, r2 = 0.4, a = crank(0), chain = hull(s.flat([...arc([x, CRANK, 0], Z, Y, r1 + 0.05), ...arc([x, CAM, 0.12], Z, Y, r2 + 0.05)]));
    for (const [y, z, r, k, n] of [[CRANK, 0, r1, 1, 8], [CAM, 0.12, r2, 0.5, 16]]) {
      s.draw(arc([x, y, z], Z, Y, r * 0.35), { w: 0.9 });
      for (let i = 0; i < 5; i++) { const g = (i / 5) * TAU - a * k; s.draw([[x, y + Math.sin(g) * r * 0.45, z + Math.cos(g) * r * 0.45], [x, y + Math.sin(g) * r * 0.8, z + Math.cos(g) * r * 0.8]], { w: 0.7, sway: 0 }); }
      for (let i = 0; i < n; i++) { const g = (i / n) * TAU - a * k; s.draw([[x, y + Math.sin(g) * r * 0.9, z + Math.cos(g) * r * 0.9], [x, y + Math.sin(g) * (r + 0.05), z + Math.cos(g) * (r + 0.05)]], { w: 0.9, sway: 0, land: 1, lift: 1 }); }
      s.draw(arc([x, y, z], Z, Y, r * 0.88), { w: 0.8 });
    }
    s.draw(chain, { w: 1.5, sway: 0.2 }); s.cover(chain, 1);
    s.draw(hull(s.flat([...arc([x + 0.1, CRANK, 0], Z, Y, r1 + 0.05), ...arc([x + 0.1, CAM, 0.12], Z, Y, r2 + 0.05)])), { w: 0.9, sway: 0.2 });
  }

  // the flywheel at the far end, toothed for the starter motor
  part(5);
  s.round({ near: [2.06, CRANK, 0], far: [2.26, CRANK, 0], u: Z, v: Y, r: 0.78, wall: 1.3, rim: 1, even: true,
    ...(s.alone ? { bore: 0.12 } : {}),
    marks: () => { const a = crank(0); for (let i = 0; i < 44; i++) { const g = (i / 44) * TAU - a * 0.5; s.draw([[2.08, CRANK + Math.sin(g) * 0.78, Math.cos(g) * 0.78], [2.24, CRANK + Math.sin(g) * 0.78, Math.cos(g) * 0.78]], { w: 0.5, sway: 0, land: 1, lift: 1 }); } } });

  // the oil pan along the bottom, half full
  part(6);
  {
    const y0 = -1.72, y1 = -2.2, z = 0.5;
    s.draw(sweep([-1.6, y0 - 0.16, z], [-0.8, y0 - 0.13, z], [0, y0 - 0.18, z], [0.8, y0 - 0.14, z], [1.6, y0 - 0.17, z]), { w: 0.8 });
    for (let i = 0; i < 4; i++) s.draw([[-1.2 + i * 0.7, y0 - 0.26 - (i % 2) * 0.06, z], [-0.9 + i * 0.7, y0 - 0.26 - (i % 2) * 0.06, z]], { w: 0.5 });
    s.box([-1.72, y1, -z], [1.72, y0, z], { w: 1.35 });
  }
  if (s.alone) return s.pen;

  // the block and head, cut through: hatched where the metal was cut
  s.part(null);
  const cut = (x0, x1, y0, y1, gap = 0.075) => {
    const f = [[x0, y1, 0], [x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], o = { within: s.flat(f) };
    for (let k = x0 - (y1 - y0); k < x1; k += gap) s.draw([[k, y0, 0], [k + (y1 - y0), y1, 0]], { w: 0.4, sway: 0.1, ...o });
    s.draw(f, { w: 1, sway: 0.3 }); s.cover(f, 1);
  };
  const walls = [-1.86, ...AT.flatMap((x) => [x - R, x + R]), 1.86];
  for (let i = 0; i < walls.length; i += 2) cut(walls[i], walls[i + 1], -0.62, HEAD);
  AT.forEach((x) => { cut(x - 0.36, x - 0.3, HEAD, HEAD + 0.3); cut(x + 0.3, x + 0.36, HEAD, HEAD + 0.3); });
  for (let i = 0; i < walls.length; i += 2) cut(walls[i], walls[i + 1], HEAD + 0.02, HEAD + 0.3);
  AT.forEach((x) => { s.draw(arc([x, HEAD, 0], X, Z, R, 0.5, 1), { w: 0.6 }); s.draw(arc([x, -0.62, 0], X, Z, R, 0.5, 1), { w: 0.6 }); });
  // the outside: the skirt round the crank and the cover on top, seen past the cut
  s.draw([[-1.86, -0.62, 0], [-1.86, -1.72, 0]], { w: 1.1 }); s.draw([[1.86, -0.62, 0], [1.86, -1.72, 0]], { w: 1.1 });
  s.draw([[-1.86, HEAD + 0.3, 0], [-1.86, CAM + 0.2, 0], [-1.7, CAM + 0.42, 0], [1.7, CAM + 0.42, 0], [1.86, CAM + 0.2, 0], [1.86, HEAD + 0.3, 0]], { w: 1.3 });
  s.draw([[-1.7, CAM + 0.42, 0], [-1.7, CAM + 0.42, -0.6], [1.7, CAM + 0.42, -0.6], [1.7, CAM + 0.42, 0]], { w: 1 });
  s.draw([[1.86, CAM + 0.2, 0], [1.86, CAM + 0.2, -0.6], [1.7, CAM + 0.42, -0.6]], { w: 0.9 });
  s.draw([[1.86, CAM + 0.2, -0.6], [1.86, -0.3, -0.6]], { w: 1 });
  return s.pen;
}
