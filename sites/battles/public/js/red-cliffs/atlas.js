// Red Cliffs' brushwork: every mark in the painting (ships, soldiers, cliffs, trees, flames, smoke) is drawn here
// once, with a seeded brush, onto one sheet that the renderer cuts sprites from. Nothing is traced from a painting.
import { rng } from '../engine/timeline.js';

export const INK = '#1d1915';
export const INDIGO = '#2f4a63';
export const OCHRE = '#a8743a';
export const CINNABAR = '#b5391f';

// A brush stroke along a line of points: pressure swells in the middle, the hair runs dry in places.
function brush(c, rand, pts, width, { dry = 0.06, taper = 0.6, alpha = 0.9, color = INK } = {}) {
  c.fillStyle = color;
  const seg = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
  let done = 0;
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.ceil(seg[i - 1] / 0.8));
    for (let k = 0; k < n; k++) {
      const u = k / n, at = (done + u * seg[i - 1]) / len;
      if (rand() < dry * (0.3 + at * 1.4)) continue;
      const press = 1 - taper * Math.abs(at * 2 - 1) ** 2.2;
      const r = Math.max(0.4, width * 0.5 * press * (0.82 + rand() * 0.36));
      c.globalAlpha = alpha * (0.7 + rand() * 0.3);
      c.beginPath();
      c.arc(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u + (rand() - 0.5) * r * 0.35, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u + (rand() - 0.5) * r * 0.35, r, 0, 7);
      c.fill();
    }
    done += seg[i - 1];
  }
  c.globalAlpha = 1;
}
const curve = (a, b, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * d[0], v * v * a[1] + 2 * v * u * b[1] + u * u * d[1]]; });
// A wet wash: a soft pool of thin colour.
function wash(c, x, y, rx, ry, color, alpha) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, color); g.addColorStop(0.6, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
}
function fill(c, pts, color, alpha) {
  c.globalAlpha = alpha; c.fillStyle = color; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill(); c.globalAlpha = 1;
}
const dab = (c, rand, x, y, w, h, opts) => brush(c, rand, [[x - w / 2, y], [x + w / 2, y + (rand() - 0.5) * h]], h, { taper: 0.4, ...opts });

