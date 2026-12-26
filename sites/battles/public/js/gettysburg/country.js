// What stands on the ground besides the armies: worm fences along the roads and round the famous fields, the stone wall with its
// Angle, log breastworks on Culp's Hill, the boulders of Little Round Top and Devil's Den, gravestones on Cemetery Hill, barns,
// wagons behind the Union line. All of it is dressing placed by hand on real ground; none of it is in UNITS.
import { rng, poseAt, place } from '../engine/timeline.js';
import { ROADS, LANES } from './ways.js';
import { WHEAT, ORCHARDS, BUILDINGS, at, heightAt, inside } from './land.js';
import { GROW } from './paint.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const RAIL = hex('#8d7f6c'), RAIL2 = hex('#a39680'), STONE = hex('#b9b1a0'), STONE2 = hex('#a39c8e'), LOG = hex('#7d6146'), SLAB = hex('#e6e0d0'), CANVAS = hex('#f1ead8'), CANVAS2 = hex('#d9d0ba');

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
  // A stone: four corners at the ground, each pushed in or out a little, a shoulder with twice as many, and a flattish top, shaded as if round.
  const rock = (x, z, r, col, squat = 0.7) => {
    const y = heightAt(x, z), k = () => 0.75 + rand() * 0.5, turn = rand() * 6.3, c = Math.cos(turn), s = Math.sin(turn);
    const P = [[k(), 0, 0], [0, 0, k()], [-k(), 0, 0], [0, 0, -k()]].map(([a, , b]) => [x + (a * c - b * s) * r, y - r * 0.1, z + (a * s + b * c) * r]), top = [x + (rand() - 0.5) * r * 0.4, y + r * squat * k() * 0.86, z + (rand() - 0.5) * r * 0.4], n = 7;
    const ring = (wide, up) => Array.from({ length: n }, (_, i) => { const u = (i / n) * 4, a = P[u | 0], b = P[((u | 0) + 1) % 4], q = u % 1, round = 1 + 0.35 * q * (1 - q) * 4; return [x + (a[0] + (b[0] - a[0]) * q - x) * wide * round, y + (top[1] - y) * up - r * 0.1 * (1 - up), z + (a[2] + (b[2] - a[2]) * q - z) * wide * round]; });
    const low = ring(0.92, 0), mid = ring(0.96, 0.45), high = ring(0.62, 0.9);
    const corner = (p) => { const nx = p[0] - x, ny = p[1] - y - r * 0.05, nz = p[2] - z, l = Math.hypot(nx, ny, nz) || 1; v.push(p[0], p[1], p[2], nx / l, ny / l, nz / l, col[0], col[1], col[2]); };
    for (let i = 0; i < n; i++) { const e = (i + 1) % n; for (const p of [low[i], mid[i], mid[e], low[i], mid[e], low[e], mid[i], high[i], high[e], mid[i], high[e], mid[e], high[i], top, high[e]]) corner(p); }
  };
  // A boulder: rings of corners from the ground to a flattish top, each pushed in or out, shaded as one rounded mass. Few and large.
  const boulder = (x, z, r, squat = 0.75) => {
    const y = heightAt(x, z) - r * 0.2, n = 9, turn = rand() * 6.3, h = r * squat * 1.25, k0 = 0.9 + rand() * 0.2, tone = (rand() < 0.5 ? STONE : STONE2).map((q) => q * k0);
    const rings = [[0.92, 0], [1.02, 0.34], [0.8, 0.74], [0.42, 0.97]].map(([wide, up]) => Array.from({ length: n }, (q, i) => { const a = turn + (i / n) * 6.283, k = wide * (0.86 + rand() * 0.28); return [x + Math.cos(a) * r * k, y + h * up * (0.92 + rand() * 0.16), z + Math.sin(a) * r * k * 0.82]; }));
    const top = [x, y + h, z], corner = (p) => { const nx = p[0] - x, ny = (p[1] - y - h * 0.3) * 1.3, nz = p[2] - z, l = Math.hypot(nx, ny, nz) || 1; v.push(p[0], p[1], p[2], nx / l, ny / l, nz / l, tone[0], tone[1], tone[2]); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let q = 0; q < 3; q++) for (const p of [rings[q][i], rings[q][j], rings[q + 1][j], rings[q][i], rings[q + 1][j], rings[q + 1][i]]) corner(p); for (const p of [rings[3][i], rings[3][j], top]) corner(p); }
  };
  // A wall tent: canvas sides and a ridge.
  const tent = (x, z, a, w = 1.3, d = 1.7, h = 1.05) => {
    const c = Math.cos(a), s = Math.sin(a), y = heightAt(x, z) - 0.03, P = (u, v, e) => [x + c * u - s * v, y + e, z + s * u + c * v], e = h * 0.5;
    for (const k of [-1, 1]) { quad(P(k * w / 2, -d / 2, 0), P(k * w / 2, d / 2, 0), P(k * w / 2, d / 2, e), P(k * w / 2, -d / 2, e), [c * k, 0.2, s * k], CANVAS2); quad(P(k * w / 2, -d / 2, e), P(k * w / 2, d / 2, e), P(0, d / 2, h), P(0, -d / 2, h), [c * k * 0.6, 0.8, s * k * 0.6], CANVAS);
      quad(P(-w / 2, k * d / 2, 0), P(w / 2, k * d / 2, 0), P(w / 2, k * d / 2, e), P(-w / 2, k * d / 2, e), [-s * k, 0.2, c * k], k > 0 ? CANVAS2 : CANVAS); tri(P(-w / 2, k * d / 2, e), P(w / 2, k * d / 2, e), P(0, k * d / 2, h), [-s * k, 0.2, c * k], k > 0 ? CANVAS2 : CANVAS); }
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
      const down = last && rand() < 0.09; // a panel pulled down: its rails lie where they dropped
      if (down) for (let h = 0; h < 3; h++) { const ox = (rand() - 0.5) * 0.5, oz = (rand() - 0.5) * 0.5; beam([last[0] + ox, last[1] + 0.01, last[2] + oz], [here[0] + ox * 0.3, here[1] + 0.01 + (h === 2 ? 0.16 : 0), here[2] - oz], 0.02, h % 2 ? RAIL : RAIL2); }
      if (last && !down) for (let h = 0; h < 4; h++) { const tilt = (k + h) % 2 ? 0.03 : 0; beam([last[0], last[1] + 0.05 + h * 0.1 + tilt, last[2]], [here[0], here[1] + 0.05 + h * 0.1 + 0.03 - tilt, here[2]], 0.02, h % 2 ? RAIL : RAIL2); }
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
  // Little Round Top's bare west face and Devil's Den below it: great grey boulders, with room for men between them.
  for (let i = 0; i < 26; i++) boulder(lrt.x - 4.6 + rand() * 4.4, lrt.z + (rand() - 0.5) * 8.5, 0.45 + rand() * rand() * 0.9, 0.7 + rand() * 0.4);
  for (let i = 0; i < 16; i++) boulder(den.x + (rand() - 0.5) * 4.5, den.z + (rand() - 0.5) * 5, 0.6 + rand() * rand() * 1.3, 0.8 + rand() * 0.5);
  for (let i = 0; i < 60; i++) rock(lrt.x - 4.6 + rand() * 5, lrt.z + (rand() - 0.5) * 9, 0.1 + rand() * 0.16, STONE2, 0.5);
  // Field hospitals behind each army: Union tents east of Cemetery Ridge, Confederate ones by the pike on Seminary Ridge.
  tent(9.6, 11.2, 0.3); tent(11.1, 12.4, 0.2); tent(10.2, 14.0, 0.4); tent(-9.4, -28.4, 0.5); tent(-8.2, -27.2, 0.4);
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
  // Cattle at the Culp farm, and people of the town who stayed: at their doors on Baltimore Street as the army falls back past them.
  for (const [x, z, a] of [[26.3, -16.4, 0.4], [27.2, -15.6, 2.2], [26.0, -14.6, 4.1], [27.6, -17.2, 5.2]]) out.push(['cow', x, z, a, rand()]);
  for (const [kind, x, z, a] of [['townswoman', 8.55, -15.6, 1.4], ['townsman', 8.5, -16.3, 1.2], ['townswoman', 10.6, -13.2, -1.5], ['townsman', 10.65, -17.9, -1.3], ['townswoman', 8.5, -11.9, 1.6], ['townsman', 10.6, -10.4, -1.2]]) out.push([kind, x, z, a, rand()]);
  return out;
})();

