// Carpentry shared by the battles' country.js files: things that do not breathe, carved once and drawn many times.
import { PIN } from './anatomy.js';

/** Finishes a carving: every facing one long, the numbers in a row. */
export function finished(m) {
  const v = m.v; for (let i = 0; i < v.length; i += PIN) { const l = Math.hypot(v[i + 3], v[i + 4], v[i + 5]) || 1; v[i + 3] /= l; v[i + 4] /= l; v[i + 5] /= l; }
  return { v: new Float32Array(v), count: v.length / PIN };
}
/** A box with five sides, open underneath. */
export function box(m, x0, x1, y0, y1, z0, z1, colour, stuff) {
  const P = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0];
  for (const [q, n] of [[[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]], [[[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [0, 0, -1]], [[[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [1, 0, 0]], [[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]], [[[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, 1, 0]]]) m.quad(...q.map((c) => P(...c)), n, colour, stuff);
}
