// The soldier and the horse as they are seen from a few steps away. figures.js has the plainer carvings that fill the field;
// these are drawn only for the few that stand tall in the picture. Same limbs, same pivots, same paints, more care:
// rounded limbs, a coat with a collar and tails, a shako with its cords, a horse with joints, a mane and its tack.
// The faces, belts and buttons are not cut here: the shader in huamanga.js paints them on.
import { carve, shift, lean, roll, LIMB, HIP, KNEE, SHOULDER, GUN_GRIP, CHEST, FACE_AT,
  STONE, COAT, TRIM, BLACK, GOLD, WOOD, FACE, HIDE, MANE, FRONT, STEEL } from './figures.js';

const PI = Math.PI;

// A bicorne worn across: a flat, high fan of felt, pointed at the ears, edged with gold lace.
function bicorne(m, y, z) {
  const rise = (x) => 0.05 + 0.33 * (1 - Math.abs(x / 0.4) ** 2.1);
  for (const side of [-1, 1]) m.sheet(5, 10, (u, v) => {
    const x = (v - 0.5) * 0.8, k = u ** 0.8;
    return [x, y - 0.07 * (x / 0.4) ** 2 + rise(x) * k, z + side * (0.012 + 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.405) ** 2)) * (1 - k ** 1.6))];
  }, (u) => (u > 0.75 ? GOLD : BLACK), [0, y + 0.1, z]);
  m.turn([[0.035, 0, TRIM], [0.035, 0.02, TRIM]], { seg: 8, move: (p, d) => { const q = [p[0], p[2], -p[1]]; return d ? q : [q[0] + 0.12, q[1] + y + 0.2, q[2] + z - 0.13]; } });
  m.tube([[0.12, y + 0.22, z - 0.1, 0.02, 0.02, TRIM], [0.12, y + 0.36, z - 0.09, 0.05, 0.045, TRIM], [0.11, y + 0.5, z - 0.05, 0.045, 0.04, TRIM], [0.1, y + 0.6, z + 0.01, 0.008, 0.008, TRIM]], { seg: 6 });
}

// A shako: felt, a brass band and plate, a leather peak, a cord across the front and a plume.
function shako(m, y, z, k = 1) {
  const at = shift(0, y, z);
  m.turn([[0.176 * k, 0, GOLD], [0.18 * k, 0.045, BLACK], [0.19 * k, 0.2, BLACK], [0.214 * k, 0.37, TRIM], [0.216 * k, 0.4, BLACK], [0.2 * k, 0.415, BLACK]], { seg: 12, move: at });
  m.sheet(2, 8, (u, v) => { const a = PI * (1.12 + 0.76 * v), r = (0.176 + 0.11 * u * Math.sin(PI * v) ** 0.6) * k; return [Math.cos(a) * r, y + 0.012 - 0.05 * u, z + Math.sin(a) * r]; }, BLACK, [0, y - 1, z]);
  m.turn([[0.012, -0.012, GOLD], [0.055 * k, 0, GOLD], [0.012, 0.012, GOLD]], { seg: 8, sz: 1.25, move: (p, d) => { const q = [p[0], p[2], -p[1]]; return d ? q : [q[0], q[1] + y + 0.17, q[2] + z - 0.192 * k]; } });
  m.sheet(1, 8, (u, v) => { const a = PI * (1 + v), r = 0.212 * k; return [Math.cos(a) * r, y + 0.31 - 0.11 * Math.sin(PI * v) + 0.022 * u, z + Math.sin(a) * r * 1.02]; }, STONE, [0, y + 0.3, z]);
  m.tube([[0, y + 0.36, z - 0.215 * k, 0.018, 0.018, TRIM], [0, y + 0.44, z - 0.215 * k, 0.042, 0.042, TRIM], [0, y + 0.56, z - 0.205 * k, 0.044, 0.044, TRIM], [0, y + 0.66, z - 0.18 * k, 0.03, 0.03, TRIM], [0, y + 0.71, z - 0.16 * k, 0.006, 0.006, TRIM]], { seg: 7 });
}