// Where the reader stands for a while, and so where the grass is drawn blade by blade: [x, z, reach].
const STANDS = [[-26, -41, 17], [-21, -37, 12], [8, -46, 13], [10, -15, 11], [12.5, -8, 12], [1, 10, 15], [-8, 11, 15], [-16.5, 13, 13], [-13.5, 41, 12], [-9, 45, 10], [-1.5, 52.5, 10], [28, -4, 10], [27.6, 4.6, 10], [-14, -33, 14]];
// Nothing grows in the wheel tracks: the stretches of road and lane that come near one stand, and whether a place is clear of them.
const TRACKS = [...ROADS, ...LANES].flatMap((w) => Array.from({ length: w.length / 2 - 1 }, (_, i) => w.slice(i * 2, i * 2 + 4)));
const gap = ([ax, az, bx, bz], x, z) => { const dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * u - x, az + dz * u - z); };
/** Standing wheat, a patch of corn, and tufts of grass and weeds where the camera comes down: the drawings' twelve numbers each. */
export function buildGrowth() {
  const out = [], rand = rng(41), clear = (x, z) => BUILDINGS.every((b) => Math.hypot(b[0] - x, b[1] - z) > 1.2);
  const put = (x, z, size, cell, tone) => out.push(x, heightAt(x, z), z, size, cell, rand() < 0.5 ? 1 : -1, 1, cell === GROW.wheat || cell === GROW.corn ? 0.01 : 0.02, tone, tone, tone * (0.94 + rand() * 0.1), 2);
  const xs = WHEAT.map((p) => p[0]), zs = WHEAT.map((p) => p[1]);
  for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.15) for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.2) { const px = x + (rand() - 0.5) * 0.14, pz = z + (rand() - 0.5) * 0.1; if (inside(WHEAT, px, pz)) put(px, pz, 0.5 + rand() * 0.1, GROW.wheat, 0.92 + rand() * 0.16); }
  for (let z = -37.4; z < -33.6; z += 0.24) for (let x = -34; x < -30.6; x += 0.3) put(x + (rand() - 0.5) * 0.06, z, 0.62 + rand() * 0.1, GROW.corn, 0.9 + rand() * 0.2);
  for (const [cx, cz, reach] of STANDS) {
    const tracks = TRACKS.filter((s) => gap(s, cx, cz) < reach + 1);
    for (let i = 0, n = reach * reach * 6; i < n; i++) {
      const a = rand() * 6.283, q = Math.sqrt(rand()) * reach, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, pick = rand();
      if (!inside(WHEAT, x, z) && clear(x, z) && tracks.every((s) => gap(s, x, z) > 0.52)) put(x, z, pick < 0.07 ? 0.55 + rand() * 0.25 : 0.22 + rand() * 0.2, pick < 0.07 ? GROW.scrub : pick < 0.3 ? GROW.weed : GROW.grass, 0.95 + rand() * 0.2);
    }
  }
  return new Float32Array(out);
}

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
