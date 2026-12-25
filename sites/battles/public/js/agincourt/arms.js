// The banners, drawn from the arms of the men who commanded, simplified. All drawn here in code, side by side on one board.
import { C } from './figures.js';

const TAU = Math.PI * 2;
// A leaf standing up, one curling over at each side, a band, and a foot below it.
const lily = (g, x, y, r, col) => {
  g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = g.strokeStyle = col; g.lineWidth = 0.22;
  g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(0.42, -0.45, 0.13, 0.02); g.lineTo(-0.13, 0.02); g.quadraticCurveTo(-0.42, -0.45, 0, -1); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.2, 0.04); g.bezierCurveTo(s * 0.24, -0.62, s * 0.84, -0.62, s * 0.76, -0.08); g.stroke(); g.beginPath(); g.moveTo(s * 0.1, 0.1); g.quadraticCurveTo(s * 0.16, 0.5, s * 0.42, 0.52); g.lineWidth = 0.13; g.stroke(); g.lineWidth = 0.22; }
  g.fillRect(-0.46, -0.05, 0.92, 0.17); g.beginPath(); g.moveTo(-0.1, 0.1); g.lineTo(0, 0.72); g.lineTo(0.1, 0.1); g.fill(); g.restore();
};
const france = (g, x, y, w, h) => { g.fillStyle = C.blue; g.fillRect(x, y, w, h); const r = Math.min(w, h) * 0.24; for (const [u, v] of [[0.28, 0.32], [0.72, 0.32], [0.5, 0.76]]) lily(g, x + w * u, y + h * v, r, C.gold); };
const lions = (g, x, y, w, h) => { g.fillStyle = C.red; g.fillRect(x, y, w, h); g.strokeStyle = g.fillStyle = C.gold; g.lineWidth = h * 0.07; for (const v of [0.24, 0.53, 0.82]) { const q = y + h * v; g.beginPath(); g.moveTo(x + w * 0.2, q); g.lineTo(x + w * 0.74, q); g.stroke(); g.beginPath(); g.arc(x + w * 0.2, q - h * 0.03, h * 0.065, 0, TAU); g.fill(); for (const u of [0.28, 0.45, 0.7]) { g.beginPath(); g.moveTo(x + w * u, q); g.lineTo(x + w * (u - 0.04), q + h * 0.12); g.stroke(); } g.beginPath(); g.moveTo(x + w * 0.74, q); g.quadraticCurveTo(x + w * 0.9, q, x + w * 0.82, q - h * 0.13); g.stroke(); } };
const label3 = (g, w, col) => { g.fillStyle = col; g.fillRect(0, 7, w, 5); for (const u of [0.12, 0.44, 0.76]) g.fillRect(w * u, 7, w * 0.12, 17); };
// Banners, drawn from the arms of the men who commanded.
const ARMS = {
  england: (g, w, h) => { france(g, 0, 0, w / 2, h / 2); lions(g, w / 2, 0, w / 2, h / 2); lions(g, 0, h / 2, w / 2, h / 2); france(g, w / 2, h / 2, w / 2, h / 2); },
  york: (g, w, h) => { ARMS.england(g, w, h); label3(g, w, C.white); },
  george: (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = C.red; g.fillRect(w * 0.42, 0, w * 0.16, h); g.fillRect(0, h * 0.42, w, h * 0.16); },
  camoys: (g, w, h) => { g.fillStyle = C.gold; g.fillRect(0, 0, w, h); g.fillStyle = C.red; g.fillRect(0, 0, w, h * 0.36); g.fillStyle = C.white; for (const u of [0.2, 0.5, 0.8]) { g.beginPath(); g.arc(w * u, h * 0.18, h * 0.1, 0, TAU); g.fill(); } },
  albret: (g, w, h) => { france(g, 0, 0, w / 2, h / 2); france(g, w / 2, h / 2, w / 2, h / 2); g.fillStyle = C.red; g.fillRect(w / 2, 0, w / 2, h / 2); g.fillRect(0, h / 2, w / 2, h / 2); },
  boucicaut: (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = C.red; const x = w / 2; g.beginPath(); g.ellipse(x, h * 0.52, w * 0.1, h * 0.22, 0, 0, TAU); g.fill(); g.lineWidth = 3.4; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + s * 4, h * 0.42); g.quadraticCurveTo(x + s * w * 0.28, h * (0.12 + i * 0.06), x + s * w * (0.4 - i * 0.05), h * (0.42 + i * 0.13)); g.stroke(); } g.beginPath(); g.moveTo(x, h * 0.36); g.quadraticCurveTo(x + s * 3, h * 0.2, x + s * 9, h * 0.17); g.stroke(); g.beginPath(); g.moveTo(x, h * 0.7); g.lineTo(x + s * 8, h * 0.9); g.stroke(); } },
  orleans: (g, w, h) => { france(g, 0, 0, w, h); label3(g, w, C.white); },
  alencon: (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); g.fillStyle = C.white; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.arc(w / 2 + Math.max(-1, Math.min(1, Math.cos(a) * 1.3)) * w * 0.44, h / 2 + Math.max(-1, Math.min(1, Math.sin(a) * 1.3)) * h * 0.44, 2.3, 0, TAU); g.fill(); } france(g, w * 0.13, h * 0.13, w * 0.74, h * 0.74); },
};
export const FLAGS = Object.keys(ARMS);
/** Every banner in a row, each filling a square of `size` dots. */
export function paintBanners(size) {
  const c = document.createElement('canvas'); c.width = size * FLAGS.length; c.height = size;
  const g = c.getContext('2d'); g.lineCap = 'round';
  FLAGS.forEach((f, i) => { g.save(); g.beginPath(); g.rect(i * size, 0, size, size); g.clip(); g.translate(i * size, 0); g.scale(size / 80, size / 76); ARMS[f](g, 80, 76); g.restore(); });
  return c;
}
