// The summer cloud round the horizon, cut in tiers the way a print block is: painted once on a strip that goes twice round the
// sky. Red is how light a place is, green the line, and the cover is how much sky it hides. woodblock.js gives it the hour's colours.
import { rng } from '../engine/timeline.js';

const { max, sin } = Math;
export function paintClouds(scale) {
  const W = 3072, T = 384, c = document.createElement('canvas'), rand = rng(1942); c.width = W * scale; c.height = T * scale; const g = c.getContext('2d'); g.scale(scale, scale);
  const ink = (r, l = 0) => `rgb(${Math.round(r * 255)} ${Math.round(l * 255)} 0)`, dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  // A bank of cloud: one line round the whole of it, then its tiers, each lit from the upper left and lying over the one behind.
  const bank = (x, base, wide, tall, flat) => {
    const lobes = [], n = Math.round(wide / 7); for (let i = 0; i < n; i++) { const u = ((i + rand()) / n) * 2 - 1, dome = max(0.05, (1 - u * u) ** 0.8 * (0.66 + 0.34 * sin(u * 6 + base))), h = rand() ** 0.8 * dome; lobes.push([x + u * wide, base - h * tall, (0.10 + 0.13 * rand()) * tall * (1.25 - h * 0.7) * (0.5 + 0.5 * dome) + 2, h / dome]); } lobes.sort((a, b) => a[1] - b[1]);
    for (const d of [0, -W, W]) { if (x + d + wide * 1.4 < 0 || x + d - wide * 1.4 > W) continue; g.save(); g.translate(d, 0); g.beginPath(); g.rect(x - wide * 1.5, base - tall * 2, wide * 3, tall * 2); g.clip();
      g.fillStyle = ink(0, 1); for (const [a, b, r] of lobes) { dot(a, b, r + 1.3); g.fill(); } g.fillStyle = ink(0.40); for (const [a, b, r] of lobes) { dot(a, b, r); g.fill(); } g.fillRect(x - wide * 0.94, base - tall * 0.16, wide * 1.88, tall * 0.16);
      const tier = (light, from, up, less) => { g.fillStyle = ink(light); for (const [a, b, r, h] of lobes) if (h > from) { dot(a - r * 0.10, b - r * up, r * less); g.fill(); } };
      tier(0.62, 0.06, 0.16, 0.92); for (const [a, b, r, h] of lobes) if (h > 0.22) { g.fillStyle = ink(0.40 + 0.2 * h); dot(a + r * 0.10, b + r * 0.12, r); g.fill(); g.fillStyle = ink(0.80); dot(a, b - r * 0.06, r * 0.96); g.fill(); g.fillStyle = ink(1); dot(a - r * 0.14, b - r * 0.26, r * 0.84); g.fill(); }
      // The flat foot of the cloud, wiped away in level streaks.
      g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 8; i++) { g.fillStyle = `rgb(70 0 0 / ${0.07 + 0.05 * i})`; g.fillRect(x - wide * 1.5, base - (8 - i) * flat, wide * 3, flat * (8 - i)); } g.restore(); }
  };
  for (let i = 0; i < 22; i++) bank((i + rand()) * (W / 22), T - 5 - rand() * 6, 90 + rand() * 120, 14 + rand() * 18, 1.6); // far off and low
  for (const [x, w, h] of [[260, 260, 150], [900, 190, 96], [1370, 330, 210], [2010, 210, 120], [2440, 290, 172], [2930, 170, 88]]) bank(x, T - 30 - rand() * 10, w, h, 5);
  g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 15; i++) { const x = rand() * W, y = 30 + rand() * 200, l = 90 + rand() * 210, h = 3 + rand() * 4; for (const d of [0, -W, W]) { g.fillStyle = ink(0.95); g.globalAlpha = 0.75; g.beginPath(); g.ellipse(x + d, y, l, h, 0, 0, 7); g.ellipse(x + d + l * 0.4, y + h * 1.8, l * 0.6, h * 0.7, 0, 0, 7); g.fill(); g.globalAlpha = 1; } } // thin bands high up
  return c;
}
