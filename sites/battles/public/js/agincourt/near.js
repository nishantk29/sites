// The people, horses and gear of the picture, carved round, a part at a time: a man is a body, something on his head and
// something in his hands, so that one body can wear any helmet. Limbs are carved along their own bone (y runs down it, z is the
// front of a leg and the outside of an elbow); trunks stand on the hips; heads are in head-heights with the face towards -z.
// engine/bones.js bends them. Colours here are not colours yet: each names a dye of figures.js and what the thing is made of.
import { faces } from '../engine/chisel.js';
import { BONE as B, HORSE } from '../engine/bones.js';
import { HY, PIN, TRUNK, anatomy, span } from '../engine/anatomy.js';
import { SLOTS } from './figures.js';

export { PIN };
export const MAT = { cloth: 0, steel: 1, mail: 2, face: 3, gold: 4, wood: 5, arms: 6, hide: 7, trapper: 8, leather: 9, hair: 10, skin: 11, thin: 12 };
const { is, of, small, pack, tool, both, trunkRings, skirt, hand, face, framed, horse, shell, shop } = anatomy(SLOTS, MAT), { sin, cos, PI, max } = Math;

// ---- Bodies ----
// Steel from toe to throat, under a coat of cloth that carries his arms.
function plate(long) {
  const S = of('legs', 'steel'), A = of('sleeve', 'steel'), G = of('glove', 'steel'), D = of('steelDark', 'steel'), GOLD = of('gold', 'gold'), COAT = of('coat', 'arms'), MAIL = of('steelDark', 'mail'), m = tool(TRUNK);
  both((s, i) => {
    const T = B.thighL + i, N = B.shinL + i, R = B.armL + i, F = B.foreL + i, foot = B.footL + i;
    m.round([[0, -2, 0, 7.4, 8.0], [0, 4, 0.4, 7.8, 8.6], [0, 12, 0.6, 7.0, 7.8], [0, 19, 0.4, 5.9, 6.6], [0, 23.5, 0, 5.6, 6.2]], 14, S, T);
    m.round([[0, -4.6, 0.4, 5.6, 6.2], [0, -3.4, 0.8, 6.5, 7.4], [0, 0, 1.2, 6.7, 8.0], [0, 3.2, 0.8, 6.3, 7.2], [0, 4.6, 0.4, 5.4, 6.0]], 14, S, N);
    small(() => { m.pipe([[-s * 5.4, -2.6, -0.6, 0.5, 3.0], [-s * 8.0, 0, -1.2, 0.5, 4.6], [-s * 5.4, 2.8, -0.6, 0.5, 3.0]], 8, S, N, { cap: true, foot: true }); for (const y of [-6.4, 6]) m.round([[0, y - 1, 0.3, 5.5, 6.0], [0, y, 0.4, 5.9, 6.5], [0, y + 1, 0.3, 5.5, 6.0]], 14, D, N); });
    m.round([[0, 3, 0, 5.0, 5.4], [0, 8, -1.0, 5.3, 6.1], [0, 14, -0.4, 4.2, 4.7], [0, 19, 0, 3.6, 4.0], [0, 22, 0, 3.9, 4.4]], 14, S, N);
    m.pipe([[0, 0.5, -5.2, 2.6, 2.2], [0, 0, -2, 3.6, 3.6], [0, -1.0, 3, 3.9, 3.2], [0, -2.2, 8, 3.4, 2.2], [0, -3.2, 13, 1.9, 1.3], [0, -3.4, 17.5, 0.5, 0.5]], 10, S, foot, { cap: true, foot: true });
    small(() => { for (const [z, w, h] of [[2.4, 4.15, 3.4], [5.2, 3.9, 2.9], [7.8, 3.6, 2.4]]) m.pipe([[0, -1 - (z - 3) * 0.24, z - 0.5, w, h], [0, -1 - (z - 3) * 0.24, z + 0.5, w, h]], 12, D, foot); });
    // Shoulder in three lames, then arm, elbow with its fan, forearm and gauntlet.
    m.round([[0, -5.2, 0, 2.6, 3.4], [0, -3.6, 0, 5.4, 5.8], [0, 0, 0, 6.9, 7.2], [0, 3.6, 0, 7.0, 7.3], [0, 5, 0, 6.4, 6.7]], 14, A, R, { foot: true });
    small(() => { for (const y of [6.2, 9]) m.round([[0, y - 1.6, 0, 5.8, 6.1], [0, y, 0, 6.5, 6.8], [0, y + 1.4, 0, 6.0, 6.3]], 14, A, R); m.pipe([[0, -0.5, -7.1, 0.7, 0.7], [0, -0.5, -7.9, 2.9, 2.9], [0, -0.5, -8.5, 1.0, 1.0]], 12, GOLD, R, { cap: true }); });
    m.round([[0, 3, 0, 4.9, 5.2], [0, 10, 0, 4.7, 5.0], [0, 17, 0, 4.1, 4.4], [0, 21, 0, 3.9, 4.2]], 12, A, R);
    m.round([[0, -3.4, 0.2, 4.2, 4.5], [0, -1.6, 0.9, 5.0, 5.6], [0, 0, 1.4, 5.1, 6.0], [0, 1.8, 0.9, 5.0, 5.5], [0, 3.4, 0.2, 4.1, 4.4]], 12, A, F);
    small(() => m.pipe([[-s * 4.0, 0, -1, 0.5, 2.6], [-s * 6.4, 0, -1.8, 0.4, 3.9]], 9, A, F, { cap: true }));
    m.round([[0, 2, 0, 4.0, 4.3], [0, 7, 0, 4.4, 4.7], [0, 13, 0, 3.5, 3.8], [0, 18, 0, 2.8, 3.0]], 12, A, F); hand(m, F, G, G);
  });
  // The coat: full over the breast, laced in at the waist, with a gold belt low on the hips.
  m.round(trunkRings(0.9), 22, COAT, B.chest, { cap: true });
  if (long) skirt(m, long, long > 20 ? 19 : 16.8, COAT, { cut: 1.6, top: 11.8 }); else skirt(m, 15, 15.4, COAT, { cut: 1.5, top: 11.8 });
  skirt(m, long ? long - 3 : 18, long ? 15 : 13.6, MAIL, { pleats: 0, top: 10.6 }); is.hem = long || 15;
  m.round([[0, -4.4, 0, 12.9, 10.4], [0, -4, 0, 13.6, 11.0], [0, -1.6, 0, 13.5, 10.9], [0, -1.2, 0, 12.7, 10.2]], 20, of('black', 'leather'), B.hip);
  small(() => { for (let k = 0; k < 18; k++) { const a = (k / 18) * PI * 2, c = cos(a), z = sin(a); m.pipe([[c * 13.3, -2.8, z * 10.8, 1.35, 1.35], [c * 14.3, -2.8, z * 11.7, 1.0, 1.0]], 6, GOLD, B.hip, { cap: true }); }
    // A dagger at the right hip and a sword at the left.
    m.pipe([[13.4, -1, 5, 0.9, 1.3], [15.4, -20, -8, 0.8, 1.2], [16.4, -38, -20, 0.4, 0.6]], 7, of('black', 'leather'), B.hip, { cap: true, foot: true }).pipe([[13, 3.4, 8.2, 0.8, 0.8], [12.8, 9.4, 11.8, 0.7, 0.7], [12.7, 10.6, 12.6, 1.5, 1.5], [12.6, 11.6, 13.2, 0.6, 0.6]], 7, GOLD, B.hip, { cap: true });
    m.pipe([[11, 1.4, 11.4, 0.6, 0.6], [14.6, 2.4, 4.6, 0.8, 0.8]], 6, GOLD, B.hip, { cap: true, foot: true }); m.pipe([[-13.6, -1, 4, 0.8, 1.1], [-14.6, -15, 0, 0.5, 0.8]], 6, of('black', 'leather'), B.hip, { cap: true, foot: true }); });
  return pack(m);
}
// An archer's or a servant's: a quilted jack laced down the front, hose, soft boots, his sleeves pushed up his forearms.
function jack() {
  const COAT = of('coat', 'arms'), SL = of('sleeve', 'cloth'), SKIN = of('skin', 'skin'), SHOE = of('shoe', 'leather'), m = tool(TRUNK);
  both((s, i) => {
    const T = B.thighL + i, N = B.shinL + i, R = B.armL + i, F = B.foreL + i, foot = B.footL + i, HOSE = of(i ? 'leg2' : 'legs', 'cloth');
    m.round([[0, -3, 0, 6.8, 7.6], [0, 5, 0, 7.0, 7.8], [0, 14, 0.2, 5.8, 6.4], [0, 20, 0.2, 4.7, 5.2], [0, 24, 0, 4.4, 4.9]], 12, of('legs', 'cloth'), T);
    m.round([[0, -3, 0.4, 4.2, 4.6], [0, 0, 0.8, 4.7, 5.4], [0, 4, 0, 4.4, 4.9], [0, 9, -1.4, 4.7, 5.5], [0, 15, -0.6, 3.5, 4.0], [0, 20, 0, 2.7, 3.2]], 12, HOSE, N);
    small(() => m.round([[0, 4.4, 0, 4.8, 5.4], [0, 5.2, 0, 5.1, 5.7], [0, 6.2, 0, 4.7, 5.3]], 12, of('white', 'cloth'), N)); // hose tied below the knee
    m.round([[0, 12.6, -0.6, 4.6, 5.2], [0, 13.6, -0.6, 4.9, 5.5], [0, 17, -0.2, 3.7, 4.3], [0, 21, 0, 3.4, 4.2]], 11, SHOE, N);
    m.pipe([[0, 0.5, -4.6, 2.4, 2.4], [0, -0.4, -2, 3.3, 3.8], [0, -1.6, 3, 3.6, 3.0], [0, -2.8, 8, 3.3, 1.9], [0, -3.4, 12, 1.6, 1.1]], 9, SHOE, foot, { cap: true, foot: true });
    m.round([[0, -5, 0, 2.4, 3.2], [0, -3, 0, 5.4, 5.6], [0, 1, 0, 6.2, 6.4], [0, 8, 0, 5.4, 5.6], [0, 16, 0, 4.7, 4.9], [0, 21.5, 0, 4.6, 4.8]], 12, SL, R, { foot: true });
    m.round([[0, -3, 0, 4.2, 4.4], [0, -0.5, 0.6, 4.7, 5.0], [0, 4, 0, 4.6, 4.8], [0, 8, 0, 5.0, 5.2], [0, 9.6, 0, 4.0, 4.2]], 11, SL, F, { cap: true });
    m.round([[0, 7, 0, 3.5, 3.7], [0, 13, 0, 3.0, 3.2], [0, 19, 0, 2.1, 2.5]], 10, SKIN, F); hand(m, F, SKIN);
    if (!i) small(() => m.round([[0, 10, 0, 3.7, 3.9], [0, 11, 0, 3.9, 4.1], [0, 17, 0, 3.0, 3.3], [0, 18, 0, 2.7, 3.0]], 10, SHOE, F)); // the bracer that guards his bow arm
  });
  m.round(trunkRings(0.7), 20, COAT, B.chest, { cap: true }); skirt(m, 17, 15.6, COAT, { pleats: 11, top: 11.5 });
  m.round([[0, 1.2, 0, 11.6, 9.6], [0, 1.6, 0, 12.4, 10.2], [0, 4.2, 0, 12.2, 10.1], [0, 4.6, 0, 11.4, 9.4]], 18, SHOE, B.chest);
  small(() => m.pipe([[-3, 3, 10.4, 1.7, 0.5], [-3.2, -4, 12.2, 1.4, 0.5], [-3.4, -9, 13.4, 0.8, 0.4]], 6, SHOE, B.chest, { cap: true }));
  return pack(m);
}
// Long cloth: a priest's surplice or a herald's coat, with hanging sleeves.
function gown(long, wide) {
  const COAT = of('coat', long > 35 ? 'cloth' : 'arms'), SL = of('sleeve', 'cloth'), m = tool(TRUNK);
  both((s, i) => {
    const T = B.thighL + i, N = B.shinL + i, R = B.armL + i, F = B.foreL + i, foot = B.footL + i;
    m.round([[0, 0, 0, 6.6, 7.2], [0, 14, 0, 5.4, 6.0], [0, 24, 0, 4.4, 4.9]], 9, of('legs', 'cloth'), T).round([[0, -2, 0, 4.4, 5.0], [0, 8, -1, 4.5, 5.2], [0, 20, 0, 2.8, 3.2]], 9, of('legs', 'cloth'), N);
    m.pipe([[0, 0, -4.4, 2.6, 2.6], [0, -1, 1, 3.5, 3.4], [0, -2.8, 8, 3.1, 1.9], [0, -3.4, 13, 1.0, 0.8]], 8, of('shoe', 'leather'), foot, { cap: true, foot: true });
    m.round([[0, -5, 0, 2.4, 3.2], [0, -3, 0, 5.6, 5.8], [0, 2, 0, 6.4, 6.6], [0, 12, 0, 6.0, 6.6], [0, 21.5, 0, 6.0, 7.0]], 11, SL, R, { foot: true });
    m.round([[0, -4, 0, 5.4, 6.2], [0, 0, 0.6, 6.0, 7.0], [0, 8, 1.6, 5.8, 8.6], [0, 15, 3.0, 5.4, 10.6], [0, 15.6, 3.0, 4.6, 9.6]], 12, SL, F); hand(m, F, of('glove', 'skin'));
  });
  m.round(trunkRings(0.9), 18, COAT, B.chest, { cap: true }); skirt(m, long, wide, COAT, { pleats: 10, top: 11.6, up: 4 });
  if (long < 35) m.round([[0, 1, 0, 12, 9.8], [0, 1.5, 0, 12.7, 10.4], [0, 3.5, 0, 12.6, 10.3], [0, 4, 0, 11.8, 9.6]], 16, of('belt', 'leather'), B.chest);
  else m.pipe([[9.4, 24, 9.6, 1.6, 0.6], [5, 31, 7.6, 1.6, 0.6], [0, 33.6, -5.6, 1.8, 0.6], [-5, 31, 7.6, 1.6, 0.6], [-9.4, 24, 9.6, 1.6, 0.6]], 6, of('gold', 'gold'), B.chest); // a stole
  return pack(m);
}

