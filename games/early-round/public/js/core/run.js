// A run kept small enough to save: where a cart was, ten times a second, to the nearest five centimetres.
export const EVERY = 6;
export const makeRun = () => ({ list: [], keep(c, t) { if (t >= 0 && t % EVERY === 0) this.list.push(Math.round(c.x * 20), Math.round(c.y * 20), Math.round(c.z * 20), Math.round(Math.atan2(Math.sin(c.a + c.skid), Math.cos(c.a + c.skid)) * 100)); }, text() { const l = this.list; let o = ''; for (let i = 0; i < l.length; i++) o += (i < 4 ? l[i] : l[i] - l[i - 4]).toString(36) + (i + 1 < l.length ? ',' : ''); return o; } });
export function openRun(text) {
  const d = String(text || '').split(',').map((v) => parseInt(v, 36)); if (d.length < 8 || d.some(Number.isNaN)) return null; for (let i = 4; i < d.length; i++) d[i] += d[i - 4]; const n = Math.floor(d.length / 4);
  return (t) => { const f = Math.max(0, Math.min(n - 1.001, t / EVERY)), i = Math.floor(f), k = f - i, g = (j) => d[i * 4 + j] + (d[i * 4 + 4 + j] - d[i * 4 + j]) * k, a = d[i * 4 + 3] / 100, b = d[i * 4 + 7] / 100; return t > n * EVERY ? null : { x: g(0) / 20, y: g(1) / 20, z: g(2) / 20, a: a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k }; };
}
