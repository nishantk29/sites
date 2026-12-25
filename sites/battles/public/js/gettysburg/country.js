// What stands on the ground besides the armies: worm fences along the roads and round the famous fields, the stone wall with its
// Angle, log breastworks on Culp's Hill, the boulders of Little Round Top and Devil's Den, gravestones on Cemetery Hill, barns,
// wagons behind the Union line. All of it is dressing placed by hand on real ground; none of it is in UNITS.
import { rng, poseAt, place } from '../engine/timeline.js';
import { ROADS } from './ways.js';
import { WHEAT, ORCHARDS, at, heightAt } from './land.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const RAIL = hex('#8d7f6c'), RAIL2 = hex('#a39680'), STONE = hex('#b9b1a0'), STONE2 = hex('#a39c8e'), LOG = hex('#7d6146'), SLAB = hex('#e6e0d0');

/** Fences, walls and rocks as one list of corners: place, normal, colour. */
export function buildProps() {
  const v = [], rand = rng(63);
  const tri = (a, b, c, n, col) => { for (const p of [a, b, c]) v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]); };
  const quad = (a, b, c, d, n, col) => { tri(a, b, c, n, col); tri(a, c, d, n, col); };
  // A rail or a log from a to b: its two long faces and its top.
  const beam = (a, b, r, col) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * r, nz = (dx / l) * r;
    quad([a[0] + nx, a[1], a[2] + nz], [b[0] + nx, b[1], b[2] + nz], [b[0] + nx, b[1] + r * 2, b[2] + nz], [a[0] + nx, a[1] + r * 2, a[2] + nz], [nx / r, 0.2, nz / r], col);
    quad([b[0] - nx, b[1], b[2] - nz], [a[0] - nx, a[1], a[2] - nz], [a[0] - nx, a[1] + r * 2, a[2] - nz], [b[0] - nx, b[1] + r * 2, b[2] - nz], [-nx / r, 0.2, -nz / r], col);
    quad([a[0] + nx, a[1] + r * 2, a[2] + nz], [b[0] + nx, b[1] + r * 2, b[2] + nz], [b[0] - nx, b[1] + r * 2, b[2] - nz], [a[0] - nx, a[1] + r * 2, a[2] - nz], [0, 1, 0], col);
  };
  // A stone: eight faces round six corners, each pushed in or out a little, shaded as if round.
  const rock = (x, z, r, col, squat = 0.7) => {
    const y = heightAt(x, z), k = () => 0.75 + rand() * 0.5, turn = rand() * 6.3, c = Math.cos(turn), s = Math.sin(turn);
    const P = [[k(), 0, 0], [0, 0, k()], [-k(), 0, 0], [0, 0, -k()]].map(([a, , b]) => [x + (a * c - b * s) * r, y - r * 0.1, z + (a * s + b * c) * r]), top = [x + (rand() - 0.5) * r * 0.4, y + r * squat * k(), z + (rand() - 0.5) * r * 0.4];
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], m = [(a[0] + b[0]) / 2 - x, r * 0.5, (a[2] + b[2]) / 2 - z], l = Math.hypot(...m); tri(a, top, b, m.map((q) => q / l), col); }
  };
  const along = (line, each, fn, from = 0, to = 1e9) => {
    let gone = 0, k = 0;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let s = (each - (gone % each)) % each; s < len; s += each) { const at = gone + s; if (at >= from && at <= to) fn(ax + dx * s, az + dz * s, dx, dz, k++); }
      gone += len;
    }
  };
  // A worm fence: rails laid zigzag, four high, with a crossed stake at each corner.
  const worm = (line, off, from, to) => {
    let last = null;
    along(line, 0.62, (x, z, dx, dz, k) => {
      const w = (k % 2 ? 0.13 : -0.13) + off, px = x - dz * w, pz = z + dx * w, here = [px, heightAt(px, pz), pz];
      if (last && rand() > 0.04) for (let h = 0; h < 4; h++) { const tilt = (k + h) % 2 ? 0.03 : 0; beam([last[0], last[1] + 0.05 + h * 0.1 + tilt, last[2]], [here[0], here[1] + 0.05 + h * 0.1 + 0.03 - tilt, here[2]], 0.02, h % 2 ? RAIL : RAIL2); }
      beam([px - 0.07, here[1], pz], [px + 0.07, here[1] + 0.5, pz], 0.014, RAIL);
      last = here;
    }, from, to);
  };
  const ring = (poly) => poly.flatMap((p) => p).concat(poly[0]);
  worm(ROADS[2], 0.75, 4, 78); worm(ROADS[2], -0.75, 4, 78);          // the Emmitsburg road, both sides
  worm(ROADS[0], 0.75, 9, 60); worm(ROADS[0], -0.75, 9, 60);          // the Chambersburg pike
  worm([-28.2, -47, -26.4, -40, -25.2, -33, -24.6, -28], 0, 0, 99);   // the field edge on McPherson's Ridge
  worm([-22, -46, -20.4, -38, -19.6, -30], 0, 0, 99);
  worm(ring(WHEAT), 0, 0, 99); for (const o of ORCHARDS.slice(0, 2)) worm(ring(o), 0, 0, 99);
  worm([4, -52, 14, -51, 22, -50], 0, 0, 99); worm([-12, 18, -11, 30], 0, 0, 99); worm([-9, 36.5, -3, 39.5], 0, 0, 99);
  // The stone wall on Cemetery Ridge and its corner, the Angle; a lower one before Little Round Top.
  for (const wall of [[2.3, 4.2, 2.5, 9.2, 0.9, 9.5, 0.7, 14.6, 0.4, 17.6], [-0.9, 49.6, -1.3, 52.5, -1.0, 55.4]]) {
    along(wall, 0.24, (x, z) => { rock(x + (rand() - 0.5) * 0.08, z, 0.2 + rand() * 0.07, rand() < 0.5 ? STONE : STONE2, 1.3); if (rand() < 0.6) rock(x + (rand() - 0.5) * 0.2, z + 0.1, 0.13, STONE2, 0.9); });
  }
  // Log breastworks on Culp's Hill, three logs high.
  for (const [cx, cz, a, w] of [[27.3, -4.2, 60, 8], [29.2, 4.6, 72, 13]]) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), fx = s * 0.9, fz = -c * 0.9;
    for (let u = -w / 2; u < w / 2; u += 1.1) for (let h = 0; h < 3; h++) { const p = (q) => { const x = cx + c * q + fx, z = cz + s * q + fz; return [x, heightAt(x, z) + h * 0.13, z]; }; beam(p(u - 0.05 * h), p(u + 1.15), 0.065, LOG); }
  }
  const lrt = at(39.7922, -77.2372), den = at(39.7915, -77.2422), hill = at(39.8218, -77.2284);
  for (let i = 0; i < 260; i++) rock(lrt.x - 2.6 + rand() * 4.2, lrt.z + (rand() - 0.5) * 8, 0.14 + rand() * rand() * 0.42, rand() < 0.5 ? STONE : STONE2, 0.55);
  for (let i = 0; i < 120; i++) rock(den.x + (rand() - 0.5) * 4, den.z + (rand() - 0.5) * 5, 0.2 + rand() * rand() * 0.7, rand() < 0.5 ? STONE : STONE2, 0.6);
  for (let i = 0; i < 200; i++) { const x = (rand() - 0.5) * 130, z = (rand() - 0.5) * 126; rock(x, z, 0.12 + rand() * 0.2, STONE2); }
  // Evergreen Cemetery: rows of white stones.
  for (let i = 0; i < 64; i++) { const x = hill.x - 1.6 + (i % 8) * 0.45 + rand() * 0.1, z = hill.z + 0.8 + Math.floor(i / 8) * 0.5, y = heightAt(x, z); beam([x - 0.08, y, z], [x + 0.08, y, z], 0.02 + rand() * 0.01, SLAB); quad([x - 0.08, y, z + 0.02], [x + 0.08, y, z + 0.02], [x + 0.08, y + 0.26, z + 0.02], [x - 0.08, y + 0.26, z + 0.02], [0, 0.2, 1], SLAB); }
  return new Float32Array(v);
}

