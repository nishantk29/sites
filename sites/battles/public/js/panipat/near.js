// The people, beasts and gear of the picture, carved round, a part at a time: a man is a body, something on his head and something
// in his hands, so that one body can wear any turban. engine/anatomy.js has the shapes every battle shares and says how a limb
// lies; engine/bones.js and elephant.js bend them. Colours here are not colours yet: each names a dye of figures.js and what the
// thing is made of, which gouache.js paints.
import { faces } from '../engine/chisel.js';
import { BONE as B, HORSE } from '../engine/bones.js';
import { HY, TRUNK, anatomy, span } from '../engine/anatomy.js';
import { ELEPHANT } from './elephant.js';
import { SLOTS } from './figures.js';

export const MAT = { cloth: 0, steel: 1, mail: 2, face: 3, gold: 4, wood: 5, coat: 6, hide: 7, trap: 8, leather: 9, hair: 10, skin: 11, thin: 12, lamellar: 13, shield: 14, elephant: 15, turban: 16, ivory: 17 };
const { is, of, small, pack, tool, both, trunkRings, skirt, hand, face, framed, horse, shell, shop } = anatomy(SLOTS, MAT), { sin, cos, PI, max, min } = Math;

const GOLD = of('gold', 'gold'), STEEL = of('steel', 'steel'), DARK = of('steelDark', 'steel'), MAIL = of('steelDark', 'mail'), BLACK = of('black', 'leather'), WHITE = of('white', 'cloth'), SASH = of('sash', 'cloth'), TRIM = of('trim', 'cloth');