// --- ships ------------------------------------------------------------------------------------------------------
function hull(c, rand, x0, x1, y, sag, thick) {
  const line = curve([x0, y - 7], [(x0 + x1) / 2, y + sag], [x1, y - 10], 20);
  fill(c, [...line, [x1 - 8, y - 15], [x0 + 6, y - 12]], INK, 0.5);
  brush(c, rand, line, thick, { taper: 0.5 });
  brush(c, rand, [[x0 + 4, y - 12], [x1 - 6, y - 15]], 2.2, { dry: 0.15 });
}
function banner(c, rand, x, y, len, color, drop = 6) {
  const top = curve([x, y], [x - len * 0.5, y - 5], [x - len, y + 2], 8), low = curve([x - len, y + drop], [x - len * 0.5, y + drop - 3], [x, y + drop + 4], 8);
  fill(c, [...top, ...low], color, 0.88);
  brush(c, rand, top, 1.4, { color, dry: 0.1 });
}
// Cao Cao's ships: the tall decked warships of the Jing fleet, heavy and dark, under indigo banners.
function caoShip(c, w, h, rand, v) {
  hull(c, rand, 8, w - 8, h - 24, 12, 8);
  for (let i = 0; i < 7; i++) brush(c, rand, [[26 + i * 16, h - 19], [20 + i * 16, h - 6]], 1.6, { dry: 0.2, alpha: 0.7 });
  const a = 40 + v * 4, b = w - 42;
  fill(c, [[a, h - 38], [b, h - 40], [b, h - 60], [a, h - 58]], '#e7dcc2', 0.7);
  brush(c, rand, [[a, h - 38], [a, h - 58]], 2.4); brush(c, rand, [[b, h - 40], [b, h - 60]], 2.4);
  brush(c, rand, curve([a - 8, h - 56], [(a + b) / 2, h - 64], [b + 8, h - 58]), 3.6, { taper: 0.3 });
  for (let x = a + 7; x < b - 3; x += 9) brush(c, rand, [[x, h - 52], [x, h - 44]], 2.2, { alpha: 0.8 });
  if (v !== 1) {
    brush(c, rand, [[a + 14, h - 62], [a + 14, h - 76]], 2); brush(c, rand, [[b - 14, h - 63], [b - 14, h - 77]], 2);
    brush(c, rand, curve([a + 6, h - 76], [(a + b) / 2, h - 83], [b - 6, h - 77]), 3.2, { taper: 0.3 });
  }
  const m = w / 2 + (v - 1) * 6;
  brush(c, rand, [[m, h - 62], [m + 1, 10]], 2.4, { taper: 0.2 });
  banner(c, rand, m, 12, 40, INDIGO, 9);
  banner(c, rand, a + 2, h - 74, 18, INDIGO, 5); brush(c, rand, [[a + 2, h - 58], [a + 2, h - 78]], 1.4);
}
// Sun Quan's ships: lighter river craft with a battened sail washed in ochre.
function alliedShip(c, w, h, rand, v) {
  hull(c, rand, 12, w - 12, h - 22, 10, 6.5);
  const m = w / 2 + 4 - v * 5;
  brush(c, rand, [[m, h - 32], [m, 8]], 2.2, { taper: 0.2 });
  const sail = [[m - 3, 16], [m - 34 + v * 4, 22], [m - 38 + v * 4, h - 46], [m - 3, h - 38]];
  fill(c, sail, OCHRE, 0.55); fill(c, sail, '#e9dcbc', 0.25);
  for (let i = 0; i < 6; i++) { const y = 20 + i * ((h - 62) / 5); brush(c, rand, curve([m - 3, y], [m - 20, y + 3], [m - 36 + v * 4, y + 5 + i], 6), 1.5, { color: '#4a3520', dry: 0.15 }); }
  fill(c, [[m + 8, h - 32], [m + 30, h - 34], [m + 30, h - 45], [m + 8, h - 44]], '#e7dcc2', 0.7);
  brush(c, rand, curve([m + 4, h - 44], [m + 19, h - 50], [m + 34, h - 45], 8), 3, { taper: 0.3 });
  brush(c, rand, [[m + 9, h - 33], [m + 9, h - 43]], 1.8); brush(c, rand, [[m + 29, h - 35], [m + 29, h - 44]], 1.8);
  banner(c, rand, m, 9, 20, OCHRE, 5);
}
// Huang Gai's ships: the load of reeds and oil hidden under red cloths, with banners and dragon pennants.
function fireShip(c, w, h, rand, sail) {
  hull(c, rand, 12, w - 12, h - 22, 10, 6.5);
  const heap = curve([22, h - 32], [w / 2, h - 66], [w - 24, h - 34], 16);
  fill(c, [...heap, [w - 24, h - 30], [22, h - 29]], CINNABAR, 0.9);
  brush(c, rand, heap, 2.2, { color: '#6d1d10', dry: 0.12 });
  for (let i = 0; i < 4; i++) brush(c, rand, curve([36 + i * 16, h - 34], [40 + i * 15, h - 44], [44 + i * 13, h - 50 + i], 6), 1.3, { color: '#6d1d10', alpha: 0.7 });
  brush(c, rand, [[w - 30, h - 34], [w - 28, 26]], 1.8, { taper: 0.2 });
  brush(c, rand, curve([w - 28, 28], [w - 52, 20], [w - 74, 34], 12), 3.4, { color: CINNABAR, taper: 0.8 });
  brush(c, rand, [[30, h - 34], [31, 40]], 1.6, { taper: 0.2 });
  brush(c, rand, curve([31, 42], [18, 38], [6, 50], 10), 2.8, { color: OCHRE, taper: 0.8 });
  if (sail) {
    const m = w / 2 + 6;
    brush(c, rand, [[m, h - 52], [m, 6]], 2, { taper: 0.2 });
    const s = [[m - 2, 10], [m - 30, 16], [m - 33, h - 62], [m - 2, h - 56]];
    fill(c, s, '#efe6cf', 0.8);
    for (let i = 0; i < 5; i++) { const y = 14 + i * ((h - 72) / 4); brush(c, rand, [[m - 2, y], [m - 31, y + 5]], 1.3, { color: '#4a3520', dry: 0.15 }); }
  }
}
function skiff(c, w, h, rand) {
  brush(c, rand, curve([6, h - 16], [w / 2, h - 6], [w - 6, h - 17], 10), 4, { taper: 0.5 });
  for (const x of [w / 2 - 9, w / 2 + 6]) { brush(c, rand, [[x, h - 16], [x, h - 26]], 3.4, { taper: 0.3 }); brush(c, rand, [[x, h - 30], [x + 0.5, h - 29]], 4); }
  brush(c, rand, [[w / 2 + 8, h - 22], [w - 4, h - 6]], 1.2);
}
function hulk(c, w, h, rand) {
  brush(c, rand, curve([10, h - 22], [w / 2, h - 6], [w - 14, h - 26], 18), 7, { dry: 0.3, taper: 0.7 });
  for (let i = 0; i < 6; i++) brush(c, rand, [[28 + i * 14, h - 16], [24 + i * 15 + rand() * 6, h - 34 - rand() * 12]], 2, { dry: 0.35, alpha: 0.8 });
  brush(c, rand, [[w / 2 + 6, h - 18], [w / 2 + 30, h - 58]], 2.6, { dry: 0.3 });
}

