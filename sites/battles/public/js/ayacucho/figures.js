// The carved figures of Ayacucho: small meshes built from turned forms (a profile spun round an axis) and cut blocks.
// Each corner is 11 numbers: place (3), the way the surface faces (3), its paint (1), and the limb it belongs to
// (4: the point it swings about, then a limb code). huamanga.js moves the limbs in the vertex shader, so a soldier's
// legs walk, his musket levels and a horse's legs gallop, while a figure is still one mesh drawn many times at once.
// No drawing code and no DOM here, so tests can build every mesh.

// Paint on a figure: 0 bare stone, 1 coat, 2 trim, 3 black, 4 gold leaf, 5 wood, 6 roof tile, 7 leaf green, 8 muzzle flash.
export const STONE = 0, COAT = 1, TRIM = 2, BLACK = 3, GOLD = 4, WOOD = 5, TILE = 6, LEAF = 7, FLASH = 8;

// Limb codes. A thigh swings about the hip, a shin about the knee, an arm about the shoulder.
export const LIMB = {
  none: 0, legL: 1, legR: 2, armL: 3, armR: 4, gun: 5, sword: 6, flash: 9, shinL: 12, shinR: 13,
  foreL: 21, foreR: 22, hindL: 23, hindR: 24, head: 25, tail: 26,
};
// The points the shader swings things about. Kept here so the meshes and the shader agree.
export const HIP = 1.02, KNEE = 0.58, SHOULDER = [0.34, 1.58, 0], GUN_GRIP = [0.36, 1.2, -0.06];

export const FLOATS = 11;

export function carve() {
  const out = [];
  let rig = [0, 0, 0, 0];
  const put = (p, n, paint) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], paint, rig[0], rig[1], rig[2], rig[3]);
  const unit = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  const api = {
    // The limb the next forms belong to, and the point it swings about.
    rig(code = 0, pivot = [0, 0, 0]) { rig = [pivot[0], pivot[1], pivot[2], code]; return api; },
    // rings: [radius, height, paint] from the bottom up. sx and sz stretch the round into an oval.
    // move(point, facing?) leans or lays the form over and sets it in place.
    turn(rings, { seg = 8, sx = 1, sz = 1, move = (p) => p, cap = true } = {}) {
      const at = (i, k) => {
        const a = (k / seg) * Math.PI * 2, [r, y] = rings[i];
        const lo = rings[Math.max(0, i - 1)], hi = rings[Math.min(rings.length - 1, i + 1)];
        const dr = hi[0] - lo[0], dy = hi[1] - lo[1], l = Math.hypot(dr, dy) || 1;
        const n = unit([(Math.cos(a) * dy) / l / sx, -dr / l, (Math.sin(a) * dy) / l / sz]);
        return [move([Math.cos(a) * r * sx, y, Math.sin(a) * r * sz]), unit(move(n, true))];
      };
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
        const paint = rings[i][2] || 0, a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1);
        for (const q of [a, b, c, a, c, d]) put(q[0], q[1], paint);
      }
      if (cap) {
        const top = rings.length - 1, [, y, paint = 0] = rings[top], up = unit(move([0, 1, 0], true)), mid = move([0, y, 0]);
        for (let k = 0; k < seg; k++) { put(mid, up, paint); put(at(top, k)[0], up, paint); put(at(top, k + 1)[0], up, paint); }
      }
      return api;
    },
    // A cut block standing on y0: w wide (x), h high, d deep (z); the top is narrowed by tx and tz.
    block(cx, y0, cz, w, h, d, paint, { tx = 1, tz = 1, move = (p) => p } = {}) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const B = c.map(([i, j]) => move([cx + (i * w) / 2, y0, cz + (j * d) / 2]));
      const T = c.map(([i, j]) => move([cx + (i * w * tx) / 2, y0 + h, cz + (j * d * tz) / 2]));
      const mid = move([cx, y0 + h / 2, cz]);
      const face = (a, b, c2, d2) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
        let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
        if (n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) < 0) n = n.map((x) => -x);
        for (const q of [a, b, c2, a, c2, d2]) put(q, n, paint);
      };
      face(T[0], T[1], T[2], T[3]); face(B[0], B[1], B[2], B[3]);
      for (let i = 0; i < 4; i++) face(B[i], B[(i + 1) % 4], T[(i + 1) % 4], T[i]);
      return api;
    },
    done: () => new Float32Array(out),
  };
  return api;
}

