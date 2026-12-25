// Red Cliffs, drawn the way Han workshops painted lacquer: thin red line on black, clouds and water that curl into
// hooks, and gold foil kept for the few things that matter. Everything is drawn in units of a hundredth of the
// picture's height, so one drawing serves a phone and a laptop.
export const HEIGHT = 100;
const TAU = Math.PI * 2;

/** A small steady random source, so the same picture is painted every time. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A brush stroke along points, thin where it starts and ends; swell says where along it the brush presses. */
export function stroke(ctx, pts, width, { swell = 0.45, tip = 0.12, bulb = 0, sharp = 0 } = {}) {
  const n = pts.length, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], u = i / (n - 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const press = u < swell ? u / swell : (1 - u) / (1 - swell);
    const w = width * (tip + (1 - tip) * (sharp && u > swell ? press ** sharp : Math.sin(Math.min(1, press) * Math.PI / 2))) / 2;
    left.push([pts[i][0] - (dy / len) * w, pts[i][1] + (dx / len) * w]);
    right.push([pts[i][0] + (dy / len) * w, pts[i][1] - (dx / len) * w]);
  }
  ctx.beginPath();
  left.concat(right.reverse()).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.closePath(); ctx.fill();
  if (bulb) { ctx.beginPath(); ctx.arc(...pts[n - 1], bulb, 0, TAU); ctx.fill(); }
}

/** Points along a cubic curve. */
export const curve = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, s = 1 - t;
  return [0, 1].map((k) => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]);
});

/**
 * Points along a line that rolls up into a curl: from (x, y), heading at angle, turning by hand (1 or -1). The bend
 * tightens evenly to the middle, as a wrist does; run is how much stem comes before the roll.
 */
export function curl(x, y, angle, size, hand = 1, turns = 1.3, run = 1.1) {
  const wide = size * 0.52, tight = size * 0.09, roll = (turns * TAU * (wide - tight)) / Math.log(wide / tight), stem = size * run;
  const total = stem + roll, steps = 64, ds = total / steps, pts = [];
  for (let i = 0, a = angle; i <= steps; i++) {
    pts.push([x, y]);
    const at = i * ds, bend = at < stem ? -0.55 / (size * 1.3) * Math.cos((at / stem) * Math.PI / 2) : 1 / (wide + (tight - wide) * ((at - stem) / roll));
    a += hand * bend * ds;
    x += Math.cos(a) * ds; y += Math.sin(a) * ds;
  }
  return pts;
}

/** One cloud hook: a curl with a second smaller one splitting off, and a thorn on its back. */
export function hook(ctx, x, y, angle, size, hand, width, run = 1.1) {
  const main = curl(x, y, angle, size, hand, 1.3, run);
  stroke(ctx, main, width, { swell: 0.42, tip: 0.06, bulb: width * 0.62 });
  const [bx, by] = main[13], next = main[15], dir = Math.atan2(next[1] - by, next[0] - bx);
  stroke(ctx, curl(bx, by, dir - 0.35 * hand, size * 0.42, -hand, 1.15, 1.5), width * 0.74, { swell: 0.4, tip: 0, bulb: width * 0.44 });
  for (const [i, long] of [[30, 0.42], [36, 0.3]]) {
    const [tx, ty] = main[i], after = main[i + 1], out = Math.atan2(after[1] - ty, after[0] - tx) - 0.55 * hand, bend = out + 0.7 * hand, n = size * long;
    stroke(ctx, curve([tx, ty], [tx + Math.cos(out) * n * 0.4, ty + Math.sin(out) * n * 0.4], [tx + Math.cos(out) * n * 0.7, ty + Math.sin(out) * n * 0.7], [tx + Math.cos(bend) * n, ty + Math.sin(bend) * n], 10), width * 0.7, { swell: 0.15, tip: 0 });
  }
}

