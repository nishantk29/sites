// A slice of a mechanical keyboard with one key pulled up out of it: cap, stem, spring and housing, then the circuit board and
// the case with its battery. Played, it goes together, the key is pressed a few times, and it comes apart again.
import { eye, arc, bend, hull, span } from './pen.js';
import { sheet, along, part01, X, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[190, 48], [306, 112], [200, 164], [304, 218], [544, 300], [96, 382]];

const S = 0.66, COLS = 5, ROWS = 3, W = (COLS * S) / 2 + 0.1, D = (ROWS * S) / 2 + 0.1, ONE = [1, 2];

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.04, 0.22) + span(t, 0.8, 0.97), shut = 1 - apart;
  const tap = (a) => span(t, a, a + 0.035) - span(t, a + 0.05, a + 0.1);
  const press = tap(0.32) + tap(0.46) + tap(0.6);
  const see = eye({ yaw: -0.42, pitch: 0.5, far: 30, scale: 86 + 36 * shut, at: [330, 272 - 28 * shut] });
  const s = sheet({ see, seed: 311, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const mid = (c, r) => [(c - (COLS - 1) / 2) * S, (r - (ROWS - 1) / 2) * S];
  const [ox, oz] = mid(...ONE);
  const slab = (y, thick, w, d, r, wt = 1.25, mouth = null) => {
    const f = bend([[-w, y, d], [-w, y, -d], [w, y, -d], [w, y, d]], r, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y - thick, z])]));
    if (mouth) mouth();
    s.draw(f, { w: wt * 0.8 }); s.behind(f, () => s.draw(all, { w: wt, round: 0.5, open: 0 })); s.cover(all, 1.5);
  };
  // a cap: narrower at the top than at the foot
  const cap = (x, z, y, letter, wt = 1.15) => {
    const a = 0.2, b = 0.3, top = bend([[x - a, y + 0.3, z + a - 0.03], [x - a, y + 0.3, z - a - 0.03], [x + a, y + 0.3, z - a - 0.03], [x + a, y + 0.3, z + a - 0.03]], 0.06, true);
    const foot = bend([[x - b, y, z + b], [x - b, y, z - b], [x + b, y, z - b], [x + b, y, z + b]], 0.04, true), all = hull(s.flat([...top, ...foot]));
    for (const l of letter) s.draw(l.map(([u, v]) => [x - 0.07 + u * 0.14, y + 0.3, z - 0.05 + v * 0.16 - 0.03]), { w: 0.9, sway: 0, land: 1, lift: 1 });
    s.draw(top, { w: wt * 0.75, sway: 0.2 }); s.behind(top, () => s.draw(all, { w: wt, round: 0.4, open: 0, sway: 0.2 })); s.cover(all, 1.2);
  };
  const A = [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.62], [0.8, 0.62]]], L = [[[0, 0], [0, 1], [0.8, 1]]], T = [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], V = [[[0, 0], [0.5, 1], [1, 0]]], N = [[[0, 1], [0, 0], [1, 1], [1, 0]]], H = [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], I = [[[0.5, 0], [0.5, 1]]], Zz = [[[0, 0], [1, 0], [0, 1], [1, 1]]], K = [[[0, 0], [0, 1]], [[1, 0], [0, 0.55], [1, 1]]];
  const LETTERS = [T, H, I, N, K, L, A, V, T, I, Zz, A, N, L, H];

  const py = 0.16, sink = press * 0.13;
  // the pulled key, top to bottom
  s.part(0);
  cap(ox, oz, at(py + 0.22, 2.72) - sink, A, 1.3);
  if (s.alone || apart > 0.06) {
    // the stem: a cross on top that holds the cap, legs below
    s.part(1);
    { const y = at(0.3, 2.02);
      s.draw([[ox - 0.09, y + 0.34, oz], [ox + 0.09, y + 0.34, oz]], { w: 2, sway: 0 }); s.draw([[ox, y + 0.34, oz - 0.09], [ox, y + 0.34, oz + 0.09]], { w: 2, sway: 0 });
      s.round({ near: [ox, y + 0.34, oz], far: [ox, y + 0.14, oz], u: X, v: Z, r: 0.15, wall: 1, small: true });
      s.box([ox - 0.2, y - 0.02, oz - 0.15], [ox + 0.2, y + 0.14, oz + 0.15], { w: 1.15, edge: 0.6 });
      s.box([ox - 0.05, y - 0.24, oz - 0.05], [ox + 0.05, y - 0.02, oz + 0.05], { w: 0.9, edge: 0.3 }); }
    // the spring
    s.part(2);
    { const y = at(0.2, 1.24); s.spring([ox, y + 0.36, oz], [ox, y, oz], 6, 14, 1.1); s.cover(hull(s.flat([...arc([ox, y + 0.38, oz], X, Z, 0.17), ...arc([ox, y, oz], X, Z, 0.17)])), 0); }
    // the housing, two thin legs under it that go through to the board
    s.part(3);
    { const y = at(0.05, 0.62), b = 0.27, f = bend([[ox - b, y + 0.3, oz + b], [ox - b, y + 0.3, oz - b], [ox + b, y + 0.3, oz - b], [ox + b, y + 0.3, oz + b]], 0.05, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, y, z])]));
      s.draw(arc([ox, y + 0.3, oz], X, Z, 0.15), { w: 1 }); s.draw([[ox - 0.2, y + 0.3, oz - 0.2], [ox + 0.2, y + 0.3, oz - 0.2]], { w: 0.7 });
      s.draw(f, { w: 0.9 }); s.behind(f, () => { s.draw([[ox - b, y + 0.14, oz + b], [ox + b, y + 0.14, oz + b], [ox + b, y + 0.14, oz - b]], { w: 0.6 }); s.draw(all, { w: 1.2, round: 0.5, open: 0 }); }); s.cover(all, 1.5);
      for (const dx of [-0.1, 0.12]) s.draw([[ox + dx, y, oz + 0.12], [ox + dx, y - 0.14, oz + 0.12]], { w: 1.6, sway: 0 }); }
  }

  // the other keys, nearest row first, on their steel plate
  s.part(null);
  if (!s.alone) {
    for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) { if (c === ONE[0] && r === ONE[1]) continue; const [x, z] = mid(c, r); cap(x, z, py + 0.22, LETTERS[r * COLS + c]); }
    slab(py, 0.05, W, D, 0.05, 1.2, () => { if (apart > 0.1) { const b = 0.25; s.draw([[ox - b, py, oz + b], [ox - b, py, oz - b], [ox + b, py, oz - b], [ox + b, py, oz + b], [ox - b, py, oz + b]], { w: 1 }); } });
  }
  // the board under it: a socket for each key and the chip that watches them
  s.part(4);
  const by = at(0.06, -0.72);
  if (s.alone || apart > 0.06) slab(by, 0.05, W, D, 0.05, 1.2, () => {
    for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) { const [x, z] = mid(c, r); s.draw(arc([x, by, z], X, Z, 0.09), { w: 0.8, sway: 0 }); for (const dx of [-0.16, 0.16]) s.dot([x + dx, by, z + 0.1], 1.6); s.draw([[x + 0.16, by, z + 0.1], [x + 0.3, by, z + 0.2], [x + S - 0.16, by, z + 0.2]], { w: 0.45, sway: 0.1 }); }
  });
  // the case, battery lying in it
  s.part(5);
  { const cy = at(0.1, -1.24), low = cy - 0.36, o = (k) => [[-W * k, cy, D * k], [-W * k, cy, -D * k], [W * k, cy, -D * k], [W * k, cy, D * k]], f = bend(o(1.05), 0.08, true), all = hull(s.flat([...f, ...f.map(([x, , z]) => [x, low, z])]));
    if (s.alone || apart > 0.06) { const mouth = s.flat(bend(o(0.96), 0.06, true));
      s.draw(mouth, { w: 0.8 });
      const b = [[-0.95, cy - 0.12, 0.55], [-0.95, cy - 0.12, -0.45], [0.5, cy - 0.12, -0.45], [0.5, cy - 0.12, 0.55]];
      s.draw(bend(b, 0.06, true), { w: 1, within: mouth }); s.draw([[-0.8, cy - 0.12, 0.05], [-0.6, cy - 0.12, 0.05]], { w: 1.2, within: mouth }); s.draw([[-0.7, cy - 0.12, -0.08], [-0.7, cy - 0.12, 0.18]], { w: 1.2, within: mouth }); s.draw([[0.15, cy - 0.12, 0.05], [0.35, cy - 0.12, 0.05]], { w: 1.2, within: mouth });
      s.draw([[0.5, cy - 0.12, 0], [0.9, cy - 0.12, 0.1], [1.2, cy - 0.12, -0.3]], { w: 0.8, within: mouth }); }
    s.draw(f, { w: 0.9 }); s.behind(f, () => s.draw(all, { w: 1.4, round: 0.5, open: 0 })); s.cover(all); }
  // each press sends one signal away
  if (press > 0.05 && !s.alone) { s.part(null); for (let i = 0; i < 6; i++) { const p = along([[W + 0.15, 0, 0.2], [W + 1.1, 0.1, 0.2]], part01(i / 6 + press * 0.3)); s.dot(p, 2.6 * press); } }
  return s.pen;
}