// ---- Bodies ----
// How far forward the breast stands at a place on it, so that edges and straps can lie on the coat and not in it.
const onBreast = (x, y, grow = 0) => { const R = trunkRings(grow); let i = 0; while (i < R.length - 2 && (y - R[i + 1][1]) * (R[1][1] - R[0][1]) > 0) i++; const a = R[i], b = R[i + 1], u = min(1, max(0, (y - a[1]) / (b[1] - a[1]))), q = [2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * u); return q[0] + q[2] * Math.sqrt(max(0.05, 1 - (x / q[1]) ** 2)); };
const boots = (m, i, high = true) => { // soft riding boots with a turned-up toe
  const BOOT = of('boot', 'leather'), N = B.shinL + i, foot = B.footL + i;
  if (high) m.round([[0, 3, 0, 5.2, 5.8], [0, 4, 0, 5.6, 6.2], [0, 9, -1, 5.2, 5.9], [0, 15, -0.4, 4.0, 4.6], [0, 20, 0, 3.6, 4.2]], 12, BOOT, N);
  m.pipe([[0, 0.6, -4.8, 2.4, 2.4], [0, -0.4, -2, 3.4, 3.8], [0, -1.6, 3, 3.6, 3.0], [0, -2.8, 9, 3.0, 1.8], [0, -2.6, 13, 1.6, 1.2], [0, -0.8, 16, 0.5, 0.5]], 9, BOOT, foot, { cap: true, foot: true });
};
const sash = (m) => { // a long sash wound twice, its ends hanging in front
  m.round([[0, 0.4, 0, 11.4, 9.4], [0, 1, 0, 12.6, 10.4], [0, 3.4, 0, 12.7, 10.5], [0, 5.6, 0, 12.4, 10.3], [0, 6.2, 0, 11.2, 9.2]], 18, SASH, B.chest);
  small(() => { for (const [x, long] of [[-1.6, 21], [2.0, 17]]) m.pipe([[x, 3, 10.4, 1.4, 0.9], [x * 1.1, -4, 12.2, 1.9, 0.6], [x * 1.4, -long, 14.4, 2.6, 0.5]], 6, SASH, B.hip, { cap: true }); m.pipe([[-2.2, 3.4, 10.8, 2.0, 1.4], [2.4, 3.2, 10.8, 1.9, 1.4]], 7, SASH, B.chest, { cap: true, foot: true }); });
};
const quiverful = (m) => { // on the right hip, feathers up and behind; the case for his bow on the left
  const C = of('trim', 'coat'), J = B.hip; m.pipe([[-15, -21, 6, 2.6, 1.7], [-16, -8, 0, 4.0, 2.2], [-16.6, 2, -5, 4.6, 2.4], [-16.8, 5, -6.4, 4.8, 2.6]], 8, C, J, { foot: true });
  small(() => { m.pipe([[-16.6, 2, -5, 4.9, 2.7], [-16.7, 4, -6, 4.9, 2.7]], 8, GOLD, J); for (let k = 0; k < 9; k++) { const x = -16.8 + cos(k * 2.4) * 2.6, y = 6 + (k % 3), z = -7 + sin(k * 2.4) * 1.4; m.quad([x - 0.9, y, z], [x + 0.9, y, z], [x + 0.9, y + 8, z - 4.4], [x - 0.9, y + 8, z - 4.4], [0, 0.4, 1], of(k % 3 ? 'white' : 'plume', 'hair'), J); }
    m.pipe([[15.4, -20, 10, 1.6, 1.4], [16, -8, 3, 4.6, 2.0], [16.2, 2, -3, 3.4, 2.0], [16, 6, -6, 2.0, 1.6]], 8, C, J, { cap: true, foot: true }); });
};
const sleeve = (m, s, i, S, skinTo) => {
  const R = B.armL + i, F = B.foreL + i, SKIN = of('skin', 'skin');
  m.round([[0, -5, 0, 2.4, 3.2], [0, -3, 0, 5.2, 5.4], [0, 1, 0, 6.2, 6.4], [0, 9, 0, 5.2, 5.4], [0, 17, 0, 4.6, 4.8], [0, 21.5, 0, 4.4, 4.6]], 12, S, R, { foot: true });
  if (skinTo) { m.round([[0, -3, 0, 3.9, 4.1], [0, 0, 0.5, 4.2, 4.6], [0, 6, 0, 3.9, 4.1], [0, 13, 0, 3.0, 3.2], [0, 19, 0, 2.2, 2.6]], 10, SKIN, F); }
  else { m.round([[0, -3, 0, 4.2, 4.4], [0, 0, 0.6, 4.6, 5.0], [0, 6, 0, 4.3, 4.6], [0, 11, 0, 3.6, 3.9], [0, 14, 0, 3.8, 4.0], [0, 16, 0, 3.2, 3.5], [0, 18.6, 0, 3.3, 3.6]], 11, S, F, { cap: true }); small(() => m.round([[0, 16.6, 0, 3.5, 3.8], [0, 17.2, 0, 3.8, 4.1], [0, 18.8, 0, 3.7, 4.0]], 10, TRIM, F)); }
  hand(m, F, SKIN);
};
// A coat crossed over the breast and tied at the side, full from the sash to below the knee, over loose trousers and boots.
function coat() {
  const COAT = of('coat', 'coat'), LEG = of('legs', 'cloth'), m = tool(TRUNK);
  both((s, i) => {
    m.round([[0, -3, 0, 7.2, 8.0], [0, 6, 0, 7.6, 8.4], [0, 15, 0.2, 6.6, 7.4], [0, 22, 0.4, 5.8, 6.6], [0, 24.5, 0, 5.0, 5.6]], 12, LEG, B.thighL + i); m.round([[0, -3, 0.4, 5.0, 5.6], [0, 0, 0.8, 5.6, 6.4], [0, 4.4, 0, 5.4, 6.0]], 12, LEG, B.shinL + i);
    boots(m, i); sleeve(m, s, i, of('sleeve', 'coat'));
  });
  m.round(trunkRings(0.9), 20, COAT, B.chest, { cap: true }); skirt(m, 31, 19.5, COAT, { pleats: 8, top: 11.8 }); is.hem = 31;
  small(() => { // the crossing edge, the collar, and a band round the hem
    const lie = ([x, y], w) => [x, y, onBreast(x, y, 0.9) + 0.25, w, 0.55]; m.pipe(span(9, (u) => lie([6.4 - 15.6 * u, 32.6 - 25 * u], 1.4)), 6, TRIM, B.chest).pipe(span(5, (u) => lie([-6.4 + 6.4 * u, 32.6 - 10.4 * u], 1.3)), 6, TRIM, B.chest).round([[0, 32.6, 0, 8.8, 7.2], [0, 34.4, 0, 7.4, 6.8], [0, 35.4, 0, 6.2, 6.0]], 14, TRIM, B.chest);
    const n = faces(36); m.skin([28.4, 31.4].map((y, r) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, w = (r ? 19.9 : 19.3) * (1 + 0.066 * cos(a * 8)); return [cos(a) * w, -y, sin(a) * w * 0.82]; })), TRIM, B.skirt);
  });
  sash(m); return pack(m);
}
// Rows of small plates laced on cloth over a shirt of mail; steel guards on the forearms, round plates on breast and back.
function mail() {
  const PLATES = of('coat', 'lamellar'), LEG = of('legs', 'cloth'), m = tool(TRUNK);
  both((s, i) => {
    const T = B.thighL + i, N = B.shinL + i, R = B.armL + i, F = B.foreL + i;
    m.round([[0, -3, 0, 7.4, 8.2], [0, 6, 0, 7.8, 8.6], [0, 15, 0.2, 6.8, 7.6], [0, 22, 0.4, 6.0, 6.8], [0, 24.5, 0, 5.2, 5.8]], 12, LEG, T); m.round([[0, -4.6, 0.6, 5.2, 6.0], [0, -2.6, 1.6, 6.0, 7.4], [0, 0, 2.0, 6.2, 7.6], [0, 2.6, 1.6, 6.0, 7.2], [0, 4.6, 0.6, 5.2, 5.8]], 12, STEEL, N); boots(m, i);
    m.round([[0, -5, 0, 2.6, 3.4], [0, -3, 0, 5.4, 5.6], [0, 1, 0, 6.4, 6.6], [0, 9, 0, 5.6, 5.8], [0, 15, 0, 5.4, 5.6], [0, 15.6, 0, 4.4, 4.6]], 12, MAIL, R, { foot: true }); m.round([[0, 14, 0, 4.6, 4.8], [0, 21.5, 0, 4.3, 4.5]], 10, of('coat', 'cloth'), R);
    small(() => m.round([[0, -5.6, 0.4, 3.0, 3.8], [0, -4, 0.4, 6.2, 6.4], [0, 1, 0.6, 7.4, 7.6], [0, 5, 0.6, 7.2, 7.4], [0, 5.6, 0.4, 6.4, 6.6]], 12, PLATES, R, { foot: true }));
    m.round([[0, -5, 0.4, 3.4, 3.8], [0, -2, 1.0, 4.9, 5.6], [0, 4, 0.4, 4.6, 5.0], [0, 12, 0, 3.7, 4.0], [0, 18, 0, 3.2, 3.5]], 12, STEEL, F, { foot: true }); small(() => { for (const y of [-1, 8, 16.4]) m.round([[0, y, 0.4, 3.6, 4.0].map((q, k) => (k > 2 ? q + (y < 0 ? 1.4 : y < 10 ? 0.7 : 0) : q)), [0, y + 0.5, 0.4, 3.9, 4.3].map((q, k) => (k > 2 ? q + (y < 0 ? 1.4 : y < 10 ? 0.7 : 0) : q)), [0, y + 1.6, 0.4, 3.6, 4.0].map((q, k) => (k > 2 ? q + (y < 0 ? 1.4 : y < 10 ? 0.7 : 0) : q))], 11, GOLD, F); });
    hand(m, F, of('skin', 'skin'));
  });
  m.round(trunkRings(1.3), 22, PLATES, B.chest, { cap: true }); skirt(m, 25, 18, PLATES, { pleats: 0, top: 12.2 }); skirt(m, 29, 17.4, of('coat', 'cloth'), { pleats: 8, top: 11.4 }); is.hem = 27;
  small(() => { for (const z of [1, -1]) m.pipe([[0, 19, z * 10.6, 6.6], [0, 19, z * 13.0, 6.4], [0, 19, z * 13.8, 4.4]], 18, STEEL, B.chest, { cap: true }).pipe([[0, 19, z * 12.4, 7.2], [0, 19, z * 13.2, 7.2]], 18, GOLD, B.chest).pipe([[0, 19, z * 13.6, 1.9], [0, 19, z * 14.6, 1.2]], 9, GOLD, B.chest, { cap: true }); for (const s of [-1, 1]) m.pipe([[s * 4.6, 23.6, 12, 0.9, 0.6], [s * 9.4, 30, 7.6, 0.9, 0.6], [s * 9.6, 33, 0, 0.9, 0.8], [s * 9.2, 30, -7, 0.9, 0.6], [s * 4.6, 23.6, -12, 0.9, 0.6]], 5, GOLD, B.chest); });
  sash(m); return pack(m);
}
// A foot soldier's or a mahout's: a short tunic with bare forearms, a cloth wound about the hips and between the legs, bare shins.
function foot() {
  const COAT = of('coat', 'coat'), SKIN = of('skin', 'skin'), m = tool(TRUNK);
  both((s, i) => {
    m.round([[0, -4, 0, 7.6, 8.4], [0, 6, 0, 8.2, 9.0], [0, 15, 0.2, 7.4, 8.0], [0, 20, 0.2, 6.2, 6.8], [0, 20.6, 0.2, 4.8, 5.2]], 12, WHITE, B.thighL + i); m.round([[0, 15, 0.2, 5.2, 5.8], [0, 24, 0, 4.3, 4.8]], 10, SKIN, B.thighL + i);
    m.round([[0, -3, 0.4, 4.1, 4.5], [0, 0, 0.8, 4.6, 5.3], [0, 4, 0, 4.2, 4.7], [0, 9, -1.4, 4.5, 5.3], [0, 15, -0.6, 3.3, 3.8], [0, 20, 0, 2.6, 3.1]], 12, SKIN, B.shinL + i);
    m.pipe([[0, 0.8, -4.4, 2.2, 2.4], [0, -0.4, -2, 3.0, 3.6], [0, -1.8, 3, 3.3, 2.6], [0, -2.9, 8, 3.2, 1.6], [0, -3.4, 12, 1.8, 0.9]], 8, SKIN, B.footL + i, { cap: true, foot: true }); small(() => m.pipe([[0, -3.8, -5, 3.0, 0.9], [0, -3.8, 4, 3.6, 0.9], [0, -4.0, 13, 1.4, 0.7]], 7, of('boot', 'leather'), B.footL + i, { cap: true, foot: true }));
    sleeve(m, s, i, of('sleeve', 'cloth'), true);
  });
  m.round(trunkRings(0.6), 18, COAT, B.chest, { cap: true }); skirt(m, 13, 14.4, COAT, { pleats: 10, top: 11.4 });
  small(() => m.pipe([[0, 0, 11.4, 3.2, 1.2], [0.4, -8, 13.0, 3.6, 1.0], [0.2, -19, 12.6, 2.2, 0.8]], 8, WHITE, B.hip, { cap: true })); sash(m); return pack(m);
}

