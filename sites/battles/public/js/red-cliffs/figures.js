// The people and horses of the night river, turned from profiles so that a coat, a chest, an arm and a head are round.
// A man is one tall and faces +x; every part carries the number of the limb it belongs to, and shaders.js bends it at
// hip, knee, shoulder and elbow. One drawing holds all a Han soldier might carry (cloth cap over the topknot or iron
// helmet, spear or ji halberd, shield, crossbow, a bundle of grass); the shader leaves out what this man does not have.
// Each comes fine for near the eye and plain for far off.
import { shape } from './build.js';

export const HIP = 0.47, KNEE = 0.25, SHOULDER = 0.78, ELBOW = 0.6, HAND = 0.44, WIDE = 0.135;
const man = (fine) => shape((g) => {
  const n = fine ? 5 : 3, all = [0, 6.2832], limb = (x, z, y0, y1, r0, r1, m) => g.turned(x, z, [[y0, r0], [y1, r1]], n, m, 1, 1, all, false);
  [[-0.058, 20, 50], [0.058, 21, 51]].forEach(([z, thigh, shin]) => {
    limb(0, z, KNEE - 0.01, HIP + 0.03, 0.052, 0.066, thigh);
    limb(0, z, fine ? 0.045 : 0, KNEE + 0.02, 0.036, 0.05, shin);
    if (fine) g.tube([[-0.035, 0.03, z, 0.034], [0.03, 0.03, z, 0.04], [0.1, 0.022, z, 0.022]], 4, shin, 1, false);
  });
  // The coat: belted, crossed at the chest, its skirt to the knee.
  g.turned(0, 0, fine ? [[0.26, 0.158], [0.36, 0.14], [HIP + 0.07, 0.108]] : [[0.26, 0.155], [HIP + 0.07, 0.108]], fine ? 7 : 4, 52, 0.8, 1, all, false);
  g.turned(0, 0, fine ? [[0.45, 0.106], [0.54, 0.098], [0.68, 0.132], [0.775, 0.122], [0.825, 0.05]] : [[0.45, 0.105], [0.7, 0.13], [0.82, 0.05]], fine ? 7 : 5, 22, 0.72, 1, all, false);
  [[-WIDE, 25, 53], [WIDE, 26, 54]].forEach(([z, arm, fore]) => {
    limb(0, z, ELBOW - 0.012, SHOULDER + 0.035, 0.038, 0.05, arm);
    limb(0, z, fine ? HAND + 0.02 : HAND - 0.02, ELBOW + 0.012, 0.027, 0.036, fore);
    if (fine) g.turned(0, z, [[HAND - 0.035, 0.012], [HAND - 0.01, 0.027], [HAND + 0.02, 0.022]], 4, fore, 1, 1, all, false);
  });
  g.turned(0.008, 0, fine ? [[0.805, 0.036], [0.845, 0.05], [0.895, 0.057], [0.945, 0.048], [0.968, 0.02]] : [[0.805, 0.04], [0.89, 0.056], [0.96, 0.025]], fine ? 6 : 4, 23, 1.08, 0.94);
  // The topknot under its cloth, or an iron helmet with a guard for the neck.
  g.turned(-0.012, 0, fine ? [[0.925, 0.058], [0.962, 0.05], [0.985, 0.036], [1.03, 0.03], [1.045, 0.012]] : [[0.925, 0.058], [0.985, 0.036], [1.045, 0.014]], fine ? 5 : 4, 24);
  g.turned(0.004, 0, fine ? [[0.905, 0.066], [0.95, 0.063], [0.99, 0.04], [1.01, 0.012]] : [[0.905, 0.066], [0.96, 0.058], [1.01, 0.012]], fine ? 6 : 4, 57);
  if (fine) { g.turned(0, 0, [[0.815, 0.088], [0.905, 0.066]], 4, 57, 1, 1, [1.9, 4.38]); g.turned(0.004, 0, [[1.005, 0.01], [1.06, 0.022], [1.1, 0.004]], 4, 57); }
  // In the right hand: a spear, and for some the ji's side blade below its point.
  g.tube([[0.07, 0.03, 0.2, 0.012], [0.07, 1.36, 0.2, 0.011]], fine ? 4 : 3, 27, 1, false);
  g.tube([[0.07, 1.36, 0.2, 0.022], [0.07, 1.44, 0.2, 0.016], [0.07, 1.58, 0.2, 0.002]], fine ? 4 : 3, 27, 0.4, false);
  g.tri([0.07, 1.3, 0.2], [0.26, 1.385, 0.2], [0.07, 1.36, 0.2], 58); g.tri([0.07, 1.33, 0.2], [0.2, 1.24, 0.2], [0.11, 1.345, 0.2], 58);
  // On the left arm: a tall shield, waisted, with a rib down the middle.
  const rim = fine ? [[0.2, 0.09], [0.3, 0.115], [0.42, 0.085], [0.54, 0.085], [0.66, 0.115], [0.78, 0.09]] : [[0.2, 0.1], [0.48, 0.085], [0.78, 0.1]];
  for (let i = 0; i + 1 < rim.length; i++) for (const s of [-1, 1]) {
    const [y0, w0] = rim[i], [y1, w1] = rim[i + 1], z = -0.2;
    g.raw([[0.1, y0, z], [0.075, y0, z + s * w0], [0.075, y1, z + s * w1], [0.1, y0, z], [0.075, y1, z + s * w1], [0.1, y1, z]], 55, [1, 0, s * 0.35]);
  }
  // A crossbow: the stock points forward, the bow lies across it.
  g.tube([[0.04, 0.68, 0, 0.016], [0.4, 0.68, 0, 0.014]], 3, 56, 1, false);
  g.raw([[0.37, 0.69, 0], [0.3, 0.69, -0.2], [0.325, 0.69, -0.2], [0.37, 0.69, 0], [0.325, 0.69, -0.2], [0.4, 0.69, 0], [0.37, 0.69, 0], [0.4, 0.69, 0], [0.325, 0.69, 0.2], [0.37, 0.69, 0], [0.325, 0.69, 0.2], [0.3, 0.69, 0.2]], 56, [0, 1, 0]);
  // A bundle of grass across the shoulders.
  g.tube(fine ? [[0, 0.93, -0.3, 0.07], [0, 0.95, -0.12, 0.105], [0, 0.95, 0.12, 0.105], [0, 0.93, 0.3, 0.07]] : [[0, 0.94, -0.3, 0.09], [0, 0.94, 0.3, 0.09]], fine ? 5 : 4, 28);
});

