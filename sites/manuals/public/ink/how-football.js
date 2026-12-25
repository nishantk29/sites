// A football taken apart: twelve pentagons and twenty hexagons, laid out in the air and put together again.
import { Pen, eye, span } from './pen.js';

const G = (1 + Math.sqrt(5)) / 2;
const unit = (v) => { const l = Math.hypot(...v); return v.map((k) => k / l); };
const add = (...vs) => vs[0].map((_, i) => vs.reduce((s, v) => s + v[i], 0));
const times = (v, k) => v.map((x) => x * k);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];

// The twelve corners of an icosahedron. Cut each one off and the cuts are the pentagons; what is left of a side is a hexagon.
const CORNERS = [[0, 1, G], [0, -1, G], [0, 1, -G], [0, -1, -G]].flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]);
const near = (a, b) => a !== b && Math.hypot(...a.map((v, i) => v - b[i])) < 2.1;
const cut = (a, b) => times(add(times(a, 2), b), 1 / 3); // a third of the way from a to b
const around = (middle, points) => {
  const n = unit(middle), u = unit(add(points[0], times(n, -dot(points[0], n)))), v = cross(n, u);
  return { n, u, v, rim: [...points].sort((p, q) => Math.atan2(dot(p, v), dot(p, u)) - Math.atan2(dot(q, v), dot(q, u))).map(unit) };
};
export const PANELS = [
  ...CORNERS.map((c) => ({ dark: true, ...around(c, CORNERS.filter((o) => near(c, o)).map((o) => cut(c, o))) })),
  ...CORNERS.flatMap((a, i) => CORNERS.flatMap((b, j) => CORNERS.filter((c, k) => i < j && j < k && near(a, b) && near(b, c) && near(a, c)).map((c) => {
    return { dark: false, ...around(add(a, b, c), [cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)]) };
  }))),
];

// An edge follows the ball, and each panel stops short of its neighbour, where the stitching goes.
const EDGE = 6;
const rim = ({ n, rim: corners }, r, shrink) => {
  const out = corners.flatMap((a, i) => { const b = corners[(i + 1) % corners.length]; return Array.from({ length: EDGE }, (_, k) => times(unit(add(times(a, 1 - k / EDGE), times(b, k / EDGE))), r)); });
  const c = times(n, r * 0.97), ring = out.map((p) => add(c, times(add(p, times(c, -1)), shrink)));
  return [...ring, ring[0]];
};
// Pen lines across a panel, for the dark ones.
const LINES = 11;
const hatch = ({ n, u, v }, r) => Array.from({ length: LINES }, (_, i) => {
  const across = ((i + 0.5) / LINES - 0.5) * 0.74;
  return Array.from({ length: 7 }, (__, k) => times(unit(add(n, times(u, across), times(v, (k / 6 - 0.5) * 0.8))), r));
});

const R = 1, THICK = 0.1;

/** apart: 0 is a ball, 1 is every panel in the air. spin: turns about its own axis. */
export function ball({ apart, spin }, take) {
  const pen = new Pen({ seed: 49, take, weight: 2.7 });
  const see = eye({ yaw: 0.35 + spin * Math.PI * 2, pitch: 0.42, far: 8, scale: 118 - 34 * apart, at: [320, 200] });
  const yaw = 0.35 + spin * Math.PI * 2, toward = [-Math.sin(yaw) * Math.cos(0.42), Math.sin(0.42), Math.cos(yaw) * Math.cos(0.42)];
  // Nearest first: a panel in front covers what is behind it.
  const order = PANELS.map((panel) => ({ panel, near: dot(panel.n, toward) })).sort((a, b) => b.near - a.near);
  for (const { panel, near: facing } of order) {
    if (apart < 0.02 && facing < -0.25) continue; // inside a whole ball
    const away = times(panel.n, apart * 1.02), at = (points) => points.map((p) => see(add(p, away)));
    const face = at(rim(panel, R, 0.965)), back = at(rim(panel, R - THICK, 0.94));
    if (facing > 0.1) {
      if (panel.dark) for (const l of hatch(panel, R)) pen.draw(at(l), { w: 1.5, within: face, sway: 0.5, lift: 6 });
      pen.draw(face, { round: 0.5, w: 1.05, open: 0, sway: 0.7 });
      pen.cover(face, 1.6);
      if (apart > 0.05) { pen.draw(back, { w: 0.6, sway: 0.7 }); pen.cover(back, 1.2); }
    } else {
      // seen from inside, or edge on: the lining, in a lighter line
      pen.draw(back, { w: 0.7, round: 0.3, open: 0, sway: 0.7 });
      pen.cover(back, 1.4);
      pen.draw(face, { w: 0.55, sway: 0.7 });
      pen.cover(face, 1.4);
    }
  }
  return pen;
}

export const SECONDS = 5.8;
/** Laid out, put together with a turn, one spin, and laid out again. */
export function draw(t, take) {
  return ball({ apart: 1 - span(t, 0.05, 0.38) + span(t, 0.7, 0.97), spin: span(t, 0.08, 0.95) }, take);
}
