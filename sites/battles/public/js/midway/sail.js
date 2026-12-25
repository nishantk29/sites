// How the ships move in the usual picture: along one unbroken course through the battle's fixes, weaving when they are
// attacked, with a heading that a hull this long could really hold and a deck that leans out of the turn. The close-up
// keeps its own chart of the same fixes (dive.js). Everything is worked out once, then read back for any second.
import { levelAt } from './flight.js';

export const SCALE = 1.3;                    // the ships are drawn this much larger than models.js cuts them
export const ISLE = 1.8;                     // and the atoll this much larger than the ring in shaders.js
const STEP = 0.25, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** A smooth run through [t, value] fixes that does not stop at any of them. */
export function through(keys, name, t) {
  const n = keys.length;
  if (n === 1 || t <= keys[0].t) return keys[0][name];
  if (t >= keys[n - 1].t) return keys[n - 1][name];
  let i = 0; while (keys[i + 1].t <= t) i++;
  const rate = (k) => (keys[k + 1][name] - keys[k][name]) / (keys[k + 1].t - keys[k].t);
  const lean = (k) => { if (k === 0) return rate(0); if (k === n - 1) return rate(n - 2); const a = keys[k].t - keys[k - 1].t, b = keys[k + 1].t - keys[k].t; return (rate(k - 1) * b + rate(k) * a) / (a + b); };
  const h = keys[i + 1].t - keys[i].t, u = (t - keys[i].t) / h, v = 1 - u;
  return keys[i][name] * v * v * (1 + 2 * u) + lean(i) * h * u * v * v + keys[i + 1][name] * u * u * (3 - 2 * u) - lean(i + 1) * h * u * u * v;
}
/** The same list with every value averaged over its neighbours, twice, which rounds the corners off a course. */
export function rounded(list, reach) {
  for (let pass = 0; pass < 2; pass++) {
    const sum = [0]; for (const v of list) sum.push(sum[sum.length - 1] + v);
    list = Float32Array.from(list, (_, i) => { const r = Math.min(reach, i, list.length - 1 - i); return (sum[i + r + 1] - sum[i - r]) / (2 * r + 1); });
  }
  return list;
}
/** Headings along a course: unwound, so they can be averaged, and held while it stands still. */
export function headings(xs, zs, step, gap, slow) {
  const n = xs.length, out = new Float32Array(n); let last = NaN;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - gap), b = Math.min(n - 1, i + gap), dx = xs[b] - xs[a], dz = zs[b] - zs[a];
    if (Math.hypot(dx, dz) / ((b - a) * step) > slow) { const yaw = Math.atan2(dx, dz); last = Number.isNaN(last) ? yaw : last + Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last)); }
    out[i] = last;
  }
  const first = out.find((v) => !Number.isNaN(v)) ?? 0;
  return out.map((v) => (Number.isNaN(v) ? first : v));
}

// Drawn this large, the ships of a fleet need more water between them: each stands this much further from its middle.
const OPEN = { japan: 1.42, america: 1.3 }, MIDDLE = { japan: [-55, -30], sixteen: [63, -45], seventeen: [60, -61] };
// Yorktown keeps her place among the fixes, and a few escorts are moved out of the way of a carrier the camera looks at.
const ASIDE = { yorktown: [0, 0], arashi: [-8, 8], tone: [7, 13], chikuma: [14, -14], dd4: [14, 2] };
const roomFor = (s) => {
  if (ASIDE[s.id]) return ASIDE[s.id];
  const c = MIDDLE[s.side === 'japan' ? 'japan' : /17/.test(s.id) ? 'seventeen' : 'sixteen'], k = OPEN[s.side] - 1;
  return [(s.keys[0].x - c[0]) * k, (s.keys[0].z - c[1]) * k];
};

export function sailing(ships, duration) {
  const n = Math.ceil(duration / STEP) + 1;
  const courses = new Map(ships.map((s, k) => {
    const [ox, oz] = roomFor(s), phase = k * 1.7;
    let xs = Float32Array.from({ length: n }, (_, i) => through(s.keys, 'x', i * STEP) + ox), zs = Float32Array.from({ length: n }, (_, i) => through(s.keys, 'z', i * STEP) + oz);
    xs = rounded(xs, 8); zs = rounded(zs, 8);
    // Under attack a ship throws her helm over, one way and then the other; `wild` is how far off her course she goes.
    const base = rounded(headings(xs, zs, STEP, 6, 0.05), 6), wild = rounded(Float32Array.from({ length: n }, (_, i) => levelAt(s.keys.map((q) => [q.t, q.wild]), i * STEP)), 6);
    for (let i = 0; i < n; i++) { const off = Math.sin(i * STEP * 0.3 + phase) * 3 * wild[i]; xs[i] += Math.cos(base[i]) * off; zs[i] -= Math.sin(base[i]) * off; }
    const helm = headings(xs, zs, STEP, 5, 0.09); for (let i = 1; i < n; i++) helm[i] = helm[i - 1] + clamp(helm[i] - helm[i - 1], -0.1, 0.1);
    const yaw = rounded(helm, 5);
    const speed = rounded(Float32Array.from({ length: n }, (_, i) => { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); return Math.hypot(xs[b] - xs[a], zs[b] - zs[a]) / ((b - a) * STEP); }), 5);
    return [s, { xs, zs, yaw, speed, phase }];
  }));
  const read = (list, t) => { const x = clamp(t / STEP, 0, n - 1), i = Math.min(n - 2, Math.floor(x)); return list[i] + (list[i + 1] - list[i]) * (x - i); };

  /** Where a ship is: x, z, how far down (y), heading, speed, lean, and how fiercely she burns. */
  function shipPose(s, t) {
    const c = courses.get(s), sink = clamp((t - s.sinks) / 7), turning = (read(c.yaw, t + 0.5) - read(c.yaw, t - 0.5));
    return { x: read(c.xs, t), z: read(c.zs, t), y: -sink * sink * 6, yaw: read(c.yaw, t), speed: read(c.speed, t), sink, heel: clamp(turning * 1.1, -0.24, 0.24), list: levelAt(s.list, t), fire: levelAt(s.fire, t) };
  }
  const shipAt = (s, t) => { const c = courses.get(s); return [read(c.xs, t), read(c.zs, t)]; };
  /** Fills `out` with where she was: x, z and heading, back along her course until the wake is `long` units. */
  function trail(s, t, long, out) {
    const c = courses.get(s); let run = 0, px = read(c.xs, t), pz = read(c.zs, t), n = 0;
    for (let q = t; q >= 0 && run < long && n < 22; q -= 0.5) {
      const x = read(c.xs, q), z = read(c.zs, q), l = Math.hypot(x - px, z - pz);
      if (n && l < long / 22) continue;
      run += l; px = x; pz = z; out[n * 4] = x; out[n * 4 + 1] = z; out[n * 4 + 2] = read(c.yaw, q); out[n * 4 + 3] = run; n++;
    }
    return n;
  }
  return { shipPose, shipAt, trail };
}