/** The river: rows of waves, each rolling over into a hook, wider and bolder towards the viewer. */
export function river(ctx, W, top, rand) {
  for (let row = 0, y = top + 2.5; y < HEIGHT - 4; row++) {
    const k = (y - top) / (HEIGHT - top), size = 4.4 + k * 6.4, step = size * 3.3, w = 0.42 + k * 0.5;
    for (let x = -step + (row % 2) * step * 0.5; x < W + step; x += step) {
      const jx = x + (rand() - 0.5) * size * 0.4, jy = y + (rand() - 0.5) * size * 0.12, big = size * (0.85 + rand() * 0.3);
      hook(ctx, jx - step * 0.42, jy + big * 0.55, -0.42, big, 1, w * 1.35, 1.7);
      for (let line = 0; line < 3; line++) {
        const d = line * size * 0.2;
        stroke(ctx, curve([jx - step * (0.6 - line * 0.05), jy + size * 0.72 + d], [jx - step * 0.1, jy + size * 0.95 + d], [jx + step * 0.12, jy + size * 0.84 + d], [jx + step * (0.52 - line * 0.09), jy + size * 0.42 + d], 18), w * (0.8 - line * 0.18), { swell: 0.5, tip: 0 });
      }
    }
    y += size * 1.5;
  }
}

function polygon(ctx, pts, fill = true) {
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath();
  if (fill) ctx.fill(); else ctx.stroke();
}

/** A pennant streaming with the wind. */
function pennant(ctx, x, y, h, len) {
  stroke(ctx, [[x, y], [x, y - h * 0.5], [x, y - h]], 0.34, { tip: 0.7 });
  stroke(ctx, curve([x, y - h + 0.3], [x + len * 0.3, y - h - len * 0.16], [x + len * 0.6, y - h + len * 0.24], [x + len, y - h - len * 0.05]), 1.5, { swell: 0.12, tip: 0.02 });
  stroke(ctx, curve([x, y - h + 1.5], [x + len * 0.25, y - h + 1.1], [x + len * 0.5, y - h + 2.1], [x + len * 0.72, y - h + 1.5]), 0.7, { swell: 0.15, tip: 0.02 });
}

/** A tower ship of the northern fleet: a long hull, two storeys with battlements, oars and a line of shields. */
export function towerShip(paint, x, y, s) {
  const { ink, wash } = paint, at = (u, v) => [x + u * s, y + v * s];
  const hull = [...curve(at(-15.5, -5.2), at(-13.4, -0.6), at(-10, 2.6), at(-5, 2.8)), ...curve(at(-5, 2.8), at(0, 3), at(6, 3), at(9, 2.6)), ...curve(at(9, 2.6), at(12.6, 1.8), at(14.6, -1.8), at(16, -6.2))];
  const deck = curve(at(16, -6.2), at(10, -2.5), at(-9, -2.2), at(-15.5, -5.2), 30);
  wash((ctx) => polygon(ctx, hull.concat(deck)));
  ink((ctx) => {
    stroke(ctx, hull, 0.85 * s, { swell: 0.5, tip: 0.35 });
    stroke(ctx, deck, 0.6 * s, { swell: 0.5, tip: 0.4 });
    stroke(ctx, curve(at(-13.6, -2.7), at(-8, 0.1), at(8, 0.1), at(14.2, -3.3)), 0.34 * s, { tip: 0.4 });
    // The bow and stern each roll up into a cloud hook.
    stroke(ctx, curl(...at(15.6, -5.4), -1.35, 3.1 * s, -1, 1.1, 0.7), 0.8 * s, { swell: 0.3, bulb: 0.5 * s });
    stroke(ctx, curl(...at(-15.2, -4.6), -1.8, 2.6 * s, 1, 1.1, 0.7), 0.75 * s, { swell: 0.3, bulb: 0.45 * s });
    // Lozenges along the side, as on a painted box.
    for (let i = -10; i <= 10; i += 2.5) polygon(ctx, [at(i - 0.95, 0.95), at(i, 0.25), at(i + 0.95, 0.95), at(i, 1.65)]);
    // Oars.
    for (let i = -11; i <= 9; i += 2) stroke(ctx, [at(i, 2), at(i - 1, 4.3), at(i - 2, 6.6)], 0.36 * s, { swell: 0.95, tip: 0.35 });
  });
  const storey = (u0, u1, base, h) => {
    const lean = 0.5;
    wash((ctx) => polygon(ctx, [at(u0, base), at(u0 + lean, base - h), at(u1 - lean, base - h), at(u1, base)]));
    ink((ctx) => {
      stroke(ctx, [at(u0, base), at(u0 + lean / 2, base - h / 2), at(u0 + lean, base - h)], 0.42 * s, { tip: 0.8 });
      stroke(ctx, [at(u1, base), at(u1 - lean / 2, base - h / 2), at(u1 - lean, base - h)], 0.42 * s, { tip: 0.8 });
      ctx.fillRect(...at(u0 - 0.7, base - h - 0.55), (u1 - u0 + 1.4) * s, 0.62 * s);
      for (let u = u0 - 0.5; u < u1 + 0.4; u += 1.5) ctx.fillRect(...at(u, base - h - 1.5), 0.85 * s, 1 * s);
      for (let u = u0 + 1.4; u < u1 - 1; u += 2.1) { ctx.fillRect(...at(u, base - h * 0.72), 0.26 * s, h * 0.5 * s); ctx.fillRect(...at(u + 0.8, base - h * 0.72), 0.26 * s, h * 0.5 * s); ctx.fillRect(...at(u, base - h * 0.74), 1.06 * s, 0.24 * s); }
    });
  };
  storey(-9.5, 8.5, -3, 4.4); storey(-6.6, 5.6, -8.4, 3.9); storey(-3.4, 2.6, -13.3, 3.3);
  ink((ctx) => { pennant(ctx, x - 0.4 * s, y - 17.6 * s, 8 * s, 7.5 * s); pennant(ctx, x - 6 * s, y - 13.2 * s, 5.4 * s, 4.6 * s); pennant(ctx, x + 5.2 * s, y - 13.2 * s, 5.4 * s, 4.6 * s); });
}

