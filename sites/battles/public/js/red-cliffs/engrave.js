// The engraver's lines for "Fire on the water": every ship, wave, hill and flame as thin tapered ribbons, each corner
// carrying the moment the fire cuts it open. Pure geometry in picture units (the picture is 100 tall), so tests can
// read it. The shapes follow the plate on the home page (plates/lacquer-drawing.js) but are cut as lines, not painted.
import { curl, curve, seeded } from '../plates/lacquer-drawing.js';

export const NEVER = 1e6, STRIDE = 10;
// What a ribbon is: a red line of one side or the other, gold that only shows once cut, flame, wind, water and so on.
export const KIND = { CAO: 0, REVEAL: 1, FLAME: 2, WIND: 3, WAVE: 4, FLAKE: 5, ALLY: 6, FILL: 7, GOLD: 8, SPLIT: 9, OAR: 10 };
const every = (pts, n) => pts.filter((_, i) => i % n === 0 || i === pts.length - 1);

/** A sheet of line work. `thin` is the narrowest a line may be, so it never falls between two points of the screen. */
export function sheet(thin) {
  const out = [], pen = { when: () => NEVER, seed: 0, anchor: null, order: () => 0 };
  const put = (x, y, kind, along, across, tc) => { const a = pen.anchor ?? [x, y]; out.push(x, y, a[0], a[1], tc, kind, along, across, pen.seed, pen.order(x)); };

  // One cut: pressed in at `swell`, drawn out to a point at both ends.
  function ribbon(pts, width, kind, { swell = 0.45, tip = 0.12, sharp = 0, tc } = {}) {
    const n = pts.length, wide = Math.max(width, thin); let last = null;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], u = i / (n - 1);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const press = u < swell ? u / swell : (1 - u) / (1 - swell);
      const w = wide * (tip + (1 - tip) * (sharp && u > swell ? press ** sharp : Math.sin(Math.min(1, press) * Math.PI / 2))) / 2;
      const now = { l: [pts[i][0] - (dy / len) * w, pts[i][1] + (dx / len) * w], r: [pts[i][0] + (dy / len) * w, pts[i][1] - (dx / len) * w], u, tc: tc ?? pen.when(pts[i][0], pts[i][1]) };
      if (last) for (const [c, side] of [[last, 'l'], [last, 'r'], [now, 'l'], [last, 'r'], [now, 'r'], [now, 'l']]) put(c[side][0], c[side][1], kind, c.u, side === 'l' ? -1 : 1, c.tc);
      last = now;
    }
  }
  // A filled shape, fanned from its middle.
  function poly(pts, kind, tc) {
    const mid = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length), at = (p) => tc ?? pen.when(p[0], p[1]);
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; put(mid[0], mid[1], kind, 0.5, 0, at(mid)); put(p[0], p[1], kind, 0, 0, at(p)); put(q[0], q[1], kind, 1, 0, at(q)); });
  }
  return { out, pen, ribbon, poly, get count() { return out.length / STRIDE; } };
}

/** One tongue of flame from its root: a full body drawn out to a curling point, split by a dark line. It grows from the root. */
export function tongue(page, x, y, size, lean, hand, tc, seed) {
  const body = every(curl(x, y, lean, size * 0.46, hand, 0.8, 2.1), 2), wide = size * 0.4;
  const spur = (i, n, turn) => { const [bx, by] = body[i]; return curve([bx, by], [bx + turn * n * 0.42, by - n * 0.22], [bx + turn * n * 0.62, by - n * 0.72], [bx + turn * n * 0.2, by - n * 1.25], 8); };
  page.pen.anchor = [x, y]; page.pen.seed = seed;
  page.ribbon(body, wide, KIND.FLAME, { swell: 0.2, tip: 0.03, sharp: 1.25, tc });
  page.ribbon(spur(6, size * 0.42, -hand), wide * 0.4, KIND.FLAME, { swell: 0.25, tip: 0, sharp: 1.3, tc });
  page.ribbon(spur(11, size * 0.3, hand), wide * 0.4, KIND.FLAME, { swell: 0.25, tip: 0, sharp: 1.3, tc });
  page.ribbon(body.slice(1, 20), wide * 0.17, KIND.SPLIT, { swell: 0.3, tip: 0, tc });
  page.pen.anchor = null; page.pen.seed = 0;
}