// Head and hat, with the middle of the face at `c`. The head looks a little to one side (LIMB.look).
function head(m, c, hat, k = 1) {
  const at = (p, d) => (d ? p : [p[0] * k + c[0], (p[1] - FACE_AT[1]) * k + c[1], p[2] * k + c[2]]);
  m.rig(LIMB.look, c)
    .turn([[0.078, 1.74, FACE], [0.08, 1.8, FACE], [0.125, 1.835, FACE], [0.158, 1.89, FACE], [0.17, 1.96, FACE], [0.168, 2.03, FACE], [0.15, 2.09, FACE]], { seg: 14, sz: 1.06, move: at })
    .tube([[0, 1.985, -0.168, 0.012, 0.014, FACE], [0, 1.95, -0.19, 0.02, 0.02, FACE], [0, 1.918, -0.198, 0.024, 0.028, FACE], [0, 1.9, -0.18, 0.012, 0.02, FACE]].map(([x, y, z, a, b, q]) => [...at([x, y, z]), a * k, b * k, q]), { seg: 7 });
  for (const s of [-1, 1]) m.tube([[s * 0.168, 1.925, 0.0, 0.016, 0.012, FACE], [s * 0.18, 1.965, 0.005, 0.03, 0.014, FACE], [s * 0.172, 2.0, 0.01, 0.014, 0.01, FACE]].map(([x, y, z, a, b, q]) => [...at([x, y, z]), a * k, b * k, q]), { seg: 5 });
  if (hat === 'bicorne') bicorne(m, c[1] + 0.1 * k, c[2]); else shako(m, c[1] + 0.075 * k, c[2], k);
}

// The coat from the waist to the collar, with the middle of the chest at `c`.
function torso(m, c, k = 1) {
  const at = (p, d) => (d ? p : [p[0] * k + c[0], (p[1] - CHEST[1]) * k + c[1], p[2] * k + c[2]]);
  m.rig(0, c).turn([[0.215, 0.98, FRONT], [0.21, 1.1, FRONT], [0.228, 1.24, FRONT], [0.265, 1.4, FRONT], [0.278, 1.54, FRONT], [0.258, 1.65, FRONT], [0.19, 1.735, FRONT], [0.115, 1.775, FRONT]], { sx: 1.25, sz: 0.82, seg: 16, move: at })
    .turn([[0.118, 1.74, TRIM], [0.122, 1.84, TRIM], [0.112, 1.845, TRIM]], { seg: 10, sz: 1.05, cap: false, move: at });
  for (const s of [-1, 1]) m.turn([[0.1, 0, TRIM], [0.115, 0.012, TRIM], [0.112, 0.045, TRIM], [0.06, 0.075, TRIM]], { seg: 9, sx: 1.05, sz: 1.1, move: (p, d) => { const t = roll(-s * 0.3, s * 0.355, 1.635, 0)(p, d); return at(t, d); } });
}

// One arm in its sleeve: shoulder, elbow, cuff, hand.
const sleeve = (m, s, reach = [0, 0, 0]) => m
  .tube([[s * 0.33, 1.68, 0, 0.05, 0.05, COAT], [s * 0.365, 1.62, 0, 0.092, 0.088, COAT], [s * 0.4, 1.42, 0.01, 0.085, 0.078, COAT], [s * 0.41, 1.26, 0.005, 0.07, 0.068, COAT], [s * 0.4, 1.12, -0.03, 0.068, 0.064, COAT], [s * 0.39, 1.09, -0.035, 0.082, 0.078, TRIM], [s * 0.385, 1.0, -0.05, 0.076, 0.072, TRIM]], { seg: 9 })
  .tube([[s * 0.383, 1.01, -0.05, 0.045, 0.036, FACE], [s * 0.38, 0.95, -0.055, 0.055, 0.04, FACE], [s * 0.375, 0.89, -0.06, 0.03, 0.026, FACE]], { seg: 7 });

