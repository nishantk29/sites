// Carpentry shared by the battles' country.js files: things that do not breathe, carved once and drawn many times.
import { PIN } from './anatomy.js';

/** Finishes a carving: every facing one long, the numbers in a row. */
export function finished(m) {
  const from = m.v, v = new Float32Array(from);
  for (let i = 3; i < v.length; i += PIN) { const x = from[i], y = from[i + 1], z = from[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; v[i] = x / l; v[i + 1] = y / l; v[i + 2] = z / l; }
  return { v, count: v.length / PIN };
}
/** A box with five sides, open underneath. */
export function box(m, x0, x1, y0, y1, z0, z1, colour, stuff) {
  const P = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0];
  for (const [q, n] of [[[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]], [[[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [0, 0, -1]], [[[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [1, 0, 0]], [[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]], [[[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, 1, 0]]]) m.quad(...q.map((c) => P(...c)), n, colour, stuff);
}