// --- people -----------------------------------------------------------------------------------------------------
function soldier(c, rand, x, y, s, spear = true) {
  brush(c, rand, [[x, y - 5 * s], [x + (rand() - 0.5) * 2, y - 15 * s]], 6.2 * s, { taper: 0.45 });
  brush(c, rand, [[x - 1.5 * s, y], [x - 1, y - 6 * s]], 2 * s); brush(c, rand, [[x + 2 * s, y], [x + 1, y - 6 * s]], 2 * s);
  brush(c, rand, [[x, y - 19 * s], [x + 0.6, y - 19.4 * s]], 5 * s, { taper: 0 });
  if (spear) brush(c, rand, [[x + 4 * s, y - 2 * s], [x + 7 * s, y - 34 * s]], 1.1, { taper: 0.1, dry: 0.1 });
}
function foot(c, w, h, rand, v, color) {
  const n = 5 + (v % 2);
  for (let i = 0; i < n; i++) soldier(c, rand, 14 + i * ((w - 28) / (n - 1)) + (rand() - 0.5) * 5, h - 8 - (i % 2) * 9 - rand() * 4, 1, i !== 2);
  const x = 14 + 2 * ((w - 28) / (n - 1)) + 6;
  brush(c, rand, [[x, h - 12], [x + 1, 8]], 1.5, { taper: 0.1 });
  banner(c, rand, x + 1, 10, 20, color, 12);
}
function horse(c, w, h, rand, v, color) {
  const x = w / 2 - 6, y = h - 30;
  brush(c, rand, curve([x - 18, y + 1], [x, y - 5], [x + 17, y], 10), 12, { taper: 0.35 });
  brush(c, rand, curve([x + 14, y - 2], [x + 22, y - 12], [x + 25, y - 21], 8), 7, { taper: 0.4 });
  brush(c, rand, [[x + 24, y - 22], [x + 33, y - 17]], 5, { taper: 0.5 });
  const g = v ? 5 : 0;
  for (const [a, b] of [[-15, -20 - g], [-10, -8 + g], [11, 8 - g], [15, 22 + g]]) brush(c, rand, curve([x + a, y + 3], [x + (a + b) / 2 + 2, y + 14], [x + b, y + 24], 6), 2.4, { taper: 0.3 });
  brush(c, rand, curve([x - 18, y - 2], [x - 28, y - 4], [x - 30, y + 10], 8), 2.6, { taper: 0.8, dry: 0.2 });
  soldier(c, rand, x + 1, y - 2, 0.95);
  if (v) { brush(c, rand, [[x - 6, y - 8], [x - 5, 6]], 1.4, { taper: 0.1 }); banner(c, rand, x - 5, 8, 18, color, 10); }
}
function fallen(c, w, h, rand) {
  for (let i = 0; i < 3; i++) { const x = 12 + i * 18 + rand() * 6, y = h - 8 - rand() * 8; brush(c, rand, [[x, y], [x + 13, y + (rand() - 0.5) * 4]], 4.5, { dry: 0.25, alpha: 0.75 }); brush(c, rand, [[x + 16, y], [x + 16.5, y]], 3.6, { alpha: 0.75 }); }
  brush(c, rand, [[8, h - 6], [w - 10, h - 20]], 1, { dry: 0.3, alpha: 0.7 });
}
function tent(c, w, h, rand, v) {
  const x = w / 2, top = 26 + v * 4;
  fill(c, [[x, top], [x + 34, h - 8], [x - 34, h - 8]], '#e9dfc6', 0.85);
  brush(c, rand, curve([x, top], [x - 12, h - 30], [x - 36, h - 7], 10), 3.4, { taper: 0.4 });
  brush(c, rand, curve([x, top], [x + 12, h - 30], [x + 36, h - 7], 10), 3.4, { taper: 0.4 });
  brush(c, rand, [[x - 4, h - 8], [x, h - 30], [x + 5, h - 8]], 1.8, { alpha: 0.8 });
  brush(c, rand, [[x, top + 2], [x, 6]], 1.4, { taper: 0.1 });
  banner(c, rand, x, 8, 16, INDIGO, 6);
}

