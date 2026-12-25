// Small helpers every world's scenery is built from.
import { smooth, tone } from './mesh.js';

export function dice(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

export const ridge = (r, amp, rough) => { const a = [r() * 9, r() * 9, r() * 9, r() * 9]; return (x) => -amp * (0.55 + 0.3 * Math.sin(x * 0.0024 * rough + a[0]) + 0.2 * Math.sin(x * 0.0061 * rough + a[1]) + 0.075 * Math.sin(x * 0.015 * rough + a[2]) + 0.018 * Math.sin(x * 0.037 * rough + a[3])); };
export function range(m, x0, x1, y, f, k, k2, gap = 5) { let px = x0, py = y + f(x0); for (let x = x0 + gap; x <= x1; x += gap) { const q = y + f(x); m.quad([px, py], [x, q], [x, y + 260], [px, y + 260], k, k2); m.quad([px, y + 260], [x, y + 260], [x, y + 1600], [px, y + 1600], k2); px = x; py = q; } }

// the evening catches one side of every spur
export function folds(m, a, b, y, f, k, lift, size) {
  for (let x = a; x < b; x += size * 1.5) { const s = f(x + 6) - f(x - 6), l = size * (1.6 + Math.sin(x * 0.7) * 0.7), w = size * (0.75 + 0.3 * Math.sin(x * 1.3)); if (s < -0.6) m.fill(smooth([[x, y + f(x) + 1.5], [x + w, y + f(x + w) + 2], [x + w * 0.5, y + f(x) + l * 0.7], [x - w * 0.7, y + f(x) + l * 1.5], [x - w * 0.25, y + f(x) + l * 0.6]], 4), tone(k, lift)); }
}

// Cable cars that hang close together share one cable, held at each end by a mast.
export function cableRuns(L) {
  const cars = L.movers.map((c, i) => ({ i, c, x0: Math.min(c.x, c.x + c.dx), x1: Math.max(c.x, c.x + c.dx) + c.len })).filter((q) => q.c.sink).sort((a, b) => a.x0 - b.x0), out = [];
  for (const q of cars) { const run = out.at(-1); if (run && q.x0 - run.end < 260) { run.cars.push(q.i); run.end = q.x1; run.b = [q.x1 + 78, q.c.y - 104]; } else out.push({ cars: [q.i], end: q.x1, a: [q.x0 - 78, q.c.y - 104], b: [q.x1 + 78, q.c.y - 104] }); }
  return out;
}