// ---- Heads ----
const H = B.head, HAIR = of('hair', 'hair'), WOUND = of('turban', 'turban');
const neckband = (m) => m.round([[0, 0.79, 0.006, 0.064, 0.060], [0, 0.812, 0.006, 0.055, 0.056], [0, 0.835, 0.006, 0.044, 0.049]], 12, of('trim', 'cloth'), H);
const locks = (m) => framed(m, [[0.862, 0.052, 0.054, 0.010, 1.25], [0.89, 0.0625, 0.068, 0.006, 1.15], [0.94, 0.064, 0.072, 0.004, 0.95]], HAIR);
// A turban: a soft ring of cloth fuller behind than before, wound about a cap whose ribbed crown stands out at the top.
function turban(m, { full = 1, crown = 1, tail = false, dye = WOUND } = {}) {
  face(m); locks(m); neckband(m); const n = is.plain ? 9 : faces(26);
  const ring = (y, w, d, z, lift = 0) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [cos(a) * w, y + lift * sin(a) + 0.004 * cos(a * 2), z + sin(a) * d]; });
  m.skin([ring(0.944, 0.062, 0.070, 0.002, 0.010), ring(0.946, 0.070 * full, 0.078 * full, 0.004, 0.012), ring(0.962, 0.086 * full, 0.093 * full, 0.008, 0.010), ring(0.988, 0.090 * full, 0.097 * full, 0.010, 0.006), ring(1.012, 0.076 * full, 0.083 * full, 0.010, 0.002), ring(1.026, 0.052, 0.058, 0.010), ring(1.028, 0.034, 0.038, 0.010)], dye, H, { cap: true });
  if (crown) m.round([[0, 1.01, 0.010, 0.040, 0.044], [0, 1.04, 0.012, 0.034, 0.038], [0, 1.04 + 0.036 * crown, 0.016, 0.018, 0.020], [0, 1.04 + 0.058 * crown, 0.020, 0.003, 0.004]], 12, of('cap', 'cloth'), H, { cap: true });
  small(() => { m.pipe([[-0.030, 0.950, -0.080, 0.012, 0.010], [0.012, 0.985, -0.092 * full, 0.017, 0.010], [0.050, 1.016, -0.055, 0.014, 0.010], [0.060, 1.026, -0.01, 0.006, 0.005]], 7, dye, H, { cap: true, foot: true }); if (tail) m.pipe([[0.03, 0.965, 0.088, 0.014, 0.012], [0.036, 0.93, 0.108, 0.018, 0.008], [0.040, 0.86, 0.112, 0.020, 0.006], [0.036, 0.76, 0.108, 0.022, 0.005]], 7, dye, H, { cap: true }); });
}
const feather = (m, x, y, z, tall, dye) => { // a plume that stands up and nods back
  const S = is.plain ? 3 : 7, at = (u) => [x, y + tall * (u - 0.22 * u * u), z + tall * 0.42 * u * u], wide = (u) => 0.004 + 0.018 * sin(min(1, u * 1.08) * PI) * (tall / 0.11);
  for (let i = 0; i < S; i++) { const u = i / S, q = (i + 1) / S, a = at(u), b = at(q), k = wide(u), l = wide(q); for (const t of [0, 1]) m.quad([a[0] - (t ? k : 0), a[1], a[2] - (t ? 0 : k)], [a[0] + (t ? k : 0), a[1], a[2] + (t ? 0 : k)], [b[0] + (t ? l : 0), b[1], b[2] + (t ? 0 : l)], [b[0] - (t ? l : 0), b[1], b[2] - (t ? 0 : l)], t ? [0, 0.3, -1] : [1, 0.3, 0], dye, H); }
};
const jewel = (m, y, z) => m.pipe([[0, y, z + 0.004, 0.010], [0, y, z, 0.0125], [0, y, z - 0.006, 0.007]], 9, GOLD, H, { cap: true }).pipe([[0, y, z - 0.004, 0.0055], [0, y, z - 0.010, 0.003]], 7, of('trim', 'cloth'), H, { cap: true });
const HEADS = {
  turban: (m) => turban(m), afghan: (m) => turban(m, { full: 1.12, crown: 1.7, tail: true }),
  // A tall white felt cap with its brim turned up.
  cap(m) { face(m); locks(m); neckband(m); const CAP = of('cap', 'cloth'); m.round([[0, 0.945, 0.004, 0.066, 0.074], [0, 0.985, 0.006, 0.066, 0.074], [0, 1.03, 0.010, 0.050, 0.056], [0, 1.075, 0.014, 0.022, 0.026], [0, 1.09, 0.016, 0.004, 0.005]], 16, CAP, H, { cap: true }).round([[0, 0.940, 0.002, 0.068, 0.076], [0, 0.944, 0.002, 0.080, 0.089], [0, 0.972, 0.002, 0.084, 0.092], [0, 0.980, 0.004, 0.078, 0.086], [0, 0.974, 0.004, 0.068, 0.076]], 18, of('trim', 'cloth'), H); small(() => m.pipe([[0, 1.085, 0.016, 0.007], [0, 1.096, 0.016, 0.010], [0, 1.106, 0.016, 0.004]], 8, of('trim', 'cloth'), H, { cap: true })); },
  // A pointed helmet, a curtain of mail to the shoulders, a gold rim and a plume in a socket.
  helm(m) {
    face(m); framed(m, [[0.758, 0.150, 0.112, 0.010, 0.30], [0.79, 0.126, 0.100, 0.010, 0.34], [0.83, 0.088, 0.086, 0.008, 0.52], [0.87, 0.073, 0.079, 0.006, 0.82], [0.92, 0.0695, 0.077, 0.004, 0.92], [0.950, 0.069, 0.077, 0.004, 0.86]], MAIL); m.round([[0, 0.79, 0.006, 0.064, 0.060], [0, 0.835, 0.006, 0.044, 0.049]], 10, of('coat', 'cloth'), H);
    m.round([[0, 0.944, 0.004, 0.0705, 0.0795], [0, 0.965, 0.004, 0.0705, 0.0795], [0, 0.998, 0.006, 0.062, 0.070], [0, 1.026, 0.007, 0.044, 0.050], [0, 1.050, 0.008, 0.020, 0.023], [0, 1.074, 0.008, 0.008, 0.009], [0, 1.12, 0.008, 0.002, 0.002]], 18, STEEL, H, { cap: true });
    m.round([[0, 0.942, 0.004, 0.0705, 0.0795], [0, 0.944, 0.004, 0.0745, 0.0835], [0, 0.957, 0.004, 0.0745, 0.0835], [0, 0.959, 0.004, 0.0705, 0.0795]], 18, GOLD, H);
    small(() => { m.pipe([[0, 0.985, -0.070, 0.004, 0.003], [0, 0.950, -0.088, 0.005, 0.003], [0, 0.912, -0.099, 0.004, 0.003], [0, 0.904, -0.1, 0.007, 0.003]], 6, GOLD, H, { cap: true, foot: true }); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.52; m.pipe([[cos(a) * 0.071, 0.96, 0.004 + sin(a) * 0.080, 0.0035], [cos(a) * 0.058, 1.006, 0.006 + sin(a) * 0.065, 0.003], [cos(a) * 0.022, 1.048, 0.008 + sin(a) * 0.024, 0.0025]], 5, GOLD, H); } m.round([[0, 1.044, 0.008, 0.023, 0.026], [0, 1.050, 0.008, 0.025, 0.028], [0, 1.056, 0.008, 0.019, 0.022]], 10, GOLD, H); });
    feather(m, -0.034, 1.0, 0.030, 0.115, of('plume', 'hair'));
  },
  // Babur's: white, wound close, with a band of gold, a jewel, and the black heron feathers that only a prince wore.
  babur(m) { turban(m, { full: 1.02, crown: 1.1 }); m.round([[0, 0.984, 0.010, 0.0915, 0.0985], [0, 0.987, 0.010, 0.0945, 0.1015], [0, 0.997, 0.010, 0.0925, 0.0995], [0, 0.999, 0.010, 0.0885, 0.0955]], 22, GOLD, H); jewel(m, 0.992, -0.094); for (const x of [-0.008, 0.008]) feather(m, x, 1.0, -0.082, 0.13, of('plume', 'hair')); },
  // The Sultan's: a gold crown set about his turban.
  sultan(m) {
    turban(m, { full: 1.05, crown: 1.5 }); m.round([[0, 0.968, 0.008, 0.0935, 0.1005], [0, 0.972, 0.008, 0.0985, 0.1055], [0, 0.990, 0.010, 0.0985, 0.1055], [0, 0.994, 0.010, 0.0935, 0.1005]], 24, GOLD, H);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 - PI / 2, x = cos(a), z = sin(a), h = k ? 0.026 : 0.044; m.pipe([[x * 0.0965, 0.99, 0.010 + z * 0.1035, 0.012, 0.004], [x * 0.099, 0.99 + h * 0.6, 0.010 + z * 0.106, 0.011, 0.004], [x * 0.100, 0.99 + h * 1.3, 0.010 + z * 0.107, 0.001]], 6, GOLD, H, { cap: true }); } jewel(m, 0.982, -0.098); feather(m, 0, 1.02, -0.086, 0.12, of('plume', 'hair'));
  },
  bare(m) { face(m); locks(m); neckband(m); const n = is.plain ? 8 : faces(20), ring = (y, w, d, z) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [cos(a) * w, y + 0.006 * max(0, sin(a)), z + sin(a) * d]; }); m.skin([ring(0.944, 0.063, 0.071, 0.003), ring(0.96, 0.066, 0.074, 0.004), ring(0.985, 0.060, 0.068, 0.005), ring(1.0, 0.040, 0.046, 0.006), ring(1.006, 0.01, 0.012, 0.007)], HAIR, H, { cap: true }); },
};

