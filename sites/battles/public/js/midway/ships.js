// The ships at their true size, in metres: bow towards -z, starboard towards +x, the waterline at nought. Each is carved twice,
// one to stand on and one to see across the water. `DECKS` says where things are, for the crews and for the tests.
import { carver } from '../engine/chisel.js';
import { box, finished } from '../engine/things.js';
import { net } from './wings.js';
import { STUFF as S } from './stuff.js';

const { sin, cos, PI, abs, max, min, sqrt } = Math;
const GREY = '#7f8a94', DARK = '#4d565f', PALE = '#a9b1b5', TAN = '#d9b27a', BLUEDECK = '#5c7d98', BLUEGREY = '#6f8ba3', WHITE = '#f4eede', RED = '#c5281e', INKY = '#262a33', CANVAS = '#cbbb95', IRON = '#33373f';
/** Where a carrier's parts are. deck: its height, its front and back ends, half its width; side: which side the island is on (1 starboard, -1 port). */
export const DECKS = {
  akagi: { long: 256, beam: 15.6, deck: [19.4, -108, 122, 15.2], bow: 9.5, side: -1, island: [-6, 12], stacks: [[-2, 13, 5.2]], lifts: [[-62, 7, 8], [2, 6, 6.5], [66, 6.4, 6.6]], guns: [-74, -40, 34, 56, 78], japan: true, sign: 'a' },
  kaga: { long: 246, beam: 16.2, deck: [21.4, -112, 122, 15.2], bow: 11, side: 1, island: [-42, 11], stacks: [[-14, 12, 5]], lifts: [[-70, 6, 6], [6, 6.5, 5.5], [72, 6, 6.6]], guns: [-66, -28, 30, 52, 76], japan: true, sign: 'ka' },
  soryu: { long: 226, beam: 10.8, deck: [18, -104, 108, 13], bow: 8.5, side: 1, island: [-44, 9], stacks: [[-18, 8, 3.4], [-6, 8, 3.4]], lifts: [[-60, 6, 5.6], [2, 6, 5], [58, 5, 5]], guns: [-68, -30, 28, 48, 70], japan: true, sign: 'sa' },
  hiryu: { long: 226, beam: 11.2, deck: [18.4, -104, 108, 13.4], bow: 9, side: -1, island: [2, 9], stacks: [[-26, 8, 3.4], [-14, 8, 3.4]], lifts: [[-60, 6.4, 6.4], [2, 6, 5], [58, 5.6, 5]], guns: [-68, -34, 30, 48, 70], japan: true, sign: 'hi' },
  yorktown: { long: 246, beam: 12.7, deck: [17.6, -116, 124, 13.2], bow: 10, side: 1, island: [-14, 34], stacks: [], lifts: [[-68, 7.3, 6.7], [6, 7.3, 6.7], [66, 7.3, 6.7]], guns: [-96, -58, 52, 74, 98], japan: false },
};
/** Half the width of a flight deck at a place along it. */
export const halfDeck = ({ deck: [, a, b, w], japan }, z) => { const f = min(1, max(0, (z - a) / 40)), r = min(1, max(0, (b - z) / 30)); return w * min(japan ? 0.62 + 0.38 * sqrt(f) : 0.80 + 0.20 * f, 0.86 + 0.14 * r); };

