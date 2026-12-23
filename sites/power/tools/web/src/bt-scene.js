// A grid battery site: rows of containers, one opened on its racks of cells, the cooling units on top, the inverter,
// the transformer and line out, the solar rows that fill it at midday and the town it feeds at night. Not to scale.
import { Mesh, spline } from '../../film/src/geom.js';
import { M, TAU, FLOOR } from '../../film/src/scene.js';
import { lineOut } from './nu-scene.js';

export const BT = { BOX: 110, RACK: 111, SAND: 112, PANEL: 113, TOWN: 114, WINDOW: 115, CELL: 120 }; // CELL..CELL+7, bottom to top
export const LEVELS = 8;
export const ROWS = [-9, -3.6, 1.8]; // the z of each row of containers; the last is the front one, opened
export const IN = spline([[-24, FLOOR + 0.3, -9], [-15, FLOOR + 0.2, -6], [-11, FLOOR + 0.2, 6.2], [8, FLOOR + 0.2, 6.2], [12.6, FLOOR + 0.2, 4], [12.6, FLOOR + 1.4, 1.2]], 8);
export const FEED = ROWS.map((z) => spline([[7.4, FLOOR + 0.5, z + 1.8], [9, FLOOR + 0.2, z + 2.2], [10.6, FLOOR + 0.2, 1], [11.4, FLOOR + 1, 0]], 8));
export const OUT = spline([[15.4, FLOOR + 1.3, 0], [17, FLOOR + 0.25, -0.6], [18, FLOOR + 0.25, -5], [18.5, -1.2, -7.4], [18.5, -1.0, -8.3]], 8);

// where the sun (or at night the moon's light) is at hour h
export function sunAt(t, h) {
  const a = (h - 6) / 12 * Math.PI, up = Math.sin(a), x = -Math.cos(a);
  if (up < 0.04) return { at: [0, -60, -55], lamp: [-22, 30, 24], tilt: 0, power: 0.42 };
  return { at: [x * 44, FLOOR - 1 + up * 21, -52], lamp: [x * 34, 9 + up * 28, 20], tilt: 0, power: 0.6 + up * 0.55 };
}