/** One tongue of flame, from its root at (x, y): a full body drawn out to a fine curling point, split by a dark line. */
export function tongue(paint, x, y, size, lean, hand) {
  const body = curl(x, y, lean, size * 0.46, hand, 0.8, 2.1), wide = size * 0.4, side = (i, off) => { const [px, py] = body[i], q = body[i + 1], d = Math.hypot(q[0] - px, q[1] - py) || 1; return [px - ((q[1] - py) / d) * off, py + ((q[0] - px) / d) * off]; };
  const spur = (i, off, n, turn) => { const [bx, by] = side(i, off); return curve([bx, by], [bx + turn * n * 0.42, by - n * 0.22], [bx + turn * n * 0.62, by - n * 0.72], [bx + turn * n * 0.2, by - n * 1.25], 18); };
  const spurs = [spur(12, hand * wide * -0.12, size * 0.42, -hand), spur(22, hand * wide * 0.1, size * 0.3, hand)];
  paint.douse((ctx) => { stroke(ctx, body, wide * 1.35 + 0.5, { swell: 0.2, tip: 0.08, sharp: 1 }); for (const p of spurs) stroke(ctx, p, wide * 0.62, { swell: 0.25, tip: 0.05 }); });
  paint.gold((ctx) => { stroke(ctx, body, wide, { swell: 0.2, tip: 0.03, sharp: 1.25 }); for (const p of spurs) stroke(ctx, p, wide * 0.4, { swell: 0.25, tip: 0, sharp: 1.3 }); });
  paint.douse((ctx) => stroke(ctx, body.slice(2, 40), wide * 0.17, { swell: 0.3, tip: 0 }));
}

/** Flames for one ship: a few tall tongues off the upper decks and short ones along the rail, leaning with the wind. */
export function blaze(paint, x, y, s, rand) {
  for (const [count, spread, rise, tall] of [[4, 7, 13, 17], [5, 11, 8, 12], [6, 14.5, 3.4, 7.5]]) for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count) * 2 - 1, mid = 1 - u * u * 0.6, size = tall * (0.6 + mid * 0.45) * (0.8 + rand() * 0.4) * s;
    tongue(paint, x + (u * spread + (rand() - 0.5) * 1.6) * s, y - rise * mid * s, size, -Math.PI / 2 + 0.3 + u * 0.2 + (rand() - 0.5) * 0.3, rand() < 0.72 ? 1 : -1);
  }
}