// --- land -------------------------------------------------------------------------------------------------------
// A hill: a soft southern ridge in pale wash, long "hemp-fibre" strokes down its slopes, moss dots on the crest.
function ridge(w, h, rand, peaks, rough) {
  const n = 64, out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    let y = 0;
    for (const [at, tall, wide] of peaks) y = Math.max(y, tall * Math.exp(-(((u - at) / wide) ** 2)));
    y *= Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.08 - 0.04))) ** 0.5;
    out.push([u * w, h - 6 - y * (h - 18) + (rand() - 0.5) * rough]);
  }
  return out;
}
function mist(c, w, h, from) {
  c.globalCompositeOperation = 'destination-out';
  const g = c.createLinearGradient(0, h * from, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}
function hill(c, w, h, rand, v) {
  const peaks = [[0.3 + rand() * 0.1, 0.75 + rand() * 0.25, 0.17], [0.62 + rand() * 0.1, 0.55 + rand() * 0.3, 0.2], [0.12 + v * 0.02, 0.35, 0.1], [0.88, 0.3, 0.1]];
  const top = ridge(w, h, rand, peaks, 3);
  c.save(); c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(52,56,50,0.62)'); g.addColorStop(0.55, 'rgba(70,74,64,0.3)'); g.addColorStop(1, 'rgba(70,74,64,0.05)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const [x, y] = top[4 + Math.floor(rand() * 56)], lean = (x / w - 0.5) * 60 + (rand() - 0.5) * 30, len = 30 + rand() * 60;
    brush(c, rand, curve([x, y + 2], [x + lean * 0.4, y + len * 0.5], [x + lean, y + len], 10), 1.6 + rand() * 1.6, { alpha: 0.35, dry: 0.25, taper: 0.8 });
  }
  c.restore();
  brush(c, rand, top, 3.2, { dry: 0.18, taper: 0.75, alpha: 0.85 });
  for (let i = 0; i < 60; i++) { const [x, y] = top[6 + Math.floor(rand() * 52)]; dab(c, rand, x + (rand() - 0.5) * 8, y + rand() * 16 - 3, 5 + rand() * 4, 2.6, { alpha: 0.75 }); }
  mist(c, w, h, 0.45);
}
// The cliffs: sheer rock faces cut with short hard strokes, washed with a little red earth.
function cliff(c, w, h, rand, v) {
  const n = 40, top = [];
  let y = h * 0.4;
  for (let i = 0; i <= n; i++) {
    const u = i / n, edge = Math.min(1, Math.sin(Math.PI * u) * 2.6);
    if (rand() < 0.22) y = h * (0.1 + rand() * 0.34);
    top.push([u * w, h - 8 - (h - 8 - y) * edge + (rand() - 0.5) * 4]);
  }
  c.save(); c.beginPath(); top.forEach(([x, yy], i) => (i ? c.lineTo(x, yy) : c.moveTo(x, yy))); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(60,52,46,0.5)'); g.addColorStop(1, 'rgba(60,52,46,0.12)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) wash(c, rand() * w, h * (0.3 + rand() * 0.5), 40 + rand() * 50, 50 + rand() * 40, CINNABAR, 0.2 + rand() * 0.14);
  for (let i = 0; i < 70; i++) {
    const [x, yy] = top[2 + Math.floor(rand() * 36)], len = 16 + rand() * 60, off = rand() * (h - yy - 30);
    brush(c, rand, [[x + (rand() - 0.5) * 10, yy + off], [x + (rand() - 0.5) * 16, yy + off + len]], 2 + rand() * 3.4, { alpha: 0.42, dry: 0.3, taper: 0.9 });
  }
  for (let i = 3; i < n - 2; i += 2 + Math.floor(rand() * 3)) brush(c, rand, [[top[i][0], top[i][1]], [top[i][0] + (rand() - 0.5) * 12, h - 12 - rand() * 30]], 2.4, { alpha: 0.7, dry: 0.22, taper: 0.5 });
  c.restore();
  brush(c, rand, top, 3.8, { dry: 0.14, taper: 0.6 });
  for (let i = 0; i < 26; i++) { const [x, yy] = top[3 + Math.floor(rand() * 34)]; dab(c, rand, x + (rand() - 0.5) * 8, yy - 1 + rand() * 6, 5 + rand() * 5, 3, { alpha: 0.85 }); }
  for (let i = 0; i < 3 + v; i++) { const [x, yy] = top[5 + Math.floor(rand() * 30)]; brush(c, rand, [[x, yy], [x + 2, yy - 14]], 1.6); for (let k = 0; k < 5; k++) dab(c, rand, x + (rand() - 0.5) * 12, yy - 12 - rand() * 9, 9, 3, { alpha: 0.85 }); }
  mist(c, w, h, 0.62);
}
function farHill(c, w, h, rand) {
  const top = ridge(w, h, rand, [[0.25 + rand() * 0.1, 0.8, 0.14], [0.55, 1, 0.16], [0.8, 0.6, 0.12]], 1.5);
  c.beginPath(); top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(w, h); c.lineTo(0, h); c.closePath();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(66,78,80,0.5)'); g.addColorStop(1, 'rgba(66,78,80,0.08)');
  c.fillStyle = g; c.fill();
  mist(c, w, h, 0.4);
}
function tree(c, w, h, rand, v) {
  const x = w / 2 + (rand() - 0.5) * 8;
  brush(c, rand, curve([x, h - 4], [x + (v - 1) * 7, h - 40], [x + (rand() - 0.5) * 10, h - 76], 12), 4.2, { taper: 0.5, dry: 0.12 });
  for (let i = 0; i < 3; i++) brush(c, rand, [[x + (rand() - 0.5) * 4, h - 44 - i * 10], [x + (i % 2 ? 1 : -1) * (14 + rand() * 12), h - 60 - i * 12]], 1.8, { taper: 0.6 });
  for (let i = 0; i < 44; i++) {
    const a = rand() * 6.28, r = Math.sqrt(rand()) * 30;
    dab(c, rand, x + Math.cos(a) * r * 1.05, h - 80 + Math.sin(a) * r * 0.8, 9 + rand() * 7, 3.6, { alpha: 0.45 + rand() * 0.45, dry: 0.04 });
  }
}
function reed(c, w, h, rand) {
  for (let i = 0; i < 11; i++) {
    const x = 10 + rand() * (w - 20), lean = (rand() - 0.3) * 30, tall = 22 + rand() * 30;
    brush(c, rand, curve([x, h - 3], [x + lean * 0.2, h - tall * 0.6], [x + lean, h - tall], 8), 1.5, { taper: 0.7, dry: 0.12, alpha: 0.85 });
    if (rand() < 0.5) dab(c, rand, x + lean, h - tall, 6, 2.4, { alpha: 0.8 });
  }
}