/**
 * A tower ship of the northern fleet, side on, its waterline at (x, y). The red line is its outline; the planks, the
 * lattices, the mast, sail and stays are cut only by the fire (`when` says when the fire reaches a point).
 */
export function towerShip(page, x, y, s, when, rand) {
  const at = (u, v) => [x + u * s, y + (v - 1.6) * s], { ribbon, poly, pen } = page;
  pen.when = when;
  const hull = [...curve(at(-15.5, -5.2), at(-13.4, -0.6), at(-10, 2.6), at(-5, 2.8), 8), ...curve(at(-5, 2.8), at(0, 3), at(6, 3), at(9, 2.6), 6), ...curve(at(9, 2.6), at(12.6, 1.8), at(14.6, -1.8), at(16, -6.2), 8)];
  const deck = curve(at(16, -6.2), at(10, -2.5), at(-9, -2.2), at(-15.5, -5.2), 14);
  const storeys = [[-9.5, 8.5, -3, 4.4], [-6.6, 5.6, -8.4, 3.9], [-3.4, 2.6, -13.3, 3.3]], lean = 0.5;
  poly(hull.concat(deck), KIND.FILL);
  for (const [u0, u1, base, h] of storeys) poly([at(u0, base), at(u0 + lean, base - h), at(u1 - lean, base - h), at(u1, base)], KIND.FILL);
  ribbon(hull, 0.85 * s, KIND.CAO, { swell: 0.5, tip: 0.35 });
  ribbon(deck, 0.6 * s, KIND.CAO, { swell: 0.5, tip: 0.4 });
  // The bow and stern each roll up into a cloud hook, and reach over the next ship's: that is how close they lie.
  ribbon(every(curl(...at(15.6, -5.4), -1.35, 3.1 * s, -1, 1.1, 0.7), 3), 0.8 * s, KIND.CAO, { swell: 0.3 });
  ribbon(every(curl(...at(-15.2, -4.6), -1.8, 2.6 * s, 1, 1.1, 0.7), 3), 0.75 * s, KIND.CAO, { swell: 0.3 });
  for (let i = -10; i <= 10; i += 2.5) poly([at(i - 0.95, 0.95), at(i, 0.25), at(i + 0.95, 0.95), at(i, 1.65)], KIND.CAO);
  for (let i = -11; i <= 9; i += 2) ribbon([at(i, 2), at(i - 1, 4.3), at(i - 2, 6.6)], 0.36 * s, KIND.CAO, { swell: 0.95, tip: 0.35 });
  for (const [u0, u1, base, h] of storeys) {
    ribbon([at(u0, base), at(u0 + lean / 2, base - h / 2), at(u0 + lean, base - h)], 0.42 * s, KIND.CAO, { tip: 0.8 });
    ribbon([at(u1, base), at(u1 - lean / 2, base - h / 2), at(u1 - lean, base - h)], 0.42 * s, KIND.CAO, { tip: 0.8 });
    ribbon([at(u0 - 0.7, base - h - 0.25), at((u0 + u1) / 2, base - h - 0.25), at(u1 + 0.7, base - h - 0.25)], 0.62 * s, KIND.CAO, { tip: 0.9 });
    for (let u = u0 - 0.5; u < u1 + 0.4; u += 1.5) poly([at(u, base - h - 0.5), at(u, base - h - 1.5), at(u + 0.85, base - h - 1.5), at(u + 0.85, base - h - 0.5)], KIND.CAO);
    // Lattice windows: only the fire shows them.
    for (let u = u0 + 1.4; u < u1 - 1; u += 2.1) { ribbon([at(u, base - h * 0.72), at(u, base - h * 0.22)], 0.3 * s, KIND.REVEAL, { tip: 1 }); ribbon([at(u + 0.8, base - h * 0.72), at(u + 0.8, base - h * 0.22)], 0.3 * s, KIND.REVEAL, { tip: 1 }); ribbon([at(u - 0.2, base - h * 0.47), at(u + 1, base - h * 0.47)], 0.26 * s, KIND.REVEAL, { tip: 1 }); }
  }
  for (const [px, py, h, len] of [[-0.4, -17.6, 8, 7.5], [-6, -13.2, 5.4, 4.6], [5.2, -13.2, 5.4, 4.6]]) {
    const [bx, by] = at(px, py), H = h * s, L = -len * s;
    ribbon([[bx, by], [bx, by - H * 0.5], [bx, by - H]], 0.34 * s, KIND.CAO, { tip: 0.7 });
    ribbon(curve([bx, by - H + 0.3 * s], [bx + L * 0.3, by - H - L * -0.16], [bx + L * 0.6, by - H + L * -0.24], [bx + L, by - H - 0.4 * s], 8), 1.5 * s, KIND.CAO, { swell: 0.12, tip: 0.02 });
  }
  // What the cut opens: the planks of the side, two masts with their battened sails lowered, and the stays.
  for (const drop of [0.9, 1.9]) ribbon(deck.map(([px, py]) => [x + (px - x) * (1 - drop * 0.045), py + drop * 1.55 * s]), 0.3 * s, KIND.REVEAL, { tip: 0.3 });
  for (const [mu, top] of [[-12.2, -19], [11.6, -17]]) {
    ribbon([at(mu, -3), at(mu, (top - 3) / 2), at(mu, top)], 0.5 * s, KIND.REVEAL, { tip: 0.6 });
    for (let i = 0; i < 5; i++) { const v = top + 2.4 + i * 1.9, w = 2.9 - i * 0.12; ribbon(curve(at(mu - w, v + 0.5), at(mu - 1, v - 0.5), at(mu + 1, v - 0.5), at(mu + w, v + 0.3), 6), 0.34 * s, KIND.REVEAL, { tip: 0.5 }); }
    ribbon([at(mu, top), at(mu * 0.62, top * 0.7), at(mu * 0.3, -16.6)], 0.24 * s, KIND.REVEAL, { tip: 0.6 });
    ribbon([at(mu, top), at(mu * 1.12, (top - 5) / 2), at(mu * 1.26, -5)], 0.24 * s, KIND.REVEAL, { tip: 0.6 });
  }
  // The flames: tall off the upper decks, short along the rail, leaning the way the wind goes.
  for (const [count, spread, rise, tall] of [[3, 6.5, 14, 23], [4, 11, 8.5, 16], [4, 14, 3.6, 10]]) for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count) * 2 - 1, mid = 1 - u * u * 0.6, size = tall * (0.6 + mid * 0.45) * (0.8 + rand() * 0.4) * s;
    const root = at(u * spread + (rand() - 0.5) * 1.6, -rise * mid + 1.6);
    tongue(page, root[0], root[1], size, -Math.PI / 2 - 0.34 + u * 0.16 + (rand() - 0.5) * 0.3, rand() < 0.75 ? -1 : 1, when(root[0], root[1]) + 0.5 + rand() * 1.4, rand());
  }
  pen.when = () => NEVER;
}