/** A man on foot from close by. role: line (musket), officer (sabre, bicorne), drummer or ensign, as in figures.js. */
export function closeSoldier(role = 'line') {
  const m = carve();
  for (const s of [-1, 1]) {
    const x = s * 0.125;
    m.rig(s < 0 ? LIMB.legL : LIMB.legR, [x, HIP, 0])
      .tube([[x, KNEE - 0.03, -0.01, 0.092, 0.09, STONE], [x, KNEE + 0.07, -0.012, 0.1, 0.098, STONE], [x, 0.8, 0, 0.12, 0.116, STONE], [x * 0.96, HIP + 0.02, 0.01, 0.14, 0.13, STONE], [x * 0.9, HIP + 0.1, 0.01, 0.1, 0.1, STONE]], { seg: 9 });
    m.rig(s < 0 ? LIMB.shinL : LIMB.shinR, [x, KNEE, 0])
      .tube([[x, 0.05, 0.02, 0.07, 0.064, BLACK], [x, 0.13, 0.015, 0.062, 0.06, BLACK], [x, 0.26, 0.018, 0.08, 0.074, BLACK], [x, 0.4, 0.022, 0.094, 0.086, BLACK], [x, 0.415, 0.02, 0.09, 0.083, STONE], [x, KNEE + 0.02, 0, 0.09, 0.088, STONE]], { seg: 9 })
      .tube([[x, 0.05, 0.1, 0.045, 0.05, BLACK], [x, 0.055, 0.02, 0.055, 0.066, BLACK], [x, 0.045, -0.1, 0.045, 0.062, BLACK], [x, 0.03, -0.2, 0.024, 0.036, BLACK]], { seg: 7 });
  }
  torso(m, CHEST);
  // Coat tails, turned back at the edges.
  for (const s of [-1, 1]) m.sheet(3, 2, (u, v) => [s * (0.02 + 0.2 * v + 0.02 * u), 1.05 - 0.42 * u, 0.17 - 0.05 * v + 0.07 * u], (u, v) => (v < 0.4 || u > 0.6 ? TRIM : COAT), [0, 1, 0]);
  if (role === 'officer') m.turn([[0.245, 1.0, TRIM], [0.25, 1.05, TRIM], [0.24, 1.12, TRIM]], { sx: 1.22, sz: 0.84, seg: 14, cap: false }).tube([[-0.26, 1.04, -0.1, 0.04, 0.03, TRIM], [-0.29, 0.86, -0.12, 0.05, 0.03, TRIM], [-0.29, 0.74, -0.12, 0.03, 0.02, TRIM]], { seg: 6 });
  else {
    // The pack: hide with a rolled blanket on top, straps, and the cartridge box on the right hip.
    m.rig(0).block(0, 1.2, 0.3, 0.36, 0.33, 0.15, WOOD, { tx: 0.94, tz: 0.9 }).block(0, 1.36, 0.385, 0.34, 0.14, 0.02, WOOD);
    for (const s of [-1, 1]) m.block(s * 0.1, 1.2, 0.388, 0.03, 0.34, 0.025, STONE);
    m.tube([[-0.23, 1.58, 0.3, 0.065, 0.065, STONE], [-0.21, 1.58, 0.3, 0.078, 0.078, STONE], [0.21, 1.58, 0.3, 0.078, 0.078, STONE], [0.23, 1.58, 0.3, 0.065, 0.065, STONE]], { seg: 9 });
    m.block(0.27, 0.98, 0.17, 0.2, 0.16, 0.08, BLACK, { move: lean(0.1, 0, 0, 0) });
  }
  head(m, FACE_AT, role === 'officer' ? 'bicorne' : 'shako');
  sleeve(m.rig(LIMB.armL, [-SHOULDER[0], SHOULDER[1], 0]), -1);
  sleeve(m.rig(LIMB.armR, [SHOULDER[0], SHOULDER[1], 0]), 1);
  m.rig(LIMB.gun, GUN_GRIP);
  const [gx, , gz] = GUN_GRIP;
  if (role === 'line') {
    m.tube([[gx, 0.86, gz + 0.03, 0.075, 0.026, WOOD], [gx, 0.98, gz + 0.02, 0.06, 0.028, WOOD], [gx, 1.14, gz, 0.032, 0.026, WOOD], [gx, 1.3, gz, 0.04, 0.03, WOOD], [gx, 1.8, gz + 0.008, 0.028, 0.025, WOOD], [gx, 2.24, gz + 0.008, 0.022, 0.02, WOOD]], { seg: 6 })
      .tube([[gx, 1.26, gz - 0.022, 0.024, 0.024, STEEL], [gx, 2.42, gz - 0.022, 0.017, 0.017, STEEL]], { seg: 6 })
      .tube([[gx + 0.02, 2.36, gz - 0.02, 0.012, 0.012, STEEL], [gx + 0.028, 2.46, gz - 0.02, 0.02, 0.01, STEEL], [gx + 0.028, 2.86, gz - 0.02, 0.004, 0.003, STEEL]], { seg: 4 });
    for (const y of [1.62, 1.94, 2.2]) m.tube([[gx, y, gz, 0.042, 0.034, GOLD], [gx, y + 0.03, gz, 0.042, 0.034, GOLD]], { seg: 6, ends: false });
    m.tube([[gx + 0.02, 1.62, gz - 0.05, 0.008, 0.014, STONE], [gx + 0.05, 1.4, gz - 0.09, 0.008, 0.014, STONE], [gx + 0.02, 1.08, gz - 0.05, 0.008, 0.014, STONE]], { seg: 4, ends: false });
  } else if (role === 'officer') {
    m.tube([[gx, 0.98, gz, 0.022, 0.02, BLACK], [gx, 1.12, gz, 0.022, 0.02, BLACK]], { seg: 6 })
      .tube([[gx, 0.98, gz - 0.02, 0.012, 0.012, GOLD], [gx, 1.02, gz - 0.09, 0.012, 0.012, GOLD], [gx, 1.1, gz - 0.09, 0.012, 0.012, GOLD], [gx, 1.15, gz - 0.01, 0.014, 0.014, GOLD]], { seg: 5 })
      .tube([[gx, 1.14, gz, 0.026, 0.008, STEEL], [gx, 1.6, gz + 0.035, 0.024, 0.007, STEEL], [gx, 2.0, gz + 0.02, 0.018, 0.005, STEEL], [gx, 2.2, gz - 0.03, 0.003, 0.002, STEEL]], { seg: 5 });
  } else if (role === 'drummer') {
    m.tube([[gx, 0.86, -0.3, 0.011, 0.011, WOOD], [gx, 1.0, -0.06, 0.012, 0.012, WOOD]], { seg: 5 });
    m.rig(0).turn([[0.255, 0, GOLD], [0.262, 0.03, TRIM], [0.262, 0.08, COAT], [0.262, 0.34, TRIM], [0.262, 0.39, GOLD], [0.25, 0.42, STONE]], { seg: 16, move: lean(-0.15, 0.05, 0.62, -0.45) });
  }
  return m.done();
}