// ---- Heads ----
const H = B.head, FACE = of('skin', 'face'), STEEL = of('steel', 'steel'), DARK = of('steelDark', 'steel'), MAIL = of('steelDark', 'mail'), GOLD = of('gold', 'gold'), HAIR = of('hair', 'hair'), HOOD = of('hood', 'cloth'), BLACK = of('black', 'leather');
// The steel cap drawn up to a point behind.
const skull = (m) => m.round([[0, 0.905, 0.006, 0.0665, 0.0735], [0, 0.93, 0.004, 0.0685, 0.077], [0, 0.965, 0.004, 0.0675, 0.0765], [0, 1.0, 0.01, 0.0575, 0.067], [0, 1.03, 0.019, 0.038, 0.047], [0, 1.055, 0.028, 0.016, 0.021], [0, 1.072, 0.034, 0.003, 0.004]], 18, STEEL, H, { cap: true });
const collar = [[0.75, 0.155, 0.112, 0.006, 0], [0.79, 0.128, 0.1, 0.008, 0], [0.83, 0.084, 0.082, 0.006, 0]];
const HEADS = {
  // The visor is down: a snout of steel, two slits to see by, holes to breathe through.
  bascinet(m) {
    skull(m); m.round([[0, 0.745, 0.006, 0.158, 0.114], [0, 0.785, 0.008, 0.13, 0.102], [0, 0.825, 0.006, 0.088, 0.086], [0, 0.87, 0.004, 0.073, 0.08], [0, 0.91, 0.004, 0.0685, 0.0755]], 18, MAIL, H);
    m.pipe([[0, 0.915, -0.028, 0.0715, 0.056], [0, 0.915, -0.066, 0.064, 0.0525], [0, 0.906, -0.1, 0.045, 0.041], [0, 0.896, -0.135, 0.026, 0.026], [0, 0.888, -0.162, 0.01, 0.011], [0, 0.886, -0.168, 0.002, 0.002]], 16, STEEL, H, { cap: true });
    small(() => { for (const s of [-1, 1]) { m.pipe([[s * 0.012, 0.9475, -0.0835, 0.0045], [s * 0.034, 0.9465, -0.074, 0.005], [s * 0.054, 0.943, -0.056, 0.0045]], 6, BLACK, H, { cap: true, foot: true }).pipe([[s * 0.008, 0.955, -0.082, 0.0035], [s * 0.034, 0.9545, -0.0735, 0.0045], [s * 0.057, 0.951, -0.054, 0.0035]], 6, STEEL, H, { cap: true, foot: true });
      m.pipe([[s * 0.069, 0.945, -0.012, 0.011, 0.011], [s * 0.0765, 0.945, -0.012, 0.007, 0.007]], 9, GOLD, H, { cap: true }); for (let k = 0; k < 5; k++) m.pipe([[s * (0.043 - k * 0.004), 0.915 - (k % 2) * 0.014, -0.0985 - k * 0.0085, 0.0028], [s * (0.0465 - k * 0.004), 0.915 - (k % 2) * 0.014, -0.1015 - k * 0.0085, 0.0028]], 5, BLACK, H, { cap: true }); } });
  },
  // The visor is off and the face looks out of the mail.
  open(m) {
    face(m); skull(m); framed(m, [...collar, [0.862, 0.071, 0.077, 0.004, 0.42], [0.885, 0.0675, 0.075, 0.004, 0.7], [0.93, 0.0685, 0.076, 0.004, 0.86], [0.952, 0.069, 0.0765, 0.004, 0.78]], MAIL);
    small(() => { for (let k = 0; k <= 12; k++) { const a = -PI / 2 + 0.8 + (k / 12) * (PI * 2 - 1.6); m.pipe([[cos(a) * 0.068, 0.915, 0.004 + sin(a) * 0.075, 0.0035], [cos(a) * 0.0725, 0.915, 0.004 + sin(a) * 0.08, 0.0028]], 5, GOLD, H, { cap: true }); } });
  },
  crown(m) {
    HEADS.open(m); m.round([[0, 0.952, 0.004, 0.0695, 0.079], [0, 0.956, 0.004, 0.073, 0.0825], [0, 0.972, 0.004, 0.0725, 0.082], [0, 0.976, 0.004, 0.069, 0.0785]], 20, GOLD, H);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + PI / 2, x = cos(a), z = sin(a), tall = k % 2 ? 0.6 : 1; m.pipe([[x * 0.071, 0.97, 0.004 + z * 0.0805, 0.006], [x * 0.074, 0.97 + 0.026 * tall, 0.004 + z * 0.0835, 0.012 * tall, 0.004], [x * 0.076, 0.97 + 0.038 * tall, 0.004 + z * 0.0855, 0.015 * tall, 0.004], [x * 0.077, 0.97 + 0.055 * tall, 0.004 + z * 0.0865, 0.002]], 6, GOLD, H, { cap: true }); if (k % 2 === 0) small(() => m.pipe([[x * 0.0725, 0.964, 0.004 + z * 0.082, 0.006], [x * 0.0765, 0.964, 0.004 + z * 0.0865, 0.0035]], 7, of(k % 4 ? 'coat' : 'yew', 'cloth'), H, { cap: true })); }
  },
  // A pot of steel with a broad sloping brim, over a hood of mail.
  kettle(m) {
    face(m); framed(m, [...collar, [0.862, 0.071, 0.077, 0.004, 0.45], [0.89, 0.068, 0.076, 0.004, 0.75], [0.945, 0.067, 0.076, 0.004, 0.85]], MAIL);
    m.round([[0, 0.929, 0, 0.124, 0.131], [0, 0.9345, 0, 0.123, 0.130], [0, 0.953, 0, 0.0725, 0.0815]], 20, STEEL, H).round([[0, 0.952, 0, 0.0715, 0.0805], [0, 0.985, 0, 0.0705, 0.0795], [0, 1.03, 0, 0.0495, 0.0565]], 20, STEEL, H).round([[0, 1.03, 0, 0.0495, 0.0565], [0, 1.052, 0, 0.026, 0.031], [0, 1.06, 0, 0.003, 0.004]], 20, STEEL, H, { cap: true }).round([[0, 0.931, 0, 0.123, 0.130], [0, 0.950, 0, 0.069, 0.077]], 18, DARK, H);
    small(() => m.round([[0, 0.955, 0, 0.071, 0.08], [0, 0.958, 0, 0.0735, 0.0825], [0, 0.968, 0, 0.0725, 0.0815], [0, 0.971, 0, 0.069, 0.078]], 18, of('steelDark', 'leather'), H));
  },
  // A hood with a cape to the shoulders and a long tail hanging behind.
  hood(m) {
    face(m); framed(m, [[0.725, 0.172, 0.128, 0.008, 0], [0.765, 0.148, 0.114, 0.01, 0], [0.8, 0.112, 0.094, 0.01, 0], [0.838, 0.08, 0.079, 0.008, 0.12], [0.862, 0.075, 0.079, 0.008, 0.46], [0.895, 0.0745, 0.082, 0.008, 0.8], [0.94, 0.0745, 0.083, 0.008, 0.86], [0.975, 0.069, 0.079, 0.01, 0.62], [1.0, 0.052, 0.063, 0.014, 0.25], [1.014, 0.012, 0.018, 0.02, 0.1]], HOOD);
    m.pipe([[0, 0.985, 0.05, 0.034, 0.03], [0.004, 0.96, 0.1, 0.02, 0.02], [0.012, 0.89, 0.13, 0.013, 0.013], [0.02, 0.76, 0.14, 0.011, 0.011], [0.022, 0.66, 0.142, 0.006, 0.006]], 7, HOOD, H, { cap: true });
    m.pipe([[0, 0.846, -0.066, 0.009], [0.034, 0.856, -0.06, 0.0105], [0.0585, 0.89, -0.05, 0.0115], [0.0575, 0.94, -0.052, 0.012], [0.034, 0.978, -0.062, 0.0125], [0, 0.99, -0.067, 0.013], [-0.034, 0.978, -0.062, 0.0125], [-0.0575, 0.94, -0.052, 0.012], [-0.0585, 0.89, -0.05, 0.0115], [-0.034, 0.856, -0.06, 0.0105], [0, 0.846, -0.066, 0.009]], 7, of('white', 'cloth'), H); // turned back about the face, so that its lining shows
  },
  // Hair cut round like a bowl, and shaved below, as men of both armies wore it.
  bare(m) {
    face(m); const n = is.plain ? 8 : faces(22), ring = (y, w, d, z, wave = 0) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [cos(a) * w * (1 + wave * cos(a * 11)), y + 0.006 * max(0, sin(a)), z + sin(a) * d * (1 + wave * cos(a * 11))]; });
    m.skin([ring(0.936, 0.064, 0.0715, 0.002), ring(0.934, 0.07, 0.077, 0.003, 0.03), ring(0.955, 0.0745, 0.0815, 0.004, 0.03), ring(0.982, 0.07, 0.077, 0.005, 0.02), ring(1.004, 0.05, 0.057, 0.006), ring(1.014, 0.012, 0.014, 0.008)], HAIR, H, { cap: true });
    m.round([[0, 0.79, 0.006, 0.066, 0.062], [0, 0.812, 0.006, 0.056, 0.057], [0, 0.835, 0.006, 0.044, 0.049]], 12, of('coat', 'cloth'), H);
  },
  coif(m) { face(m); framed(m, [[0.858, 0.05, 0.05, 0.004, 0.2], [0.875, 0.0635, 0.069, 0.006, 0.7], [0.92, 0.0655, 0.0745, 0.006, 0.88], [0.962, 0.0655, 0.0745, 0.006, 0.7], [0.99, 0.05, 0.058, 0.008, 0.3], [1.0, 0.01, 0.014, 0.01, 0.1]], of('white', 'cloth')); m.round([[0, 0.79, 0.006, 0.068, 0.064], [0, 0.815, 0.006, 0.056, 0.057], [0, 0.835, 0.006, 0.044, 0.049]], 12, of('coat', 'cloth'), H); },
  // A priest: a fringe of hair and a shaved crown.
  tonsure(m) { face(m); m.round([[0, 0.9, 0.012, 0.062, 0.062], [0, 0.93, 0.004, 0.068, 0.076], [0, 0.96, 0.004, 0.0685, 0.077], [0, 0.982, 0.004, 0.058, 0.066], [0, 0.984, 0.004, 0.05, 0.057]], 16, HAIR, H); m.round([[0, 0.97, 0.004, 0.056, 0.064], [0, 0.99, 0.004, 0.044, 0.051], [0, 1.0, 0.004, 0.02, 0.024], [0, 1.003, 0.004, 0.003, 0.003]], 12, of('skin', 'skin'), H, { cap: true }); m.round([[0, 0.785, 0.006, 0.09, 0.08], [0, 0.805, 0.006, 0.075, 0.07], [0, 0.835, 0.006, 0.05, 0.053]], 12, of('white', 'cloth'), H); },
};

