// What phones tell each other while racing together: where their own carts are, ten times a second, and anything they
// have just dropped. Whole numbers only, so a message stays small. Whoever reads it treats every value as a stranger's.
const F = [['x', 100], ['y', 100], ['z', 100], ['a', 1000], ['vx', 100], ['vz', 100], ['vy', 100], ['road', 1], ['s', 10], ['gone', 10], ['items', 1], ['slide', 1], ['skid', 100], ['push', 1], ['slip', 1], ['stun', 1], ['blind', 1], ['air', 1], ['out', 1], ['charge', 1], ['done', 1], ['steer', 100], ['hits', 1], ['falls', 1], ['safe', 10]];
const KINDS = ['milk', 'petals', 'ice', 'paper', 'orange'], D = [['road', 1], ['s', 100], ['d', 100], ['age', 1], ['life', 1], ['r', 100], ['v', 100], ['vd', 100], ['w', 100]];
export const packCart = (c) => [c.n, ...F.map(([k, m]) => Math.round((c[k] || 0) * m))];
export const packDrop = (q) => [q.id, q.by, KINDS.indexOf(q.k), ...D.map(([k, m]) => Math.round((q[k] || 0) * m))];
const good = (l, n) => Array.isArray(l) && l.length === n && l.every((v) => Number.isFinite(v));
export function readCart(T, l) {
  if (!good(l, F.length + 1)) return null; const c = { n: l[0] }; F.forEach(([k, m], i) => { c[k] = l[i + 1] / m; });
  if (!T.roads[c.road] || Math.abs(c.x) > 2000 || Math.abs(c.z) > 2000 || Math.hypot(c.vx, c.vz) > 60) return null;
  c.s = Math.max(0, Math.min(T.roads[c.road].len - 0.01, c.s)); c.safe = Math.max(0, Math.min(T.len - 0.01, c.safe)); c.lap = Math.floor(c.gone / T.len); c.items = Math.max(0, Math.min(6, c.items)); return c;
}
export function readDrop(T, l) { if (!good(l, D.length + 3) || !KINDS[l[2]]) return null; const q = { id: l[0], by: l[1], k: KINDS[l[2]] }; D.forEach(([k, m], i) => { q[k] = l[i + 3] / m; }); if (!T.roads[q.road] || q.s < 0 || q.s > T.roads[q.road].len || q.life > 1300 || q.r > 9) return null; if (q.k === 'paper') q.y = 1; return q; }
// somebody else's cart: keep what we draw, and note how far it is from where they say, so that it slides over
export function take(c, got) {
  const jump = Math.hypot(got.x - c.x, got.z - c.z) > 9 || got.out || c.out, { x, y, z, a } = c; Object.assign(c, got);
  if (!jump) { c.ex = got.x - x; c.ez = got.z - z; c.ea = Math.atan2(Math.sin(got.a - a), Math.cos(got.a - a)); c.x = x; c.z = z; c.a = a; c.y = got.air ? got.y : y; } else { c.ex = c.ez = c.ea = 0; }
}
