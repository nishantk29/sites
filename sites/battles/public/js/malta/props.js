// The things of the siege: guns, tents, flags, ladders, the tower, fire hoops and pots, carts and rubble.
import { BRONZE, CREAM, DARK, GOLD, Mesh, RED, STEEL, STONE, STONE_DARK, STONE_LIT, WOOD, hex } from './shapes.js';
import { boat, galley, gull, wake } from './vessels.js';

function gun() { // bronze gun on its carriage, muzzle to -z
  const m = new Mesh();
  m.style(BRONZE).bar([0, 0.4, 0.45], [0, 0.55, -0.75], 0.24, 0.24, 0.72).bar([0, 0.555, -0.75], [0, 0.565, -0.85], 0.21);
  m.style(WOOD).bar([-0.13, 0.35, -0.1], [-0.13, 0.12, 0.95], 0.07, 0.15).bar([0.13, 0.35, -0.1], [0.13, 0.12, 0.95], 0.07, 0.15);
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283, x = s * 0.24, p = (r, t, o) => [x + o, 0.29 + Math.cos(t) * r, -0.05 + Math.sin(t) * r];
    m.style(DARK).quad(p(0.29, a, 0), p(0.29, b, 0), p(0.22, b, 0), p(0.22, a, 0));
    if (i % 2) m.style(WOOD).tri(p(0.22, a, 0), p(0.22, b, 0), p(0, 0, 0));
  }
  return m;
}
function gabion() { // a wicker basket filled with earth
  const m = new Mesh();
  m.style(hex('#a98550')).turned(0, 0, [[0, 0.27], [0.25, 0.3], [0.5, 0.29], [0.72, 0.31]], 7);
  m.style(hex('#8a6b46')).turned(0, 0, [[0.7, 0.26], [0.8, 0.12]], 6);
  return m;
}
function tent() { // round, with a pointed roof and a trimmed edge
  const m = new Mesh();
  m.style(CREAM).turned(0, 0, [[0, 0.5], [0.42, 0.46]], 10);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const p = (k, r, y) => [Math.sin((k / n) * 6.283) * r, y, Math.cos((k / n) * 6.283) * r];
    m.style(i % 2 ? CREAM : RED, i % 2 ? 0 : 1).quad(p(i, 0.53, 0.4), p(i + 1, 0.53, 0.4), p(i + 1, 0.2, 0.74), p(i, 0.2, 0.74)).tri(p(i, 0.2, 0.74), p(i + 1, 0.2, 0.74), [0, 1.08, 0]);
  }
  m.style(GOLD).bar([0, 1.05, 0], [0, 1.24, 0], 0.03);
  m.style(DARK).quad([-0.09, 0, -0.505], [-0.05, 0.36, -0.47], [0.05, 0.36, -0.47], [0.09, 0, -0.505]);
  return m;
}
function tree() { // a carob: a short trunk and a broad crown in clumps
  const m = new Mesh(), LEAF = [hex('#5f6b41'), hex('#727d4b'), hex('#8b935c'), hex('#667345')];
  m.style(DARK).bar([0, 0, 0], [0.05, 0.36, 0.02], 0.1).bar([0.04, 0.3, 0.02], [-0.16, 0.5, 0.05], 0.06).bar([0.04, 0.3, 0.02], [0.2, 0.5, -0.05], 0.06);
  for (const [i, [x, y, z, r]] of [[-0.24, 0.42, 0.06, 0.24], [0.24, 0.4, -0.04, 0.25], [0.02, 0.4, 0.24, 0.22], [0.0, 0.42, -0.24, 0.22], [-0.08, 0.6, 0.02, 0.26], [0.14, 0.62, 0.06, 0.2]].entries()) m.style(LEAF[i % 4]).turned(x, z, [[y - r * 0.5, r * 0.55], [y, r], [y + r * 0.5, r * 0.8], [y + r * 0.8, r * 0.2]], 7);
  return m;
}
function pole(cols, cut) {
  const m = new Mesh();
  m.style(WOOD).bar([0, 0, 0], [0, 1, 0], 0.028);
  m.style(GOLD).bar([0, 1, 0], [0, 1.05, 0], 0.05, 0.05, 0.3);
  if (cols) m.style(RED, 0, 2).flag(0.01, 0.58, 0, 0.72, 0.4, cols, cut);
  return m;
}
function orderFlag() { // white cross on red
  const m = pole(null);
  const f = (x0, x1, y0, y1, c) => { for (let i = 0; i < 3; i++) { const a = x0 + ((x1 - x0) * i) / 3, b = x0 + ((x1 - x0) * (i + 1)) / 3; m.style(c, 0, 2).quad([a * 0.72, y0, 0], [b * 0.72, y0, 0], [b * 0.72, y1, 0], [a * 0.72, y1, 0], [a, b, b, a]); } };
  f(0, 0.4, 0.56, 0.72, RED); f(0, 0.4, 0.8, 0.98, RED); f(0.56, 1, 0.56, 0.72, RED); f(0.56, 1, 0.8, 0.98, RED);
  f(0, 1, 0.72, 0.8, CREAM); f(0.4, 0.56, 0.56, 0.72, CREAM); f(0.4, 0.56, 0.8, 0.98, CREAM);
  return m;
}
const ball = () => new Mesh().style(DARK).turned(0, 0, [[-0.5, 0.05], [-0.3, 0.4], [0.3, 0.4], [0.5, 0.05]], 6);
function ridgeTent() { // a soldier's tent, open in front
  const m = new Mesh(), z = 0.55, w = 0.42, h = 0.62;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -z + (i * z) / 2, b = a + z / 2; m.style(i % 2 ? CREAM : hex('#e0cfa6'), 0).quad([s * w, 0, a], [s * w, 0, b], [0, h, b], [0, h, a]); }
  m.style(DARK).tri([-w * 0.8, 0, -z + 0.03], [w * 0.8, 0, -z + 0.03], [0, h * 0.85, -z + 0.03]); m.style(CREAM).tri([-w, 0, z], [w, 0, z], [0, h, z]).tri([-w, 0, -z], [-w * 0.35, 0, -z], [0, h, -z]);
  m.style(RED, 1).quad([-0.05, h - 0.05, -z], [0.05, h - 0.05, -z], [0.05, h - 0.05, z], [-0.05, h - 0.05, z]);
  return m;
}
function pavilion() { // the pasha's: striped walls, a double roof and an awning on poles
  const m = new Mesh(), n = 14, p = (k, r, y) => [Math.sin((k / n) * 6.283) * r, y, Math.cos((k / n) * 6.283) * r];
  for (let i = 0; i < n; i++) {
    m.style(i % 2 ? CREAM : RED, i % 2 ? 0 : 1).quad(p(i, 0.52, 0), p(i + 1, 0.52, 0), p(i + 1, 0.48, 0.42), p(i, 0.48, 0.42));
    m.style(i % 2 ? GOLD : CREAM).quad(p(i, 0.57, 0.38), p(i + 1, 0.57, 0.38), p(i + 1, 0.27, 0.68), p(i, 0.27, 0.68)); m.style(i % 2 ? RED : CREAM, i % 2 ? 1 : 0).quad(p(i, 0.3, 0.72), p(i + 1, 0.3, 0.72), p(i + 1, 0.05, 1.02), p(i, 0.05, 1.02));
    m.style(RED, 1).tri(p(i, 0.57, 0.38), p(i + 0.5, 0.57, 0.3), p(i + 1, 0.57, 0.38));
  }
  m.style(DARK).quad([-0.12, 0, -0.51], [0.12, 0, -0.51], [0.12, 0.36, -0.49], [-0.12, 0.36, -0.49]);
  for (const s of [-1, 1]) m.style(WOOD).bar([s * 0.3, 0, -0.95], [s * 0.3, 0.42, -0.95], 0.025);
  for (let i = 0; i < 6; i++) { const a = -0.33 + i * 0.11; m.style(i % 2 ? CREAM : RED, i % 2 ? 0 : 1).quad([a, 0.44, -0.98], [a + 0.11, 0.44, -0.98], [a + 0.11, 0.5, -0.5], [a, 0.5, -0.5]); }
  m.style(GOLD).turned(0, 0, [[1.0, 0.05], [1.06, 0.06], [1.12, 0.015], [1.24, 0.01]], 6);
  return m;
}
function tug() { // a pasha's standard: horse tails under a gilt ball
  const m = new Mesh().style(RED).bar([0, 0, 0], [0, 1, 0], 0.024); m.style(GOLD).turned(0, 0, [[0.97, 0.01], [1.0, 0.045], [1.05, 0.01]], 6);
  for (const [x, z] of [[0.05, 0], [-0.03, 0.04], [-0.02, -0.05]]) m.style(hex('#4a3329')).bar([x * 0.4, 0.95, z * 0.4], [x * 1.4, 0.58, z * 1.4], 0.06, 0.06, 0.5);
  return m;
}
function tower() { // the siege tower: four storeys of timber hung with wet hides, ladders behind, a bridge at the top
  const m = new Mesh(), HIDE = [hex('#7d5a40'), hex('#94704f'), hex('#6a4a37')];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.style(WOOD).bar([x * 0.56, 0.1, z * 0.52], [x * 0.44, 2.5, z * 0.42], 0.1);
  for (let k = 0; k < 4; k++) {
    const y = 0.25 + k * 0.56, r = 0.58 - k * 0.03;
    m.style(WOOD).box(0, y, 0, r * 2, 0.06, r * 1.9);
    for (let i = 0; i < 4; i++) { const a = -r + i * r * 0.5, w = r * 0.46, hang = 0.4 + ((i * 7 + k * 3) % 5) * 0.03; m.style(HIDE[(i + k) % 3]).quad([a, y + 0.54, -r * 0.98], [a + w, y + 0.54, -r * 0.98], [a + w, y + 0.54 - hang, -r - 0.03], [a, y + 0.54 - hang, -r - 0.03]); for (const s of [-1, 1]) m.style(HIDE[(i + k + 1) % 3]).quad([s * r, y + 0.54, a], [s * r, y + 0.54, a + w], [s * (r + 0.03), y + 0.54 - hang, a + w], [s * (r + 0.03), y + 0.54 - hang, a]); }
  }
  m.style(WOOD).bar([0, 2.42, -0.5], [0, 2.1, -1.35], 0.62, 0.06); for (const s of [-1, 1]) m.bar([s * 0.2, 0.2, 0.66], [s * 0.2, 2.5, 0.48], 0.045); for (let i = 0; i < 9; i++) m.bar([-0.2, 0.4 + i * 0.24, 0.645 - i * 0.018], [0.2, 0.4 + i * 0.24, 0.645 - i * 0.018], 0.035);
  for (const x of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) m.style(DARK).bar([x - 0.05, 0.18, z], [x + 0.05, 0.18, z], 0.36, 0.36);
  return m;
}
const mound = () => new Mesh().style(hex('#c59f68')).bar([-0.36, 0.02, 0], [0.36, 0.02, 0], 0.55, 0.42).style(hex('#6d4d36')).bar([-0.36, 0.0, 0.42], [0.36, 0.0, 0.42], 0.36, 0.14);
const stake = () => new Mesh().style(WOOD).bar([0, -0.6, 0], [0.07, 0.85, 0.03], 0.13, 0.13, 0.7).style(hex('#c9a06a')).bar([0.07, 0.85, 0.03], [0.08, 1.02, 0.035], 0.09, 0.09, 0.1);
function ladder() { // one unit long, foot at 0, leaning towards -z when it is tilted
  const m = new Mesh().style(hex('#a9814f')); for (const s of [-1, 1]) m.bar([s * 0.07, 0, 0], [s * 0.06, 1, 0], 0.024); for (let i = 1; i < 10; i++) m.bar([-0.07, i / 10, 0], [0.07, i / 10, 0], 0.018, 0.018); return m;
}
function hoop() { // barrel hoops bound with rag and pitch, set alight and rolled at the ladders
  const m = new Mesh(), n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283; m.style(i % 2 ? DARK : hex('#b4572a')).bar([0, Math.cos(a) * 0.5, Math.sin(a) * 0.5], [0, Math.cos(b) * 0.5, Math.sin(b) * 0.5], 0.13); } return m;
}
const pot = () => new Mesh().style(hex('#a8593a')).turned(0, 0, [[-0.4, 0.15], [-0.1, 0.42], [0.25, 0.3], [0.42, 0.12]], 6);
function cauldron() { const m = new Mesh(); m.style(hex('#3b3431')).turned(0, 0, [[0.3, 0.1], [0.42, 0.27], [0.62, 0.3]], 8); m.style(hex('#1f1a18')).turned(0, 0, [[0.6, 0.27], [0.61, 0.01]], 8); for (const a of [0, 2.1, 4.2]) m.style(DARK).bar([Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [Math.sin(a) * 0.2, 0.45, Math.cos(a) * 0.2], 0.04); return m; }
const stone = () => new Mesh().style(STONE).turned(0, 0, [[-0.3, 0.3], [0.05, 0.52], [0.36, 0.28]], 5, 0.8);
const slab = () => new Mesh().style(STONE_LIT, 3).box(0, -0.2, 0, 0.9, 0.42, 0.55, 0.3).style(STONE_DARK).box(0.3, -0.2, 0.4, 0.4, 0.3, 0.4, 1);
function cart() {
  const m = new Mesh().style(WOOD).box(0, 0.34, 0.1, 0.52, 0.07, 0.86); for (const s of [-1, 1]) { m.style(WOOD).box(s * 0.26, 0.4, 0.1, 0.04, 0.17, 0.86).bar([s * 0.16, 0.38, -0.3], [s * 0.13, 0.46, -1.0], 0.04); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, b = ((i + 1) / 9) * 6.283, p = (r, t) => [s * 0.32, 0.27 + Math.cos(t) * r, 0.14 + Math.sin(t) * r]; m.style(DARK).quad(p(0.27, a), p(0.27, b), p(0.2, b), p(0.2, a)); if (i % 2) m.style(WOOD).tri(p(0.21, a), p(0.21, b), p(0, 0)); } }
  m.style(hex('#d8c08c'), 1).bar([0, 0.5, -0.2], [0, 0.55, 0.42], 0.42, 0.24, 0.8).style(hex('#a8593a')).turned(0.05, 0.1, [[0.6, 0.08], [0.72, 0.12], [0.84, 0.06]], 6); return m;
}
const roller = () => new Mesh().style(hex('#9b744a')).bar([-0.62, 0.1, 0], [0.62, 0.1, 0], 0.2, 0.2);
const sacks = () => new Mesh().style(CREAM).turned(-0.2, 0, [[0, 0.2], [0.18, 0.24], [0.34, 0.1]], 6).turned(0.2, 0.05, [[0, 0.2], [0.18, 0.23], [0.36, 0.1]], 6).style(hex('#a07a50')).turned(0.02, -0.34, [[0, 0.17], [0.2, 0.2], [0.42, 0.16]], 8);
function hearth() { const m = new Mesh(); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.style(i % 2 ? STONE_DARK : hex('#7d6148')).box(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3, 0.16, 0.12, 0.14, a); } m.style(DARK).bar([-0.2, 0.08, -0.1], [0.2, 0.1, 0.1], 0.07).bar([-0.15, 0.1, 0.16], [0.16, 0.12, -0.14], 0.07); return m; }
// Scorched and trodden ground: a ragged dark patch laid flat.
function scar() { const m = new Mesh().style(hex('#5a4231')); const r = (i) => 0.5 * (0.62 + 0.38 * Math.sin(i * 2.4 + 1) ** 2); for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, b = ((i + 1) / 11) * 6.283; m.tri([0, 0, 0], [Math.sin(a) * r(i), 0, Math.cos(a) * r(i)], [Math.sin(b) * r((i + 1) % 11), 0, Math.cos(b) * r((i + 1) % 11)]); } return m; }
function rope() { return new Mesh().style(hex('#c9b083')).bar([0, 0, 0], [0, 0, -1], 0.05, 0.05); }
function shrub() { const m = new Mesh(); for (let i = 0; i < 9; i++) { const a = i * 0.7, l = 0.2 + (i % 3) * 0.07, c = [Math.sin(a), Math.cos(a)]; m.style([hex('#7d8450'), hex('#959a62'), hex('#b0a468')][i % 3]).tri([c[0] * 0.04 - c[1] * 0.035, 0, c[1] * 0.04 + c[0] * 0.035], [c[0] * 0.04 + c[1] * 0.035, 0, c[1] * 0.04 - c[0] * 0.035], [c[0] * l * 0.9, l * 1.1, c[1] * l * 0.9]); } return m; }

export const PROPS = {
  galley: galley(true), galleyFar: galley(false), boat: boat(2), skiff: boat(1), hull: boat(0), wake: wake(), gull: gull(),
  gun: gun(), gabion: gabion(), tent: tent(), ridgeTent: ridgeTent(), pavilion: pavilion(), tug: tug(), tree: tree(), shrub: shrub(),
  orderFlag: orderFlag(), sultanFlag: pole([hex('#4f6b4a'), hex('#567351')], 0.35), redFlag: pole([RED, RED, GOLD], 0.6),
  ball: ball(), tower: tower(), stake: stake(), mound: mound(), ladder: ladder(), hoop: hoop(), pot: pot(), cauldron: cauldron(),
  stone: stone(), slab: slab(), cart: cart(), roller: roller(), sacks: sacks(), hearth: hearth(), scar: scar(), rope: rope(),
};