const plank = (m, pts, y, colour, stuff) => { for (let i = 1; i < pts.length; i++) { const [z0, w0] = pts[i - 1], [z1, w1] = pts[i]; m.quad([-w0, y, z0], [w0, y, z0], [w1, y, z1], [-w1, y, z1], [0, 1, 0], colour, stuff); } };
const patch = (m, x0, x1, z0, z1, y, colour) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], colour, S.mark);
const disc = (m, x, y, z, r, colour, n = 40) => { for (let k = 0; k < n; k++) { const p = (i) => [x + cos((i / n) * PI * 2) * r, y, z + sin((i / n) * PI * 2) * r]; m.tri([x, y, z], p(k), p(k + 1), [0, 1, 0], colour, S.mark); } };
const rail = (m, pts, y, colour = PALE, high = 1.05) => { for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2)); for (const h of [high, high * 0.52]) m.pipe([[x0, y + h, z0, 0.022], [x1, y + h, z1, 0.022]], 4, colour, S.plain); for (let k = 0; k <= n; k++) { const u = k / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; m.pipe([[x, y, z, 0.03], [x, y + high, z, 0.025]], 4, colour, S.plain); } } };
/** The hull: fine at the bow, full amidships, flared up to its deck at height `top`. */
function hull(m, long, beam, top, colour, near, { stern = 0.62, sheer = 1.5 } = {}) {
  const n = near ? 26 : 13, rows = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) ** 0.85, z = (u - 0.5) * long, bow = min(1, u / 0.42), aft = min(1, (1 - u) / 0.30), wl = beam * (1 - (1 - bow) ** 1.9) * (stern + (1 - stern) * sqrt(aft)), up = beam * (1 - (1 - bow) ** 2.8) * (stern + 0.1 + (0.9 - stern) * sqrt(aft)), y = top + sheer * (1 - bow) ** 2, rake = (h) => z - (1 - bow) ** 3 * h * 0.55; return [[up, y, rake(y)], [up * 0.55 + wl * 0.45, y * 0.55, rake(y * 0.55)], [wl, 0.6, rake(0.6)], [wl * 0.96, -2, z]]; });
  for (const s of [1, -1]) net(m, rows.map((r) => r.map(([x, y, z]) => [x * s, y, z])), colour, S.hull);
  const last = rows[n]; for (let k = 0; k < last.length - 1; k++) m.quad(last[k], [-last[k][0], last[k][1], last[k][2]], [-last[k + 1][0], last[k + 1][1], last[k + 1][2]], last[k + 1], [0, 0.1, 1], colour, S.hull);
  return rows.map((r) => r[0]);
}
const topped = (m, edge, colour, stuff = S.deck) => { for (let i = 1; i < edge.length; i++) { const [x0, y0, z0] = edge[i - 1], [x1, y1, z1] = edge[i]; m.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], [0, 1, 0], colour, stuff); } };
const tub = (m, x, y, z, r, colour, near) => m.round([[x, y - 1.6, z, r * 0.55, r * 0.55], [x, y - 0.1, z, r, r], [x, y + 1.05, z, r, r], [x, y + 1.05, z, r - 0.12, r - 0.12], [x, y, z, r - 0.12, r - 0.12]], near ? 16 : 7, colour, S.plain, { foot: true, cap: true });
/** A light gun on its stand: `barrels` side by side, raised. */
export function gun(m, x, y, z, turn, barrels, long, up = 0.7) {
  const c = cos(turn), s = sin(turn), at = (a, b, d) => [x + a * c - b * s, y + d, z - a * -s - b * c], L = (a, b, d, r) => [...at(a, b, d), r];
  m.pipe([[x, y, z, 0.42], [x, y + 0.5, z, 0.34], [x, y + 1.0, z, 0.2]], 8, DARK, S.plain, { foot: true });
  for (let k = 0; k < barrels; k++) { const a = (k - (barrels - 1) / 2) * 0.34; m.pipe([L(a, -0.6, 1.15 - 0.2 * up, 0.13), L(a, 0.6, 1.25 + 0.5 * up, 0.11), L(a, 0.7, 1.3 + 0.55 * up, 0.05), L(a, long, 1.25 + long * up * 0.86, 0.045)], 6, IRON, S.plain, { cap: true, foot: true }); }
  m.quad(at(-0.9, 0.35, 0.6), at(0.9, 0.35, 0.6), at(0.9, 0.42, 1.5), at(-0.9, 0.42, 1.5), [s, 0.2, -c], GREY, S.plain);
}
const KANA = { a: [[-1, 1, 1, 1], [1, 1, 0.2, 0.2], [0.1, 0.5, -0.1, -0.2], [-0.1, -0.2, -0.8, -1]], ka: [[-1, 0.4, 0.9, 0.4], [0.9, 0.4, 0.7, -0.9], [-0.1, 1, -0.8, -1]], sa: [[-1, 0.4, 1, 0.4], [-0.5, 1, -0.5, -0.2], [0.5, 1, 0.4, -0.3], [0.4, -0.3, -0.2, -1]], hi: [[-0.7, 0.9, -0.7, -0.7], [-0.7, -0.7, 0.9, -0.7], [-0.7, 0.2, 0.7, 0.5]] };
/** The deck letter each Japanese carrier wore near her stern, in kana. */
const letter = (m, which, x, y, z, size) => { for (const [a, b, c, d] of KANA[which]) { const dx = c - a, dy = d - b, l = Math.hypot(dx, dy), px = (-dy / l) * 0.13, py = (dx / l) * 0.13, P = (u, v) => [x + u * size, y, z - v * size]; m.quad(P(a + px, b + py), P(c + px, d + py), P(c - px, d - py), P(a - px, b - py), [0, 1, 0], WHITE, S.mark); } };