// ---- What they carry ----
const T = B.tool, WOOD = of('wood', 'wood');
const pole = (m, from, to, r = 1.2, dye = WOOD) => m.pipe([[0, from, 0, r], [0, (from + to) / 2, 0, r * 1.1], [0, to, 0, r * 0.85]], 7, dye, T, { cap: true, foot: true });
const point = (m, y, long, wide) => m.pipe([[0, y - 6, 0, 1.6, 1.6], [0, y, 0, 1.3, 1.3], [0, y + long * 0.3, 0, wide, 0.7], [0, y + long, 0, 0.15, 0.15]], 6, STEEL, T);
const shieldAt = (m, bone, at, out, r) => { // a round shield of lacquered hide with a gold rim and four gold bosses: `out` is the way it faces
  const N = is.plain ? 10 : faces(24), side = Math.abs(out[1]) > 0.9 ? [1, 0, 0] : [out[2], 0, -out[0]], up = [side[1] * out[2] - side[2] * out[1], side[2] * out[0] - side[0] * out[2], side[0] * out[1] - side[1] * out[0]];
  const on = (rad, lift, a) => [0, 1, 2].map((q) => at[q] + out[q] * lift + (side[q] * cos(a) + up[q] * sin(a)) * rad), ring = (rad, lift) => Array.from({ length: N }, (_, k) => on(rad, lift, ((k + 0.5) / N) * PI * 2));
  m.skin([ring(r, 0), ring(r * 0.86, 1.8), ring(r * 0.5, 4.0), ring(r * 0.06, 4.8)], of('shield', 'shield'), bone, { cap: true }).skin([ring(r * 0.8, -0.4), ring(r * 1.02, -0.6), ring(r * 1.02, 0.6), ring(r * 0.9, 1.5)], GOLD, bone);
  small(() => { for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = on(r * 0.36, 4.2, a), d = on(r * 0.36, 5.8, a); m.pipe([[...c, 2.0], [...d, 1.2]], 8, GOLD, bone, { cap: true }); } });
};
const GEAR = {
  lance(m) { pole(m, -44, 108, 1.4); point(m, 108, 15, 2.4); const P = of('trim', 'cloth', 1); for (let i = 0; i < 4; i++) { const at = (u) => [0.3 + 0.8 * sin(u * 7), 103 - u * 6, -1.6 - u * 24], a = at(i / 4), b = at((i + 1) / 4), h = (u) => 11 * (1 - u) + 0.5, low = (p, u) => [p[0], p[1] - h(u), p[2]]; m.quad(a, b, low(b, (i + 1) / 4), low(a, i / 4), [1, 0, 0.2 * cos(i * 1.4)], P, T); } small(() => m.pipe([[0, 99, 0, 1.4], [0, 102, 0, 3.4], [0, 105, 0, 1.4]], 9, of('tassel', 'hair'), T)); },
  spear(m) { pole(m, -40, 62); point(m, 62, 14, 2.4); },
  // A bow of horn, sinew and wood: short, and bent the other way at the tips.
  bow(m) {
    const at = (u) => { const y = u * 36, q = Math.abs(u); return [0, y, -1.5 + 6.5 * sin(min(1, q / 0.8) * PI) * (q < 0.8 ? 1 : 0) - 4.5 * q * q * q, q > 0.84 ? 0.8 : 1.5 - 0.5 * q, q > 0.84 ? 0.9 : 1.5 - 0.3 * q]; };
    m.pipe(span(is.plain ? 6 : 16, (k) => at(k * 2 - 1)), 7, of('plume', 'wood'), B.bow, { cap: true, foot: true }); small(() => { m.pipe([[0, -4, -1.4, 1.9], [0, 4, -1.4, 1.9]], 8, GOLD, B.bow); for (const s of [-1, 1]) m.pipe([[0, s * 28.8, -2.4, 1.2], [0, s * 30.6, -3.2, 1.2]], 7, GOLD, B.bow); });
    for (const s of [-1, 1]) { const S = of('white', 'thin'); for (const [x, z] of [[1, 0], [0, 1]]) m.tri([-0.28 * x, s, -0.28 * z], [0.28 * x, s, 0.28 * z], [0, s * 2, 0], [0, 0, 1], S, B.string); }
  },
  arrow(m) { m.pipe([[0, -1, 0, 0.5], [0, 44, 0, 0.5]], 5, WOOD, B.arrow, { foot: true }).pipe([[0, 43, 0, 0.7], [0, 45, 0, 1.0], [0, 50, 0, 0.05]], 5, STEEL, B.arrow); for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2, c = cos(a), s = sin(a); m.quad([0, 2, 0], [0, 11, 0], [c * 0.6, 10.4, s * 0.6], [c * 2.0, 3, s * 2.0], [-s, 0, c], of('white', 'hair'), B.arrow); } },
  sabre(m) {
    m.pipe([[0, -5, 0.4, 1.0, 1.0], [0, 3, 0, 1.1, 1.1]], 7, BLACK, T, { cap: true, foot: true }).pipe([[0, -7.4, 1.2, 0.8, 0.8], [0, -6, 0.8, 1.7, 1.7], [0, -4.6, 0.4, 1.0, 1.0]], 8, GOLD, T, { cap: true, foot: true }).pipe([[0, 3.4, -6.4, 0.8, 0.8], [0, 3.8, 0, 1.1, 1.1], [0, 3.4, 6.4, 0.8, 0.8]], 6, GOLD, T, { cap: true, foot: true });
    m.pipe(span(is.plain ? 4 : 9, (u) => [0, 4 + 46 * u - 3 * u * u, -13 * u * u, 0.5, (u < 0.8 ? 1.9 : 1.9 * (1 - u) / 0.2) + 0.1]), 6, of('white', 'steel'), T, { cap: true });
  },
  // A long gun: a plain stock, a barrel bound with bands, a slow match held in a jaw.
  matchlock(m) {
    m.pipe([[0, -25, -3.4, 1.7, 3.9], [0, -17, -2.6, 1.8, 3.4], [0, -6, -1, 1.7, 2.2], [0, 10, 0, 1.6, 1.8], [0, 46, 0.2, 1.4, 1.5]], 8, WOOD, T, { cap: true, foot: true }).pipe([[0, -3, 1.6, 1.4], [0, 40, 1.6, 1.25], [0, 74, 1.6, 1.2], [0, 77, 1.6, 1.6]], 8, DARK, T, { cap: true, foot: true });
    small(() => { for (const y of [6, 22, 38]) m.pipe([[0, y, 0.8, 2.3], [0, y + 1.4, 0.8, 2.3]], 8, GOLD, T); m.pipe([[1.6, -2, 0, 0.6], [2.2, 1, 3.4, 0.6], [1.6, 3.4, 4.4, 0.5]], 5, GOLD, T, { cap: true }).pipe([[1.6, 3.4, 4.4, 0.5], [3.6, 1, 6, 0.5], [4.4, -6, 3, 0.5], [3.4, -12, -1, 0.5]], 5, WHITE, T).pipe([[1.4, 3.6, 4.6, 0.9], [1.2, 4.6, 4.2, 0.3]], 6, of('sash', 'thin'), T, { cap: true }); });
  },
  linstock(m) { pole(m, -36, 40, 1.1); m.pipe([[0, 38, 0, 1.3], [0, 44, 2.4, 1.0], [0, 46, 6, 0.7]], 6, STEEL, T, { cap: true }).pipe([[0, 45, 5, 0.6], [0, 48, 7.4, 0.8]], 5, of('sash', 'thin'), T, { cap: true }); },
  goad(m) { pole(m, -5, 22, 1.0); m.pipe([[0, 22, 0, 1.1], [0, 31, 0, 0.2]], 6, STEEL, T).pipe([[0, 23, 0, 1.0], [0, 26, 5, 0.9], [0, 21, 8.4, 0.2]], 6, STEEL, T); },
  ramrod(m) { pole(m, -44, 34, 0.7); m.pipe([[0, 32, 0, 1.4], [0, 36, 0, 1.4]], 6, of('white', 'cloth'), T, { cap: true, foot: true }); },
  stick(m) { pole(m, -3, 20, 0.7); m.pipe([[0, 19, 0, 0.6], [0, 21, 0, 1.6], [0, 23, 0, 0.5]], 7, of('white', 'cloth'), T, { cap: true }); },
  // The red parasol that is held over a king.
  parasol(m) {
    pole(m, -34, 78, 1.2, GOLD); const RED = of('coat', 'coat'), n = is.plain ? 10 : faces(24); m.round([[0, 70, 0, 37, 37], [0, 76, 0, 33, 33], [0, 84, 0, 21, 21], [0, 90, 0, 7, 7], [0, 92, 0, 1.6, 1.6]], 24, RED, T, { cap: true }).round([[0, 69, 0, 36, 36], [0, 82, 0, 20, 20]], 18, of('trim', 'cloth'), T);
    m.skin([[37.2, 71], [37.8, 68], [37.2, 63.5]].map(([r, y], j) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [cos(a) * r, y + (j === 2 ? 1.6 * cos(a * 12) : 0), sin(a) * r]; })), GOLD, T); m.pipe([[0, 91, 0, 1.4], [0, 95, 0, 3.0], [0, 99, 0, 1.0], [0, 105, 0, 0.2]], 9, GOLD, T);
  },
  quiver(m) { quiverful(m); },
  shieldArm(m) { shieldAt(m, B.foreL, [6, 12, 0], [1, 0, 0], 17); },
  shieldBack(m) { shieldAt(m, B.chest, [2, 17, -13], [0, 0, -1], 16); small(() => m.pipe([[11, 26, -8, 0.8, 1.2], [10.6, 31, 2, 0.8, 1.2], [2, 23, 12.2, 1.2, 0.6], [-9, 9, 8.6, 1.0, 0.8], [-11, 4, -4, 0.8, 1.0]], 5, of('leather', 'leather'), B.chest)); },
  scabbard(m) { m.pipe([[14, 2, 8, 1.3, 1.9], [16.4, -14, -6, 1.2, 1.9], [17, -26, -24, 0.9, 1.5], [16.6, -30, -36, 0.4, 0.6]], 7, of('trim', 'leather'), B.hip, { cap: true, foot: true }); small(() => m.pipe([[13.8, 3, 9, 1.8, 2.3], [14.3, 0, 6.6, 1.8, 2.3]], 7, GOLD, B.hip)); },
  // Arrows that found a man and stayed in his coat.
  stuck(m) { for (const [x, y, z, a, b] of [[6, 21, 10, 5, 9], [-7, 12, 9, -6, 11]]) { m.pipe([[x, y, z, 0.6], [x + a, y + b, z + 24, 0.55]], 5, WOOD, B.chest, { cap: true }); m.quad([x + a * 0.72, y + b * 0.72, z + 17.5], [x + a, y + b, z + 24], [x + a, y + b + 2.4, z + 23], [x + a * 0.72, y + b * 0.72 + 2.4, z + 18.5], [1, 0, 0], of('white', 'hair'), B.chest); } },
  // A pair of kettledrums hung before the saddle.
  drums(m) { for (const s of [-1, 1]) { m.round([[s * 19, 70, 31, 4, 4], [s * 20, 74, 31, 10, 10], [s * 21, 86, 31, 13, 13], [s * 21, 88, 31, 12.4, 12.4]], 14, of('gold', 'gold'), B.body, { foot: true }).round([[s * 21, 88, 31, 12.6, 12.6], [s * 21, 89, 31, 11, 11]], 14, WHITE, B.body, { cap: true }); } },
};