// Moves for turned forms. Figures face -z, as formations do in the timeline.
export const shift = (x, y, z) => (p, dir) => (dir ? p : [p[0] + x, p[1] + y, p[2] + z]);
// Lean a form about the x axis by `a` (negative leans its top forwards), then set it at x, y, z.
export const lean = (a, x, y, z) => (p, dir) => {
  const c = Math.cos(a), s = Math.sin(a), q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  return dir ? q : [q[0] + x, q[1] + y, q[2] + z];
};
// Turn a form in its own upright plane (about z) by `a`, then set it at x, y, z. For cross belts and the like.
export const roll = (a, x, y, z) => (p, dir) => {
  const c = Math.cos(a), s = Math.sin(a), q = [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  return dir ? q : [q[0] + x, q[1] + y, q[2] + z];
};
// Lay a form along the figure's length: its axis runs forwards, at height y.
export const along = (y, z = 0) => (p, dir) => (dir ? [p[0], p[2], -p[1]] : [p[0], p[2] + y, -p[1] + z]);
// Lay a form across the figure (an axle or a wheel), at x and height y.
export const across = (x, y, z = 0) => (p, dir) => (dir ? [p[1], p[0], p[2]] : [p[1] + x, p[0] + y, p[2] + z]);

const bicorne = (m, z = 0) => m
  .turn([[0.15, 2.26, GOLD], [0.33, 2.33, BLACK], [0.06, 2.52, BLACK]], { sx: 0.55, sz: 1.5, seg: 6, move: shift(0, 0, z) })
  .turn([[0.04, 2.5, TRIM], [0.07, 2.62, TRIM], [0.02, 2.76, TRIM]], { seg: 5, move: shift(0, 0, z) });

// A man on foot. role: line (musket), officer (sabre, bicorne), drummer, ensign (no weapon, an arm raised for the pole),
// villager (a poncho and a knitted cap, no weapon). Legs, arms and weapon are separate limbs.
export function footSoldier(role = 'line') {
  const m = carve();
  const poncho = role === 'villager', woman = role === 'woman';
  for (const s of [-1, 1]) {
    const x = s * 0.13;
    m.rig(s < 0 ? LIMB.legL : LIMB.legR, [x, HIP, 0])
      .turn([[0.1, KNEE, STONE], [0.125, 0.82, STONE], [0.12, HIP + 0.03, STONE]], { seg: 5, move: shift(x, 0, 0) });
    m.rig(s < 0 ? LIMB.shinL : LIMB.shinR, [x, KNEE, 0])
      .turn([[0.085, 0, BLACK], [0.1, 0.22, BLACK], [0.09, 0.3, STONE], [0.1, KNEE + 0.02, STONE]], { seg: 5, move: shift(x, 0, 0) });
  }
  m.rig(0);
  if (woman) {
    m.turn([[0.45, 0.06, COAT], [0.32, 0.56, COAT], [0.2, 1.0, COAT]], { seg: 8 }).block(0, 0.4, -0.3, 0.5, 0.08, 0.05, TRIM)
      .turn([[0.2, 1.0, TRIM], [0.27, 1.34, TRIM], [0.14, 1.64, TRIM]], { seg: 7, sx: 1.1, sz: 0.85 })
      .block(0, 1.0, 0.3, 0.46, 0.5, 0.26, WOOD).block(0, 1.42, 0.3, 0.5, 0.1, 0.3, TRIM)
      .block(-0.4, 1.0, 0, 0.12, 0.6, 0.15, TRIM).block(0.4, 1.0, 0, 0.12, 0.6, 0.15, TRIM);
  } else if (poncho) {
    m.turn([[0.2, 0.98, COAT], [0.46, 1.02, COAT], [0.4, 1.4, COAT], [0.3, 1.66, COAT], [0.13, 1.8, COAT]], { seg: 8 })
      .block(0, 1.02, -0.3, 0.3, 0.22, 0.04, TRIM);
  } else {
    m.turn([[0.25, 0.98, STONE], [0.26, 1.06, STONE]], { sx: 1.25, sz: 0.8, seg: 6, cap: false })
      .turn([[0.25, 1.0, COAT], [0.23, 1.2, COAT], [0.31, 1.62, COAT], [0.16, 1.8, COAT]], { sx: 1.25, sz: 0.8, seg: 6 })
      .block(0, -0.36, -0.245, 0.075, 0.72, 0.04, STONE, { move: roll(0.62, 0, 1.36, 0) }) // white belts, crossed on the chest
      .block(0, -0.36, -0.245, 0.075, 0.72, 0.04, STONE, { move: roll(-0.62, 0, 1.36, 0) })
      .block(0, 1.3, -0.25, 0.12, 0.1, 0.04, GOLD)
      .block(-0.34, 1.6, 0, 0.2, 0.05, 0.2, TRIM).block(0.34, 1.6, 0, 0.2, 0.05, 0.2, TRIM)
      .block(0, 1.18, 0.27, 0.36, 0.32, 0.15, WOOD).turn([[0.07, 0.0, STONE], [0.07, 0.4, STONE]], { seg: 5, move: across(-0.2, 1.52, 0.36) });
  }
  // The head: neck, face, hair.
  m.turn([[0.08, 1.79], [0.16, 1.87], [0.17, 1.95], [0.14, 2.04]], { seg: 6, cap: false })
    .block(0, 1.93, -0.17, 0.05, 0.08, 0.06, STONE).block(0, 1.88, -0.16, 0.14, 0.03, 0.04, BLACK);
  if (poncho) {
    m.turn([[0.165, 2.0, COAT], [0.2, 2.2, COAT], [0.16, 2.42, COAT], [0.02, 2.5, TRIM]], { seg: 6 });
  } else if (woman) {
    m.turn([[0.16, 2.0, BLACK], [0.34, 2.06, BLACK], [0.2, 2.2, BLACK], [0.02, 2.3, TRIM]], { seg: 7 }).block(0.13, 1.6, 0.14, 0.06, 0.5, 0.06, BLACK).block(-0.13, 1.6, 0.14, 0.06, 0.5, 0.06, BLACK);
  } else if (role === 'officer') {
    bicorne(m);
  } else {
    m.turn([[0.165, 2.02, GOLD], [0.17, 2.09, BLACK], [0.2, 2.4, BLACK]], { seg: 6 })
      .block(0, 2.07, -0.2, 0.28, 0.03, 0.12, BLACK)
      .turn([[0.05, 2.4, TRIM], [0.075, 2.53, TRIM], [0.03, 2.68, TRIM]], { seg: 5, move: shift(0, 0, -0.12) });
  }
  // Arms. The right arm and the weapon are separate limbs: the arm lifts with the weapon, the weapon swings about the grip.
  if (!poncho && !woman) {
    const arm = (s, code) => m.rig(code, [s * SHOULDER[0], SHOULDER[1], 0])
      .block(s * 0.4, 1.0, 0, 0.14, 0.62, 0.17, COAT, { tx: 0.85 }).block(s * 0.4, 0.98, 0, 0.16, 0.1, 0.19, TRIM);
    arm(-1, LIMB.armL);
    arm(1, LIMB.armR);
  }
  if (role === 'line') {
    m.rig(LIMB.gun, GUN_GRIP)
      .block(0.36, 0.95, -0.06, 0.05, 0.8, 0.06, WOOD).block(0.36, 1.75, -0.06, 0.035, 0.7, 0.035, BLACK)
      .block(0.36, 2.45, -0.06, 0.028, 0.36, 0.028, STONE);
    m.rig(LIMB.flash, [0.36, 2.6, -0.06]).turn([[0.03, 2.45, FLASH], [0.2, 2.62, FLASH], [0.03, 2.95, FLASH]], { seg: 5, move: shift(0.36, 0, -0.06) });
  } else if (role === 'officer') {
    m.rig(LIMB.gun, GUN_GRIP).block(0.36, 1.05, -0.06, 0.03, 1.2, 0.012, STONE).block(0.36, 1.0, -0.06, 0.14, 0.05, 0.05, GOLD);
  } else if (role === 'drummer') {
    m.rig(0).turn([[0.3, 0, STONE], [0.3, 0.1, TRIM], [0.3, 0.38, STONE], [0.3, 0.46, TRIM]], { seg: 8, move: lean(-0.15, 0.05, 0.66, -0.42) });
    m.rig(LIMB.gun, GUN_GRIP).block(0.36, 0.9, -0.18, 0.025, 0.5, 0.025, WOOD);
  } else if (role === 'ensign') {
    m.rig(LIMB.gun, GUN_GRIP);
  }
  return m.done();
}

// The same man for a distance, and for every shadow: a few blocks and short turned forms with the same limbs, so he still
// steps, levels his musket and flashes, at about a quarter of the cost. Drawn instead of footSoldier('line') where the
// figure would be a few pixels high.
export function lowSoldier() {
  const m = carve();
  for (const s of [-1, 1]) {
    m.rig(s < 0 ? LIMB.legL : LIMB.legR, [s * 0.13, HIP, 0]).block(s * 0.13, 0, 0, 0.2, HIP + 0.04, 0.2, STONE, { tx: 0.8, tz: 0.8 });
  }
  m.rig(0).turn([[0.25, 0.98, COAT], [0.31, 1.62, COAT], [0.16, 1.8, COAT]], { sx: 1.25, sz: 0.8, seg: 4 })
    .turn([[0.16, 1.8, STONE], [0.17, 2.02, STONE], [0.2, 2.04, BLACK], [0.2, 2.4, BLACK], [0.05, 2.62, TRIM]], { seg: 4 });
  for (const s of [-1, 1]) m.rig(s < 0 ? LIMB.armL : LIMB.armR, [s * SHOULDER[0], SHOULDER[1], 0]).block(s * 0.4, 1.0, 0, 0.14, 0.62, 0.17, COAT, { tx: 0.85 });
  m.rig(LIMB.gun, GUN_GRIP).block(0.36, 0.95, -0.06, 0.06, 1.55, 0.06, WOOD);
  m.rig(LIMB.flash, [0.36, 2.6, -0.06]).turn([[0.03, 2.45, FLASH], [0.2, 2.62, FLASH], [0.03, 2.95, FLASH]], { seg: 3, move: shift(0.36, 0, -0.06) });
  return m.done();
}

// A horse, a mule or a llama: a body on four legs that swing, a neck, a tail. rider: a man in the saddle (hat: shako or
// bicorne, arm: lance or sabre). pack: a load and a blanket. llama: a longer neck and a smaller head.
export function mount({ rider = true, hat = 'shako', arm = 'sabre', pack = false, llama = false } = {}) {
  const m = carve(), hide = rider ? STONE : COAT;       // horses are bare stone; mules and llamas carry paint
  m.rig(0).turn([[0.02, -0.98], [0.3, -0.86], [0.37, -0.4], [0.33, 0.2], [0.37, 0.56], [0.2, 0.9]].map((r) => [...r, hide]), { sx: 0.85, seg: 8, move: along(1.15) });
  // Neck and head nod together.
  m.rig(LIMB.head, [0, 1.3, -0.68]);
  if (llama) {
    m.turn([[0.14, 0, hide], [0.09, 1.05, hide]], { sx: 0.8, seg: 6, cap: false, move: lean(-0.3, 0, 1.28, -0.72) })
      .turn([[0.1, 0, hide], [0.08, 0.24, hide], [0.03, 0.34, hide]], { seg: 6, move: lean(-1.7, 0, 2.2, -1.05) })
      .block(-0.07, 2.1, -0.95, 0.05, 0.16, 0.04, COAT).block(0.07, 2.1, -0.95, 0.05, 0.16, 0.04, COAT);
  } else {
    m.turn([[0.2, 0, hide], [0.13, 0.78, hide]], { sx: 0.8, seg: 6, cap: false, move: lean(-0.85, 0, 1.3, -0.68) })
      .turn([[0.125, 0, hide], [0.11, 0.2, hide], [0.07, 0.46, hide]], { sx: 0.85, seg: 6, move: lean(-2.0, 0, 1.84, -1.2) });
  }
  m.rig(LIMB.tail, [0, 1.3, 0.92]).turn([[0.06, 0, BLACK], [0.09, 0.3, BLACK], [0.03, 0.72, BLACK]], { seg: 5, move: lean(2.6, 0, 1.3, 0.92) });
  const legs = [[-0.2, -0.62, LIMB.foreL], [0.2, -0.62, LIMB.foreR], [-0.2, 0.6, LIMB.hindL], [0.2, 0.6, LIMB.hindR]];
  for (const [x, z, code] of legs) {
    m.rig(code, [x, 0.88, z]).block(x, 0.26, z, 0.13, 0.62, 0.15, hide, { tx: 1.25, tz: 1.25 }).block(x, 0.0, z, 0.16, 0.26, 0.18, BLACK);
  }
  m.rig(0);
  if (pack) {
    m.block(0, 1.46, 0.1, 0.9, 0.12, 1.1, TRIM).block(-0.34, 1.58, 0.1, 0.4, 0.5, 0.8, WOOD).block(0.34, 1.58, 0.1, 0.4, 0.5, 0.8, WOOD);
  }
  if (!rider) return m.done();
  m.block(0, 0.98, 0.08, 0.68, 0.4, 0.74, TRIM);
  m.turn([[0.2, 1.42, COAT], [0.26, 1.9, COAT], [0.14, 2.06, COAT]], { sx: 1.2, sz: 0.8, seg: 7, move: shift(0, 0, 0.06) })
    .block(-0.33, 1.1, -0.05, 0.14, 0.42, 0.5, STONE).block(0.33, 1.1, -0.05, 0.14, 0.42, 0.5, STONE)
    .block(-0.35, 0.72, -0.2, 0.12, 0.42, 0.16, BLACK).block(0.35, 0.72, -0.2, 0.12, 0.42, 0.16, BLACK)
    .turn([[0.07, 2.05], [0.14, 2.12], [0.15, 2.2], [0.12, 2.28]], { cap: false, seg: 6, move: shift(0, 0, 0.06) })
    .block(0, 2.17, -0.1, 0.05, 0.08, 0.06, STONE);
  if (hat === 'bicorne') {
    bicorne(m, 0.06);
    m.block(-0.32, 1.9, 0.06, 0.16, 0.07, 0.2, GOLD).block(0.32, 1.9, 0.06, 0.16, 0.07, 0.2, GOLD);
  } else {
    m.turn([[0.145, 2.26, GOLD], [0.15, 2.32, BLACK], [0.18, 2.58, BLACK]], { seg: 7, move: shift(0, 0, 0.06) })
      .turn([[0.045, 2.58, TRIM], [0.065, 2.7, TRIM], [0.025, 2.84, TRIM]], { seg: 5, move: shift(0, 0, -0.05) });
  }
  const grip = [0.4, 1.3, -0.1];
  m.rig(LIMB.sword, grip);
  if (arm === 'lance') m.block(0.4, 1.25, -0.1, 0.045, 2.4, 0.045, WOOD).block(0.4, 3.28, 0.14, 0.025, 0.3, 0.46, TRIM, { tz: 0.3 });
  else m.block(0.42, 1.7, -0.3, 0.03, 0.85, 0.06, STONE, { move: lean(-0.45, 0, 0, 0.5) });
  return m.done();
}

// The distant rider and horse, and the horse and rider seen from the sun: the same legs, head and weapon at about two
// fifths of the cost.
export function lowMount({ rider = true, arm = 'sabre' } = {}) {
  const m = carve(), hide = rider ? STONE : COAT;
  m.rig(0).turn([[0.02, -0.98], [0.3, -0.86], [0.37, -0.4], [0.33, 0.2], [0.37, 0.56], [0.2, 0.9]].map((r) => [...r, hide]), { sx: 0.85, seg: 5, move: along(1.15) });
  m.rig(LIMB.head, [0, 1.3, -0.68])
    .turn([[0.2, 0, hide], [0.13, 0.78, hide]], { sx: 0.8, seg: 4, cap: false, move: lean(-0.85, 0, 1.3, -0.68) })
    .turn([[0.125, 0, hide], [0.07, 0.46, hide]], { sx: 0.85, seg: 4, move: lean(-2.0, 0, 1.84, -1.2) });
  for (const [x, z, code] of [[-0.2, -0.62, LIMB.foreL], [0.2, -0.62, LIMB.foreR], [-0.2, 0.6, LIMB.hindL], [0.2, 0.6, LIMB.hindR]]) {
    m.rig(code, [x, 0.88, z]).block(x, 0, z, 0.14, 0.9, 0.16, hide, { tx: 1.2, tz: 1.2 });
  }
  m.rig(0);
  if (!rider) return m.done();
  m.turn([[0.2, 1.42, COAT], [0.26, 1.9, COAT], [0.14, 2.06, COAT]], { sx: 1.2, sz: 0.8, seg: 4, move: shift(0, 0, 0.06) })
    .turn([[0.15, 2.06, STONE], [0.17, 2.26, STONE], [0.18, 2.3, BLACK], [0.18, 2.58, BLACK], [0.05, 2.84, TRIM]], { seg: 4, move: shift(0, 0, 0.06) });
  m.rig(LIMB.sword, [0.4, 1.3, -0.1]);
  if (arm === 'lance') m.block(0.4, 1.25, -0.1, 0.045, 2.4, 0.045, WOOD);
  else m.block(0.42, 1.7, -0.3, 0.03, 0.85, 0.06, STONE, { move: lean(-0.45, 0, 0, 0.5) });
  return m.done();
}

export function fieldGun() {
  const wheel = [[0.02, -0.05, WOOD], [0.44, -0.05, WOOD], [0.44, 0.05, WOOD], [0.02, 0.05, WOOD]];
  return carve()
    .turn(wheel, { seg: 12, move: across(-0.44, 0.44), cap: false }).turn(wheel, { seg: 12, move: across(0.44, 0.44), cap: false })
    .block(0, 0.3, 0.02, 0.9, 0.1, 0.12, WOOD)
    .block(0, 0.12, 0.72, 0.2, 0.16, 1.5, WOOD, { move: lean(0.2, 0, 0.1, 0) })
    .turn([[0.1, -0.5, GOLD], [0.135, -0.42, GOLD], [0.1, 0.6, GOLD], [0.125, 0.7, GOLD]], { move: along(0.62, -0.1) })
    .rig(LIMB.flash, [0, 0.62, -0.8]).turn([[0.04, 0.72, FLASH], [0.34, 0.95, FLASH], [0.04, 1.6, FLASH]], { seg: 5, move: along(0.62, -0.1) })
    .done();
}

export const house = (tower) => {
  const m = carve().block(0, 0, 0, 1.7, 0.95, 1.25, STONE).block(0, 0.95, 0, 1.9, 0.6, 1.45, TILE, { tz: 0.06 });
  // A plank door and small shuttered windows, front and back, and beam ends under the eaves, as the adobe houses of the valley have.
  for (const z of [-0.63, 0.63]) {
    m.block(0.12, 0, z, 0.3, 0.62, 0.03, WOOD); m.block(0.12, 0.62, z, 0.4, 0.05, 0.05, WOOD);
    for (const x of [-0.48, 0.58]) { m.block(x, 0.38, z, 0.2, 0.22, 0.03, BLACK); m.block(x - 0.13, 0.36, z, 0.07, 0.26, 0.05, WOOD); m.block(x + 0.13, 0.36, z, 0.07, 0.26, 0.05, WOOD); }
    for (let i = 0; i < 6; i++) m.block(-0.7 + i * 0.28, 0.85, z * 1.06, 0.06, 0.06, 0.12, WOOD);
  }
  for (const x of [-0.86, 0.86]) m.block(x, 0.42, -0.1, 0.03, 0.2, 0.2, BLACK);
  if (tower) m.block(-1.1, 0, 0.1, 0.75, 1.9, 0.75, STONE).block(-1.1, 1.9, 0.1, 0.9, 0.55, 0.9, TILE, { tx: 0.08, tz: 0.08 });
  return m.done();
};
export const tree = () => carve().block(0, 0, 0, 0.16, 0.9, 0.16, WOOD)
  .turn([[0.3, 0.7, LEAF], [0.62, 1.1, LEAF], [0.55, 1.6, LEAF], [0.2, 1.95, LEAF]], { seg: 7 }).done();

// A tent of the camp: a ridge of cloth over two poles.
export const tent = () => carve().block(0, 0, 0, 1.5, 0.9, 1.9, TRIM, { tx: 0.04 }).block(0, 0, 0.96, 0.5, 0.7, 0.04, BLACK).done();

// Things that grow on the pampa. A clump of grass is a few blades; a maguey is a rosette of thick leaves;
// a stone is a rounded lump left bare. All take their colour from the instance's coat.
export function tuft() {
  const m = carve();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4, lean_ = 0.2 + (i % 2) * 0.12;
    const tilt = (p, dir) => {
      const c = Math.cos(lean_), s = Math.sin(lean_), q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
      const ca = Math.cos(a), sa = Math.sin(a), r = [q[0] * ca + q[2] * sa, q[1], -q[0] * sa + q[2] * ca];
      return dir ? r : [r[0], r[1], r[2]];
    };
    m.turn([[0.05, 0, COAT], [0.04, 0.22 + 0.06 * (i % 3), COAT], [0.005, 0.5 + 0.1 * (i % 2), COAT]], { seg: 3, cap: false, move: tilt });
  }
  return m.done();
}
export function maguey() {
  const m = carve();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, up = 0.35 + 0.5 * ((i * 5) % 3) / 2;
    const blade = (p, dir) => {
      const c = Math.cos(up), s = Math.sin(up), q = [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
      const ca = Math.cos(a), sa = Math.sin(a), r = [q[0] * ca + q[2] * sa, q[1], -q[0] * sa + q[2] * ca];
      return dir ? r : [r[0], r[1] + 0.05, r[2]];
    };
    m.turn([[0.13, 0, COAT], [0.11, 0.5, COAT], [0.008, 1.1, COAT]], { seg: 4, cap: false, move: blade });
  }
  return m.block(0, 0.05, 0, 0.08, 0.9, 0.08, COAT).done();
}
export const rock = () => carve().turn([[0.4, 0, STONE], [0.55, 0.2, STONE], [0.38, 0.5, STONE], [0.1, 0.62, STONE]], { seg: 6 }).done();

export function flagCloth() {
  // A pole and a cloth of small squares, so the cloth can ripple. The cloth's corners carry (along, down) in place
  // of a facing, and paint 9 marks them as cloth.
  const m = carve().block(0, 0, 0, 0.07, 3.5, 0.07, WOOD);
  const out = [...m.done()], N = 8, M = 4;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
    for (const [a, b] of c) out.push(0, 3.45 - (b / M) * 1.15, 0.04 + (a / N) * 1.7, a / N, b / M, 0, 9, 0, 0, 0, 0);
  }
  return new Float32Array(out);
}