/** A fire boat: one matting sail, a pile of reeds, and its flames streaming ahead of it. Centred on (0, 0). */
export function fireBoat(paint, x, y, s) {
  const { ink, wash } = paint, at = (u, v) => [x + u * s, y + v * s];
  const hull = [...curve(at(-9, -3), at(-7.4, 0.6), at(-4, 2.2), at(0, 2.2)), ...curve(at(0, 2.2), at(4.5, 2.2), at(7.6, 0), at(9.4, -3.6))];
  const deck = curve(at(9.4, -3.6), at(5, -1), at(-5, -0.8), at(-9, -3), 20);
  wash((ctx) => polygon(ctx, hull.concat(deck)));
  ink((ctx) => {
    stroke(ctx, hull, 0.8 * s, { tip: 0.35 }); stroke(ctx, deck, 0.55 * s, { tip: 0.4 });
    stroke(ctx, curl(...at(9.1, -3), -1.3, 2.3 * s, -1, 1.1, 0.6), 0.7 * s, { swell: 0.3, bulb: 0.4 * s });
    stroke(ctx, [at(-2.6, -1), at(-2.4, -8), at(-2.2, -15.5)], 0.5 * s, { tip: 0.7 });
    for (let i = -6.5; i <= 6.5; i += 2.2) polygon(ctx, [at(i - 0.7, 0.7), at(i, 0.1), at(i + 0.7, 0.7), at(i, 1.3)]);
  });
  const sail = [...curve(at(-6.8, -14.4), at(-4, -15.6), at(0.4, -15.4), at(2.6, -14.2)), ...curve(at(2.6, -14.2), at(4.6, -10), at(4.4, -6), at(2.8, -3.2)), ...curve(at(2.8, -3.2), at(0, -3.8), at(-4, -3.8), at(-6.2, -3)), ...curve(at(-6.2, -3), at(-5, -7), at(-5.2, -11), at(-6.8, -14.4))];
  wash((ctx) => polygon(ctx, sail));
  ink((ctx) => {
    stroke(ctx, sail, 0.5 * s, { tip: 0.8 });
    for (let i = 1; i < 5; i++) { const v = -14.4 + i * 2.25; stroke(ctx, curve(at(-6.1 + i * 0.12, v), at(-3, v - 0.7), at(1, v - 0.6), at(3.4 + Math.sin(i) * 0.4, v)), 0.36 * s, { tip: 0.6 }); }
  });
  const r = seeded(7);
  for (const [count, tall] of [[3, 9.5], [4, 5.5]]) for (let i = 0; i < count; i++) tongue(paint, ...at(1.6 + i * (7 / count), -1), (tall - i * 0.5 + r()) * s, -1.32 + (i / count) * 0.4, r() < 0.8 ? 1 : -1);
}

/** The far bank: Han painters drew hills as rolling peaks that overlap like scales. */
export function bank(paint, x0, x1, base, tall, rand) {
  for (let layer = 0; layer < 2; layer++) for (let x = x0; x < x1; x += 11 - layer * 2) {
    const edge = Math.min(1, (x - x0 + 6) / 22, (x1 - x + 6) / 22), h = tall * (0.45 + rand() * 0.55) * (1 - layer * 0.42) * Math.max(0.15, edge), w = 13 - layer * 3;
    const ridge = [...curve([x - w * 0.5, base], [x - w * 0.34, base - h * 0.4], [x - w * 0.3, base - h], [x + w * 0.02, base - h]), ...curve([x + w * 0.02, base - h], [x + w * 0.3, base - h], [x + w * 0.26, base - h * 0.4], [x + w * 0.55, base])];
    paint.clear((ctx) => polygon(ctx, ridge));
    paint.wash((ctx) => polygon(ctx, ridge));
    paint.ink((ctx) => {
      stroke(ctx, ridge, 0.55, { tip: 0.2 });
      for (let i = 1; i < 4; i++) stroke(ctx, ridge.map(([px, py]) => [x + (px - x) * (1 - i * 0.2), base + (py - base) * (1 - i * 0.22)]).slice(6, -6), 0.26, { tip: 0 });
      if (h > tall * 0.5) hook(ctx, x + w * 0.02, base - h, -0.5, 2.6, rand() < 0.5 ? 1 : -1, 0.4);
    });
  }
}

/** Where everything stands for a picture this wide. */
export function layoutFor(W) {
  const s = W > 200 ? 1.02 : 0.92, gap = 35 * s, fleet = Math.max(2, Math.min(5, Math.floor((W * 0.62) / gap)));
  const ships = Array.from({ length: fleet }, (_, i) => ({ x: W - 14 * s - (fleet - 1 - i) * gap + -4, y: 57 + (i % 2) * 3.4, s }));
  return { ships, water: 61, moon: { x: W * (W > 200 ? 0.2 : 0.24), y: 20, r: 8.5 }, boats: W > 200 ? 3 : 1 };
}
