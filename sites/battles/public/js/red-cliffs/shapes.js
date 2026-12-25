// The shapes of the night river, each built once from a few faces: three kinds of ship, Huang Gai's fire ship, a man,
// a horse, a tent, and the south bank's cliff with the reeds along both shores. A vertex is place, facing and a material
// number; shaders.js says what each material looks like and how it moves. Ships are one long and head towards +x.
import { rng } from '../engine/timeline.js';
import { RIVER } from './battle.js';

function shape(build) {
  const out = [];
  const raw = (pts, m, n) => { for (const p of pts) out.push(...p, ...n, m); };
  const tri = (a, b, c, m) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    raw([a, b, c], m, [n[0] / l, n[1] / l, n[2] / l]);
  };
  const quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
  const box = (x, y, z, w, h, d, m, top = m) => {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], m); quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], m);
    quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], m); quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], m);
    quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], top);
  };
  build({ raw, tri, quad, box });
  return new Float32Array(out);
}

// A river hull: flat bottomed, square at both ends, the bow and stern swept up.
function hull(g, beam, free, sheer, n = 8) {
  const st = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * 2 - 1, e = Math.abs(s) ** 2.4;
    st.push([s * 0.5, beam * (1 - (s > 0 ? 0.6 : 0.4) * e), free * (1 + sheer * e * (s > 0 ? 1.3 : 1))]);
  }
  for (let i = 0; i < n; i++) {
    const [x0, b0, y0] = st[i], [x1, b1, y1] = st[i + 1];
    for (const sd of [1, -1]) g.quad([x0, -0.03, sd * b0 * 0.72], [x1, -0.03, sd * b1 * 0.72], [x1, y1, sd * b1], [x0, y0, sd * b0], 0);
    g.quad([x0, y0 - 0.012, -b0], [x0, y0 - 0.012, b0], [x1, y1 - 0.012, b1], [x1, y1 - 0.012, -b1], 2);
  }
  for (const [x, b, y] of [st[0], st[n]]) g.quad([x, -0.03, -b * 0.72], [x, -0.03, b * 0.72], [x, y, b], [x, y, -b], 0);
}
// The mast stands at x 0.2 (the shader lets it fall from there), with a battened sail set across the ship and a banner at its head.
function rig(g, top, half) {
  g.box(0.2, 0.1, 0, 0.018, top - 0.1, 0.018, 12);
  for (let i = 0; i < 6; i++) {
    const y0 = 0.3 + i * 0.1, y1 = y0 + 0.1, w = (y) => half * (1 - Math.max(0, y - 0.7) * 1.1);
    g.raw([[0.212, y0, -w(y0)], [0.212, y0, w(y0)], [0.212, y1, w(y1)], [0.212, y0, -w(y0)], [0.212, y1, w(y1)], [0.212, y1, -w(y1)]], 1, [1, 0, 0]);
  }
  g.raw([[0.2, top - 0.09, 0], [0.42, top - 0.07, 0], [0.42, top, 0], [0.2, top - 0.09, 0], [0.42, top, 0], [0.2, top, 0]], 13, [0, 0, 1]);
}
const banner = (g, x, y0, y1, z = 0, long = 0.14) => {
  g.box(x, y0, z, 0.008, y1 - y0, 0.008, 12);
  const h = 0.075;
  g.raw([[x, y1 - h, z], [x + long, y1 - h, z], [x + long, y1, z], [x, y1 - h, z], [x + long, y1, z], [x, y1, z]], 3, [x, 0, 1]);
};
// A paper lantern: two crossed leaves, so it shows from every side.
const lantern = (g, x, y, z, r = 0.012) => {
  g.quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], 6);
  g.quad([x, y - r, z - r], [x, y - r, z + r], [x, y + r, z + r], [x, y + r, z - r], 6);
};
// A bank of oars a side. Each carries the pin it turns on where its facing would be, so the shader can pull them together.
function oars(g, n, from, to, y, beam, reach) {
  for (let i = 0; i < n; i++) for (const sd of [1, -1]) {
    const x = from + ((to - from) * i) / (n - 1), pin = [x, y, sd * beam], tip = [x - 0.02, y - 0.1, sd * (beam + reach)], w = 0.008;
    g.raw([[pin[0] - w, pin[1], pin[2]], [pin[0] + w, pin[1], pin[2]], [tip[0] + w * 2.5, tip[1], tip[2]], [pin[0] - w, pin[1], pin[2]], [tip[0] + w * 2.5, tip[1], tip[2]], [tip[0] - w * 2.5, tip[1], tip[2]]], 5, pin);
  }
}
// One fighting deck: a walled box with a plank floor, and merlons cut along the top of the wall.
function deck(g, x, y, w, h, d) {
  g.box(x, y, 0, w, h, d, 4, 2);
  const [a, b, f, k, t0, t1] = [x - w / 2, x + w / 2, -d / 2, d / 2, y + h, y + h + 0.028];
  g.quad([a, t0, k], [b, t0, k], [b, t1, k], [a, t1, k], 15); g.quad([b, t0, f], [a, t0, f], [a, t1, f], [b, t1, f], 15);
  g.quad([b, t0, k], [b, t0, f], [b, t1, f], [b, t1, k], 15); g.quad([a, t0, f], [a, t0, k], [a, t1, k], [a, t1, f], 15);
}

