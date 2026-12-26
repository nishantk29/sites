// Does anybody jump from one pose to another? A still picture never shows it and a film does, so this looks at every man near
// the reader 30 times a second and measures how far his hands and feet go between two frames, and whether his legs, his head or
// the way he faces change at once. Used by the tests of the battles seen from among the men.
import assert from 'node:assert/strict';

const STEP = 1 / 30, mix = (a, b, k) => a + (b - a) * k;
// Where a figure's numbers stand in the list that goes to the graphics card (engine/bones.js).
const [X, Y, Z, YAW, TILT, REAR, A, B, K, REST, W, STRIDE, SEED, LOOK, TURN, NECK] = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 22, 24];

/**
 * `men(t)`: the numbers of everybody near the reader. `cuts(t)`: the picture changes at that second, or the close-up covers it.
 * `man`: metres for each of the hundred parts of a man. A blow is the fastest thing a hand does: about 9 metres a second.
 */
export function nobodySnaps({ men, poses, man, until, cuts, where }) {
  const limb = (d, part) => [0, 1, 2].map((i) => mix(poses[d[REST]][part][i], mix(poses[d[A]][part][i], poses[d[B]][part][i], d[K]), d[W]));
  const seen = (t) => { const all = new Map(); for (const d of men(t)) { const id = `${d[LOOK]} ${d[SEED]}`; all.set(id, all.has(id) ? null : d); } return all; }; // two men with one number cannot be told apart
  let was = null;
  for (let t = 0; t < until; t += STEP) {
    if (cuts(t, t - STEP)) { was = null; continue; } const now = seen(t);
    for (const [id, b] of now) {
      const a = was?.get(id); if (!a || !b) continue; const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), at = `${where(t)} at ${t.toFixed(2)}s: a man`;
      for (const part of ['fL', 'fR', 'hL', 'hR']) { const moved = far(limb(a, part), limb(b, part)); if (moved > 18) assert.fail(`${at} moves a hand or a foot ${(moved * man).toFixed(2)} m at once`); }
      const gone = far([a[X], a[Y], a[Z]], [b[X], b[Y], b[Z]]); if (gone > 0.55) assert.fail(`${at} is suddenly ${gone.toFixed(1)} m away`);
      for (const [what, i, most] of [['starts or stops', STRIDE, 0.45], ['turns his head', TURN, 0.3], ['throws up his horse’s head', NECK, 0.2], ['rears', REAR, 0.2], ['falls', TILT, 0.35]]) if (Math.abs(a[i] - b[i]) > most) assert.fail(`${at} ${what} at once`);
      if (Math.cos(a[YAW] - b[YAW]) < 0.9) assert.fail(`${at} turns round at once`);
    }
    was = now;
  }
}

/** For a battle fought on one field: everybody within `reach` metres of the reader, as the list above. `metres`: how long a unit of the field is. */
export function nearby({ army, eye, move, metres, reach = 25 }) {
  const list = [], put = (id, m) => { const d = (list[id] ??= new Array(28).fill(0)); [d[X], d[Y], d[Z], d[YAW], d[TILT], d[REAR], d[A], d[B], d[K], d[REST], d[W], d[STRIDE], d[SEED], d[LOOK], d[TURN], d[NECK]] = [m.x * metres, 0, m.z * metres, (m.yaw * Math.PI) / 180, m.tilt, m.rear, m.a, m.b, m.k, m.c, m.w, m.stride, id, 0, m.turn, m.neck]; return [...d]; };
  return (t) => { const e = eye(t), out = []; army.forEach((u, ui) => u.figures.forEach((f, i) => { const m = move(ui, i, t, e, reach / metres); if (m && Math.hypot(m.x - e.x, m.z - e.z) * metres < reach) out.push(put(ui * 1000 + i, m)); })); return out; };
}