// Barns beside the farms that had them: [lat, lon, width, depth, height, turn, wall, roof].
export const BARNS = [
  [39.8024, -77.2520, 1.5, 1, 1.2, 30, '#a8402f', '#6f6a66'], [39.8014, -77.2418, 1.6, 1.1, 1.3, 80, '#a8402f', '#77716a'], [39.8103, -77.2402, 1.7, 1.1, 1.3, 30, '#b0473a', '#6f6a66'],
  [39.7957, -77.2500, 1.5, 1, 1.1, 20, '#c9bda3', '#77716a'], [39.8266, -77.2204, 1.5, 1, 1.2, 0, '#efe6d2', '#6f6a66'], [39.8157, -77.2440, 1.4, 1, 1.1, 10, '#efe6d2', '#77716a'], [39.8381, -77.2515, 1.8, 1.1, 1.4, 20, '#c9bda3', '#6f6a66'],
].map(([lat, lon, ...rest]) => { const p = at(lat, lon); return [p.x, p.z, ...rest]; });

// Wagons and ambulances on the roads behind the Union line, each with its team: [kind, x, z, facing, luck].
export const SCENERY = (() => {
  const out = [], rand = rng(9);
  for (const [x, z, a] of [[10.2, 22, 0.1], [10.6, 26.5, 0.1], [11.4, 33, 0.15], [9.6, 43, -0.2], [12.6, 37.5, -0.3], [27, 17.5, -0.75], [30.4, 20.6, -0.75], [8.2, 9.5, 0.2], [8.6, 14, 0.1], [15, -2, 2.4]]) {
    out.push(['wagon', x, z, a, rand()]);
    for (const k of [-0.3, 0.3]) out.push(['horse', x + Math.sin(a) * 1.75 + Math.cos(a) * k, z - Math.cos(a) * 1.75 + Math.sin(a) * k, a, rand()]);
  }
  return out;
})();

/** When each patch of ground was first walked over by a division: whole seconds of the battle, 255 for never. Two cells to the field unit. */
export function trodden(army, W = 288, H = 280) {
  const first = new Uint8Array(W * H).fill(255), spot = [0, 0];
  for (const u of army) {
    if (u.kind === 'gun') continue;
    let was = null;
    for (let t = 0; t <= 169; t += 0.5) {
      const p = poseAt(u.keys, t);
      if (Math.abs(p.z) > 200) { was = null; continue; }
      if (was && Math.hypot(p.x - was.x, p.z - was.z) > 0.08) for (let a = 0; a <= 1; a += 0.45 / Math.max(1, p.w)) for (let b = 0; b <= 1; b += 0.25) {
        place(p, a, b, spot); const i = Math.floor((spot[0] + 72) * 2), j = Math.floor((spot[1] + 70) * 2);
        if (i >= 0 && j >= 0 && i < W && j < H && first[j * W + i] === 255) first[j * W + i] = Math.min(253, Math.ceil(t));
      }
      was = p;
    }
  }
  return { first, W, H };
}
