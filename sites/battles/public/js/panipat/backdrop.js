// Three small paintings that the programs in gouache.js use again and again: the rocks and trees along the horizon, the curled
// clouds, and the grass and flowers of the plain. Real Panipat is flat; the rocks are a habit of the painters.
import { rng } from '../engine/timeline.js';

export const BAND = { wide: 4096, tall: 192, times: 2, under: 0.018 }; // `times`: how often it goes round the horizon
export const CLOUDS = { wide: 2048, tall: 448, times: 2 };
export const PLANTS = { wide: 128, tall: 160, kinds: 9 };
const INK = '#3a2430', { sin, cos, PI, floor } = Math;
const board = (w, h, scale) => { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); g.scale(scale, scale); g.lineCap = g.lineJoin = 'round'; return [c, g]; };

const ROCK = [['#e9a593', '#b96f74'], ['#c9a7d0', '#8d6f9f'], ['#a9b9d6', '#6f82ab'], ['#ecc894', '#bd8c62'], ['#a8c9ae', '#6d9684'], ['#dc9fb2', '#a5677f']];
/** A rock as the Persian painters drew it: rounded fingers leaning together, each lined inside its own edge. */
function rock(g, x, y, w, h, [pale, deep], rand) {
  const n = 2 + floor(rand() * 3), lean = (rand() - 0.5) * 0.7;
  for (let i = 0; i < n + 2; i++) {
    const u = (i + 0.5) / (n + 2), fx = x + (u - 0.5) * w * 0.86, fw = (w / (n + 1)) * (0.62 + rand() * 0.3), fh = h * (0.45 + 0.55 * sin(u * PI)) * (0.75 + rand() * 0.35), tx = fx + lean * fh * 0.6;
    const path = (k) => { const q = fw * k, t = fh * (0.4 + 0.6 * k); g.beginPath(); g.moveTo(fx - q, y); g.bezierCurveTo(fx - q * 1.15, y - t * 0.45, tx - q * 0.95, y - t * 0.62, tx - q * 0.72, y - t * 0.86); g.bezierCurveTo(tx - q * 0.4, y - t * 1.06, tx + q * 0.5, y - t * 1.05, tx + q * 0.72, y - t * 0.8); g.bezierCurveTo(tx + q * 1.0, y - t * 0.6, fx + q * 1.2, y - t * 0.42, fx + q, y); };
    const c = g.createLinearGradient(0, y - fh, 0, y); c.addColorStop(0, pale); c.addColorStop(1, deep); g.fillStyle = c; path(1); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
    g.strokeStyle = deep; g.lineWidth = 1.1; for (const k of [0.74, 0.48]) { path(k); g.stroke(); } g.strokeStyle = 'rgba(255,248,232,.65)'; g.lineWidth = 1.3; g.beginPath(); g.arc(tx - fw * 0.1, y - fh * 0.78, fw * 0.42, 3.5, 5.4); g.stroke();
  }
}
function crown(g, x, y, r, tone, rand) { // a small round tree
  g.strokeStyle = '#8a5a42'; g.lineWidth = Math.max(1.4, r * 0.18); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r * 0.2, y - r, x, y - r * 1.5); g.stroke();
  g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2, q = r * (0.92 + 0.12 * sin(a * 5 + x)); g.lineTo(x + cos(a) * q, y - r * 2.1 + sin(a) * q * 1.05); } g.fillStyle = tone; g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
  for (let i = 0; i < 26; i++) { const a = rand() * PI * 2, q = r * 0.86 * Math.sqrt(rand()); g.fillStyle = i % 3 ? 'rgba(170,196,104,.85)' : 'rgba(232,214,120,.9)'; g.beginPath(); g.ellipse(x + cos(a) * q, y - r * 2.1 + sin(a) * q, r * 0.13, r * 0.07, rand() * 3, 0, 7); g.fill(); }
}
export function paintBand(scale) {
  const [c, g] = board(BAND.wide, BAND.tall, scale), W = BAND.wide, rand = rng(1590), foot = BAND.tall - 14;
  const round = (x, reach, f) => { for (const d of [0, -W, W]) if (x + d > -reach && x + d < W + reach) { g.save(); g.translate(d, 0); f(); g.restore(); } };
  const again = (x, reach, f) => { const seed = floor(rand() * 1e9); round(x, reach, () => f(rng(seed))); }; // the same rock on both sides of the seam
  for (const [step, tall, open] of [[62, 104, 0.45], [54, 66, 0.35], [44, 40, 0.2]]) for (let x = 0; x < W; x += step * (0.7 + rand() * 0.6)) {
    const swell = 0.5 + 0.5 * sin((x / W) * PI * 2 * 3 + 1) * sin((x / W) * PI * 2 * 5 + 2); if (swell < open || rand() < 0.12) continue;
    const at = x, w = step * (1.1 + rand() * 0.8), h = tall * (0.35 + 0.65 * swell) * (0.7 + rand() * 0.5), hue = ROCK[floor(rand() * ROCK.length)]; again(at, w * 2, (r) => rock(g, at, foot + 6, w, h, hue, r));
  }
  for (let i = 0; i < 130; i++) { const x = rand() * W, r = 5 + rand() * 7; again(x, 40, (q) => crown(g, x, foot + 6, r, ['#2f6b46', '#3f7a3c', '#27605a'][i % 3], q)); }
  g.fillStyle = '#8fb574'; g.fillRect(0, foot, W, BAND.tall - foot); g.fillStyle = 'rgba(58,36,48,.6)'; g.fillRect(0, foot - 0.6, W, 1.2); return c;
}
export function paintClouds(scale) {
  const [c, g] = board(CLOUDS.wide, CLOUDS.tall, scale), W = CLOUDS.wide, rand = rng(77);
  const curl = (x, y, r, way) => { g.beginPath(); for (let i = 0; i <= 22; i++) { const a = way * (i / 22) * 8.4 - 1.2, q = r * (1 - i / 25); g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.stroke(); };
  for (let i = 0; i < 15; i++) {
    const x = (i + 0.2 + rand() * 0.6) * (W / 15), y = 50 + ((i * 0.618) % 1) * (CLOUDS.tall - 110), s = 9 + rand() * 9 + y * 0.004, n = 4 + floor(rand() * 4), way = rand() < 0.5 ? 1 : -1, lobes = [], hue = ['#fffaf0', '#fdeee6', '#f3f3fb', '#fff3d9'][i % 4], line = ['#7d8fb8', '#c98f8f', '#7f94bd', '#c79a5c'][i % 4];
    for (let k = 0; k < n; k++) lobes.push([x + (k - n / 2) * s * 1.25, y + sin(k * 1.9 + i) * s * 0.5, s * (0.75 + 0.45 * sin(((k + 0.7) / n) * PI)), k]);
    for (const d of [0, -W, W]) { g.save(); g.translate(d, 0);
      const tail = () => { g.beginPath(); g.moveTo(x + way * n * s * 0.5, y - s * 0.5); g.bezierCurveTo(x + way * n * s * 1.0, y - s * 0.7, x + way * n * s * 1.2, y + s * 0.6, x + way * n * s * 1.75, y + s * 0.1); g.bezierCurveTo(x + way * n * s * 1.25, y + s * 1.2, x + way * n * s * 0.9, y + s * 0.4, x + way * n * s * 0.45, y + s * 0.8); g.closePath(); };
      g.strokeStyle = line; g.lineWidth = 4.2; tail(); g.stroke(); for (const [a, b, r] of lobes) { g.beginPath(); g.arc(a, b, r, 0, 7); g.stroke(); }
      g.fillStyle = hue; tail(); g.fill(); for (const [a, b, r] of lobes) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.lineWidth = 1.7; for (const [a, b, r, k] of lobes) curl(a, b, r * 0.78, k % 2 ? 1 : -1); g.restore(); }
  }
  return c;
}
export function paintPlants(scale) {
  const { wide, tall, kinds } = PLANTS, [c, g] = board(wide * kinds, tall, scale), rand = rng(31), foot = tall - 2;
  const blade = (x, dx, h, w, col) => { g.beginPath(); g.moveTo(x - w, foot); g.quadraticCurveTo(x - w + dx * 0.25, foot - h * 0.6, x + dx, foot - h); g.quadraticCurveTo(x + w + dx * 0.35, foot - h * 0.5, x + w, foot); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#23402f'; g.stroke(); };
  const petals = (x, y, r, n, col, eye) => { for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 - PI / 2; g.beginPath(); g.ellipse(x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, r * 0.58, r * 0.40, a, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(); } g.beginPath(); g.arc(x, y, r * 0.26, 0, 7); g.fillStyle = eye; g.fill(); g.stroke(); };
  for (let i = 0; i < kinds; i++) {
    g.save(); g.beginPath(); g.rect(i * wide + 1, 0, wide - 2, tall); g.clip(); g.translate(i * wide + wide / 2, 0); const greens = ['#5f9a4a', '#3f7f48', '#86b154'];
    if (i < 3) for (let k = 0; k < 9; k++) { const u = k / 8 - 0.5; blade(u * 34, u * (70 + i * 14) + (rand() - 0.5) * 12, (70 + 62 * (1 - 3 * u * u)) * (0.75 + rand() * 0.25), 4.5, greens[(k + i) % 3]); }
    else { const [col, eye, n, r] = [['#dc3b22', '#2a2328', 5, 17], ['#7a4fae', '#f0b63a', 3, 19], ['#f3b52b', '#b5481f', 8, 15], ['#fff8ea', '#f0b63a', 6, 14], ['#ea7f93', '#fff2d2', 5, 15], ['#f07a22', '#7c2417', 7, 15]][i - 3];
      for (let k = 0; k < 5; k++) { const u = k / 4 - 0.5; blade(u * 22, u * 86, 58 + rand() * 26, 5, greens[(k + i) % 3]); }
      for (const [x, y] of [[0, 28], [-30, 58], [31, 50], [-14, 84]].slice(0, i % 2 ? 3 : 4)) { g.strokeStyle = '#23402f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x * 0.15, foot); g.quadraticCurveTo(x * 0.5, tall * 0.65, x, y); g.stroke(); g.strokeStyle = '#5f9a4a'; g.lineWidth = 2.4; g.stroke(); petals(x, y, r, n, col, eye); } }
    g.restore();
  }
  return c;
}
// The town's name, on the ground for the reader who has drawn back to look at the whole field. painting.js turns it about its middle
// when the field is seen from the north, so that it is never upside down.
export const NAMED = { x: 76, hinge: -64, foot: 80, at: [-57, -6] };
export function paintNames(scale, font) {
  const [c, g] = board(NAMED.x * 2, NAMED.foot - NAMED.hinge, scale); g.fillStyle = '#000'; g.fillRect(0, 0, NAMED.x * 2, NAMED.foot - NAMED.hinge); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 7px ${font}`; g.fillText('Panipat', NAMED.at[0] + NAMED.x, NAMED.at[1] - NAMED.hinge); return c;
}
