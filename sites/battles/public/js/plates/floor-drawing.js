// Cannae as a floor: Hannibal's middle gives way, his foot turn in on both sides and his horsemen close the back.
// The picture is painted small and flat, one dot to each stone, and painted again as the figures move.
import { smooth } from './wool-drawing.js';
export const HEIGHT = 100;
export const HUES = { ground: '#b8722c', sand: '#c98a3e', far: '#9a5a22', dark: '#1d1512', red: '#a32a17', brick: '#c9512b', cream: '#eadbb8', white: '#f6eedb', gold: '#e2a52e', teal: '#12686b', aqua: '#3f9c97', brown: '#5a3218', skin: '#cf8a58', olive: '#5d6b2c', leaf: '#8a9440', steel: '#8d979a', blue: '#27466e' };

const HORSE = [[3, 23], [5, 17], [11, 10.5], [15, 7], [16.5, 1.5], [20, 6.5], [28, 10], [37, 18], [46, 22.5], [58, 23], [69, 19.5], [78, 23], [82, 31], [80, 40], [74, 44], [57, 43], [46, 41.5], [36, 40], [30, 32], [26.5, 24.5], [20, 21], [13, 25], [7, 27.5]];
const shape = (ctx, pts, hue, edge = HUES.dark, w = 1.1) => { const p = smooth(pts, true, 5); ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); ctx.fillStyle = hue; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = w; ctx.stroke(); } };
const line = (ctx, pts, hue, w) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.strokeStyle = hue; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
const at = (ctx, x, y, s, flip, draw) => { ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s); draw(); ctx.restore(); };

/** A leg in two parts, swung by the stride: from the hip, to the knee, to the hoof. */
function leg(ctx, x, y, swing, bend, hue, long = 13) { const kx = x + Math.sin(swing) * long, ky = y + Math.cos(swing) * long, a = swing + bend, fx = kx + Math.sin(a) * long * 0.98, fy = ky + Math.cos(a) * long * 0.98; line(ctx, [[x, y], [kx, ky], [fx, fy]], HUES.dark, 7.4); line(ctx, [[x, y], [kx, ky], [fx, fy]], hue, 5); line(ctx, [[fx - 1.6, fy + 0.6], [fx + 0.6, fy + 0.6]], HUES.dark, 3.4); }

/** A Numidian rider without saddle or bridle, facing left, javelin up. */
export function rider(ctx, x, y, s, flip, stride, { horse, coat, shield }) {
  at(ctx, x, y, s, flip, () => {
    const g = (k) => Math.sin(stride + k), dim = horse === HUES.cream ? HUES.steel : HUES.brown, lift = Math.abs(g(0)) * -2.2; ctx.translate(-44, lift);
    leg(ctx, 38, 37, -0.35 + g(2.2) * 0.75, 0.55 + 0.5 * g(3.2), dim); leg(ctx, 73, 37, 0.35 + g(0.6) * 0.65, -0.5 - 0.4 * g(1.4), dim);
    line(ctx, [[79, 25], [88, 22 + g(1) * 2], [96, 27 + g(0.4) * 3]], HUES.dark, 5); shape(ctx, HORSE, horse, HUES.dark, 1.7);
    leg(ctx, 34, 37, -0.45 + g(3) * 0.75, 0.6 + 0.5 * g(4), horse); leg(ctx, 77, 36, 0.4 + g(1.4) * 0.65, -0.5 - 0.4 * g(2.2), horse);
    line(ctx, [[19, 5.6], [29, 9.4], [38, 17]], HUES.dark, 3.4); line(ctx, [[11.5, 14.4], [13, 14.4]], HUES.dark, 2);
    line(ctx, [[52, 22], [46, 33], [51, 42]], HUES.dark, 7); line(ctx, [[52, 22], [46, 33], [51, 42]], HUES.skin, 4.4);
    shape(ctx, [[46, 23], [45, 10], [48, 2], [55, 1], [60, 8], [60, 24]], coat, HUES.dark, 1.7); line(ctx, [[58, 5], [66, -4], [60, -12]], HUES.dark, 6.6); line(ctx, [[58, 5], [66, -4], [60, -12]], HUES.skin, 4);
    line(ctx, [[30, -17], [82, -8]], HUES.dark, 2.2); shape(ctx, [[25, -18], [31, -19.4], [30.6, -14.8]], HUES.white, HUES.dark, 1);
    shape(ctx, [[48, 0], [47, -7], [50, -12], [56, -12], [58, -5], [55, 0]], HUES.skin, HUES.dark, 1.7); shape(ctx, [[49, -9], [51, -14], [57, -14], [60, -8], [58, -2], [55, -8]], HUES.dark, null);
    ctx.beginPath(); ctx.arc(43, 13, 8.6, 0, 7); ctx.fillStyle = HUES.dark; ctx.fill(); ctx.beginPath(); ctx.arc(43, 13, 7, 0, 7); ctx.fillStyle = shield; ctx.fill(); ctx.beginPath(); ctx.arc(43, 13, 4.4, 0, 7); ctx.fillStyle = HUES.cream; ctx.fill(); ctx.beginPath(); ctx.arc(43, 13, 2.2, 0, 7); ctx.fillStyle = HUES.dark; ctx.fill();
  });
}