// --- fire and smoke ---------------------------------------------------------------------------------------------
function flame(c, w, h, rand, v) {
  const tongue = (x, tall, wide, color, alpha) => {
    const lean = (rand() - 0.5) * 22 - 8;
    const left = curve([x - wide, h - 4], [x - wide * 1.2, h - tall * 0.45], [x + lean, h - tall], 12), right = curve([x + lean, h - tall], [x + wide * 0.5, h - tall * 0.5], [x + wide, h - 4], 12);
    fill(c, [...left, ...right], color, alpha);
    brush(c, rand, left, 2.4, { color, taper: 0.8, dry: 0.2 }); brush(c, rand, right, 2, { color, taper: 0.8, dry: 0.25 });
  };
  wash(c, w / 2, h - 34, w * 0.46, h * 0.36, '#e06a2a', 0.42);
  for (let i = 0; i < 4; i++) tongue(w / 2 + (i - 1.5) * 13 + v * 3, 60 + rand() * 56, 12 + rand() * 6, CINNABAR, 0.9);
  for (let i = 0; i < 3; i++) tongue(w / 2 + (i - 1) * 12 - v * 2, 40 + rand() * 40, 9 + rand() * 4, '#e0752c', 0.92);
  for (let i = 0; i < 2; i++) tongue(w / 2 + (i - 0.5) * 12, 22 + rand() * 24, 6, '#f1c673', 0.95);
}
function smoke(c, w, h, rand) {
  for (let i = 0; i < 26; i++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * w * 0.26, s = w * (0.1 + rand() * 0.14); wash(c, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, s, s, '#231f1b', 0.13); }
  c.fillStyle = '#231f1b';
  for (let i = 0; i < 500; i++) { const a = rand() * 6.28, r = Math.sqrt(rand()) * w * 0.4; c.globalAlpha = 0.05 + rand() * 0.07; c.fillRect(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1.6, 1.6); }
  c.globalAlpha = 1;
}
function ember(c, w, h) { wash(c, w / 2, h / 2, w / 2 - 2, w / 2 - 2, '#ef8a36', 1); }
function arrow(c, w, h, rand) { brush(c, rand, [[4, h / 2], [w - 4, h / 2]], 1.6, { taper: 0.2, dry: 0 }); }