// ---- What they carry ----
const T = B.tool, WOOD = of('wood', 'wood'), EDGE = of('white', 'steel');
const pole = (m, from, to, r = 1.3) => m.pipe([[0, from, 0, r], [0, (from + to) / 2, 0, r * 1.1], [0, to, 0, r * 0.85]], 7, WOOD, T, { cap: true, foot: true });
const blade = (m, y, long, wide) => m.pipe([[0, y - 6, 0, 1.7, 1.7], [0, y, 0, 1.4, 1.4], [0, y + long * 0.28, 0, wide, 0.7], [0, y + long, 0, 0.15, 0.15]], 6, STEEL, T);
const GEAR = {
  spear(m) { pole(m, -46, 76); blade(m, 76, 17, 2.8); },
  lance(m) { // a long one, for a horseman, with a pennon in his colours
    pole(m, -40, 118, 1.5); blade(m, 118, 14, 2.4); m.pipe([[0, -8, 0, 1.6], [0, -5, 0, 5.4], [0, -3.6, 0, 5.6], [0, -3, 0, 1.6]], 12, STEEL, T);
    const P = of('coat', 'cloth', 1); for (let i = 0; i < 5; i++) { const at = (u) => [0.4 + 0.9 * sin(u * 7), 113 - u * 5, -2 - u * 30], a = at(i / 5), b = at((i + 1) / 5), h = (u) => 15 * (1 - u) + 0.6, down = (p, u) => [p[0], p[1] - h(u), p[2]]; m.quad(a, b, down(b, (i + 1) / 5), down(a, i / 5), [1, 0, 0.2 * cos(i * 1.4)], P, T); }
  },
  axe(m) { // a long-hafted axe with a spike at its head and a hammer behind
    pole(m, -34, 58, 1.4); m.pipe([[0, 51, 1, 0.9, 3.0], [0, 51, 6, 0.7, 4.2], [0, 51, 11, 0.2, 8.0]], 8, STEEL, T, { cap: true }).pipe([[0, 51, -1, 1.6, 1.8], [0, 51, -6, 1.5, 1.7], [0, 51, -7, 2.0, 2.2], [0, 51, -9, 2.0, 2.2]], 8, STEEL, T, { cap: true }); blade(m, 58, 15, 1.3);
    small(() => m.pipe([[1.3, 30, 0, 0.3, 1.0], [1.3, 50, 0, 0.3, 1.0]], 4, DARK, T).pipe([[-1.3, 30, 0, 0.3, 1.0], [-1.3, 50, 0, 0.3, 1.0]], 4, DARK, T));
  },
  sword(m) { m.pipe([[0, -6, 0, 2.2, 0.9], [0, -4.4, 0, 1.0, 1.0], [0, 3, 0, 1.1, 1.1]], 8, of('black', 'leather'), T, { cap: true, foot: true }).pipe([[0, -8, 0, 0.6, 0.6], [0, -6.8, 0, 2.1, 1.1], [0, -5, 0, 1.0, 0.8]], 8, GOLD, T, { cap: true, foot: true }).pipe([[0, 3.6, -9.5, 0.7, 0.7], [0, 4, 0, 1.1, 1.1], [0, 3.6, 9.5, 0.7, 0.7]], 6, GOLD, T, { cap: true, foot: true }).pipe([[0, 4.6, 0, 0.6, 2.5], [0, 30, 0, 0.5, 1.8], [0, 50, 0, 0.1, 0.1]], 6, EDGE, T); },
  mallet(m) { pole(m, -9, 26, 1.5); m.pipe([[0, 27, -9.5, 5.0], [0, 27, -8.5, 5.8], [0, 27, 8.5, 5.8], [0, 27, 9.5, 5.0]], 10, WOOD, T, { cap: true, foot: true }); small(() => { for (const z of [-7, 6]) m.pipe([[0, 27, z, 6.0], [0, 27, z + 1.4, 6.0]], 10, DARK, T); }); },
  stake(m) { m.pipe([[0, -34, 0, 2.7], [0, -10, 0.5, 2.9], [0, 30, -0.4, 2.7], [0, 60, 0, 2.5]], 8, WOOD, T, { cap: true, foot: true }).pipe([[0, 60, 0, 2.5], [0, 76, 0, 0.2]], 8, of('white', 'wood'), T); },
  bow(m) {
    const at = (u) => { const y = u * 50; return [0, y, -(u * u) * 6, 1.45 * (1 - 0.6 * u * u), 1.25 * (1 - 0.55 * u * u)]; };
    m.pipe(span(is.plain ? 4 : 12, (k) => at(k * 2 - 1)), 7, of('yew', 'wood'), B.bow, { cap: true, foot: true }); small(() => m.pipe([[0, -4, 0.2, 1.7], [0, 4, 0.2, 1.7]], 8, of('black', 'leather'), B.bow));
    for (const s of [-1, 1]) { const S = of('white', 'thin'); for (const [x, z] of [[1, 0], [0, 1]]) m.tri([-0.28 * x, s, -0.28 * z], [0.28 * x, s, 0.28 * z], [0, s * 2, 0], [0, 0, 1], S, B.string); }
  },
  arrow(m) {
    m.pipe([[0, -1, 0, 0.55], [0, 46, 0, 0.5]], 5, WOOD, B.arrow, { foot: true }).pipe([[0, 45, 0, 0.8], [0, 47, 0, 1.0], [0, 52, 0, 0.05]], 5, STEEL, B.arrow);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2, c = cos(a), s = sin(a); m.quad([0, 2, 0], [0, 12, 0], [c * 0.6, 11.4, s * 0.6], [c * 2.1, 3, s * 2.1], [-s, 0, c], of('white', 'hair'), B.arrow); }
  },
  // A sheaf through the belt, feathers up, and a bag behind.
  sheaf(m) {
    const J = B.hip; m.pipe([[-12.6, -16, -5, 2.0, 1.6], [-13, -4, -3, 2.6, 2.0], [-13.4, 4, -1.6, 2.6, 2.0], [-13.8, 12, 0, 3.4, 2.6]], 7, WOOD, J, { foot: true }); small(() => { for (let k = 0; k < 9; k++) { const x = -13.8 + cos(k * 2.4) * 2.2, z = sin(k * 2.4) * 1.8, y = 11 + (k % 3) * 1.2; m.quad([x, y, z], [x + 0.2, y + 9, z + 0.6], [x + 1.5, y + 8, z + 1.2], [x + 1.4, y + 1, z + 0.8], [0.3, 0, 1], of('white', 'hair'), J).quad([x, y, z], [x + 0.2, y + 9, z + 0.6], [x - 1.0, y + 8, z + 1.8], [x - 1.0, y + 1, z + 1.2], [1, 0, 0.3], of('white', 'hair'), J); } });
    m.round([[11, -14, -7, 3.6, 2.0], [11.4, -12, -7.4, 5.2, 3.2], [11.6, -5, -7.2, 4.8, 3.0], [11.4, 0, -6.4, 2.8, 1.8]], 9, of('white', 'cloth'), J, { cap: true, foot: true });
  },
  crossbow(m) {
    const J = B.chest; m.pipe([[2, 15, 9, 1.5, 2.2], [1, 18, 20, 1.6, 2.2], [0, 20, 40, 1.4, 1.8]], 7, WOOD, J, { cap: true, foot: true }).pipe([[-19, 17, 30, 0.7], [-10, 19.4, 36.5, 1.2], [0, 20.4, 39, 1.5], [10, 19.4, 36.5, 1.2], [19, 17, 30, 0.7]], 6, DARK, J, { cap: true, foot: true }).pipe([[-19, 17, 30, 0.3], [0, 19, 24, 0.3], [19, 17, 30, 0.3]], 4, of('white', 'thin'), J);
  },
  cross(m) { pole(m, -52, 62, 1.5); m.pipe([[0, 58, 0, 2.0], [0, 60, 0, 3.0], [0, 62, 0, 1.6], [0, 88, 0, 1.6], [0, 89, 0, 2.6], [0, 91, 0, 0.4]], 9, GOLD, T, { cap: true }).pipe([[-12.6, 77, 0, 0.4], [-11, 77, 0, 2.5], [-9, 77, 0, 1.5], [9, 77, 0, 1.5], [11, 77, 0, 2.5], [12.6, 77, 0, 0.4]], 9, GOLD, T); },
  staff(m) { m.pipe([[0, -30, 0, 1.2], [0, 24, 0, 1.2]], 7, of('white', 'wood'), T, { cap: true, foot: true }).pipe([[0, 23, 0, 1.4], [0, 25, 0, 2.4], [0, 27, 0, 0.4]], 8, GOLD, T); },
  sack(m) { m.pipe([[-5, 6, -13, 3], [-3, 11, -16, 9, 7.5], [1, 20, -17, 9.5, 8], [4, 28, -14, 6, 5], [7, 32, -9, 2.4]], 10, of('white', 'cloth'), B.chest, { cap: true, foot: true }); },
  // Arrows that found a man and stayed in his coat.
  stuck(m) { for (const [x, y, z, a, b] of [[6, 21, 9, 4, 10], [-7, 12, 8, -6, 12], [2, 28, 7, -2, 14]]) { m.pipe([[x, y, z, 0.6], [x + a, y + b, z + 24, 0.55]], 5, WOOD, B.chest, { cap: true }); m.quad([x + a * 0.72, y + b * 0.72, z + 17.5], [x + a, y + b, z + 24], [x + a, y + b + 2.4, z + 23], [x + a * 0.72, y + b * 0.72 + 2.4, z + 18.5], [1, 0, 0], of('white', 'hair'), B.chest); } },
};

