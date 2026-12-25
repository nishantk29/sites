// Builds the lock itself from its plan: floors of enamel, walls like cloisonné (a dark enamel strip between two metal
// wires), and every part that moves as a piece of its own with a coloured rim. x is across, z is down the plan, y is up.
import { Shape, MADE as M, hex, tone } from './shape.js';
import { METAL, LOOKS, linkOf } from './looks.js';

export const STEP = 0.5, WALL = 0.6; // how high one level is, and how high a wall stands
const HOLLOW = -0.42; // the floor of a channel water can fill
const wallish = (k) => k === 'wall' || k === 'pillar';

export function buildPlan(p) {
  const look = LOOKS[p.lock.id], metal = METAL[p.lock.metal], floorCol = hex(look.floor), wallCol = hex(look.wall), parts = [new Shape(60000), ...p.groups.map(() => new Shape(20000))];
  const at = (x, y) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x), kind = (j) => (j < 0 ? 'void' : p.base[j]), part = (j) => (j < 0 ? -1 : p.group[j]);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = at(x, y), k = p.base[i]; if (k === 'void') continue;
    const g = p.group[i], s = parts[g + 1], base = p.tall[i] * STEP, same = (a, b) => { const j = at(a, b); return j >= 0 && part(j) === g && p.tall[j] === p.tall[i]; }, mates = (a, b) => same(a, b) && wallish(kind(at(a, b))), t = p.thing[i];
    if (wallish(k)) { wall(s, x, y, base, mates, metal, wallCol); continue; }
    const wet = t?.wet || t?.raft, y0 = base + (wet ? HOLLOW : 0), moves = g >= 0, rim = moves ? linkOf(p.lock, p.groups[g].dial) : null, own = (a, b) => same(a, b) && kind(at(a, b)) !== 'void';
    const col = wet ? tone(wallCol, 1.1) : moves ? tone(metal, 0.8) : p.lock.map[y][x] === 'E' && t ? wallCol : floorCol, made = moves ? M.turned : wet ? M.lacquer : M.enamel;
    // the floor in nine pieces, darker towards the walls
    const dim = (cx, cy) => { let n = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (mates(cx - a, cy - b)) n++; return 1 - Math.min(2, n) * 0.24; }, edge = (cx, cy, dx, dy) => (mates(x + dx, y + dy) ? 0.60 : 1), C = [dim(x, y), dim(x + 1, y), dim(x + 1, y + 1), dim(x, y + 1)], [N, E, S, W] = [edge(0, 0, 0, -1), edge(0, 0, 1, 0), edge(0, 0, 0, 1), edge(0, 0, -1, 0)], Q = [0, 0.3, 0.7, 1];
    const shade = (a, b) => (a === 0 && b === 0 ? C[0] : a === 3 && b === 0 ? C[1] : a === 3 && b === 3 ? C[2] : a === 0 && b === 3 ? C[3] : b === 0 ? N : a === 3 ? E : b === 3 ? S : a === 0 ? W : 1);
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) for (const [u, v] of [[a, b], [a, b + 1], [a + 1, b + 1], [a, b], [a + 1, b + 1], [a + 1, b]]) { const X = x - 0.5 + Q[u], Z = y - 0.5 + Q[v]; s.v(X, y0, Z, 0, 1, 0, tone(col, shade(u, v)), made, X, Z, 70); }
    // the sides of the plate, where it ends
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (own(x + dx, y + dy) && !(wet && !(p.thing[at(x + dx, y + dy)]?.wet || p.thing[at(x + dx, y + dy)]?.raft))) continue;
      const a = [x + (dx - dy) * 0.5, y + (dy + dx) * 0.5], b = [x + (dx + dy) * 0.5, y + (dy - dx) * 0.5];
      if (wet) { s.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], base, b[1]], [a[0], base, a[1]], tone(metal, 0.7), M.metal, null, 60); if (own(x + dx, y + dy)) continue; }
      const low = base - (moves ? 0.34 : 0.5) - (p.tall[i] || (moves && p.groups[g].high) ? 1.6 : 0), lip = moves ? 0.1 : 0.05, face = moves ? rim : metal;
      s.quad([a[0], base - lip, a[1]], [b[0], base - lip, b[1]], [b[0], base, b[1]], [a[0], base, a[1]], face, moves ? M.lacquer : M.metal, null, 80);
      s.quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], base - lip, b[1]], [a[0], base - lip, a[1]], moves ? tone(metal, 0.55) : wallCol, moves ? M.metal : M.lacquer, null, 60);
      if (moves) { const q = 0.075, n = [-dx * q, -dy * q]; s.quad([a[0], base + 0.012, a[1]], [b[0], base + 0.012, b[1]], [b[0] + n[0], base + 0.012, b[1] + n[1]], [a[0] + n[0], base + 0.012, a[1] + n[1]], rim, M.lacquer, null, 80); }
    }
  }
  return parts;
}