// ---- Horses ----
const hide = (y, z) => [y * 100 - HY, -z * 100], top = [0, HORSE.neck[1] + HORSE.poll[1], HORSE.neck[2] + HORSE.poll[2]];
const HORSES = {
  horse() { const m = horse({ sock: 'sock' }); return pack(m); },
  // A cloth with a border, a high-bowed saddle, breast and crupper straps with gold roundels, and a tassel at the throat.
  saddle() {
    const m = tool(), C = of('cloth', 'trap'), EDGE = of('edge', 'cloth'), J = B.body, STRAP = of('edge', 'leather');
    const rows = [[27, 85, 17.2, 7, 52, 2.6], [16, 84, 18.0, 6, 47, 3], [0, 84, 18.4, 6, 46, 3.2], [-18, 84.6, 18.4, 7, 47, 3], [-34, 86, 18.4, 8, 54, 2.6]]; shell(m, rows, C, J);
    small(() => { for (const s of [-1, 1]) { const low = rows.map(([z, y, w, , l, f]) => [s * (w + f + 0.35), l, z]); m.pipe(low.map((p) => [...p, 0.5, 1.5]), 6, EDGE, J, { cap: true, foot: true }); for (const e of [0, 4]) { const [z, y, w, , l, f] = rows[e]; m.pipe([[s * (w + 0.4), y - 4, z, 1.3, 0.5], [s * (w + f + 0.5), l, z, 1.3, 0.5]], 6, EDGE, J); } } });
    shell(m, [[16, 91, 11, 5, 80, 6], [0, 88.6, 12, 4, 72, 6.6], [-15, 91, 12, 5, 80, 6]], of('leather', 'leather'), J);
    m.pipe([[0, 87, 14.6, 10.6, 1.3], [0, 94, 16.8, 9, 1.5], [0, 99.6, 18.6, 6.2, 1.5], [0, 103, 19.8, 2.6, 1.3], [0, 104, 20.2, 0.6, 0.5]], 12, GOLD, J, { cap: true }).pipe([[0, 87, -15, 12.6, 1.4], [0, 93, -17.4, 11.4, 1.6], [0, 97.4, -19.2, 7.4, 1.5], [0, 98.8, -19.8, 3, 0.8]], 12, GOLD, J, { cap: true });
    small(() => { for (const s of [-1, 1]) {
      m.pipe([[s * 18, 82, 2, 0.7], [s * 21.8, 66, 10, 0.7], [s * 21.4, 50, 15, 0.7]], 4, STRAP, J).pipe([[s * 21.2, 49, 9, 3.4, 0.7], [s * 21.2, 49, 20, 3.4, 0.7]], 6, GOLD, J, { cap: true, foot: true });
      m.pipe([[s * 16.6, 76, 27, 0.7, 1.6], [s * 16.4, 70, 42, 0.7, 1.6], [s * 9, 66, 54, 0.8, 1.6], [0, 64, 57, 0.8, 1.6]], 5, STRAP, J).pipe([[s * 17.2, 80, -34, 0.7, 1.4], [s * 15.6, 77, -48, 0.7, 1.4], [0.1 * s, 80, -61, 0.7, 1.4]], 5, STRAP, J);
      for (const [x, y, z] of [[17.2, 72, 37], [11.6, 67.4, 52.4], [17, 78.6, -42]]) m.pipe([[s * x, y, z, 2.4], [s * (x + 1.4), y, z + 0.4, 1.4]], 8, GOLD, J, { cap: true });
    } const TAS = of('tassel', 'hair'); m.pipe([[0, 65, 57, 1.0], [0, 61, 58.8, 2.4], [0, 52, 59.6, 2.8, 2.4], [0, 43, 58.8, 0.6]], 8, TAS, J, { cap: true }).pipe([[0, 66, 57, 2.0], [0, 62, 59, 2.4]], 8, GOLD, J, { cap: true });
      m.pipe([[0, 9, 9.6, 10.0, 17.6], [0, 11.2, 11.4, 9.8, 17.2]], 14, STRAP, B.neck).pipe([[0, 0, 25.4, 1.0], [0, -3, 26.8, 2.0], [0, -5, 27.4, 1.4]], 8, GOLD, B.neck, { cap: true }).pipe([[0, -4, 27.2, 1.2], [0, -8, 28.6, 2.4], [0, -18, 30, 2.8, 2.4], [0, -27, 29.4, 0.6]], 8, TAS, B.neck, { cap: true }); });
    return pack(m);
  },
  // Armour for a horse: plates laced in rows over breast, flank and neck, and a gilded plate on the brow with a plume.
  bard() {
    const m = tool(), P = of('bard', 'lamellar'), N = B.neck;
    shell(m, [[56, 79, 9, 12, 44, 4], [48, 80, 17.6, 14, 39, 5], [32, 80, 19.4, 15, 38, 5.4], [12, 78, 19.6, 14.5, 40, 5], [-10, 78, 19.8, 15, 40, 5], [-32, 80, 20, 16, 38, 5.4], [-50, 82, 18, 14.5, 38, 5], [-60, 82, 13, 11, 40, 3.6], [-64, 80, 5, 6, 44, 3]], P, B.trapper);
    m.pipe([[0, -14, -8, 13.2, 22.4], [0, 2, 4, 11.2, 19.8], [0, 15, 15, 9.6, 16.6], [0, 27, 21.5, 8.0, 13.4], [0, 33.5, 25, 7.0, 10.6]], 14, P, N, { cap: true });
    const s = (y, z, w) => { const [Y, Z] = hide(y, z); return [0, Y - top[1], Z - top[2], w, 0.9]; }; m.pipe([s(1.325, -0.7, 3.8), s(1.285, -0.775, 4.8), s(1.21, -0.845, 4.0), s(1.12, -0.915, 3.0), s(1.09, -0.94, 2.4)], 8, GOLD, B.poll, { cap: true, foot: true });
    small(() => { m.pipe([[0, 5.6, 19, 0.9], [0, 12, 22, 2.6, 2.2], [0, 22, 19, 3.0, 2.4], [0, 28, 13, 0.6]], 7, of('tassel', 'hair'), B.poll, { cap: true }); const EDGE = of('edge', 'cloth'); for (const q of [-1, 1]) m.pipe([[q * 13, 44, 56, 0.6, 1.4], [q * 22.8, 39, 48, 0.6, 1.4], [q * 25, 38, 32, 0.6, 1.4], [q * 24.8, 40, 10, 0.6, 1.4], [q * 25, 40, -10, 0.6, 1.4], [q * 25.6, 38, -32, 0.6, 1.4], [q * 23.2, 38, -50, 0.6, 1.4], [q * 16.8, 40, -60, 0.6, 1.4]], 6, EDGE, B.trapper); });
    return pack(m);
  },
};