/** A horse and rider from close by. hat: shako or bicorne; arm: lance or sabre. */
export function closeMount({ hat = 'shako', arm = 'sabre' } = {}) {
  const m = carve();
  // The barrel, from the tail to the chest.
  m.rig(0).tube([[0, 1.3, 0.97, 0.05, 0.04, HIDE], [0, 1.27, 0.9, 0.24, 0.19, HIDE], [0, 1.22, 0.7, 0.345, 0.28, HIDE], [0, 1.18, 0.42, 0.345, 0.29, HIDE], [0, 1.14, 0.1, 0.35, 0.31, HIDE], [0, 1.15, -0.22, 0.355, 0.3, HIDE], [0, 1.2, -0.52, 0.36, 0.265, HIDE], [0, 1.21, -0.76, 0.29, 0.21, HIDE], [0, 1.2, -0.92, 0.12, 0.1, HIDE]], { seg: 14 });
  m.rig(LIMB.head, [0, 1.3, -0.68])
    .tube([[0, 1.22, -0.5, 0.33, 0.2, HIDE], [0, 1.42, -0.74, 0.27, 0.155, HIDE], [0, 1.66, -0.93, 0.205, 0.12, HIDE], [0, 1.87, -1.04, 0.165, 0.1, HIDE], [0, 2.0, -1.08, 0.12, 0.09, HIDE]], { seg: 11 })
    .tube([[0, 2.06, -1.0, 0.05, 0.05, HIDE], [0, 2.02, -1.07, 0.12, 0.1, HIDE], [0, 1.93, -1.18, 0.142, 0.108, HIDE], [0, 1.81, -1.3, 0.112, 0.088, HIDE], [0, 1.69, -1.41, 0.083, 0.072, HIDE], [0, 1.61, -1.49, 0.08, 0.074, HIDE], [0, 1.57, -1.53, 0.045, 0.045, HIDE]], { seg: 10 });
  for (const s of [-1, 1]) {
    m.tube([[s * 0.06, 2.08, -1.06, 0.03, 0.028, HIDE], [s * 0.068, 2.16, -1.07, 0.026, 0.022, HIDE], [s * 0.062, 2.25, -1.09, 0.004, 0.004, HIDE]], { seg: 5 });
    m.turn([[0.004, -0.024, BLACK], [0.022, -0.01, BLACK], [0.022, 0.01, BLACK], [0.004, 0.024, BLACK]], { seg: 6, sx: 0.6, move: shift(s * 0.099, 1.96, -1.21) });
    m.turn([[0.003, -0.012, BLACK], [0.014, 0, BLACK], [0.003, 0.012, BLACK]], { seg: 5, sx: 0.5, move: shift(s * 0.066, 1.625, -1.5) });
    // Bridle and reins.
    m.tube([[s * 0.108, 2.04, -1.09, 0.012, 0.008, WOOD], [s * 0.1, 1.82, -1.25, 0.012, 0.008, WOOD], [s * 0.084, 1.67, -1.4, 0.012, 0.008, WOOD]], { seg: 4, ends: false });
    m.tube([[s * 0.09, 1.67, -1.39, 0.01, 0.007, WOOD], [s * 0.17, 1.6, -0.95, 0.01, 0.007, WOOD], [s * 0.13, 1.66, -0.45, 0.01, 0.007, WOOD]], { seg: 4, ends: false });
  }
  for (const [a, b] of [[[0, 1.715, -1.385, 0.1, 0.09], [0, 1.69, -1.41, 0.097, 0.087]], [[0, 1.955, -1.155, 0.156, 0.119], [0, 1.935, -1.18, 0.156, 0.12]]]) m.tube([[...a, WOOD], [...b, WOOD]], { seg: 10, ends: false });
  m.tube([[0, 1.62, -0.52, 0.03, 0.02, MANE], [0, 1.72, -0.66, 0.085, 0.03, MANE], [0, 1.9, -0.82, 0.1, 0.034, MANE], [0, 2.06, -0.96, 0.085, 0.032, MANE], [0, 2.14, -1.08, 0.05, 0.03, MANE], [0, 2.04, -1.2, 0.02, 0.03, MANE]], { seg: 7 });
  m.rig(LIMB.tail, [0, 1.42, 0.92]).tube([[0, 1.42, 0.88, 0.05, 0.045, MANE], [0, 1.36, 1.02, 0.07, 0.06, MANE], [0, 1.12, 1.11, 0.1, 0.08, MANE], [0, 0.82, 1.12, 0.105, 0.085, MANE], [0, 0.56, 1.08, 0.05, 0.04, MANE], [0, 0.42, 1.05, 0.006, 0.006, MANE]], { seg: 8 });
  // Legs in two parts: shoulder to knee, knee to hoof; behind, stifle to hock, hock to hoof.
  for (const s of [-1, 1]) {
    const x = s * 0.17;
    m.rig(s < 0 ? LIMB.foreL : LIMB.foreR, [x, 0.92, -0.62])
      .tube([[x, 0.48, -0.62, 0.068, 0.058, HIDE], [x, 0.62, -0.615, 0.07, 0.056, HIDE], [x, 0.82, -0.6, 0.12, 0.08, HIDE], [x * 0.9, 1.05, -0.58, 0.17, 0.09, HIDE], [x * 0.7, 1.2, -0.56, 0.12, 0.06, HIDE]], { seg: 8 });
    m.rig(s < 0 ? LIMB.foreShinL : LIMB.foreShinR, [x, 0.5, -0.62])
      .tube([[x, 0.14, -0.625, 0.05, 0.045, HIDE], [x, 0.2, -0.62, 0.052, 0.046, HIDE], [x, 0.34, -0.62, 0.042, 0.036, HIDE], [x, 0.44, -0.622, 0.055, 0.05, HIDE], [x, 0.52, -0.62, 0.064, 0.055, HIDE]], { seg: 7 })
      .tube([[x, 0, -0.66, 0.082, 0.072, BLACK], [x, 0.05, -0.65, 0.074, 0.066, BLACK], [x, 0.15, -0.63, 0.052, 0.048, BLACK]], { seg: 8 });
    m.rig(s < 0 ? LIMB.hindL : LIMB.hindR, [x, 0.92, 0.6])
      .tube([[x, 0.5, 0.72, 0.066, 0.052, HIDE], [x, 0.62, 0.7, 0.08, 0.058, HIDE], [x, 0.82, 0.62, 0.16, 0.09, HIDE], [x * 0.9, 1.06, 0.6, 0.24, 0.11, HIDE], [x * 0.6, 1.26, 0.62, 0.16, 0.06, HIDE]], { seg: 8 });
    m.rig(s < 0 ? LIMB.hindShinL : LIMB.hindShinR, [x, 0.52, 0.72])
      .tube([[x, 0.14, 0.675, 0.05, 0.045, HIDE], [x, 0.2, 0.685, 0.054, 0.047, HIDE], [x, 0.36, 0.7, 0.046, 0.038, HIDE], [x, 0.48, 0.72, 0.07, 0.05, HIDE], [x, 0.56, 0.725, 0.05, 0.045, HIDE]], { seg: 7 })
      .tube([[x, 0, 0.64, 0.082, 0.072, BLACK], [x, 0.05, 0.65, 0.074, 0.066, BLACK], [x, 0.15, 0.67, 0.052, 0.048, BLACK]], { seg: 8 });
  }
  // The shabraque, a coloured cloth with a laced edge and a point behind; the saddle roll; girth and breast strap.
  m.rig(0).sheet(6, 14, (u, v) => {
    const a = PI * (1.06 - 1.12 * v), z = 0.72 - 1.02 * u, drop = Math.abs(v - 0.5) * 2, low = 1.02 + 0.12 * (1 - u) * drop;
    return [Math.cos(a) * 0.325 * low, 1.17 + Math.sin(a) * 0.375 - 0.16 * drop ** 3 * (1 - u * 0.4), z + 0.14 * drop ** 2 * (1 - u)];
  }, (u, v) => (u < 0.16 || u > 0.8 || v < 0.1 || v >= 0.9 ? TRIM : COAT), [0, 1.1, 0.2]);
  m.tube([[-0.3, 1.63, 0.42, 0.06, 0.06, COAT], [-0.28, 1.63, 0.42, 0.08, 0.08, COAT], [0.28, 1.63, 0.42, 0.08, 0.08, COAT], [0.3, 1.63, 0.42, 0.06, 0.06, COAT]], { seg: 9 });
  m.tube([[0, 1.15, -0.26, 0.366, 0.312, WOOD], [0, 1.15, -0.33, 0.367, 0.31, WOOD]], { seg: 14, ends: false });
  // The rider: his coat sits lower than a standing man's, his knees grip and his boots are in the stirrups.
  const c = [0, 1.8, 0.06], k = 0.86;
  torso(m, c, k);
  for (const s of [-1, 1]) {
    m.rig(0).tube([[s * 0.1, 1.5, 0.12, 0.13, 0.12, STONE], [s * 0.24, 1.46, 0, 0.125, 0.11, STONE], [s * 0.345, 1.3, -0.2, 0.1, 0.09, STONE], [s * 0.365, 1.2, -0.27, 0.085, 0.08, STONE], [s * 0.37, 1.13, -0.25, 0.088, 0.08, BLACK], [s * 0.375, 0.95, -0.15, 0.08, 0.072, BLACK], [s * 0.375, 0.76, -0.08, 0.058, 0.055, BLACK]], { seg: 9 })
      .tube([[s * 0.375, 0.73, -0.02, 0.045, 0.045, BLACK], [s * 0.375, 0.72, -0.12, 0.048, 0.052, BLACK], [s * 0.38, 0.72, -0.26, 0.022, 0.03, BLACK]], { seg: 7 })
      .tube([[s * 0.375, 0.67, -0.13, 0.02, 0.07, STEEL], [s * 0.375, 0.69, -0.13, 0.02, 0.07, STEEL]], { seg: 6 });
  }
  // Left arm to the reins, right arm to the weapon.
  m.tube([[-0.29, 2.05, 0.05, 0.06, 0.06, COAT], [-0.35, 1.93, 0.06, 0.08, 0.075, COAT], [-0.36, 1.76, 0.03, 0.066, 0.064, COAT], [-0.27, 1.68, -0.16, 0.062, 0.06, COAT], [-0.2, 1.67, -0.26, 0.07, 0.066, TRIM], [-0.15, 1.67, -0.33, 0.062, 0.06, TRIM]], { seg: 8 })
    .tube([[-0.15, 1.67, -0.33, 0.036, 0.034, FACE], [-0.1, 1.67, -0.41, 0.045, 0.04, FACE], [-0.07, 1.67, -0.45, 0.02, 0.02, FACE]], { seg: 6 });
  const grip = [0.4, 1.3, -0.1];
  m.tube([[0.29, 2.05, 0.05, 0.06, 0.06, COAT], [0.355, 1.93, 0.06, 0.08, 0.075, COAT], [0.4, 1.75, 0.04, 0.066, 0.064, COAT], [0.41, 1.62, -0.06, 0.062, 0.06, COAT], [0.41, 1.6, -0.09, 0.072, 0.068, TRIM], [0.41, 1.57, -0.17, 0.062, 0.06, TRIM]], { seg: 8 })
    .tube([[0.41, 1.57, -0.16, 0.036, 0.034, FACE], [0.405, 1.54, -0.23, 0.046, 0.042, FACE], [0.4, 1.52, -0.27, 0.02, 0.02, FACE]], { seg: 6 });
  head(m, [0, c[1] + (FACE_AT[1] - CHEST[1]) * k, 0.06], hat, 0.9);
  m.rig(LIMB.sword, grip);
  if (arm === 'lance') m.tube([[0.4, 0.7, -0.1, 0.02, 0.02, WOOD], [0.4, 1.4, -0.1, 0.026, 0.026, WOOD], [0.4, 3.5, -0.1, 0.018, 0.018, WOOD]], { seg: 6 })
    .tube([[0.4, 3.48, -0.1, 0.026, 0.016, STEEL], [0.4, 3.56, -0.1, 0.03, 0.012, STEEL], [0.4, 3.76, -0.1, 0.002, 0.002, STEEL]], { seg: 5 })
    .sheet(4, 6, (u, v) => [0.4 + 0.045 * Math.sin(v * 6 + 0.6) * v, 3.42 - 0.27 * u - 0.05 * v, -0.08 + v * (0.62 - 0.16 * (1 - Math.abs(u * 2 - 1)))], (u) => (u < 0.5 ? TRIM : STONE), [1.4, 3.3, 0.2]);
  else m.tube([[0.4, 1.46, -0.24, 0.02, 0.018, BLACK], [0.4, 1.58, -0.25, 0.02, 0.018, BLACK]], { seg: 6 })
    .tube([[0.4, 1.47, -0.27, 0.012, 0.012, GOLD], [0.4, 1.5, -0.34, 0.012, 0.012, GOLD], [0.4, 1.58, -0.33, 0.012, 0.012, GOLD], [0.4, 1.61, -0.25, 0.014, 0.014, GOLD]], { seg: 5 })
    .tube([[0.4, 1.6, -0.25, 0.028, 0.008, STEEL], [0.4, 2.02, -0.33, 0.026, 0.007, STEEL], [0.4, 2.38, -0.47, 0.02, 0.005, STEEL], [0.4, 2.54, -0.58, 0.003, 0.002, STEEL]], { seg: 5 });
  return m.done();
}
