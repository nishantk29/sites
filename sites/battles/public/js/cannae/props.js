// Things that stand on the floor and are in nobody's count: trees, the tents of the two camps, the little town on its
// hill, loose stones, javelins in the air. Each is one unit tall and is set in stones like everything else.
import { LIMB as L } from './limbs.js';
import { P } from './folk.js';
import { Mesh } from './stones.js';

const ball = (y, r, tall = 1) => [[y - r * tall, 0.02], [y - r * tall * 0.7, r * 0.72], [y, r], [y + r * tall * 0.7, r * 0.72], [y + r * tall, 0.02]];
function olive() {
  const m = new Mesh(0.05); m.style(P.bark).pipe([[0, 0, 0, 0.07], [0.03, 0.25, 0.01, 0.05], [-0.02, 0.5, 0, 0.04]], 6).pipe([[0, 0.3, 0, 0.035], [0.18, 0.55, 0.05, 0.02]], 4);
  m.style(P.leaf).turned(-0.03, 0, ball(0.68, 0.27, 0.8), 8); m.style(P.olive).turned(0.2, 0.06, ball(0.62, 0.17, 0.8), 7).turned(-0.2, -0.1, ball(0.58, 0.15, 0.8), 6);
  return m;
}
function pine() { // the umbrella pine of the south: a bare trunk and a flat crown
  const m = new Mesh(0.045); m.style(P.bark).pipe([[0, 0, 0, 0.045], [0.02, 0.45, 0, 0.035], [0, 0.78, 0, 0.025]], 6);
  m.style(P.pine).turned(0, 0, [[0.7, 0.03], [0.76, 0.3], [0.86, 0.34], [0.95, 0.2], [1.0, 0.03]], 9); m.style(P.leaf).turned(0.2, 0.1, [[0.8, 0.02], [0.86, 0.2], [0.96, 0.1], [0.99, 0.01]], 7);
  return m;
}
function tent(cloth, trim) { // a ridge tent of hides or linen, with a coloured edge
  const m = new Mesh(0.07), put = (a, b, c, d) => { for (const [x, y, z] of [[a, b, c], [a, c, d]]) m.tri(x, y, z, [x[2] / 0.07, x[1] / 0.07], [y[2] / 0.07, y[1] / 0.07], [z[2] / 0.07, z[1] / 0.07]); };
  for (const s of [-1, 1]) { m.style(cloth); put([s * 0.5, 0, -0.75], [s * 0.5, 0, 0.75], [0, 0.9, 0.75], [0, 0.9, -0.75]); m.style(trim, 1); put([s * 0.56, 0, -0.78], [s * 0.56, 0, 0.78], [s * 0.44, 0.14, 0.78], [s * 0.44, 0.14, -0.78]); }
  for (const z of [-0.75, 0.75]) { m.style(cloth); m.tri([-0.5, 0, z], [0.5, 0, z], [0, 0.9, z], [-7, 0], [7, 0], [0, 13]); m.style(P.ink); m.tri([-0.13, 0, z * 1.01], [0.13, 0, z * 1.01], [0, 0.55, z * 1.01], [0, 0], [3, 0], [1, 8]); }
  m.style(P.wood).bar([0, 0.88, -0.8], [0, 0.88, 0.8], 0.04); return m;
}
function town() { // Cannae: a few pale houses with red roofs behind a wall
  const m = new Mesh(0.03);
  m.style(P.cream).turned(0, 0, [[0, 0.5], [0.16, 0.5], [0.16, 0.46]], 10);
  for (const [x, z, w, h, d] of [[-0.18, -0.05, 0.22, 0.3, 0.2], [0.1, 0.12, 0.2, 0.26, 0.24], [0.2, -0.18, 0.2, 0.34, 0.16], [-0.08, -0.26, 0.16, 0.24, 0.14], [-0.2, 0.22, 0.16, 0.22, 0.16]]) { m.style(P.white).box(x, 0.12, z, w, h, d); m.style(P.red).turned(x, z, [[0.12 + h, Math.max(w, d) * 0.72], [0.19 + h, 0.02]], 4); }
  return m;
}
const chip = () => new Mesh(0.5).style([1, 1, 1], 1).box(0, 0, 0, 1, 1, 1);
// Built upright; the drawing program tips it over to its line of flight.
const javelin = () => { const m = new Mesh(); m.style(P.wood).bar([0, 0, 0], [0, 0.8, 0], 0.045); m.style(P.steel, 0, 0, 0, 0.8).bar([0, 0.8, 0], [0, 1.08, 0], 0.035, 0.035, 0.2); return m; };
// A camp standard on its pole: a cloth that waves.
function banner() { const m = new Mesh(); m.style(P.wood).bar([0, 0, 0], [0, 1, 0], 0.03); for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5; m.style(P.red, 1, L.flag); const q = [[a * 0.5, 0.62, 0], [b * 0.5, 0.62, 0], [b * 0.5, 0.97, 0], [a * 0.5, 0.97, 0]], s = [[a * 8, 10], [b * 8, 10], [b * 8, 15.6], [a * 8, 15.6]], aux = [a, b, b, a]; for (const j of [0, 1, 2, 0, 2, 3]) { m.aux = aux[j]; m.put(q[j], [0, 0, -1], s[j]); } } m.style(P.gold, 0, 0, 0, 1).turned(0, 0, [[1, 0.02], [1.04, 0.05], [1.09, 0.005]], 6); return m; }

// Dry grass and a poppy or two, standing a little out of the floor where the scrub is.
function tuft(flower) {
  const m = new Mesh(0.12);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.1 + (i % 3) * 0.12, x = Math.sin(a) * r, z = Math.cos(a) * r, lean = [Math.sin(a * 2.3) * 0.25, Math.cos(a * 1.7) * 0.25]; m.style(i % 2 ? P.olive : [0.79, 0.72, 0.42], 0, L.flag); m.aux = 0; m.put([x - 0.05, 0, z], [0, 0.4, -1], [0, 0]); m.put([x + 0.05, 0, z], [0, 0.4, -1], [1, 0]); m.aux = 0.5; m.put([x + lean[0], 0.6 + (i % 4) * 0.13, z + lean[1]], [0, 0.4, -1], [0.5, 8]); }
  if (flower) m.style(P.red).turned(0.05, 0.02, [[0.62, 0.01], [0.7, 0.1], [0.74, 0.02]], 5).style(P.leaf).bar([0.05, 0, 0.02], [0.05, 0.64, 0.02], 0.025);
  return m;
}
export const PROPS = { tuft: tuft(false), poppy: tuft(true),  olive: olive(), pine: pine(), tent: tent(P.hide, P.red), pavilion: tent(P.linen, P.red), town: town(), chip: chip(), javelin: javelin(), banner: banner() };