// One square of wall, a quarter at a time, so corners come out round whichever way the wall goes.
const BAND = [[0, 0], [0, WALL - 0.17], [0, WALL - 0.17], [0, WALL - 0.055], [0.018, WALL - 0.018], [0.055, WALL], [0.055, WALL], [0.17, WALL], [0.17, WALL], [0.185, WALL - 0.02]], ROUND = 0.2;
function wall(s, x, z, base, mates, metal, enamel) {
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const A = mates(x + sx, z), B = mates(x, z + sz), C = mates(x + sx, z + sz), full = A && B && C;
    // the outline of this quarter, t in from the edge: [across, down, which way it faces]
    const line = (t) => {
      if (!A && !B) { const c = 0.5 - ROUND, r = ROUND - t, out = [[0.5 - t, 0, 1, 0]]; for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; out.push([c + Math.cos(a) * r, c + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } out.push([0, 0.5 - t, 0, 1]); return out; }
      if (!A) return [[0.5 - t, 0, 1, 0], [0.5 - t, 0.5, 1, 0]];
      if (!B) return [[0.5, 0.5 - t, 0, 1], [0, 0.5 - t, 0, 1]];
      const out = []; for (let k = 0; k <= 3; k++) { const a = -Math.PI / 2 - k / 3 * Math.PI / 2; out.push([0.5 + Math.cos(a) * t, 0.5 + Math.sin(a) * t, -Math.cos(a), -Math.sin(a)]); } return out;
    };
    if (!full) for (let k = 0; k + 1 < BAND.length; k++) {
      const [t0, h0] = BAND[k], [t1, h1] = BAND[k + 1]; if (t0 === t1 && h0 === h1) continue; const a = line(t0), b = line(t1), dh = h1 - h0, dt = t1 - t0, l = Math.hypot(dh, dt), up = dt / l, out = dh / l, side = k === 0, col = side ? enamel : metal, made = side ? M.lacquer : k === 6 ? M.brushed : M.metal;
      for (let j = 0; j + 1 < a.length; j++) for (const [q, e] of [[a[j], h0], [a[j + 1], h0], [b[j + 1], h1], [a[j], h0], [b[j + 1], h1], [b[j], h1]]) s.v(x + q[0] * sx, base + (side && e === 0 ? -0.5 : e), z + q[1] * sz, q[2] * sx * out, up, q[3] * sz * out, col, made, x + q[0] * sx, z + q[1] * sz, 85);
    }
    const inner = full ? [[0.5, 0], [0.5, 0.5], [0, 0.5]] : [...(A ? [[0.5, 0]] : []), ...line(0.185), ...(B ? [[0, 0.5]] : [])], y = base + WALL - 0.02;
    for (let j = 0; j + 1 < inner.length; j++) for (const q of [[0, 0], inner[j], inner[j + 1]]) s.v(x + q[0] * sx, y, z + q[1] * sz, 0, 1, 0, tone(enamel, 1.25), M.lacquer, x + q[0] * sx, z + q[1] * sz, 100);
  }
}
