// The route as a line you can measure along. Positions on it are (s, d): metres along the road, and metres to the right
// of its middle. Coordinates are x east and z south, in metres.
export function points(flat) {
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push([flat[i] / 10, flat[i + 1] / 10]);
  return out;
}

export function makeRoad(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const length = at[at.length - 1];
  const find = (s) => {
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
    return lo;
  };
  // Direction is blended between neighbouring pieces, so the view doesn't jerk at each point.
  const dir = (i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function place(s, d = 0) {
    const q = Math.max(0, Math.min(length, s)), i = Math.min(find(q), pts.length - 2), t = (q - at[i]) / (at[i + 1] - at[i] || 1);
    const h = dir(i) + turn(dir(i), dir(i + 1)) * t;
    // Beyond either end the road carries straight on.
    const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + Math.cos(h) * (s - q) - Math.sin(h) * d;
    const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + Math.sin(h) * (s - q) + Math.cos(h) * d;
    return { x, z, h };
  }
  // How sharply the road turns at s, in radians per metre; positive turns right.
  const bend = (s) => turn(place(s - 20).h, place(s + 20).h) / 40;
  return { pts, length, place, bend };
}