function carrier(id, near) {
  const q = DECKS[id], m = carver(), [Y, z0, z1] = q.deck, J = q.japan, coat = J ? GREY : BLUEGREY, wood = J ? TAN : BLUEDECK, half = (z) => halfDeck(q, z), n = near ? 24 : 9, edge = Array.from({ length: n + 1 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / n; return [z, half(z)]; });
  const main = hull(m, q.long, q.beam, q.bow, coat, near); topped(m, main, J ? '#8d7a5e' : '#58758d');
  // The hangars, set in a little, and the flight deck on top, carried past them on posts at both ends.
  const inset = (z) => half(z) - 2.2, H0 = z0 + (J ? 26 : 30), H1 = z1 - 24, k = near ? 12 : 4; for (const s of [-1, 1]) for (let i = 0; i < k; i++) { const a = H0 + ((H1 - H0) * i) / k, b = H0 + ((H1 - H0) * (i + 1)) / k; m.quad([s * inset(a), q.bow - 0.5, a], [s * inset(b), q.bow - 0.5, b], [s * inset(b), Y - 0.8, b], [s * inset(a), Y - 0.8, a], [s, 0, 0], coat, S.hull);
    if (near && !J && i % 2) { const c = (a + b) / 2; m.quad([s * (inset(c) + 0.06), q.bow + 0.6, a + 2], [s * (inset(c) + 0.06), q.bow + 0.6, b - 2], [s * (inset(c) + 0.06), Y - 2.4, b - 2], [s * (inset(c) + 0.06), Y - 2.4, a + 2], [s, 0, 0], INKY, S.mark); } }
  for (const [z, d] of [[H0, -1], [H1, 1]]) m.quad([-inset(z), q.bow - 0.5, z], [inset(z), q.bow - 0.5, z], [inset(z), Y - 0.8, z], [-inset(z), Y - 0.8, z], [0, 0, d], DARK, S.hull);
  plank(m, edge, Y, wood, J ? S.deck : S.planksAcross); plank(m, edge, Y - 0.8, DARK, S.plain); for (const s of [-1, 1]) for (let i = 1; i < edge.length; i++) { const [a, wa] = edge[i - 1], [b, wb] = edge[i]; m.quad([s * wa, Y, a], [s * wb, Y, b], [s * wb, Y - 0.8, b], [s * wa, Y - 0.8, a], [s, 0, 0], coat, S.plain); }
  for (const [z, w] of [edge[0], edge[n]]) m.quad([-w, Y, z], [w, Y, z], [w, Y - 0.8, z], [-w, Y - 0.8, z], [0, 0, z < 0 ? -1 : 1], coat, S.plain);
  for (const s of [-1, 1]) for (const z of [z0 + 4, z0 + 14, z1 - 4, z1 - 13]) m.pipe([[s * (half(z) - 2.4), q.bow - 1, z, 0.42], [s * (half(z) - 1.6), Y - 0.8, z, 0.36]], near ? 7 : 4, coat, S.plain);
  // Painted on the deck.
  const up = Y + 0.035; for (const [z, w, d] of q.lifts) for (const [a, b, c, e] of [[-w, w, z - d, z - d + 0.25], [-w, w, z + d - 0.25, z + d], [-w, -w + 0.25, z - d, z + d], [w - 0.25, w, z - d, z + d]]) patch(m, a, b, c, e, up, INKY);
  if (J) { disc(m, 0, up, z0 + 17, 7.6, WHITE); disc(m, 0, up + 0.02, z0 + 17, 6.8, RED); for (let z = z0 + 30; z < z1 - 16; z += 8) patch(m, -0.16, 0.16, z, z + 5, up, WHITE); for (const s of [-1, 1]) patch(m, s * 8.5 - 0.12, s * 8.5 + 0.12, z0 + 30, z1 - 10, up, WHITE); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) patch(m, s * (half(z1 - 4) - 0.4) - (s > 0 ? 3.4 : 0), s * (half(z1 - 4) - 0.4) + (s > 0 ? 0 : 3.4), z1 - 8 + i * 1.3, z1 - 8 + (i + 1) * 1.3, up, i % 2 ? WHITE : RED); letter(m, q.sign, -half(z1 - 24) * 0.45, up, z1 - 22, 3.4); }
  else for (const x of [-5.6, 0, 5.6]) for (let z = z0 + 8; z < z1 - 10; z += 7) patch(m, x - 0.16, x + 0.16, z, z + 3.6, up, WHITE);
  if (near) for (let i = 0; i < 9; i++) { const z = z1 - 24 - i * 9; m.pipe([[-half(z) + 0.6, Y + 0.10, z, 0.028], [half(z) - 0.6, Y + 0.10, z, 0.028]], 4, INKY, S.plain); }
  // Catwalks, nets and gun tubs below the deck's edge.
  for (const s of [-1, 1]) { const pts = Array.from({ length: near ? 16 : 5 }, (_, i) => { const z = z0 + 22 + ((z1 - z0 - 40) * i) / ((near ? 16 : 5) - 1); return [z, half(z)]; }); for (let i = 1; i < pts.length; i++) { const [a, wa] = pts[i - 1], [b, wb] = pts[i]; m.quad([s * wa, Y - 1.3, a], [s * wb, Y - 1.3, b], [s * (wb + 1.3), Y - 1.3, b], [s * (wa + 1.3), Y - 1.3, a], [0, 1, 0], DARK, S.plain); m.quad([s * (wa + 1.3), Y - 1.3, a], [s * (wb + 1.3), Y - 1.3, b], [s * (wb + 1.3), Y - 1.7, b], [s * (wa + 1.3), Y - 1.7, a], [s, 0, 0], coat, S.plain); }
    if (near) rail(m, pts.map(([z, w]) => [s * (w + 1.3), z]), Y - 1.3, PALE, 1.0);
    for (const z of q.guns) { const x = s * (half(z) + 2.7); tub(m, x, Y - 1.5, z, 2.7, coat, near); if (near) gun(m, x, Y - 1.5, z, s * PI * 0.5, J ? 2 : 4, 2.0); else m.pipe([[x, Y - 0.4, z, 0.3], [x + s * 1.8, Y + 1.8, z, 0.12]], 4, IRON, S.plain); } }
  // Boats slung under the overhang, and the funnels that turn down to the sea on the starboard side.
  for (const s of [-1, 1]) for (const z of [z1 - 18, z1 - 30]) m.pipe([[s * (q.beam * 0.8), q.bow + 1.4, z - 4.6, 0.2], [s * (q.beam * 0.8), q.bow + 1.2, z - 3, 1.1], [s * (q.beam * 0.8), q.bow + 1.2, z + 3, 1.15], [s * (q.beam * 0.8), q.bow + 1.4, z + 4.2, 0.4]], near ? 8 : 5, J ? '#b9a77e' : PALE, S.plain, { cap: true, foot: true });
  for (const [z, l, w] of q.stacks) { const x = half(z) - 2; net(m, [[x - 1, Y - 5, 1], [x + 3.2, Y - 4.2, 1], [x + 6.4, Y - 6.2, 1.02], [x + 7.6, Y - 9.4, 1.06]].map(([a, b, g], r, all) => { const nx = all[min(3, r + 1)], pv = all[max(0, r - 1)], ta = Math.atan2(nx[1] - pv[1], nx[0] - pv[0]); const k = near ? 14 : 8; return Array.from({ length: k }, (_, j) => { const t = ((j + 0.5) / k) * PI * 2, e = sin(t) * w * 0.5 * g; return [a - sin(ta) * e, b + cos(ta) * e, z + Math.sign(cos(t)) * abs(cos(t)) ** 0.7 * l * 0.5 * g]; }); }), coat, S.plain, true); }
  island(m, q, near, coat, Y);
  return m;
}
function island(m, q, near, coat, Y) {
  const s = q.side, [z, l] = q.island, x = s * (q.deck[3] + (q.japan ? 0.4 : -1.4));
  if (q.japan) {
    const w = 2.5, tier = (a, b, y, h, c = coat) => box(m, x - a, x + a, Y + y, Y + y + h, z - b, z + b, c, S.plain); box(m, x - w, x + w, Y - 4, Y + 3.2, z - l / 2, z + l / 2, coat, S.hull); tier(w * 0.96, l * 0.44, 3.2, 2.6); tier(w * 1.12, l * 0.30, 5.8, 2.5); tier(w * 0.7, l * 0.18, 8.3, 1.6);
    const band = (y, a, b, h) => { for (const [p, r, nn] of [[[-a, -b], [a, -b], [0, 0, -1]], [[a, -b], [a, b], [1, 0, 0]], [[-a, b], [-a, -b], [-1, 0, 0]], [[a, b], [-a, b], [0, 0, 1]]]) { const k = near ? 6 : 1; for (let i = 0; i < k; i++) { const u0 = (i + 0.12) / k, u1 = (i + 0.88) / k, P = (u, yy) => [x + p[0] + (r[0] - p[0]) * u + nn[0] * 0.04, Y + yy, z + p[1] + (r[1] - p[1]) * u + nn[2] * 0.04]; m.quad(P(u0, y), P(u1, y), P(u1, y + h), P(u0, y + h), nn, '#2c4453', S.mark); } } };
    band(6.7, w * 1.12, l * 0.30, 1.0); band(4.3, w * 0.96, l * 0.44, 0.8);
    // Rolled hammocks lashed round the bridge, against splinters.
    if (near) for (const [y, a, b] of [[5.95, w * 1.12, l * 0.30], [3.4, w * 0.96, l * 0.44]]) for (const [p, r] of [[[-a, -b], [a, -b]], [[a, -b], [a, b]], [[-a, b], [-a, -b]], [[a, b], [-a, b]]]) { const k = Math.round(Math.hypot(r[0] - p[0], r[1] - p[1]) / 0.42); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k, px = p[0] + (r[0] - p[0]) * u, pz = p[1] + (r[1] - p[1]) * u, g = 1 + 0.24 / Math.hypot(px, pz); m.pipe([[x + px * g, Y + y - 0.4, z + pz * g, 0.13], [x + px * g, Y + y - 0.2, z + pz * g, 0.2], [x + px * g, Y + y + 0.4, z + pz * g, 0.2], [x + px * g, Y + y + 0.55, z + pz * g, 0.12]], 6, CANVAS, S.cloth, { cap: true, foot: true }); } }
    m.pipe([[x, Y + 9.9, z + 0.6, 0.9], [x, Y + 11.2, z + 0.6, 0.9]], near ? 12 : 6, DARK, S.plain, { cap: true, foot: true }); m.pipe([[x, Y + 1, z + l * 0.32, 0.20], [x, Y + 22, z + l * 0.36, 0.09]], 6, INKY, S.plain); m.pipe([[x - 2.6, Y + 17, z + l * 0.34, 0.08], [x + 2.6, Y + 17, z + l * 0.34, 0.08]], 5, INKY, S.plain);
    if (near) { rail(m, [[x - w, z - l / 2], [x + w, z - l / 2]], Y + 3.2); rail(m, [[x - w * 0.7, z - l * 0.3], [x + w * 0.7, z - l * 0.3], [x + w * 0.7, z + l * 0.18], [x - w * 0.7, z + l * 0.18], [x - w * 0.7, z - l * 0.3]], Y + 8.3); }
    // Wireless masts, which are laid flat while aircraft fly.
    for (const zz of [-34, 38]) for (const e of [-1, 1]) m.pipe([[e * (q.deck[3] + 1.6), Y - 1, zz, 0.3], [e * (q.deck[3] + 9), Y + 6, zz, 0.12]], 5, INKY, S.plain);
    return;
  }
  const w = 2.6; box(m, x - w, x + w, Y - 4, Y + 5.6, z - l / 2, z + l / 2, coat, S.hull); box(m, x - w, x + w, Y + 5.6, Y + 9, z - l * 0.46, z - l * 0.06, coat, S.plain); box(m, x - w * 1.2, x + w * 1.2, Y + 9, Y + 11.4, z - l * 0.44, z - l * 0.16, coat, S.plain);
  for (const [y, b0, b1, h] of [[9.8, -0.44, -0.16, 1.0], [6.8, -0.46, -0.06, 0.9]]) for (const e of [-1, 1]) for (let i = 0; i < (near ? 7 : 1); i++) { const k = near ? 7 : 1, a = z + l * (b0 + ((b1 - b0) * (i + 0.15)) / k), b = z + l * (b0 + ((b1 - b0) * (i + 0.85)) / k), xx = x + e * (w * (y > 9 ? 1.2 : 1) + 0.04); m.quad([xx, Y + y, a], [xx, Y + y, b], [xx, Y + y + h, b], [xx, Y + y + h, a], [e, 0, 0], '#27394a', S.mark); }
  // One broad funnel, and the tripod with its radar like a bedspring.
  net(m, [[5.6, 1], [17, 0.96], [17.2, 1.03], [18.6, 1.03]].map(([y, g]) => Array.from({ length: near ? 20 : 10 }, (_, j) => { const t = ((j + 0.5) / (near ? 20 : 10)) * PI * 2, pw = (v) => Math.sign(v) * abs(v) ** 0.6; return [x + pw(cos(t)) * 2.4 * g, Y + y, z + l * 0.22 + pw(sin(t)) * 7 * g]; })), coat, S.plain, true); box(m, x - 2.3, x + 2.3, Y + 17.2, Y + 18.4, z + l * 0.22 - 6.6, z + l * 0.22 + 6.6, INKY, S.plain);
  for (const [dx, dz] of [[0, -3], [-1.8, 1], [1.8, 1]]) m.pipe([[x + dx, Y + 11, z - l * 0.24 + dz, 0.28], [x, Y + 24, z - l * 0.24, 0.16]], 6, INKY, S.plain); box(m, x - 1.6, x + 1.6, Y + 20, Y + 21.6, z - l * 0.24 - 1.6, z - l * 0.24 + 1.6, coat, S.plain); m.pipe([[x, Y + 24, z - l * 0.24, 0.14], [x, Y + 31, z - l * 0.24, 0.08]], 5, INKY, S.plain);
  for (let i = 0; i < (near ? 6 : 2); i++) for (const v of [0, 1]) { const u = (i / ((near ? 6 : 2) - 1) - 0.5) * 5; m.pipe(v ? [[x - 2.5, Y + 27.4 + u * 0.7, z - l * 0.24 - 0.5, 0.06], [x + 2.5, Y + 27.4 + u * 0.7, z - l * 0.24 - 0.5, 0.06]] : [[x + u, Y + 25.6, z - l * 0.24 - 0.5, 0.06], [x + u, Y + 29.2, z - l * 0.24 - 0.5, 0.06]], 4, INKY, S.plain); }
  for (const e of [-0.66, 0.70]) { const zz = z + l * e; tub(m, x - 0.6, Y + 2.2, zz, 3.0, coat, near); m.pipe([[x - 0.6, Y, zz, 2.2], [x - 0.6, Y + 1.4, zz, 2.2]], near ? 12 : 6, coat, S.plain); if (near) gun(m, x - 0.6, Y + 2.2, zz, -0.5, 4, 2.2); }
}