/** A fire ship, bow to the left, centred on its waterline: matting sail, a load of reeds, the fire streaming ahead. Times are counted from when it is lit. */
export function fireShip(page, s = 1) {
  const at = (u, v) => [-u * s, (v - 1.2) * s], { ribbon, poly, pen } = page, r = seeded(7);
  pen.when = (px, py) => 1.4 + Math.hypot(px / s + 4, py / s + 2) * 0.55;
  const hull = [...curve(at(-9, -3), at(-7.4, 0.6), at(-4, 2.2), at(0, 2.2), 8), ...curve(at(0, 2.2), at(4.5, 2.2), at(7.6, 0), at(9.4, -3.6), 8)];
  const deck = curve(at(9.4, -3.6), at(5, -1), at(-5, -0.8), at(-9, -3), 10);
  const sail = [...curve(at(-6.8, -14.4), at(-4, -15.6), at(0.4, -15.4), at(2.6, -14.2), 6), ...curve(at(2.6, -14.2), at(4.6, -10), at(4.4, -6), at(2.8, -3.2), 6), ...curve(at(2.8, -3.2), at(0, -3.8), at(-4, -3.8), at(-6.2, -3), 6), ...curve(at(-6.2, -3), at(-5, -7), at(-5.2, -11), at(-6.8, -14.4), 6)];
  poly(hull.concat(deck), KIND.FILL); poly(sail, KIND.FILL);
  ribbon(hull, 1 * s, KIND.ALLY, { tip: 0.35 }); ribbon(deck, 0.65 * s, KIND.ALLY, { tip: 0.4 });
  ribbon(every(curl(...at(9.1, -3), Math.PI + 1.3, 2.3 * s, 1, 1.1, 0.6), 3), 0.7 * s, KIND.ALLY, { swell: 0.3 });
  ribbon([at(-2.6, -1), at(-2.4, -8), at(-2.2, -15.5)], 0.5 * s, KIND.ALLY, { tip: 0.7 });
  for (let i = -6.5; i <= 6.5; i += 2.2) poly([at(i - 0.7, 0.7), at(i, 0.1), at(i + 0.7, 0.7), at(i, 1.3)], KIND.ALLY);
  ribbon(sail.concat([sail[0]]), 0.62 * s, KIND.ALLY, { tip: 0.8 });
  for (let i = 1; i < 5; i++) { const v = -14.4 + i * 2.25; ribbon(curve(at(-6.1 + i * 0.12, v), at(-3, v - 0.7), at(1, v - 0.6), at(3.4 + Math.sin(i) * 0.4, v), 6), 0.36 * s, KIND.ALLY, { tip: 0.6 }); }
  // The load: bundles of reed stacked forward of the mast.
  for (let i = 0; i < 6; i++) ribbon(curve(at(0.6 + i * 1.3, -1.2), at(1 + i * 1.3, -3), at(1.8 + i * 1.3, -3.6), at(2.6 + i * 1.3, -1.6 - (i % 2)), 5), 0.4 * s, KIND.ALLY, { tip: 0.3 });
  for (const [count, tall] of [[3, 10.5], [4, 6]]) for (let i = 0; i < count; i++) { const root = at(1.6 + i * (7 / count), -1.6); tongue(page, root[0], root[1], (tall - i * 0.5 + r()) * s, -Math.PI / 2 - 0.42 + (i / count) * 0.3, r() < 0.8 ? -1 : 1, i * 0.25, r()); }
  pen.when = () => NEVER;
}