// The tower ship: three fighting decks one on another, a roofed top, a war drum, banners, lanterns under every corner.
export const TOWER = shape((g) => {
  hull(g, 0.17, 0.1, 0.75);
  deck(g, -0.03, 0.09, 0.62, 0.11, 0.3); deck(g, -0.1, 0.2, 0.4, 0.1, 0.24); deck(g, -0.14, 0.3, 0.25, 0.09, 0.17);
  const e = [[-0.3, 0.42, 0.115], [0.02, 0.42, 0.115], [0.02, 0.42, -0.115], [-0.3, 0.42, -0.115]], r = [[-0.2, 0.49, 0], [-0.08, 0.49, 0]];
  g.quad(e[0], e[1], r[1], r[0], 10); g.quad(e[2], e[3], r[0], r[1], 10); g.tri(e[1], e[2], r[1], 10); g.tri(e[3], e[0], r[0], 10);
  g.box(0.13, 0.2, 0, 0.055, 0.06, 0.055, 9);
  rig(g, 1.02, 0.2);
  banner(g, -0.14, 0.49, 0.7); banner(g, -0.46, 0.16, 0.5, 0, 0.11); banner(g, 0.44, 0.17, 0.4, 0, 0.09);
  for (const [x, y, z] of [[0.28, 0.2, 0.15], [-0.34, 0.2, 0.15], [0.1, 0.3, 0.12], [-0.3, 0.3, 0.12], [-0.02, 0.39, 0.085], [-0.26, 0.39, 0.085]]) { lantern(g, x, y, z); lantern(g, x, y, -z); }
  lantern(g, 0.47, 0.25, 0); lantern(g, -0.48, 0.24, 0);
  oars(g, 7, -0.3, 0.3, 0.07, 0.165, 0.17);
});
// The covered assault boat: long and low under a hide roof, a row of oars a side, one sail.
export const COVERED = shape((g) => {
  hull(g, 0.12, 0.09, 0.95);
  const sec = [[0.118, 0.08], [0.1, 0.165], [0, 0.2], [-0.1, 0.165], [-0.118, 0.08]];
  for (let i = 0; i < 4; i++) g.quad([-0.32, sec[i][1], sec[i][0]], [0.16, sec[i][1], sec[i][0]], [0.16, sec[i + 1][1], sec[i + 1][0]], [-0.32, sec[i + 1][1], sec[i + 1][0]], i === 0 || i === 3 ? 4 : 10);
  for (const x of [-0.32, 0.16]) { g.tri([x, 0.08, 0.118], [x, 0.165, 0.1], [x, 0.08, -0.118], 4); g.quad([x, 0.165, 0.1], [x, 0.2, 0], [x, 0.165, -0.1], [x, 0.08, -0.118], 4); }
  rig(g, 0.86, 0.16);
  banner(g, -0.45, 0.16, 0.46, 0, 0.11);
  lantern(g, 0.46, 0.25, 0); lantern(g, -0.47, 0.22, 0.05); lantern(g, 0.16, 0.2, 0.11); lantern(g, 0.16, 0.2, -0.11); lantern(g, -0.32, 0.2, 0.11); lantern(g, -0.32, 0.2, -0.11);
  oars(g, 8, -0.3, 0.14, 0.075, 0.118, 0.16);
});
// The small fast boat: open, three oars a side, a lantern on a pole at the stern.
export const SKIFF = shape((g) => {
  hull(g, 0.15, 0.09, 0.7, 6);
  for (const x of [-0.2, 0, 0.2]) g.box(x, 0.06, 0, 0.04, 0.012, 0.26, 2);
  g.box(-0.42, 0.1, 0, 0.012, 0.3, 0.012, 12); lantern(g, -0.42, 0.42, 0, 0.03);
  oars(g, 3, -0.2, 0.2, 0.09, 0.14, 0.24);
});
// Huang Gai's ship: reeds and firewood heaped along the deck, a cloth over the heap, banners stuck in it.
export const FIRESHIP = shape((g) => {
  hull(g, 0.13, 0.09, 0.95);
  const heap = (hw, top, m) => { const a = -0.34, b = 0.14;
    for (const sd of [1, -1]) g.quad([a, 0.08, sd * hw], [b, 0.08, sd * hw], [b - 0.04, top, 0], [a + 0.04, top, 0], m);
    g.tri([a, 0.08, hw], [a + 0.04, top, 0], [a, 0.08, -hw], m); g.tri([b, 0.08, -hw], [b - 0.04, top, 0], [b, 0.08, hw], m); };
  heap(0.105, 0.25, 7); heap(0.122, 0.275, 8);
  rig(g, 0.9, 0.17);
  banner(g, -0.26, 0.24, 0.5, 0, 0.1); banner(g, -0.08, 0.24, 0.54, 0, 0.1); banner(g, -0.44, 0.16, 0.42, 0, 0.09);
  lantern(g, 0.46, 0.25, 0);
});