// ---- Elephants ----
const HIDE = of('elephant', 'elephant');
const ELEPHANTS = {
  elephant() {
    const m = tool(), n = is.plain ? 10 : faces(24), IVORY = of('tusk', 'ivory'), J = B.neck;
    const hull = [[-90, 120, 7, 13], [-85, 119, 25, 33], [-70, 121, 37, 46], [-46, 123, 44, 50], [-18, 123, 47, 51], [10, 122, 47, 50], [36, 121, 43, 48], [56, 122, 35, 42], [70, 128, 25, 31], [78, 132, 11, 15]];
    m.skin((is.plain ? hull.filter((_, i) => i % 2 === 0 || i === 9) : hull).map(([z, y, w, h]) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, s = sin(a), c = cos(a); return [Math.sign(c) * Math.abs(c) ** 0.86 * w * (s > 0 ? 1 - 0.16 * s : 1), y + s * h + (s > 0.6 ? 4 * (s - 0.6) * cos(z * 0.02) : 0), z]; })), HIDE, B.body, { cap: true, foot: true });
    // The head: a high brow in two domes, hollow temples, a heavy jaw.
    m.pipe([[0, 2, -20, 22, 27], [0, 8, -4, 27, 34], [0, 12, 14, 28, 35], [0, 8, 30, 25, 31], [0, 0, 42, 20, 24], [0, -8, 52, 15, 16], [0, -12, 57, 9, 9]], 20, HIDE, J, { cap: true, foot: true }); m.pipe([[0, -20, 10, 13, 10], [0, -28, 26, 12, 9], [0, -32, 42, 8, 7], [0, -30, 52, 3, 3]], 12, HIDE, J, { cap: true, foot: true });
    for (const s of [-1, 1]) {
      small(() => { m.round([[s * 11, 30, 14, 6, 8], [s * 11, 40, 15, 12, 14], [s * 10, 47, 14, 8, 9], [s * 9, 50, 13, 1.5, 2]], 12, HIDE, J, { cap: true }); m.pipe([[s * 20.5, 5, 38, 3.4, 2.4], [s * 22.4, 5, 39, 2.6, 1.8]], 8, BLACK, J, { cap: true }); m.pipe([[s * 21, 9, 35, 1.2], [s * 21.6, 10.4, 39, 1.2], [s * 19.6, 9, 43, 1.0]], 5, HIDE, J, { cap: true, foot: true }); });
      m.pipe([[s * 10, -16, 46, 5.0], [s * 13, -31, 62, 4.6], [s * 15, -39, 80, 3.8], [s * 14.6, -38, 98, 2.6], [s * 12.4, -29, 113, 0.5]], 10, IVORY, J, { cap: true }); small(() => { for (const [x, y, z] of [[13.4, -33, 66], [14.8, -38.4, 84]]) m.pipe([[s * x, y, z, 5.0], [s * (x + 0.4), y - 1.8, z + 4, 4.8]], 10, GOLD, J); });
      // An ear: a broad leaf, thicker at its root, drooping at the tip.
      const [ex, ey, ez] = ELEPHANT.ear, EAR = of('elephant', 'elephant', s > 0 ? 1 : 0), leaf = [[0, 24], [-14, 32], [-30, 28], [-42, 14], [-44, -6], [-36, -26], [-22, -40], [-12, -34], [-4, -16], [0, 2]], mid = [-18, 0], P = ([z, y], x) => [s * (ex + x), ey + y, ez + z];
      for (let i = 0; i < leaf.length; i++) { const a = leaf[i], b = leaf[(i + 1) % leaf.length], h = (q) => [(q[0] + mid[0]) / 2, (q[1] + mid[1]) / 2]; const A = P(a, 1), Q = P(b, 1), C = P(h(b), 3.4), D = P(h(a), 3.4), M = P(mid, 2.4); m.quad(A, Q, C, D, [s, 0.12 * Math.sign(a[1]), 0.1], EAR, B.ear).tri(D, C, M, [s, 0, 0.05], EAR, B.ear); }
      small(() => m.pipe([[s * (ex - 1), ey + 26, ez + 2, 3], [s * (ex + 1), ey + 6, ez + 3, 4], [s * (ex - 1), ey - 16, ez + 1, 2]], 7, EAR, B.ear, { cap: true, foot: true }));
    }
    m.round((is.plain ? [0, 0.3, 0.62, 1] : span(14, (u) => u)).map((u) => [0, u * 118, 0, 14.5 * (1 - u) ** 1.15 + 3.4, 13.2 * (1 - u) ** 1.15 + 3.2]), 14, HIDE, B.trunk, { cap: true });
    for (let i = 0; i < 4; i++) { const U = B.legA + i, L = B.lowA + i;
      m.round(i < 2 ? [[0, -16, 0, 9, 16], [0, 2, 0, 15, 20], [0, 22, 0, 14.6, 17], [0, 40, 0, 12.6, 14], [0, 50, 0, 12.4, 13.6], [0, 57, 0, 9.6, 10.6], [0, 60.4, 0, 4, 4.4]] : [[0, -24, 0, 10, 20], [0, -4, 0, 17, 26], [0, 20, 0, 16, 20], [0, 40, 0, 12.8, 14.6], [0, 50, 0, 12.2, 13.4], [0, 57, 0, 9.4, 10.4], [0, 60.4, 0, 4, 4.4]], 14, HIDE, U, { cap: true });
      m.round([[0, -4, 0, 12.4, 13.6], [0, 6, 0, 12.6, 14], [0, 22, 0, 11.4, 12.4], [0, 38, 0, 12.8, 13.8], [0, 49, 0.6, 14.4, 15.6], [0, 53, 0.8, 14, 15.2]], 14, HIDE, L, { cap: true }); small(() => { for (const x of [-9, -3, 3, 9]) m.pipe([[x, 45, 13 - Math.abs(x) * 0.36, 2.8, 2.6], [x * 1.04, 51, 15.4 - Math.abs(x) * 0.4, 3.0, 1.6]], 6, IVORY, L, { cap: true, foot: true }); }); }
    m.skin(span(is.plain ? 3 : 7, (u) => Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2, r = u > 0.86 ? 3.4 * (1 - u) / 0.14 + 0.4 : 2.6 - 1.4 * u; return [cos(a) * r, u, sin(a) * r]; })), HIDE, B.tail);
    return pack(m);
  },
  // The cloth over its back with a broad border and bells, a pad roped on for the riders, and a gilded plate on the brow.
  housing() {
    const m = tool(), C = of('cloth', 'trap'), EDGE = of('edge', 'cloth'), J = B.drape, rows = [[50, 126, 40, 46, 92, 5], [36, 124, 45, 49.6, 80, 7], [10, 125, 49, 50.4, 76, 8], [-18, 125.6, 49, 51.4, 76, 8], [-46, 125, 46, 51, 80, 7], [-68, 123, 40, 49, 92, 5]];
    shell(m, rows, C, J);
    for (const s of [-1, 1]) { const low = rows.map(([z, , w, , l, f]) => [s * (w + f + 0.6), l, z]); m.pipe(low.map((p) => [...p, 0.8, 4.2]), 6, EDGE, J, { cap: true, foot: true }); small(() => { for (let k = 0; k < 9; k++) { const u = k / 8 * 5, i = min(4, Math.floor(u)), f = u - i, a = low[i], b = low[i + 1], p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * f); m.pipe([[p[0], p[1] - 3.4, p[2], 0.8], [p[0], p[1] - 6, p[2], 2.6], [p[0], p[1] - 10, p[2], 3.2], [p[0], p[1] - 10.4, p[2], 2.2]], 8, GOLD, J, { cap: true }); } }); }
    m.pipe([[0, 176, 24, 20, 3], [0, 179, 16, 27, 5.6], [0, 179, -44, 27, 5.6], [0, 176, -52, 20, 3]], 14, EDGE, B.body, { cap: true, foot: true }); small(() => { for (const z of [10, -14, -38]) m.pipe([[-49, 118, z, 1.2], [-44, 150, z, 1.2], [-28, 176, z, 1.2], [0, 185.6, z, 1.2], [28, 176, z, 1.2], [44, 150, z, 1.2], [49, 118, z, 1.2]], 5, of('white', 'thin'), B.body); });
    // On the brow a cloth and a plate, and a necklace of bells.
    m.pipe([[0, 46.5, 27, 15, 1.4], [0, 35.5, 40, 17, 1.4], [0, 21, 50.4, 13, 1.4], [0, 5.4, 58.6, 6, 1.4]], 8, C, B.neck, { cap: true, foot: true }); small(() => { m.pipe([[0, 34.6, 42.6, 8, 1.2], [0, 24.6, 49.8, 9, 1.2], [0, 12, 57, 4, 1.2]], 8, GOLD, B.neck, { cap: true, foot: true }); m.pipe(span(16, (u) => { const a = PI * (u * 1.3 - 0.15); return [cos(a) * 35, 126 - sin(a) * 37, 64 + sin(a) * 6, 1.7, 1.7]; }), 6, EDGE, B.body); for (let k = 0; k <= 8; k++) { const a = PI * (k / 8), x = cos(a) * 35.6, y = 122 - sin(a) * 37; m.pipe([[x, y + 3, 64 + sin(a) * 6, 0.8], [x, y, 64 + sin(a) * 6, 2.8], [x, y - 4, 64 + sin(a) * 6, 3.4]], 7, GOLD, B.body, { cap: true }); } });
    return pack(m);
  },
  // The Sultan's seat: a railed floor, four posts and a gold canopy with a fringe.
  canopy() {
    const m = tool(), J = B.body, NAVY = of('cloth', 'trap'), n = is.plain ? 8 : faces(28), Z = -10;
    m.round([[0, 180, Z, 30, 30], [0, 184, Z, 32, 32], [0, 188, Z, 32, 32], [0, 189, Z, 28, 28]], 16, GOLD, J, { square: 0.5, cap: true }); for (const y of [196, 203]) m.pipe(span(is.plain ? 8 : 20, (u) => { const a = PI * (0.75 + 1.5 * u) + PI, c = cos(a), s = sin(a), q = 30 / max(Math.abs(c), Math.abs(s)) ** 0.7; return [c * q, y, Z + s * q, 1.2]; }), 5, GOLD, J, { cap: true, foot: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.pipe([[x * 28, 184, Z + z * 28, 1.6], [x * 28, 246, Z + z * 28, 1.4], [x * 28, 248, Z + z * 28, 2.6]], 7, GOLD, J, { cap: true });
    m.round([[0, 246, Z, 40, 40], [0, 250, Z, 40, 40], [0, 262, Z, 31, 31], [0, 272, Z, 17, 17], [0, 277, Z, 4, 4]], 24, GOLD, J, { cap: true, square: 0.8 }).round([[0, 245, Z, 39, 39], [0, 262, Z, 26, 26]], 16, NAVY, J, { square: 0.8 });
    m.skin([[40.4, 251], [41, 246], [40.4, 238]].map(([r, y], j) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, c = cos(a), s = sin(a), e = 0.8; return [Math.sign(c) * Math.abs(c) ** e * r, y + (j === 2 ? 2.4 * cos(a * 14) : 0), Z + Math.sign(s) * Math.abs(s) ** e * r]; })), NAVY, J); m.pipe([[0, 276, Z, 2], [0, 281, Z, 4], [0, 287, Z, 1.4], [0, 296, Z, 0.3]], 9, GOLD, J);
    return pack(m);
  },
};
const wrap = (f) => () => { const m = tool(TRUNK); f(m); return pack(m); };
const MAKE = { coat, mail, foot, ...Object.fromEntries(Object.entries(HEADS).map(([k, f]) => [`${k}Head`, wrap(f)])), ...Object.fromEntries(Object.entries(GEAR).map(([k, f]) => [k, wrap(f)])), ...HORSES, ...ELEPHANTS };
export const { CARVED, carve } = shop(MAKE);