/** The boat the crew gets away in: two men pulling, backs to the way they go. Centred on its waterline. */
export function skiff(page, s = 1) {
  const at = (u, v) => [u * s, (v - 0.6) * s], { ribbon, poly, pen } = page;
  const hull = curve(at(-5.4, -1.8), at(-3, 1.4), at(3, 1.4), at(5.6, -2.2), 10), deck = curve(at(5.6, -2.2), at(2, -0.6), at(-2, -0.6), at(-5.4, -1.8), 8);
  poly(hull.concat(deck), KIND.FILL);
  ribbon(hull, 0.7 * s, KIND.ALLY, { tip: 0.35 }); ribbon(deck, 0.42 * s, KIND.ALLY, { tip: 0.4 });
  for (const u of [-1.6, 1.8]) {
    // Each man rocks from the hips and his oar swings about its pin, in time.
    pen.anchor = at(u, -0.8); pen.seed = 0.26;
    ribbon([at(u, -0.8), at(u + 0.25, -2.4), at(u + 0.6, -3.9)], 0.95 * s, KIND.OAR, { swell: 0.4, tip: 0.5 });
    poly(Array.from({ length: 7 }, (_, i) => at(u + 0.75 + Math.cos(i * 0.9) * 0.62, -4.75 + Math.sin(i * 0.9) * 0.62)), KIND.OAR);
    pen.anchor = at(u + 1.3, -1.2); pen.seed = -0.5;
    ribbon([at(u + 0.4, -3), at(u + 1.3, -1.2), at(u + 2.5, 1.2), at(u + 3.2, 2.6)], 0.5 * s, KIND.OAR, { swell: 0.9, tip: 0.4 });
  }
  pen.anchor = null; pen.seed = 0;
}

/** The far bank: hills as rolling peaks that overlap like scales, with the camp's tents on their feet. */
export function hills(page, x0, x1, base, tall, rand) {
  const { ribbon, poly } = page;
  for (let layer = 0; layer < 2; layer++) for (let x = x0; x < x1; x += (11 - layer * 2) * tall / 20) {
    const h = tall * (0.3 + rand() * 0.7) * (1 - layer * 0.42), w = (13 - layer * 3) * tall / 20;
    const ridge = [...curve([x - w * 0.5, base], [x - w * 0.34, base - h * 0.4], [x - w * 0.3, base - h], [x + w * 0.02, base - h], 9), ...curve([x + w * 0.02, base - h], [x + w * 0.3, base - h], [x + w * 0.26, base - h * 0.4], [x + w * 0.55, base], 9)];
    poly(ridge, KIND.FILL); page.pen.seed = 0.5;
    ribbon(ridge, 0.5, KIND.CAO, { tip: 0.2 });
    for (let i = 1; i < 3; i++) ribbon(ridge.map(([px, py]) => [x + (px - x) * (1 - i * 0.24), base + (py - base) * (1 - i * 0.26)])
      .slice(3, -3), 0.24, KIND.CAO, { tip: 0 });
    page.pen.seed = 0;
  }
}