export function buildBattery() {
  const out = [], make = (part, layer = 'core', more = {}) => { const mesh = new Mesh(); out.push({ part, layer, sector: -1, mesh, ...more }); return mesh; };
  const y0 = FLOOR + 0.35, y1 = y0 + 3.3;
  ROWS.forEach((z, row) => {
    const front = row === 2, box = make('racks'), x0 = -8, x1 = 7.4;
    box.bb(x0, x1, FLOOR, y0, z - 1.5, z + 1.5, M.CONCRETE, 0.06);
    box.bb(x0, x1, y1, y1 + 0.18, z - 1.55, z + 1.55, BT.BOX, 0.05); box.bb(x0, x1, y0, y1, z - 1.5, z - 1.36, BT.BOX, 0.03);
    for (const x of [x0, x1 - 0.16]) box.bb(x, x + 0.16, y0, y1, z - 1.36, z + 1.45, BT.BOX, 0.04);
    if (front) {
      // the opened container: racks of battery modules that light from the bottom up as it charges
      const cells = make('cells');
      for (let i = 0; i < 9; i++) {
        const x = x0 + 0.4 + i * 1.65;
        for (const dx of [0, 1.34]) cells.bb(x + dx - 0.04, x + dx + 0.04, y0, y1 - 0.05, z + 0.7, z + 0.8, M.STEEL, 0.01);
        for (let k = 0; k < LEVELS; k++) {
          const y = y0 + 0.08 + k * 0.4;
          cells.bb(x + 0.04, x + 1.3, y, y + 0.33, z - 1.1, z + 0.72, BT.RACK, 0.03);
          cells.bb(x + 0.16, x + 1.18, y + 0.08, y + 0.25, z + 0.72, z + 0.76, BT.CELL + k, 0.01);
        }
      }
      const doors = make('racks', 'cover', { fades: true });
      for (let x = x0; x < x1 - 0.5; x += 2.56) { doors.bb(x + 0.02, x + 2.54, y0, y1, z + 1.45, z + 1.56, BT.BOX, 0.03); doors.cyl([x + 2.3, y0 + 1.2, z + 1.62], [x + 2.3, y0 + 2.1, z + 1.62], 0.04, M.STEEL, 8); }
    } else {
      for (let x = x0 + 0.16; x < x1 - 0.5; x += 2.54) box.bb(x + 0.02, x + 2.5, y0, y1, z + 1.3, z + 1.45, BT.BOX, 0.03);
      const gauge = make('cells');
      for (let k = 0; k < LEVELS; k++) for (const x of [x0 + 1.3, x1 - 1.5]) gauge.bb(x - 0.35, x + 0.35, y0 + 0.3 + k * 0.34, y0 + 0.55 + k * 0.34, z + 1.45, z + 1.48, BT.CELL + k, 0.005);
    }
    // cooling units on the roof, each with a fan
    for (const x of [-5, 0, 4.6]) {
      const c = make('cooling');
      c.bb(x - 1, x + 1, y1 + 0.18, y1 + 0.75, z - 1, z + 1, M.GALV, 0.06);
      c.lathe([[y1 + 0.75, 0.72], [y1 + 0.75, 0.84], [y1 + 0.95, 0.84], [y1 + 0.95, 0.72]], 0, TAU, M.STEEL, -1, 32, (y, r, a) => [x + r * Math.cos(a), y, z + r * Math.sin(a)]);
      const fan = make('cooling', 'rotor', { at: [x, y1 + 0.82, z], axis: 'y', spin: 2.4 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, u = [Math.cos(a), 0, Math.sin(a)], v = [-Math.sin(a), 0, Math.cos(a)]; fan.box([u[0] * 0.38, 0, u[2] * 0.38], [0.32, 0.02, 0.13], M.SHAFT, [u, [0, 1, 0], v], 0.008); }
      fan.cyl([0, -0.08, 0], [0, 0.1, 0], 0.14, M.STEEL, 16);
    }
  });
  // ---- the cables in, between and out
  const cable = make('cable'); cable.tube(IN, 0.11, M.BUS, 10); for (const p of FEED) cable.tube(p, 0.09, M.BUS, 8); cable.tube(OUT, 0.13, M.BUS, 10);
  // ---- the inverter cabinet
  const v = make('inverter');
  v.bb(10.8, 16, FLOOR, y0, -1.6, 1.6, M.CONCRETE, 0.08); v.bb(11.3, 15.4, y0, y0 + 2.9, -1.2, 1.2, BT.BOX, 0.08); v.bb(11.2, 15.5, y0 + 2.9, y0 + 3.1, -1.35, 1.35, M.GENPAINT, 0.05);
  for (let i = 0; i < 12; i++) v.bb(11.6 + i * 0.16, 11.66 + i * 0.16, y0 + 0.4, y0 + 2.2, 1.2, 1.24, M.INNER, 0.003);
  v.bb(14, 15, y0 + 0.3, y0 + 2.5, 1.2, 1.25, M.GENPAINT, 0.02); v.bb(14.3, 14.7, y0 + 1.9, y0 + 2.2, 1.25, 1.27, BT.CELL, 0.005);
  lineOut(make, 18.5, -9, [[18.5, -1.0, -8.3], [18.5, -1.4, -8.8]]);
  // ---- where the midday power comes from
  const s = make('solar');
  for (const x of [-30, -26, -22, -18]) for (let z = -17; z < -1; z += 2.1) { s.box([x, FLOOR + 1.5, z], [1.3, 0.04, 0.95], BT.PANEL, [[0.82, 0.57, 0], [-0.57, 0.82, 0], [0, 0, 1]], 0.015); s.cyl([x, FLOOR, z], [x, FLOOR + 1.5, z], 0.07, M.GALV, 6); }
  // ---- the town that draws on it in the evening
  const t = make('town'), lights = make('town');
  let h = 5; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
  // each building steps in as it rises, has a roof unit, and some carry a mast; windows on the front of every tier
  for (let i = 0; i < 30; i++) {
    const x = 6 + (i % 15) * 3 + rnd() * 1.4, z = -30 - Math.floor(i / 15) * 7 - rnd() * 3;
    let w = 1.1 + rnd() * 0.8, d = 1.0 + rnd() * 0.8, y0 = FLOOR;
    const tiers = 1 + Math.floor(rnd() * 2.6), total = 2.5 + rnd() * (i % 3 ? 4 : 9);
    for (let k = 0; k < tiers; k++) {
      const ht = k === tiers - 1 ? total - (total / tiers) * k : total / tiers;
      t.bb(x - w, x + w, y0, y0 + ht, z - d, z + d, BT.TOWN, 0.16);
      for (let y = y0 + 0.7; y < y0 + ht - 0.4; y += 0.85) for (let c = -w + 0.35; c < w - 0.2; c += 0.62) if (rnd() < 0.6) lights.bb(x + c - 0.14, x + c + 0.14, y, y + 0.36, z + d, z + d + 0.03, BT.WINDOW, 0.004);
      y0 += ht; w *= 0.78; d *= 0.78;
    }
    t.bb(x - w * 0.6, x + w * 0.6, y0, y0 + 0.35, z - d * 0.6, z + d * 0.6, BT.TOWN, 0.08);
    if (rnd() < 0.4) t.cyl([x, y0, z], [x, y0 + 1.6 + rnd() * 1.2, z], 0.045, M.GALV, 8);
  }
  const g = make('ground');
  g.bb(-14, 23, FLOOR - 0.3, FLOOR - 0.01, -14, 8.5, BT.SAND, 0.1);
  for (const z of [-13, 7.8]) { for (let x = -13; x <= 22; x += 2.5) g.cyl([x, FLOOR, z], [x, FLOOR + 1.1, z], 0.05, M.GALV, 6); for (const y of [0.55, 1.05]) g.cyl([-13, FLOOR + y, z], [22, FLOOR + y, z], 0.02, M.GALV, 5); }
  return out;
}