/** A foot soldier facing left. Romans carry the long red shield, Hannibal's Africans a round one. */
export function soldier(ctx, x, y, s, flip, step, { roman, raise = 0 }) {
  at(ctx, x, y, s, flip, () => {
    const g = Math.sin(step) * 0.42, skin = HUES.skin; for (const [k, hue] of [[-g, HUES.brown], [g, skin]]) { line(ctx, [[1, -13], [1 + Math.sin(k) * 7, -6.5], [1 + Math.sin(k) * 11 + 1, 0]], HUES.dark, 5.2); line(ctx, [[1, -13], [1 + Math.sin(k) * 7, -6.5], [1 + Math.sin(k) * 11 + 1, 0]], hue, 3.2); }
    shape(ctx, [[-4, -13], [-4, -27], [0, -30], [6, -28], [7, -12]], roman ? HUES.steel : HUES.teal, HUES.dark, 1.5); line(ctx, [[-4, -14.5], [7, -14]], HUES.gold, 1.8);
    const h = -28 - raise * 5; line(ctx, [[5, -26], [10, h], [6, h - 6]], HUES.dark, 4.6); line(ctx, [[5, -26], [10, h], [6, h - 6]], skin, 2.8);
    if (roman) line(ctx, [[-14, h - 6], [20, h - 9]], HUES.dark, 1.6); else line(ctx, [[-20, h - 3], [24, h - 9]], HUES.dark, 1.8);
    shape(ctx, [[-3, -29], [-4, -34], [0, -38], [5, -36], [5, -30], [1, -28]], skin, HUES.dark, 1.4); shape(ctx, [[-3.6, -33.6], [-2, -39], [3, -40], [7, -35], [6.4, -29], [3, -31], [2, -34]], roman ? HUES.gold : HUES.aqua, HUES.dark, 1.4); if (roman) line(ctx, [[1.4, -40.5], [2, -44.5]], HUES.red, 2.8);
    if (roman) { shape(ctx, [[-10, -28], [-5, -30], [-1, -28], [0, -18], [-1, -7], [-5.6, -5], [-10, -7], [-11, -18]], HUES.red, HUES.dark, 1.7); line(ctx, [[-5.4, -26.5], [-5.4, -8.6]], HUES.gold, 1.7); ctx.beginPath(); ctx.arc(-5.4, -17.6, 2.3, 0, 7); ctx.fillStyle = HUES.gold; ctx.fill(); }
    else { for (const [r, hue] of [[9, HUES.dark], [7.4, HUES.teal], [5, HUES.white], [2.6, HUES.teal]]) { ctx.beginPath(); ctx.arc(-5, -17.6, r, 0, 7); ctx.fillStyle = hue; ctx.fill(); } }
  });
}

function olive(ctx, x, y, s) { at(ctx, x, y, s, 1, () => { line(ctx, [[0, 0], [-1, -14], [3, -24]], HUES.dark, 6.4); line(ctx, [[0, 0], [-1, -14], [3, -24]], HUES.brown, 4); line(ctx, [[-1, -13], [-9, -23]], HUES.brown, 2.6); for (const [u, v, r] of [[-12, -28, 8], [0, -36, 9.6], [13, -30, 8.6], [3, -26, 7]]) { ctx.beginPath(); ctx.arc(u, v, r + 1, 0, 7); ctx.fillStyle = HUES.dark; ctx.fill(); ctx.beginPath(); ctx.arc(u, v, r, 0, 7); ctx.fillStyle = HUES.olive; ctx.fill(); for (let i = 0; i < 6; i++) line(ctx, [[u - r * 0.6 + i * r * 0.24, v - r * 0.4 + (i % 3) * r * 0.4], [u - r * 0.4 + i * r * 0.24, v - r * 0.6 + (i % 3) * r * 0.4]], HUES.leaf, 1.5); } }); }