// ---- The escorts ----
const ESCORTS = {
  battleship: { long: 222, beam: 15, top: 7.5, coat: GREY, wood: '#b8935f', turrets: [[-72, 9.4, 5.4, 2, 1], [-56, 12, 5.4, 2, 1], [26, 9.4, 5.4, 2, -1], [66, 8.4, 5.4, 2, -1]], funnels: [[-8, 3.2, 9], [10, 3, 8]], tower: [-34, 26], mast: 20 },
  cruiserJ: { long: 200, beam: 9.6, top: 6.6, coat: GREY, wood: '#8a5b45', turrets: [[-70, 8.0, 3.4, 2, 1], [-59, 10, 3.4, 2, 1], [-48, 8.0, 3.4, 2, 1], [-38, 8.0, 3.4, 2, 1]], funnels: [[2, 3.0, 8]], tower: [-24, 15], mast: 30, floatplanes: true },
  cruiserU: { long: 178, beam: 9.4, top: 6.6, coat: BLUEGREY, wood: BLUEDECK, turrets: [[-56, 8.0, 3.8, 3, 1], [-44, 10.4, 3.8, 3, 1], [44, 8.0, 3.8, 3, -1]], funnels: [[-6, 2.6, 7], [10, 2.4, 6.6]], tower: [-26, 14], mast: 24 },
  destroyerJ: { long: 118, beam: 5.4, top: 4.2, coat: GREY, wood: '#8a5b45', turrets: [[-40, 6.2, 2.4, 2, 1], [30, 5.6, 2.4, 2, -1], [38, 4.6, 2.4, 2, -1]], funnels: [[-12, 1.7, 5.2], [3, 1.5, 4.8]], tower: [-24, 9], mast: 12 },
  destroyerU: { long: 106, beam: 5.4, top: 4.4, coat: BLUEGREY, wood: BLUEDECK, turrets: [[-38, 6.4, 2.1, 1, 1], [-30, 8.6, 2.1, 1, 1], [28, 6.6, 2.1, 1, -1], [38, 4.8, 2.1, 1, -1]], funnels: [[-6, 1.7, 6]], tower: [-19, 9.5], mast: 14 },
};
function escort(q, near) {
  const m = carver(), { coat, top } = q, edge = hull(m, q.long, q.beam, top, coat, near, { stern: 0.7, sheer: 2.4 }); topped(m, edge, q.wood); if (near) for (const s of [-1, 1]) rail(m, edge.filter((_, i) => i > 1).map(([x, , z]) => [x * s * 0.97, z]), top);
  const B = (w, y0, y1, a, b, c = coat) => box(m, -w, w, y0, y1, a, b, c, S.plain), [tz, th] = q.tower, w = q.beam * 0.42; B(q.beam * 0.62, top - 0.5, top + 2.6, tz - 7, q.long * 0.20, coat);
  // The bridge, in stages, each a little smaller and out of line with the last, and a mast aft.
  const tiers = Math.round(th / 3); for (let i = 0; i < tiers; i++) { const u = i / tiers, g = 1 - u * 0.62 + (i % 2 ? 0.10 : 0); B(w * g, top + 2.6 + i * 3 - 0.4, top + 2.6 + (i + 1) * 3 - 0.4, tz - 5 * g, tz + 4.4 * g); if (near || i % 2) for (const [x0, x1, z, nn] of [[-w * g, w * g, tz - 5 * g - 0.04, -1]]) m.quad([x0 * 0.9, top + 3.6 + i * 3, z], [x1 * 0.9, top + 3.6 + i * 3, z], [x1 * 0.9, top + 4.5 + i * 3, z], [x0 * 0.9, top + 4.5 + i * 3, z], [0, 0, nn], '#27394a', S.mark); }
  m.pipe([[0, top + th, tz + 2, 0.26], [0, top + th + 10, tz + 3, 0.10]], 5, INKY, S.plain); m.pipe([[0, top, q.mast, 0.4], [0, top + th * 0.95 + 4, q.mast + 2, 0.14]], 5, INKY, S.plain); m.pipe([[-3, top + th * 0.8, q.mast + 1.6, 0.1], [3, top + th * 0.8, q.mast + 1.6, 0.1]], 4, INKY, S.plain); if (near) { B(1.6, top + 2.6, top + 6.4, q.mast + 3, q.mast + 8); }
  for (const [z, r, h] of q.funnels) m.pipe([[0, top + 1, z, r, r * 1.5], [0, top + 2.6 + h, z + h * 0.16, r * 0.94, r * 1.4], [0, top + 2.9 + h, z + h * 0.17, r * 1.02, r * 1.5], [0, top + 3.8 + h, z + h * 0.2, r * 0.98, r * 1.44]], near ? 14 : 7, coat, S.plain).pipe([[0, top + 3.7 + h, z + h * 0.2, r * 0.9], [0, top + 3.75 + h, z + h * 0.2, r * 0.9]], 8, INKY, S.plain, { cap: true });
  for (const [z, y, s, guns, dir] of q.turrets) { m.pipe([[0, top - 0.5, z, s * 0.72], [0, y - 0.3, z, s * 0.72]], near ? 14 : 7, coat, S.plain); m.round([[0, y - 0.3, z, s * 0.86, s], [0, y + s * 0.30, z, s * 0.82, s * 0.96], [0, y + s * 0.44, z + dir * s * 0.1, s * 0.66, s * 0.76]], 8, coat, S.plain, { cap: true, square: 0.45 }); for (let g = 0; g < guns; g++) { const x = (g - (guns - 1) / 2) * s * 0.5; m.pipe([[x, y + s * 0.12, z - dir * s * 0.8, s * 0.075], [x, y + s * 0.34, z - dir * s * 2.7, s * 0.05]], 6, DARK, S.plain, { cap: true }); } }
  if (near) for (const s of [-1, 1]) { for (const z of [q.long * 0.02, q.long * 0.09]) gun(m, s * q.beam * 0.5, top + 2.6, z, s * 1.4, 2, 1.8); m.pipe([[s * q.beam * 0.78, top + 1.6, -4, 0.15], [s * q.beam * 0.78, top + 1.3, -2.6, 0.8], [s * q.beam * 0.78, top + 1.3, 2, 0.8], [s * q.beam * 0.78, top + 1.5, 3.4, 0.3]], 8, CANVAS, S.plain, { cap: true, foot: true }); }
  if (q.floatplanes) for (const z of [44, 58, 72]) m.pipe([[-5.6, top + 2.2, z, 0.2, 0.9], [5.6, top + 2.2, z, 0.2, 0.9]], 5, '#48664a', S.plain).pipe([[0, top + 2.4, z - 4, 0.6], [0, top + 2.5, z + 5, 0.2]], 6, '#48664a', S.plain);
  return m;
}

