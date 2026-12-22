// Pure helpers for build-segments.mjs: cut the stretch of a shape between two stops.

const d2 = ([x1, y1], [x2, y2]) => { const dx = (x1 - x2) * 0.76, dy = y1 - y2; return dx * dx + dy * dy; }; // 0.76 ~ cos(40.7 deg)

/** Index of the shape vertex nearest p, searching from `from` on (a train never runs backwards along its shape). */
export function nearestIndex(line, p, from = 0) {
  let best = from, bd = Infinity;
  for (let i = from; i < line.length; i++) { const d = d2(line[i], p); if (d < bd) { bd = d; best = i; } }
  return best;
}

/** The shape between stops a and b (inclusive of both stop points), and the vertex index where b was found. */
export function cutBetween(line, a, b, from = 0) {
  const i = nearestIndex(line, a, from);
  const j = nearestIndex(line, b, i);
  return { pts: [a, ...line.slice(i + 1, j), b], end: j };
}

/** How long a line is, in degrees of latitude: enough to compare two cuts of the same track. */
export const lineLength = (line) => line.slice(1).reduce((sum, p, i) => sum + Math.sqrt(d2(line[i], p)), 0);

export function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}
