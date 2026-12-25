// The ships of the night river and the camp's tents, each built once from a few faces: the tower ship, the covered
// assault boat, the small boat and Huang Gai's fire ship. A vertex is place, facing and a material number; shaders.js
// says what each material looks like and how it moves. Ships are one long and head towards +x. (figures.js has the
// people and horses, land.js the cliff and the marsh.)
import { shape } from './build.js';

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
// Cloth on a pole, five pieces long so a wave can run down it, cut to a swallow tail. The facing slot carries what the
// shader needs: where the pole is, how far up the cloth the corner lies, and the cloth's length.
function cloth(g, x, y0, y1, long, m) {
  for (let i = 0; i < 5; i++) for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) {
    // The fly end is notched: the middle of the last piece is cut back.
    const a = i / 5, b = (i + 1) / 5, p = (u, v) => [x + (u === 1 && v === 0.5 ? 0.74 : u) * long, y0 + (y1 - y0) * v, 0];
    for (const [u, v] of [[a, v0], [b, v0], [b, v1], [a, v0], [b, v1], [a, v1]]) g.raw([p(u, v)], m, [x, v, long]);
  }
}
// The mast stands at x 0.2 (the shader lets it fall from there), with a battened sail set across the ship and a long
// pennant at its head.
function rig(g, top, half) {
  g.box(0.2, 0.1, 0, 0.018, top - 0.1, 0.018, 12);
  for (let i = 0; i < 6; i++) {
    const y0 = 0.3 + i * 0.1, y1 = y0 + 0.1, w = (y) => half * (1 - Math.max(0, y - 0.7) * 1.1);
    for (const [z0, z1] of [[-1, 0], [0, 1]]) g.raw([[0.212, y0, z0 * w(y0)], [0.212, y0, z1 * w(y0)], [0.212, y1, z1 * w(y1)], [0.212, y0, z0 * w(y0)], [0.212, y1, z1 * w(y1)], [0.212, y1, z0 * w(y1)]], 1, [1, 0, 0]);
  }
  cloth(g, 0.2, top - 0.06, top, 0.24, 13);
}
const banner = (g, x, y0, y1, z = 0, long = 0.2) => { g.box(x, y0, z, 0.008, y1 - y0, 0.008, 12); cloth(g, x, y1 - 0.085, y1, long, 3); };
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
  banner(g, -0.46, 0.16, 0.56);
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
  banner(g, -0.44, 0.16, 0.5, 0, 0.16);
  lantern(g, 0.46, 0.25, 0);
});

// A round tent: a low wall, a roof that sags between its ropes, a cap at the pole.
export const TENT = shape((g) => {
  g.turned(0, 0, [[0, 0.5], [0.26, 0.5], [0.4, 0.33], [0.6, 0.12], [0.7, 0.03], [0.74, 0.05]], 10, 14);
});