/** The key pattern along the foot of the floor. */
function key(ctx, W, y, u) { ctx.fillStyle = HUES.dark; ctx.fillRect(0, y - u * 1.4, W, u * 8); ctx.strokeStyle = HUES.cream; ctx.lineWidth = u; ctx.lineJoin = 'miter'; ctx.beginPath(); for (let x = -u * 2; x < W; x += u * 8) { ctx.moveTo(x, y + u * 4.5); ctx.lineTo(x, y + u * 0.5); ctx.lineTo(x + u * 6, y + u * 0.5); ctx.lineTo(x + u * 6, y + u * 3); ctx.lineTo(x + u * 3, y + u * 3); ctx.moveTo(x - u * 0.5, y + u * 4.5); ctx.lineTo(x + u * 8.5, y + u * 4.5); } ctx.stroke(); }

/** How far the ring has closed at time t, from 0 to 1. */
export const closing = (t) => { const u = Math.max(0, Math.min(1, (t - 1.2) / 7)); return u * u * (3 - 2 * u); };

/** Paints the whole floor at time t. */
export function paint(ctx, W, t) {
  const wide = W > 200, u = closing(t), going = u < 1 ? 1 : 0, mid = W / 2;
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = HUES.ground; ctx.fillRect(0, 0, W, HEIGHT);
  ctx.fillStyle = HUES.sand; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, 60 + i * 9); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, 60 + i * 9 + Math.sin(x * 0.045 + i * 2) * 2.4); ctx.lineTo(W, 63 + i * 9); for (let x = W; x >= 0; x -= 6) ctx.lineTo(x, 63 + i * 9 + Math.sin(x * 0.045 + i * 2 + 0.5) * 2.4); ctx.fill(); }
  // The sun, in rings of gold and white, and the hills of Apulia.
  const sx = wide ? W * 0.5 : W * 0.5, sy = 21; for (const [r, hue] of [[13.5, HUES.brick], [11, HUES.gold], [8, HUES.cream], [5, HUES.gold]]) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fillStyle = hue; ctx.fill(); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; line(ctx, [[sx + Math.cos(a) * 16, sy + Math.sin(a) * 16], [sx + Math.cos(a) * (i % 2 ? 20 : 23), sy + Math.sin(a) * (i % 2 ? 20 : 23)]], i % 2 ? HUES.brick : HUES.gold, 1.7); }
  if (wide) { olive(ctx, 17, 62, 0.92); olive(ctx, W - 17, 62, 0.92); }
  const base = 80, march = t * 7 * going;
  // The Romans, packed closer as the ring shuts.
  const ranks = wide ? [[66, 5, 0.86], [base, 6, 1]] : [[70, 2, 0.8], [base, 3, 0.92]];
  for (const [y, n, s] of ranks) for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, gap = (wide ? 15.5 : 14) * (1 - 0.24 * u); soldier(ctx, mid + k * gap * s, y, s, k < 0 ? 1 : -1, march * 0.5 + i * 1.7, { roman: true, raise: 0.5 + 0.5 * Math.sin(t * 2 + i) }); }
  // Africans from both sides, then the horsemen, each half the mirror of the other.
  for (const side of [-1, 1]) {
    const looks = [{ horse: HUES.cream, coat: HUES.teal, shield: HUES.brick }, { horse: HUES.brown, coat: HUES.white, shield: HUES.aqua }];
    const horses = wide ? [[122, 35, 0.68]] : [[42, 26, 0.36]];
    horses.forEach(([near, y, s], i) => { const x = mid + side * (near + 72 * (1 - u) + i * 6); rider(ctx, x, y, s, side, t * 8 * going + i * 1.6 + side + (going ? 0 : 1), looks[(i + (side > 0 ? 1 : 0)) % 2]); });
    const foot = wide ? [[base + 1, 66, 1.02], [68, 78, 0.88]] : [[base + 1, 34, 0.92]];
    for (const [y, near, s] of foot) for (let i = 0; i < (wide ? 2 : 1); i++) { const far = near + 46 + i * 17, x = mid + side * (far + (near - (wide ? 12 : 0) + i * 14 - far) * u); soldier(ctx, x, y, s, side, march * 0.7 + i * 2 + side, { roman: false, raise: 0.5 + 0.5 * Math.sin(t * 2.3 + i * 2 + side) }); }
  }
  key(ctx, W, wide ? 87 : 88, 1.55);
}