/** A tent of the camp with its pennant; `tc` is when the fire reaches it. */
export function tent(page, x, y, s, tc, rand) {
  const { ribbon, poly, pen } = page;
  pen.when = (px, py) => tc + (y - py) * 0.12 / s;
  poly([[x - 2.1 * s, y], [x, y - 2.6 * s], [x + 2.1 * s, y]], KIND.FILL);
  ribbon([[x - 2.3 * s, y], [x - 1, y - 1.3 * s], [x, y - 2.7 * s], [x + 1, y - 1.3 * s], [x + 2.3 * s, y]], 0.42 * s, KIND.CAO, { tip: 0.5 });
  ribbon([[x, y], [x, y - 1.4 * s], [x, y - 4 * s]], 0.26 * s, KIND.CAO, { tip: 0.8 });
  ribbon([[x, y - 3.9 * s], [x - 0.9 * s, y - 4.2 * s], [x - 2 * s, y - 3.7 * s]], 0.7 * s, KIND.CAO, { swell: 0.12, tip: 0.02 });
  pen.when = () => NEVER;
  if (tc < NEVER) for (const dx of [-0.7, 0.8]) tongue(page, x + dx * s, y - 1.2 * s, (7 + rand() * 4) * s, -Math.PI / 2 - 0.3 + dx * 0.2, dx < 0 ? -1 : 1, tc + 0.4 + rand(), rand());
}

/** The river: rows of waves, each rolling over into a hook, wider and bolder towards the viewer. */
export function river(page, W, top, size0, rand) {
  const { ribbon, pen } = page;
  for (let row = 0, y = top + size0 * 0.4; y < 104; row++) {
    const k = (y - top) / (100 - top), size = size0 * (1 + k * 1.5), step = size * 3.3, w = 0.36 + k * 0.5;
    for (let x = -step + (row % 2) * step * 0.5; x < W + step; x += step) {
      const jx = x + (rand() - 0.5) * size * 0.4, jy = y + (rand() - 0.5) * size * 0.12, big = size * (0.85 + rand() * 0.3);
      pen.anchor = [jx, jy];
      ribbon(every(curl(jx - step * 0.42, jy + big * 0.55, -0.42, big, 1, 1.3, 1.7), 2), w * 1.3, KIND.WAVE, { swell: 0.42, tip: 0.06 });
      for (let line = 0; line < 2; line++) { const d = line * size * 0.26; ribbon(curve([jx - step * (0.6 - line * 0.05), jy + size * 0.72 + d], [jx - step * 0.1, jy + size * 0.95 + d], [jx + step * 0.12, jy + size * 0.84 + d], [jx + step * (0.52 - line * 0.09), jy + size * 0.42 + d], 9), w * (0.8 - line * 0.24), KIND.WAVE, { swell: 0.5, tip: 0 }); }
    }
    y += size * 1.5;
  }
  pen.anchor = null;
}

/** The wind, drawn: long strokes that end in a cloud hook, heading north-west (left, as seen from the river). */
export function wind(page, W, y0, y1, count, size, rand, hooked = true) {
  const { ribbon, pen } = page;
  for (let i = 0; i < count; i++) {
    const x = rand() * (W + 60) - 30, y = y0 + (y1 - y0) * ((i + rand() * 0.8) / count), long = size * (3 + rand() * 2.5);
    pen.anchor = [x, y]; pen.seed = rand();
    const stem = curve([x + long, y + size * 0.5], [x + long * 0.6, y + size * 0.1], [x + long * 0.25, y + size * 0.3], [x, y], 8);
    ribbon(hooked ? stem.concat(every(curl(x, y, Math.PI + 0.25, size * 0.8, rand() < 0.5 ? 1 : -1, 1.2, 0.5), 3).slice(1)) : stem, size * 0.17, KIND.WIND, { swell: hooked ? 0.6 : 0.5, tip: 0.02 });
  }
  pen.anchor = null; pen.seed = 0;
}

/** Loose flakes of gold leaf: each is born on a burning thing at (x, y) once `tc` has passed, and blows away. */
export function flake(page, x, y, size, tc, seed) {
  const { out } = page;
  for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) out.push(x, y, x, y, tc, KIND.FLAKE, cx, cy, seed, size);
}