// name, width, height, painter, how many variants. Sizes are pixels on the sheet.
const SHEET = [
  ['caoShip', 176, 136, caoShip, 3], ['alliedShip', 136, 136, alliedShip, 3], ['fireShip', 136, 136, (c, w, h, r) => fireShip(c, w, h, r, false), 1],
  ['fireShipSail', 136, 136, (c, w, h, r) => fireShip(c, w, h, r, true), 1], ['skiff', 72, 48, skiff, 1], ['hulk', 136, 72, hulk, 2],
  ['footCao', 104, 84, (c, w, h, r, v) => foot(c, w, h, r, v, INDIGO), 3], ['footAllied', 104, 84, (c, w, h, r, v) => foot(c, w, h, r, v, OCHRE), 2],
  ['horse', 104, 88, (c, w, h, r, v) => horse(c, w, h, r, v, INDIGO), 2], ['fallen', 72, 36, fallen, 2], ['tent', 100, 80, tent, 2],
  ['hill', 400, 220, hill, 4], ['cliff', 400, 260, cliff, 3], ['farHill', 400, 120, farHill, 2], ['tree', 100, 128, tree, 3], ['reed', 100, 64, reed, 2],
  ['flame', 104, 136, flame, 3], ['smoke', 256, 256, smoke, 2], ['ember', 20, 20, ember, 1], ['arrow', 40, 10, arrow, 1],
];

// Paints the sheet. Returns the canvas and, per name, a list of [u0, v0, u1, v1] rectangles.
export function paintAtlas(size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const rand = rng(208);
  const cells = {};
  let x = 0, y = 0, row = 0;
  const pad = 6;
  for (const [name, w, h, paint, count] of SHEET) {
    cells[name] = [];
    for (let v = 0; v < count; v++) {
      if (x + w + pad * 2 > size) { x = 0; y += row; row = 0; }
      c.save(); c.translate(x + pad, y + pad); c.beginPath(); c.rect(0, 0, w, h); c.clip();
      paint(c, w, h, rand, v);
      c.restore();
      cells[name].push([(x + pad) / size, (y + pad) / size, (x + pad + w) / size, (y + pad + h) / size]);
      x += w + pad * 2; row = Math.max(row, h + pad * 2);
    }
  }
  return { canvas, cells };
}

// The writing on the painting: place names in brush script and one red seal. `rect` is the ground it covers.
export function paintNames(font, rect, size = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = Math.round(size * (rect.d / rect.w));
  const c = canvas.getContext('2d'), k = size / rect.w;
  const put = (text, x, z, tall, alpha) => {
    c.font = `${tall * k}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.globalAlpha = alpha;
    [...text].forEach((ch, i) => c.fillText(ch, (x - rect.x) * k, (z - rect.z + i * tall * 1.04) * k));
  };
  put('赤壁', 50, 22, 9, 0.88);
  put('乌林', 62, -34, 7, 0.8);
  put('长江', -66, -3.4, 6.4, 0.5);
  put('华容道', -70, -52, 4.6, 0.6);
  // The seal under the title: the two characters again, cut in red.
  const sx = (50 - rect.x) * k, sz = (40.5 - rect.z) * k, s = 5.2 * k;
  c.globalAlpha = 0.9; c.fillStyle = CINNABAR; c.fillRect(sx - s / 2, sz - s / 2, s, s);
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.font = `${2.5 * k}px ${font}`;
  c.fillText('赤', sx, sz - s * 0.23); c.fillText('壁', sx, sz + s * 0.25);
  c.globalCompositeOperation = 'source-over';
  return canvas;
}
