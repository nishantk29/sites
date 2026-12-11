// Pure helpers for the map's line drawings: simplify a track, keep each stretch of track once, pack it small.
// Coordinates are integers in 1e-5 degrees (about 1 m); a packed path is [x0, y0, dx1, dy1, dx2, dy2, ...].
const K = 1e5;

/** Douglas-Peucker on [lon, lat] points; tolerance in metres. */
export function simplify(pts, tolM) {
  if (pts.length < 3) return pts;
  const cos = Math.cos((pts[0][1] * Math.PI) / 180);
  const m = ([x, y]) => [x * 111320 * cos, y * 111320];
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = m(pts[a]), [bx, by] = m(pts[b]);
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let far = -1, max = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = m(pts[i]);
      const d = Math.abs((px - ax) * dy - (py - ay) * dx) / len;
      if (d > max) { max = d; far = i; }
    }
    if (max > tolM) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

export function pack(pts) {
  const out = [];
  let px = 0, py = 0;
  pts.forEach(([lon, lat], i) => {
    const x = Math.round(lon * K), y = Math.round(lat * K);
    out.push(i ? x - px : x, i ? y - py : y);
    px = x; py = y;
  });
  return out;
}

export function unpack(a) {
  const pts = [];
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i += 2) { x = i ? x + a[i] : a[i]; y = i ? y + a[i + 1] : a[i + 1]; pts.push([x / K, y / K]); }
  return pts;
}

/**
 * Keep a track only when it covers ground no earlier track covers (shared track is drawn once, by the first line).
 * @param {Array<{ pts: number[][] }>} shapes  longest first
 */
export function dedupe(shapes, cellM = 40, covered = 0.9) {
  const seen = new Set();
  const cell = ([lon, lat]) => `${Math.round((lat * 111320) / cellM)},${Math.round((lon * 111320 * Math.cos((lat * Math.PI) / 180)) / cellM)}`;
  const cellsOf = (pts) => {
    const cs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const n = Math.max(1, Math.ceil((Math.hypot((pts[i + 1][0] - pts[i][0]) * 85000, (pts[i + 1][1] - pts[i][1]) * 111320)) / cellM));
      for (let j = 0; j <= n; j++) cs.push(cell([pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * j) / n, pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * j) / n]));
    }
    return cs;
  };
  const out = [];
  for (const s of shapes) {
    const cs = cellsOf(s.pts);
    if (cs.length && cs.filter((c) => seen.has(c)).length / cs.length >= covered) continue;
    cs.forEach((c) => seen.add(c));
    out.push(s);
  }
  return out;
}