// ---- Horses ----
const body = (y, z) => [y * 100 - HY, -z * 100];
const saddle = (m) => {
  const RED = of('black', 'leather'); shell(m, [[24, 86, 16.8, 7, 60, 2], [10, 85, 17.6, 6, 48, 2.4], [-14, 85, 17.6, 6, 48, 2.4], [-24, 86, 17.2, 7, 60, 2]], RED, B.body);
  m.pipe([[-11, 95, 17, 2, 3], [-7, 101, 19, 2, 3], [0, 104, 20, 2.2, 3], [7, 101, 19, 2, 3], [11, 95, 17, 2, 3]], 8, GOLD, B.body, { cap: true, foot: true }).pipe([[-13, 95, -16, 2, 3], [-9, 104, -20, 2, 3], [0, 108, -21, 2.2, 3], [9, 104, -20, 2, 3], [13, 95, -16, 2, 3]], 8, GOLD, B.body, { cap: true, foot: true });
  small(() => { for (const s of [-1, 1]) m.pipe([[s * 18, 82, 4, 0.7], [s * 20.5, 66, 11, 0.7], [s * 20.5, 50, 15, 0.7]], 4, RED, B.body).pipe([[s * 20.4, 50, 9, 3.4, 0.7], [s * 20.4, 50, 19, 3.4, 0.7]], 6, STEEL, B.body, { cap: true, foot: true }).pipe([[s * 15, 78, 30, 0.8, 1.6], [s * 16, 72, 42, 0.8, 1.6], [0.1 * s, 70, 53, 0.8, 1.6]], 5, RED, B.body).pipe([[s * 16.4, 82, -26, 0.8, 1.4], [s * 15.6, 78, -46, 0.8, 1.4], [0.1 * s, 76, -61, 0.8, 1.4]], 5, RED, B.body); });
};
const HORSES = {
  horse() { const m = horse(); saddle(m); return pack(m); },
  load() { const m = horse(); shell(m, [[20, 86, 17, 7, 54, 1], [-20, 86, 17.4, 7, 54, 1]], of('white', 'cloth'), B.body); for (const s of [-1, 1]) m.pipe([[s * 22, 70, 22, 5, 7], [s * 24, 72, 15, 9, 13], [s * 24, 72, -12, 9, 13], [s * 22, 70, -20, 5, 7]], 9, of('white', 'cloth'), B.body, { cap: true, foot: true }); m.pipe([[0, 92, 18, 4], [0, 95, 10, 9, 8], [0, 95, -12, 9, 8], [0, 92, -19, 4]], 9, of('wood', 'cloth'), B.body, { cap: true, foot: true }); for (const z of [9, -8]) m.pipe([[-33, 72, z, 0.7], [-20, 88, z, 0.7], [0, 105, z, 0.7], [20, 88, z, 0.7], [33, 72, z, 0.7]], 5, of('black', 'leather'), B.body); return pack(m); },
  // The long cloth of a knight's horse, painted with his arms, and steel on its brow.
  trapper() {
    const m = tool(), C = of('cloth', 'trapper'), N = B.neck, top = [0, HORSE.neck[1] + HORSE.poll[1], HORSE.neck[2] + HORSE.poll[2]];
    shell(m, [[52, 80, 13, 14, 31, 5], [46, 80, 17, 14, 28, 6], [32, 80, 19, 15, 27, 6.5], [12, 78, 19, 14.5, 27, 6.5], [-10, 78, 19.4, 15, 27, 6.5], [-32, 80, 19.6, 16, 27, 6.5], [-50, 82, 17.6, 14.5, 28, 6], [-60, 82, 12.6, 11, 30, 4], [-64, 80, 5, 6, 36, 3]], C, B.trapper);
    // The neck, in a sleeve of the same cloth, and the chamfron.
    m.pipe([[0, -14, -8, 13, 22], [0, 2, 4, 11, 19.4], [0, 15, 15, 9.4, 16.2], [0, 27, 21.5, 7.8, 13], [0, 36.5, 26.5, 6.4, 9.4]], 14, C, N, { cap: true });
    const h = (y, z, w, d) => { const [Y, Z] = body(y, z); return [0, Y - top[1], Z - top[2], w, d]; }; m.pipe([h(1.31, -0.63, 5, 5.4), h(1.28, -0.69, 6.2, 8.4), h(1.215, -0.76, 6.0, 8.6), h(1.15, -0.83, 4.8, 6.7)], 14, C, B.poll);
    const s = (y, z, w) => { const [Y, Z] = body(y, z); return [0, Y - top[1], Z - top[2], w, 0.9]; }; m.pipe([s(1.325, -0.7, 3.4), s(1.285, -0.775, 4.2), s(1.21, -0.845, 3.6), s(1.12, -0.915, 2.8), s(1.09, -0.94, 2.2)], 8, STEEL, B.poll, { cap: true, foot: true }).pipe([s(1.275, -0.785, 1.1), [0, 7, 21, 0.1, 0.1]], 6, GOLD, B.poll);
    small(() => { for (const q of [-1, 1]) { const [Y, Z] = body(1.235, -0.765); m.pipe([[q * 5.6, Y - top[1], Z - top[2], 2.0, 1.7], [q * 6.6, Y - top[1], Z - top[2], 1.3, 1.1]], 9, of('black', 'leather'), B.poll, { cap: true }); m.pipe([[q * 3, 6, 2, 1.8, 1.2], [q * 4.4, 11, 1, 2.0, 1.1], [q * 5.4, 16, 0, 0.2]], 6, C, B.poll); } });
    return pack(m);
  },
};
const wrap = (f) => () => { const m = tool(TRUNK); f(m); return pack(m); };
const MAKE = { plate: () => plate(0), plateLong: () => plate(28), jack, robe: () => gown(43, 19.5), tabard: () => gown(27, 18),
  ...Object.fromEntries(Object.entries(HEADS).map(([k, f]) => [`${k}Head`, wrap(f)])), ...Object.fromEntries(Object.entries(GEAR).map(([k, f]) => [k, wrap(f)])), ...HORSES };
export const { CARVED, carve } = shop(MAKE);