// A horse with its rider, facing +x, the withers about 0.8 up: a barrel, a neck that rises, a long head, a mane and a
// tail, and four legs each jointed at the knee. The shader leaves the rider off a horse that is being led.
const horse = (fine) => shape((g) => {
  const n = fine ? 8 : 5, k = fine ? 5 : 3;
  g.tube([[-0.44, 0.63, 0, 0.03], [-0.4, 0.64, 0, 0.11], [-0.3, 0.655, 0, 0.165], [-0.06, 0.62, 0, 0.18], [0.2, 0.625, 0, 0.178], [0.33, 0.66, 0, 0.14], [0.37, 0.7, 0, 0.09]], n, 34, 0.86);
  g.tube([[0.28, 0.68, 0, 0.14], [0.42, 0.84, 0, 0.105], [0.52, 0.98, 0, 0.072], [0.55, 1.04, 0, 0.06]], n, 66, 0.62);
  g.tube([[0.5, 1.04, 0, 0.066], [0.6, 0.99, 0, 0.062], [0.72, 0.9, 0, 0.046], [0.77, 0.855, 0, 0.036]], fine ? 6 : 4, 66, 0.72);
  for (const s of [-1, 1]) g.tri([0.5, 1.08, s * 0.03], [0.53, 1.08, s * 0.045], [0.5, 1.15, s * 0.045], 66);
  // The mane lies along the crest and hangs to one side; a forelock between the ears.
  const crest = [[0.3, 0.83], [0.4, 0.95], [0.48, 1.05], [0.535, 1.1]];
  for (let i = 0; i + 1 < crest.length; i++) { const [x0, y0] = crest[i], [x1, y1] = crest[i + 1];
    g.raw([[x0, y0, 0], [x1, y1, 0], [x1 - 0.06, y1 - 0.13, 0.075], [x0, y0, 0], [x1 - 0.06, y1 - 0.13, 0.075], [x0 - 0.06, y0 - 0.13, 0.085]], 35, [0.3, 0.5, 0.8]); }
  g.tri([0.535, 1.1, 0], [0.6, 1.02, 0.02], [0.56, 1.0, -0.02], 35);
  g.tube([[-0.39, 0.7, 0, 0.03], [-0.5, 0.66, 0, 0.042], [-0.56, 0.46, 0, 0.04], [-0.57, 0.26, 0, 0.012]], k, 67);
  [[0.25, 0.085, 30, 60], [0.25, -0.085, 31, 61], [-0.27, 0.09, 32, 62], [-0.27, -0.09, 33, 63]].forEach(([x, z, up, low], i) => {
    const hind = i > 1, kx = x + (hind ? -0.055 : 0.01);
    g.tube([[x, 0.62, z, hind ? 0.085 : 0.066], [kx, 0.345, z, 0.042]], k, up, 0.8);
    g.tube([[kx, 0.36, z, 0.036], [x + (hind ? -0.02 : 0), 0.075, z, 0.026], [x + 0.01, 0.07, z, 0.04], [x + 0.022, 0, z, 0.044]], k, low);
  });
  // The rider: saddle cloth, legs gripping, a coat of plates, a helmet with a tuft, a lance.
  g.tube([[-0.23, 0.72, 0, 0.09], [-0.17, 0.77, 0, 0.19], [0.1, 0.77, 0, 0.19], [0.16, 0.72, 0, 0.09]], fine ? 6 : 4, 64, 0.95);
  for (const s of [-1, 1]) {
    g.tube([[-0.06, 0.86, s * 0.1, 0.06], [0.1, 0.7, s * 0.185, 0.05]], k, 39); g.tube([[0.1, 0.7, s * 0.185, 0.042], [0.06, 0.45, s * 0.2, 0.032], [0.13, 0.42, s * 0.2, 0.02]], k, 39);
    g.tube([[-0.05, 1.2, s * 0.14, 0.045], [0.02, 1.02, s * 0.16, 0.036], [0.16, 0.96, s * 0.1, 0.028]], k, 39);
  }
  g.turned(-0.06, 0, fine ? [[0.82, 0.125], [0.92, 0.105], [1.08, 0.135], [1.19, 0.125], [1.24, 0.05]] : [[0.82, 0.12], [1.1, 0.135], [1.24, 0.05]], fine ? 8 : 5, 36, 0.74, 1);
  g.turned(-0.052, 0, [[1.22, 0.038], [1.27, 0.054], [1.33, 0.056], [1.38, 0.03]], fine ? 6 : 4, 37);
  g.turned(-0.056, 0, [[1.325, 0.066], [1.37, 0.062], [1.41, 0.036], [1.44, 0.01], [1.5, 0.022], [1.53, 0.003]], fine ? 6 : 4, 38);
  g.tube([[0.16, 0.94, 0.14, 0.012], [0.3, 2.15, 0.14, 0.01]], 4, 65); g.tube([[0.3, 2.15, 0.14, 0.024], [0.325, 2.36, 0.14, 0.002]], 4, 65, 0.4);
});
export const MAN = man(true), MAN_FAR = man(false), HORSE = horse(true), HORSE_FAR = horse(false);
