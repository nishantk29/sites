// Builds jointed figures out of triangles, for the battles whose people are small models. Ten numbers a corner: place, normal,
// colour, joint. A battle's own files say what to build; this file only knows shapes.
export const VERT = 10; // place, normal, colour, joint
const INKS = new Map(); // each colour is read once
const hex = (h) => { let c = INKS.get(h); if (!c) INKS.set(h, c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)); return c; };

export function maker() {
  const v = [];
  const corner = (p, n, c, j) => v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], j);
  const tri = (a, b, c, na, nb, nc, col, j) => { corner(a, na, col, j); corner(b, nb, col, j); corner(c, nc, col, j); };
  const m = {
    v,
    // A limb or trunk: rings [x, y, z, half width, half depth] joined by `sides` faces, along y, or along z for a horse or a barrel.
    tube(rings, sides, colour, j, { along = 'y', cap = false } = {}) {
      const col = hex(colour), at = (r, k) => {
        const a = ((k + 0.5) / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        return along === 'y' ? [[r[0] + c * r[3], r[1], r[2] + s * r[4]], [c, 0.1, s]] : along === 'z' ? [[r[0] + c * r[3], r[1] + s * r[4], r[2]], [c, s, 0]] : [[r[0], r[1] + s * r[3], r[2] + c * r[4]], [0, s, c]];
      };
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
        const [a, na] = at(rings[i], k), [b, nb] = at(rings[i], k + 1), [c, nc] = at(rings[i + 1], k + 1), [d, nd] = at(rings[i + 1], k);
        tri(a, b, c, na, nb, nc, col, j); tri(a, c, d, na, nc, nd, col, j);
      }
      if (cap) { const r = rings[rings.length - 1], n = along === 'y' ? [0, 1, 0] : along === 'z' ? [0, 0, Math.sign(r[2] - rings[0][2]) || 1] : [1, 0, 0]; for (let k = 1; k < sides - 1; k++) tri(at(r, 0)[0], at(r, k)[0], at(r, k + 1)[0], n, n, n, col, j); }
      return m;
    },
    quad(a, b, c, d, n, colour, j) { const col = hex(colour); tri(a, b, c, n, n, n, col, j); tri(a, c, d, n, n, n, col, j); return m; },
    tri(a, b, c, n, colour, j) { tri(a, b, c, n, n, n, hex(colour), j); return m; },
    face(a, b, c, na, nb, nc, colour, j) { tri(a, b, c, na, nb, nc, hex(colour), j); return m; }, // a normal to each corner
  };
  return m;
}

/**
 * A maker that can also carve: skins over rings with smooth shading, pipes along a line, straps laid on a trunk, soft boxes.
 * `trunk` is the rings of the body that straps lie on: [height, half width, half depth], from the foot up.
 */
