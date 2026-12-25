// What the "how it works" drawings share: a sheet that takes 3D or flat points, knows which part it is drawing, and has
// a few solid shapes. Things nearer the viewer are drawn first and cover what is behind them, as in pen.js.
import { Pen, arc, hull } from './pen.js';

export const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
export const part01 = (s) => ((s % 1) + 1) % 1;
const within = ([x, y], poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

// A smooth run through 3D points (pen.js curve is flat).
export function sweep(...p) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t;
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  return [...out, p.at(-1)];
}

// A point part of the way along a path, s from 0 to 1.
export function along(path, s) {
  const lens = path.slice(1).map((b, i) => Math.hypot(...b.map((v, k) => v - path[i][k])));
  let d = Math.min(1, Math.max(0, s)) * lens.reduce((a, b) => a + b, 0), i = 0;
  while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
  const k = d / (lens[i] || 1);
  return path[i].map((v, j) => v + (path[i + 1][j] - v) * k);
}

// only: draw one step's part by itself (0 is the first), for the close looks beside the words.
export function sheet({ see, seed, take = 0, only = null, weight = 3, loose = 0.8 }) {
  const pen = new Pen({ seed, take, weight, loose });
  let on = true;
  const flat = (p) => p.map((q) => (q.length === 3 ? see(q) : q));
  const s = {
    pen, see, flat,
    // What follows belongs to these steps; null is the surroundings, which close looks leave out.
    part(...steps) { on = only === null || steps.includes(only); return on; },
    alone: only !== null,
    draw(p, o) { if (on) pen.draw(flat(p), o); },
    // A dot, left out where something covers it or it falls outside the shape given.
    dot(q, r, shape = null) { const [p] = flat([q]); if (on && !pen.hidden(p) && (!shape || within(p, shape))) pen.dot(p, r); },
    cover(p, gap = 2, hole = null) { if (on) pen.cover(flat(p), gap, hole && flat(hole)); },
    // Runs fn with an extra cover that is lifted afterwards.
    behind(p, fn, gap = 2) { const n = pen.covers.length; s.cover(p, gap); fn(); pen.covers.length = n; },

    // A round thing between two centres; u and v span its face, near is the end that shows.
    // even: a small shape that needs its whole outline. small: smaller still, a knob, whose rim is a few strokes long.
    // bore: an open mouth of this radius, inside(mouth) draws what is in it. marks: lines on the wall.
    round({ near, far, r, r2 = r, u = X, v = Y, bore = 0, rim = 0.8, wall = 1.2, inside = null, marks = null, solid = true, from = 0.33, small = false, even = small }) {
      const front = flat(arc(near, u, v, r)), back = flat(arc(far, u, v, r2)), all = hull([...front, ...back]);
      s.draw(arc(near, u, v, r, from, from + 1.02), { w: rim, round: small ? 0.3 : 0.6, open: small ? 0 : 0.04, lift: small ? 3 : 24 });
      let mouth = null;
      if (bore) {
        mouth = flat(arc(near, u, v, bore));
        s.draw(arc(near, u, v, bore, from, from + 1.02), { w: rim * 0.8, round: 0.5, open: 0 });
        if (inside) inside(mouth);
      }
      s.behind(front, () => { if (marks) marks(); s.draw(all, { w: wall, round: even ? 0.3 : 0.8, open: even ? 0 : 0.06, lift: small ? 4 : 12 }); });
      s.cover(all, 2, solid ? null : mouth);
      return { front, all, mouth };
    },
    // A box from low corner a to high corner b: front, top and right-hand faces show.
    box(a, b, { w = 1.1, edge = 0.7, cover = true } = {}) {
      const [x0, y0, z0] = a, [x1, y1, z1] = b;
      const front = [[x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
      const all = hull(flat([...front, ...front.map(([x, y]) => [x, y, z0])]));
      s.draw([[x1, y1, z1], [x0, y1, z1], [x0, y0, z1]], { w: edge });
      s.draw([[x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], { w: edge });
      s.draw(all, { w, round: 0.5, open: 0 });
      if (cover) s.cover(all);
      return all;
    },
    // A hose or pipe: two walls either side of a path, wide sheet units across.
    hose(path, wide = 9, { w = 0.75, cover = true, drops = 0, at = 0, r = 2.6, sway = 0.4 } = {}) {
      const p = flat(path), n = p.length;
      const side = (k) => p.map((q, i) => {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [q[0] - ((b[1] - a[1]) / l) * wide * k, q[1] + ((b[0] - a[0]) / l) * wide * k];
      });
      const one = side(0.5), two = side(-0.5);
      for (let i = 0; i < drops; i++) s.dot(along(p, part01((i + at) / drops)), r);
      s.draw(one, { w, sway, land: 2, lift: 4 });
      s.draw(two, { w: w * 0.85, sway, land: 2, lift: 4 });
      // Covered in short lengths: a long folded pipe as one shape is slow to test against.
      if (cover) for (let i = 0; i < n - 1; i += 8) { const a = one.slice(i, i + 9), b = two.slice(i, i + 9).reverse(); s.cover([...a, ...b, a[0]], 1); }
    },
    // A coil spring between two points.
    spring(a, b, turns = 6, wide = 6, w = 0.8) {
      const [p, q] = flat([a, b]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      s.draw(Array.from({ length: turns * 16 + 1 }, (_, i) => {
        const k = i / (turns * 16), t = k * turns * Math.PI * 2, o = Math.sin(t) * wide, m = Math.cos(t) * wide * 0.35 - wide * 0.35;
        return [p[0] + d[0] * (l * k + m) - d[1] * o, p[1] + d[1] * (l * k + m) + d[0] * o];
      }), { w, sway: 0.2 });
    },
    // The four sides of a sheet of something standing across the z axis.
    pane(x, y, z) { return [[-x, y, z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]; },
    move: add,
  };
  return s;
}
