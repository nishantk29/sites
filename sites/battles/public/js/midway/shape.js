// The knife the print's models are cut with: flat faces gathered into one mesh, and nothing about ships or aircraft.
// A vertex is 12 numbers: position, normal for the light, normal for the ink outline, colour.
export const FLOATS = 12;
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function shape() {
  const tris = [];
  let round = 0;
  // Faces cut while `soft` is running share their light, so a fuselage turns from light to shade in one clean line.
  const soft = (cut) => { round = tris.length + 1; cut(); round = 0; };
  const tri = (a, b, c, col) => tris.push([a, b, c, col, round]);
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  // A solid between two outlines of [x, z] points: the lower at y0, the upper at y1. Points run anticlockwise seen from above.
  const loft = (low, y0, high, y1, side, top = side) => {
    const n = low.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad([low[i][0], y0, low[i][1]], [low[j][0], y0, low[j][1]], [high[j][0], y1, high[j][1]], [high[i][0], y1, high[i][1]], side);
    }
    for (let i = 1; i < n - 1; i++) {
      tri([high[0][0], y1, high[0][1]], [high[i][0], y1, high[i][1]], [high[i + 1][0], y1, high[i + 1][1]], top);
      tri([low[0][0], y0, low[0][1]], [low[i + 1][0], y0, low[i + 1][1]], [low[i][0], y0, low[i][1]], side);
    }
  };
  const box = (x, y, z, w, h, d, side, top) => {
    const p = [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]];
    loft(p, y, p, y + h, side, top);
  };
  const ring = (x, z, r, n, squash = 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r * squash]; });
  const drum = (x, y, z, r, h, side, top, n = 8, r1 = r) => loft(ring(x, z, r, n), y, ring(x, z, r1, n), y + h, side, top);
  const disc = (x, y, z, r, col, n = 14) => { const p = ring(x, z, r, n); for (let i = 1; i < n - 1; i++) tri([p[0][0], y, p[0][1]], [p[i][0], y, p[i][1]], [p[i + 1][0], y, p[i + 1][1]], col); };
  // A round mark on a side: s says which side it faces.
  const badge = (x, y, z, r, s, col, n = 8) => { for (let i = 1; i < n - 1; i++) { const at = (k) => { const a = (k / n) * Math.PI * 2 * s; return [x, y + Math.sin(a) * r, z - Math.cos(a) * r]; }; tri(at(0), at(i), at(i + 1), col); } };
  const star = (x, y, z, r, col) => {
    const at = (k) => { const a = (k / 10) * Math.PI * 2, q = k % 2 ? r * 0.4 : r; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; };
    for (let k = 0; k < 10; k++) tri([x, y, z], at(k), at(k + 1), col);
  };
  // A round body along z: each ring is [z, half width, height above its middle, depth below, middle height].
  const tube = (rings, n, colour) => soft(() => {
    const at = ([z, w, up, down, mid = 0], k) => { const a = (k / n) * Math.PI * 2; const s = Math.sin(a), c = Math.cos(a); return [s * w, mid + (c > 0 ? c * up : c * down), z]; };
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) quad(at(rings[i - 1], k), at(rings[i - 1], k + 1), at(rings[i], k + 1), at(rings[i], k), colour(i, k / n));
  });
  // A wing for both sides: each section is [x, front edge, back edge, height, thickness].
  const wing = (cuts, top, under) => soft(() => {
    for (const s of [1, -1]) for (let i = 1; i < cuts.length; i++) {
      const at = ([x, front, back, y, th]) => { const q = front - (front - back) * 0.32; return [[s * x, y, front], [s * x, y + th, q], [s * x, y, back], [s * x, y - th * 0.45, q]]; };
      const a = at(cuts[i - 1]), b = at(cuts[i]);
      for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, col = k < 2 ? top : under; if (s > 0) quad(a[k], b[k], b[j], a[j], col); else quad(a[j], b[j], b[k], a[k], col); }
    }
  });
  // An upright plate, cut to an outline of [z, y] points.
  const plate = (x, half, outline, col) => {
    const turn = outline.reduce((sum, [z, y], i) => { const [z1, y1] = outline[(i + 1) % outline.length]; return sum + z * y1 - z1 * y; }, 0);
    const points = turn > 0 ? outline : [...outline].reverse(), n = points.length, at = (s, [z, y]) => [x + s * half, y, z];
    for (let i = 0; i < n; i++) { const p = points[i], q = points[(i + 1) % n]; quad(at(-1, p), at(1, p), at(1, q), at(-1, q), col); }
    for (let i = 1; i < n - 1; i++) { tri(at(1, points[0]), at(1, points[i + 1]), at(1, points[i]), col); tri(at(-1, points[0]), at(-1, points[i]), at(-1, points[i + 1]), col); }
  };
  // The circle a propeller turns in. Its colour carries the place on the circle; the shader draws the turning blades.
  const prop = (x, y, z, r) => { const at = (h, v) => [x + h * r, y + v * r, z], c = (h, v) => [3 + h, 3 + v, 0]; for (const f of [[[-1, -1], [1, -1], [1, 1]], [[-1, -1], [1, 1], [-1, 1]]]) for (const o of [f, [f[0], f[2], f[1]]]) tris.push([...o.map((p) => at(...p)), o.map((p) => c(...p)), 0]); };
  return { tris, tri, quad, loft, box, ring, drum, disc, badge, star, tube, wing, plate, prop, soft };
}

// Flat normals for the light (shared inside a soft part), and averaged ones so the ink line stays closed round the corners.
export function bake({ tris }) {
  const round = new Map(), key = (p) => p.map((v) => Math.round(v * 500)).join();
  const add = (k, n) => { const s = round.get(k) || [0, 0, 0]; n.forEach((v, i) => { s[i] += v; }); round.set(k, s); };
  const faces = tris.map(([a, b, c, col, soft]) => {
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1, unit = n.map((v) => v / l);
    for (const p of [a, b, c]) { add(key(p), unit); if (soft) add(soft + '/' + key(p), unit); }
    return { p: [a, b, c], unit, col, soft };
  });
  const out = [];
  const flat = (s) => { const l = Math.hypot(...s) || 1; return s.map((v) => v / l); };
  for (const { p, unit, col, soft } of faces) p.forEach((v, i) => out.push(...v, ...(soft ? flat(round.get(soft + '/' + key(v))) : unit), ...flat(round.get(key(v))), ...(Array.isArray(col[0]) ? col[i] : col)));
  return new Float32Array(out);
}