export function shaper(trunk = [[0, 0.1, 0.1], [1, 0.1, 0.1]]) {
  const m = maker(), hyp = Math.hypot;
  const girth = (y) => { let i = 0; while (i < trunk.length - 2 && trunk[i + 1][0] < y) i++; const a = trunk[i], b = trunk[i + 1], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  m.girth = girth;
  const unit = (v) => { const l = hyp(...v) || 1; return v.map((q) => q / l); };
  // A skin over rings of points: neighbours share a normal, so the crayon shades it round.
  m.skin = (rings, colour, j, { cap = false, foot = false } = {}) => {
    const n = rings[0].length, R = rings.length, at = (r, k) => rings[r][((k % n) + n) % n];
    const normal = (r, k) => {
      const a = at(r, k - 1), b = at(r, k + 1), c = at(Math.max(0, r - 1), k), d = at(Math.min(R - 1, r + 1), k);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      return unit([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]);
    };
    const N = rings.map((ring, r) => ring.map((p, k) => normal(r, k)));
    // Outward is away from the middle of the ring, whichever way round the points were given.
    const mid = [0, 1, 2].map((q) => rings[R >> 1].reduce((s, p) => s + p[q], 0) / n), probe = at(R >> 1, 0), away = N[R >> 1][0].reduce((s, q, i) => s + q * (probe[i] - mid[i]), 0) < 0 ? -1 : 1;
    if (away < 0) for (const ring of N) for (const q of ring) { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; }
    const nn = (r, k) => N[r][k % n];
    for (let r = 0; r < R - 1; r++) for (let k = 0; k < n; k++) m.face(at(r, k), at(r, k + 1), at(r + 1, k + 1), nn(r, k), nn(r, k + 1), nn(r + 1, k + 1), colour, j).face(at(r, k), at(r + 1, k + 1), at(r + 1, k), nn(r, k), nn(r + 1, k + 1), nn(r + 1, k), colour, j);
    const lid = (r, towards) => { const c = [0, 1, 2].map((q) => rings[r].reduce((s, p) => s + p[q], 0) / n), o = [0, 1, 2].map((q) => rings[towards].reduce((s, p) => s + p[q], 0) / n), up = unit(c.map((q, i) => q - o[i])); for (let k = 0; k < n; k++) m.face(c, at(r, k), at(r, k + 1), up, up, up, colour, j); };
    if (cap) lid(R - 1, R - 2); if (foot) lid(0, 1);
    return m;
  };
  // Rings [x, y, z, half width, half depth] along y; `square` pulls the round towards a box.
  m.round = (rings, sides, colour, j, opts = {}) => {
    const e = opts.square || 1, pull = (q) => Math.sign(q) * Math.abs(q) ** e;
    return m.skin(rings.map(([x, y, z, w, d]) => Array.from({ length: sides }, (_, k) => { const a = ((k + 0.5) / sides) * Math.PI * 2; return [x + pull(Math.cos(a)) * w, y, z + pull(Math.sin(a)) * d]; })), colour, j, opts);
  };
  // A pipe through points [x, y, z, r]: blanket rolls, straps in the round, a sabre, a barrel.
  m.pipe = (points, sides, colour, j, opts = {}) => {
    const rings = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const s = unit(Math.abs(t[1]) > 0.9 ? [t[1], -t[0], 0] : [t[2], 0, -t[0]]), u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
      return Array.from({ length: sides }, (_, k) => { const q = ((k + 0.5) / sides) * Math.PI * 2, c = Math.cos(q) * p[3], d = Math.sin(q) * (p[4] ?? p[3]); return [0, 1, 2].map((i) => p[i] + s[i] * c + u[i] * d); });
    });
    return m.skin(rings, colour, j, opts);
  };
  // A strap laid on the trunk from one shoulder to the other hip, `side` -1 in front and 1 behind.
  m.strap = ([x0, y0], [x1, y1], width, colour, side, lift = 0.006) => {
    const S = 6, on = (x, y) => { const [w, d] = girth(y); return [x, y, side * (d + lift) * Math.sqrt(Math.max(0.02, 1 - (x / (w + lift)) ** 2))]; }, l = hyp(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * width * 0.5, py = ((x1 - x0) / l) * width * 0.5;
    for (let i = 0; i < S; i++) { const p = (k, e) => { const u = (i + k) / S; return on(x0 + (x1 - x0) * u + px * e, y0 + (y1 - y0) * u + py * e); }, a = p(0, -1), b = p(1, -1), c = p(1, 1), d = p(0, 1); m.quad(a, b, c, d, unit([a[0] * 5, 0.2, side]), colour, 0); }
    return m;
  };
  m.box = (x, y, z, w, h, d, colour, j) => m.round([[x, y - h / 2, z, w * 0.46, d * 0.46], [x, y - h * 0.46, z, w / 2, d / 2], [x, y + h * 0.46, z, w / 2, d / 2], [x, y + h / 2, z, w * 0.46, d * 0.46]], 8, colour, j, { square: 0.3, cap: true, foot: true });
  return m;
}
