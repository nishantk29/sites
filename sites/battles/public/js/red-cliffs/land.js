// The land beside the night river, built once: the red cliff of the south bank as standing rock (buttresses, two
// ledges, scree at the foot, pines and bushes on top, a rim the moon catches), reeds in the shallows of both banks, and
// the marsh the road to Huarong crosses (bare willows, sedge, an abandoned cart). Also a crow and a grapnel's rope.
import { rng } from '../engine/timeline.js';
import { RIVER } from './battle.js';
import { shape } from './build.js';

/** The road to Huarong as the ground shader draws it: a point on it, and how far a place lies from its middle. */
export const ROAD = { x: -49, z: -54.5, dx: 0.8, dz: 0.6, at: (s, off = 0) => [-49 + s * 0.8 - off * 0.6, -54.5 + s * 0.6 + off * 0.8] };

export const LAND = shape((g) => {
  const rand = rng(1208), cols = [];
  for (let x = -96; x <= 96; x += 2) {
    // Every other column stands forward as a buttress, so the face is cut by upright edges.
    const i = cols.length, rib = (i % 3 === 0 ? 1.5 : 0) + (i % 7 === 3 ? 1.1 : 0), back = x > 34 ? Math.min(7, (x - 34) * 0.7) : 0;
    const tall = 6 + 9 * Math.exp(-(((x + 4) / 34) ** 2)) + (i % 4 === 0 ? rand() * 4 : rand() * 1.4) + rib * 0.9;
    cols.push([x, tall, RIVER.mid(x) + RIVER.half + 4.6 + rand() * 1.3 + back - rib, rand()]);
  }
  for (let i = 0; i + 1 < cols.length; i++) {
    const [x0, h0, z0, r0] = cols[i], [x1, h1, z1, r1] = cols[i + 1];
    const tier = (a, b, y0, y1, z) => g.quad([x0, h0 * y0, z0 + a], [x1, h1 * y0, z1 + a], [x1, h1 * y1, z1 + b + (z ? r1 : 0) * 0.4], [x0, h0 * y1, z0 + b + (z ? r0 : 0) * 0.4], 40);
    g.quad([x0, 0, z0 - 2.2], [x1, 0, z1 - 2.2], [x1, 0.9 + r1, z1], [x0, 0.9 + r0, z0], 44);
    tier(0, 0.35, 0, 0.46, 1); tier(0.35, 1.5, 0.46, 0.5, 1); tier(1.5, 1.8, 0.5, 0.8, 1); tier(1.8, 2.8, 0.8, 0.83, 1); tier(2.8, 3.1, 0.83, 1, 0);
    g.quad([x0, h0, z0 + 3.1], [x1, h1, z1 + 3.1], [x1, h1 + 0.02, z1 + 3.5], [x0, h0 + 0.02, z0 + 3.5], 45);
    g.quad([x0, h0, z0 + 3.5], [x1, h1, z1 + 3.5], [x1, h1 * 0.5, z1 + 60], [x0, h0 * 0.5, z0 + 60], 42);
    // Small pines on the top and bushes on the ledges.
    const tree = (x, y, z, h, w) => { for (let t = 0; t < 3; t++) { const y0 = y + h * (0.2 + t * 0.24), r = w * (1 - t * 0.26);
      for (let a = 0; a < 4; a++) { const p = (j) => [x + Math.cos(j * 1.571 + t) * r, y0, z + Math.sin(j * 1.571 + t) * r]; g.tri(p(a), p(a + 1), [x + (rand() - 0.5) * 0.2, y0 + h * 0.42, z], 43); } }
      g.tri([x - 0.06, y, z], [x + 0.06, y, z], [x, y + h * 0.5, z], 43); };
    if (r0 > 0.35) tree(x0 + r1 * 2, (h0 + (h1 - h0) * r1) - 0.1, z0 + 3.6 + r0, 1.2 + r1 * 1.8, 0.5 + r0 * 0.5);
    if (r1 > 0.5) tree(x0 + r0 * 2, h0 * 0.5 + 0.1, z0 + 1.1, 0.5 + r0 * 0.5, 0.5);
    if (r0 < 0.3) tree(x0 + 1, h0 * 0.82, z0 + 2.4, 0.5, 0.45);
  }
  const blades = (x, z, h, n, spread) => { for (let k = 0; k < n; k++) { const dx = (rand() - 0.5) * spread, dz = (rand() - 0.5) * spread * 0.6, lean = (rand() - 0.5) * 0.5; g.tri([x + dx - 0.05, 0, z + dz], [x + dx + 0.05, 0, z + dz + 0.03], [x + dx + lean, h * (0.6 + rand() * 0.6), z + dz + lean * 0.4 - 0.2], 41); } };
  for (let i = 0; i < 420; i++) {
    const x = -90 + rand() * 180, south = i % 3 === 0;
    blades(x, RIVER.mid(x) + (south ? 1 : -1) * (RIVER.half - 0.4 + rand() * 2.6), 0.3 + rand() * 0.5, 3, 0.7);
  }
  // The marsh: sedge in clumps off the road, thicker at its edges.
  for (let i = 0; i < 520; i++) {
    const s = -34 + rand() * 62, off = (rand() < 0.5 ? -1 : 1) * (3.6 + rand() * rand() * 26), [x, z] = ROAD.at(s, off);
    if (z < -27) blades(x, z, 0.28 + rand() * 0.42, 4, 0.9);
  }
  // Bare willows: a leaning trunk, boughs that rise and then hang.
  const willow = (x, z, h, turn) => {
    const lean = 0.25 * Math.cos(turn), top = [x + lean * h, h * 0.55, z];
    g.tube([[x, 0, z, 0.16 * h * 0.3], [x + lean * h * 0.5, h * 0.3, z, 0.11 * h * 0.3], [...top, 0.08 * h * 0.3]], 5, 46);
    for (let b = 0; b < 7; b++) {
      const a = turn + b * 0.9, r = h * (0.28 + rand() * 0.22), cx = Math.cos(a), cz = Math.sin(a), w = 0.02 * h;
      const p1 = [top[0] + cx * r * 0.5, top[1] + h * (0.3 + rand() * 0.15), top[2] + cz * r * 0.5], p2 = [top[0] + cx * r, top[1] + h * 0.22, top[2] + cz * r];
      g.quad([top[0] - cz * w, top[1], top[2] + cx * w], [top[0] + cz * w, top[1], top[2] - cx * w], [p1[0] + cz * w * 0.6, p1[1], p1[2] - cx * w * 0.6], [p1[0] - cz * w * 0.6, p1[1], p1[2] + cx * w * 0.6], 46);
      g.tri([p1[0] - cz * w * 0.6, p1[1], p1[2] + cx * w * 0.6], [p1[0] + cz * w * 0.6, p1[1], p1[2] - cx * w * 0.6], p2, 46);
      for (let k = 0; k < 3; k++) { const u = 0.45 + k * 0.27, q = [top[0] + cx * r * u, top[1] + h * (0.3 - (u - 0.5) * 0.2), top[2] + cz * r * u], d = h * (0.3 + rand() * 0.3);
        g.tri([q[0] - 0.012, q[1], q[2]], [q[0] + 0.012, q[1], q[2]], [q[0] + cx * 0.1, q[1] - d, q[2] + cz * 0.1], 46); }
    }
  };
  for (const [s, off, h] of [[7, 5.5, 4.2], [14, -6, 5], [1, -7.5, 3.6], [-6, 6.5, 4.6], [-13, -9, 5.2], [20, 8, 4], [-20, 5, 3.4], [26, -12, 5.5], [-27, -14, 5], [9, 17, 4.6], [-2, 21, 5.2], [-16, 26, 4.4], [18, -24, 5.6], [-34, 12, 4.8], [-8, -22, 5.8], [32, 16, 5]]) { const [x, z] = ROAD.at(s, off); willow(x, z, h, s); }
  // A cart left where it stuck: tilted, one wheel deep in the mud, its shafts in the air.
  const cart = (s, off, turn) => {
    const [x, z] = ROAD.at(s, off), c = Math.cos(turn), n = Math.sin(turn), at = (lx, y, lz) => [x + (lx * c - lz * n) * 0.8, (y - lz * 0.22 - 0.12) * 0.8, z + (lx * n + lz * c) * 0.8];
    const slab = (x0, x1, y0, y1, z0, z1) => { const p = (i, j, k) => at(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0);
      g.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), 47); g.quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), 47); g.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), 47); g.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), 47); g.quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0), 47); };
    slab(-0.9, 0.9, 0.62, 0.72, -0.5, 0.5); slab(-0.9, 0.9, 0.72, 1.05, -0.5, -0.44); slab(-0.9, 0.9, 0.72, 1.05, 0.44, 0.5); slab(-0.9, -0.84, 0.72, 1.05, -0.5, 0.5);
    for (const sd of [-1, 1]) { slab(0.9, 2.2, 0.9, 0.96, sd * 0.4 - 0.03, sd * 0.4 + 0.03);
      // A rim and eight spokes: a solid disc read as a barrel from across the marsh.
      const p = (j, r) => at(Math.cos(j) * r, 0.62 + Math.sin(j) * r, sd * 0.58), both = (a, b, c, d) => { g.quad(a, b, c, d, 47); g.quad(d, c, b, a, 47); };
      for (let a = 0; a < 16; a++) { const j = a * 0.3927, k = j + 0.3927; both(p(j, 0.62), p(k, 0.62), p(k, 0.5), p(j, 0.5)); }
      for (let a = 0; a < 8; a++) { const j = a * 0.7854; both(p(j - 0.5, 0.06), p(j - 0.05, 0.52), p(j + 0.05, 0.52), p(j + 0.5, 0.06)); } }
  };
  cart(4.5, 3.1, 2.5); cart(-9, -3.4, 1.9);
});

// A crow: a body and two wings that the shader beats.
export const CROW = shape((g) => {
  g.tube([[-0.5, 0, 0, 0.02], [-0.1, 0, 0, 0.12], [0.3, 0.03, 0, 0.09], [0.5, 0, 0, 0.01]], 4, 47);
  for (const [s, m] of [[1, 48], [-1, 49]]) { g.tri([0.2, 0.04, 0], [-0.15, 0.04, 0], [-0.05, 0.04, s * 1.0], m); g.tri([0.2, 0.04, 0], [-0.05, 0.04, s * 1.0], [0.3, 0.04, s * 0.55], m); }
});
// A rope one long with a sag in it and a hook at the far end.
export const ROPE = shape((g) => {
  const path = []; for (let i = 0; i <= 6; i++) { const u = i / 6; path.push([u, -0.12 * Math.sin(Math.PI * u), 0, 0.006]); }
  g.tube(path, 3, 16);
  for (const s of [-1, 1]) g.tri([1, 0, 0], [1.04, 0.02, s * 0.03], [0.97, -0.05, s * 0.05], 16);
});
