// The clouds of the night: the scrolling bands of breath and mist that Han painters ran round their lacquer coffins and bowls,
// painted once on a strip that goes three times round the sky. Green is the body of a band, red the drawn line along its edge;
// lacquer.js gives them the night's colours.
import { rng } from '../engine/timeline.js';

const { sin, cos, PI, max, min } = Math;
export function paintScrolls(scale) {
  const W = 4096, T = 640, c = document.createElement('canvas'), rand = rng(208); c.width = W * scale; c.height = T * scale; const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = g.lineCap = 'round';
  // A ribbon along a line of points [x, y, half its width]: its body, then its two edges.
  const ribbon = (pts, line) => {
    const side = (s) => pts.map(([x, y, w], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * w * s, y + ((b[0] - a[0]) / l) * w * s]; }), L = side(1), R = side(-1);
    g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); [...R].reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = 'rgb(0 255 0)'; g.fill(); g.strokeStyle = 'rgb(255 255 0)'; g.lineWidth = line; g.stroke();
  };
  // A line whose bend tightens as it goes: from (x, y), heading `a`, `long` in all, turning `turn` in the end, most of it late, with a slow wave in it.
  const bend = (x, y, a, long, turn, wide, late = 2.6, wave = 0, from = 0) => { const n = 56, out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([x, y, max(0.4, wide(u))]); const h = a + turn * u ** late + wave * sin(from + u * 7.5) * (1 - u ** late), step = (long / n) * (1 - 0.5 * u); x += cos(h) * step; y += sin(h) * step; } return out; };
  const swell = (s, k, head = 0) => (u) => s * k * sin(PI * min(1, u) ** 0.75) ** 0.8 + s * head * max(0, 1 - ((u - 0.97) / 0.05) ** 2) ** 0.5;
  const cloud = (x, y, s) => { // three or four bands, one under another, that part and curl away from each other at their heads
    const line = 1.0 + s * 0.020, n = 3 + Math.floor(rand() * 2);
    for (let j = 0; j < n; j++) {
      const way = j < n / 2 ? -1 : 1, X = x + s * (2 + 5 * rand()) * (j % 2 ? 1 : 0.2), Y = y + (j - (n - 1) / 2) * s * 1.25, band = bend(X, Y, 0.05 * way, s * (15 + 9 * rand()), way * PI * 1.75, swell(s, 0.24, 0.12), 5.5, 0.17, rand() * 6);
      for (const [u, up, k] of [[0.26, -way, 0.50], [0.44, way, 0.62], [0.58, -way, 0.80], [0.70, way, 1.0]]) { if (rand() < 0.25) continue; const i = Math.floor(u * 56), p = band[i], q = band[i + 1]; ribbon(bend(p[0], p[1] + up * s * 0.10, Math.atan2(q[1] - p[1], q[0] - p[0]) + up * 0.10, s * k * 5.6, up * PI * 1.9, swell(s * k, 0.17, 0.13), 2.0), line * 0.85); }
      ribbon(band, line);
    }
    for (let i = 0; i < 5; i++) ribbon(bend(x + s * 16 * rand(), y + (rand() - 0.5) * s * 5.5, 0.05 * (rand() - 0.5), s * (2.5 + 4 * rand()), 0.3 * (rand() - 0.5), (u) => s * 0.05 * sin(PI * u), 2), line * 0.75);
  };
  // None may cross the seam of the strip, so the last one stops short of it.
  for (let i = 0; i < 10; i++) { const s = 12 + 12 * ((i * 0.382) % 1); cloud(i * (W / 10) + rand() * 60, 110 + 410 * ((i * 0.618 + 0.1) % 1), s); }
  return c;
}