// ---- Below: a hangar, closed in with steel ----
export const BELOW = { long: 104, half: 10.4, high: 5.4 };
function below(near) {
  const m = carver(), { long, half: w, high } = BELOW, L = long / 2, WALL = '#c9cdc4', FLOOR = '#6b6660', step = 5.2; m.quad([-w, 0, -L], [w, 0, -L], [w, 0, L], [-w, 0, L], [0, 1, 0], FLOOR, S.plain); m.quad([-w, high, -L], [w, high, -L], [w, high, L], [-w, high, L], [0, -1, 0], '#8c9089', S.plain);
  for (const s of [-1, 1]) m.quad([s * w, 0, -L], [s * w, 0, L], [s * w, high, L], [s * w, high, -L], [-s, 0, 0], WALL, S.plain); for (const s of [-1, 1]) m.quad([-w, 0, s * L], [w, 0, s * L], [w, high, s * L], [-w, high, s * L], [0, 0, -s], '#7d8078', S.plain);
  for (let z = -L + step / 2; z < L; z += step) { box(m, -w, w, high - 0.55, high, z - 0.16, z + 0.16, '#a7aaa0', S.plain); m.quad([-w, high - 0.55, z - 0.16], [w, high - 0.55, z - 0.16], [w, high - 0.55, z + 0.16], [-w, high - 0.55, z + 0.16], [0, -1, 0], '#8c9089', S.plain); for (const s of [-1, 1]) box(m, s * w - 0.28, s * w + 0.28, 0, high, z - 0.16, z + 0.16, '#a7aaa0', S.plain); }
  if (near) for (const s of [-1, 1]) { for (const [y, r, c] of [[4.5, 0.11, '#9a3c2c'], [4.1, 0.07, '#4a5a64'], [0.5, 0.09, '#9a3c2c']]) m.pipe([[s * (w - 0.42), y, -L, r], [s * (w - 0.42), y, L, r]], 6, c, S.plain); for (let z = -L + step; z < L; z += step * 2) box(m, s * (w - 0.6) - 0.35, s * (w - 0.6) + 0.35, 0.9, 1.9, z - 0.5, z + 0.5, '#8d6f3c', S.plain); }
  for (let z = -L + step; z < L; z += step) for (const x of [-5.2, 5.2]) { m.pipe([[x, high - 0.55, z, 0.03], [x, high - 0.8, z, 0.03]], 4, INKY, S.plain); m.pipe([[x, high - 0.8, z, 0.09], [x, high - 0.86, z, 0.26], [x, high - 1.0, z, 0.30]], 8, '#3c4a46', S.plain); m.pipe([[x, high - 0.92, z, 0.14], [x, high - 1.06, z, 0.10]], 8, '#ffe9a8', S.lamp, { cap: true, foot: true }); }
  for (const x of [-6.6, 6.6]) for (let z = -L + 2; z < L - 3; z += 4) patch(m, x - 0.08, x + 0.08, z, z + 2.6, 0.03, WHITE);
  return m;
}
const MAKE = { below, ...Object.fromEntries(Object.keys(DECKS).map((k) => [k, (near) => carrier(k, near)])), ...Object.fromEntries(Object.entries(ESCORTS).map(([k, q]) => [k, (near) => escort(q, near)])) };
export const SHIPS = Object.keys(MAKE), ESCORT = ESCORTS;
export const ship = (name, near) => finished(MAKE[name](near));