// A man one tall, facing +x: two legs, a coat, a head and cap, two arms, a spear, and a bundle of grass he may carry.
export const MAN = shape((g) => {
  g.box(0, 0, -0.06, 0.09, 0.44, 0.09, 20); g.box(0, 0, 0.06, 0.09, 0.44, 0.09, 21);
  g.box(0, 0.36, 0, 0.15, 0.38, 0.25, 22); g.box(0, 0.76, 0, 0.12, 0.13, 0.12, 23);
  g.box(0, 0.88, 0, 0.16, 0.035, 0.16, 24); g.tri([-0.07, 0.91, 0], [0.07, 0.91, 0], [0, 1.0, 0], 24); g.tri([0, 0.91, -0.07], [0, 0.91, 0.07], [0, 1.0, 0], 24);
  g.box(0, 0.42, -0.16, 0.07, 0.3, 0.07, 25); g.box(0, 0.42, 0.16, 0.07, 0.3, 0.07, 26);
  g.box(0.08, 0.05, 0.21, 0.025, 1.32, 0.025, 27); g.tri([0.08, 1.37, 0.17], [0.08, 1.37, 0.25], [0.08, 1.58, 0.21], 27);
  g.box(0, 0.96, 0, 0.26, 0.2, 0.62, 28);
});
export const HORSE = shape((g) => {
  [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]].forEach(([x, z], i) => g.box(x, 0, z, 0.08, 0.44, 0.07, 30 + i));
  g.box(0, 0.4, 0, 0.82, 0.28, 0.26, 34); g.box(0.44, 0.58, 0, 0.14, 0.36, 0.13, 34); g.box(0.57, 0.86, 0, 0.3, 0.14, 0.11, 34);
  g.tri([-0.4, 0.66, 0], [-0.64, 0.3, 0], [-0.42, 0.5, 0], 34);
  g.box(-0.04, 0.66, 0, 0.2, 0.42, 0.28, 22); g.box(-0.04, 1.1, 0, 0.17, 0.17, 0.17, 23); g.box(-0.04, 1.26, 0, 0.2, 0.05, 0.2, 24);
});
export const TENT = shape(({ tri }) => {
  const r = [[0.5, 0, 0], [0.25, 0, 0.45], [-0.25, 0, 0.45], [-0.5, 0, 0], [-0.25, 0, -0.45], [0.25, 0, -0.45]];
  r.forEach((p, i) => tri(p, r[(i + 1) % r.length], [0, 0.72, 0], 14));
});

// The south bank: the cliff the battle is named for, in two steps so the moon and the fire find edges on it, tallest
// opposite the moored fleet; and reeds standing in the shallows of both banks.
export const LAND = shape((g) => {
  const rand = rng(1208), top = [];
  for (let x = -96; x <= 96; x += 4) {
    const tall = 6 + 9 * Math.exp(-(((x + 4) / 34) ** 2)) + rand() * 3.5, back = x > 34 ? Math.min(7, (x - 34) * 0.7) : 0, z = RIVER.mid(x) + RIVER.half + 3.2 + rand() * 2.2 + back;
    top.push([x, tall, z]);
  }
  for (let i = 0; i + 1 < top.length; i++) {
    const [x0, h0, z0] = top[i], [x1, h1, z1] = top[i + 1];
    g.quad([x0, 0, z0], [x1, 0, z1], [x1, h1 * 0.55, z1 + 1.2], [x0, h0 * 0.55, z0 + 1.2], 40);
    g.quad([x0, h0 * 0.55, z0 + 1.2], [x1, h1 * 0.55, z1 + 1.2], [x1, h1 * 0.6, z1 + 3.4], [x0, h0 * 0.6, z0 + 3.4], 40);
    g.quad([x0, h0 * 0.6, z0 + 3.4], [x1, h1 * 0.6, z1 + 3.4], [x1, h1, z1 + 4.8], [x0, h0, z0 + 4.8], 40);
    g.quad([x0, h0, z0 + 4.8], [x1, h1, z1 + 4.8], [x1, h1 * 0.5, z1 + 60], [x0, h0 * 0.5, z0 + 60], 42);
  }
  for (let i = 0; i < 420; i++) {
    const x = -90 + rand() * 180, south = i % 3 === 0, z = RIVER.mid(x) + (south ? 1 : -1) * (RIVER.half - 0.4 + rand() * 2.6), h = 0.3 + rand() * 0.5;
    for (let k = 0; k < 3; k++) { const dx = (rand() - 0.5) * 0.7, lean = (rand() - 0.5) * 0.5; g.tri([x + dx - 0.05, 0, z], [x + dx + 0.05, 0, z + 0.03], [x + dx + lean, h, z + lean * 0.4 - 0.2], 41); }
  }
});
