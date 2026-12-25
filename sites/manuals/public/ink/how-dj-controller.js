// A DJ controller with one jog wheel lifted off and the panel raised over its board: wheel, sensor, crossfader,
// levels, pads, sound chip and headphone socket. Played, it closes, the wheels turn and the fader crosses.
import { eye, arc, bend, span } from './pen.js';
import { sheet, sweep, X, Z } from './how-kit.js';

export const SIZE = [640, 480];
export const SECONDS = 6;
export const APART = true;
export const MARKS = [[100, 82], [118, 150], [242, 268], [345, 148], [520, 296], [309, 386], [100, 348]];

const TAU = Math.PI * 2;

export function draw(when, take, only = null) {
  const t = when % 1;
  const apart = 1 - span(t, 0.03, 0.2) + span(t, 0.8, 0.97), shut = 1 - apart;
  const on = span(t, 0.2, 0.26) - span(t, 0.74, 0.8);
  const see = eye({ yaw: -0.3, pitch: 0.72, far: 26, scale: 86 + 14 * shut, at: [320, 240 + 6 * shut] });
  const s = sheet({ see, seed: 83, take, only, weight: 2.8, loose: 0.6 });
  const at = (closed, open) => closed + (open - closed) * apart;
  const W = 2.6, D = 1.3, y = 0, up = [0, 1, 0];
  const flat = (x0, x1, z0, z1, h = y, r = 0.06) => bend([[x0, h, z1], [x0, h, z0], [x1, h, z0], [x1, h, z1]], r, true);
  const ring = (c, r, a = 0, b = 1) => arc(c, X, Z, r, a, b);
  // whole turns, with a push back and forth in the middle: a scratch
  const spin = TAU * (t * 2 + 0.09 * on * Math.sin(t * TAU * 6));

  // a jog wheel: touch plate on top, ribbed edge below
  const wheel = (x, z, h, r, turn, tall = 0.2) => {
    const c = [x, h, z];
    s.draw([[x + Math.cos(turn) * r * 0.36, h, z + Math.sin(turn) * r * 0.36], [x + Math.cos(turn) * r * 0.8, h, z + Math.sin(turn) * r * 0.8]], { w: 1.8, sway: 0.1 });
    s.draw(ring(c, r * 0.3), { w: 0.8 }); for (const k of [0.5, 0.66]) s.draw(ring(c, r * k, 0.55, 0.8), { w: 0.5, p: [0.3, 1, 0.3] });
    s.draw(ring(c, r * 0.87), { w: 0.7 });
    s.round({ near: c, far: [x, h - tall, z], r, u: X, v: Z, rim: 1, wall: 1.2, even: true, marks: () => { for (let i = 0; i < 40; i++) { const g = (i / 40) * TAU + turn; if (Math.sin(g) < -0.15) continue; s.draw([[x + Math.cos(g) * r, h - 0.03, z + Math.sin(g) * r], [x + Math.cos(g) * r, h - tall + 0.02, z + Math.sin(g) * r]], { w: 0.5, sway: 0, land: 1, lift: 1 }); } } });
  };
  const lx = -1.62, wz = -0.36, wr = 0.76;

  // the lifted wheel, then the slotted ring that counts its turning
  s.part(0);
  wheel(lx, wz, at(0.2, 1.75), wr, spin);
  const ey = at(0.02, 0.95);
  if (s.alone || apart > 0.08) {
    s.part(1);
    const c = [lx, ey, wz], disc = () => { for (let i = 0; i < 48; i++) { const g = (i / 48) * TAU + spin; s.draw([[lx + Math.cos(g) * 0.46, ey, wz + Math.sin(g) * 0.46], [lx + Math.cos(g) * 0.57, ey, wz + Math.sin(g) * 0.57]], { w: 1.1, sway: 0, land: 1, lift: 1 }); } };
    // the light gate its slots pass through
    s.box([lx + 0.42, ey + 0.06, wz + 0.08], [lx + 0.72, ey + 0.2, wz + 0.34], { w: 1 }); s.box([lx + 0.62, ey - 0.16, wz + 0.08], [lx + 0.72, ey + 0.06, wz + 0.34], { w: 0.9 });
    disc();
    s.round({ near: [lx, ey + 0.16, wz], far: [lx, ey, wz], r: 0.12, u: X, v: Z, wall: 0.9, small: true });
    s.draw(ring(c, 0.3), { w: 0.6 });
    s.round({ near: c, far: [lx, ey - 0.04, wz], r: 0.62, u: X, v: Z, wall: 1.1, even: true });
    s.round({ near: [lx, ey - 0.04, wz], far: [lx, ey - 0.4, wz], r: 0.08, u: X, v: Z, wall: 0.9, even: true });
  }

  // the panel
  s.part(null);
  if (!s.alone) wheel(-lx, wz, y + 0.2, wr, -spin);
  // a fader: cap over its slot, which runs along x or z
  const fader = (x, z, long, k, across) => {
    const c = across ? [x + long * (k - 0.5), z] : [x, z + long * (0.5 - k)], w = across ? [0.08, 0.15] : [0.12, 0.07];
    s.draw(across ? [[c[0], y + 0.14, c[1] - w[1]], [c[0], y + 0.14, c[1] + w[1]]] : [[c[0] - w[0], y + 0.14, c[1]], [c[0] + w[0], y + 0.14, c[1]]], { w: 0.9, sway: 0 });
    s.box([c[0] - w[0], y, c[1] - w[1]], [c[0] + w[0], y + 0.14, c[1] + w[1]], { w: 1 });
    const n = 0.025; s.draw(across ? flat(x - long / 2 - 0.1, x + long / 2 + 0.1, z - n, z + n, y, 0.02) : flat(x - n, x + n, z - long / 2 - 0.08, z + long / 2 + 0.08, y, 0.02), { w: 0.7, sway: 0.1 });
  };
  const cross = 0.5 + 0.5 * Math.sin(TAU * (t * 3)) * (on > 0 ? on : 0);
  s.part(2);
  fader(0, 0.98, 0.8, cross, true);
  if (s.alone) { s.draw([[-0.62, y, 1.14], [-0.5, y, 1.14]], { w: 0.8 }); s.draw([[0.5, y, 1.14], [0.62, y, 1.14]], { w: 0.8 }); }
  s.part(3);
  for (const x of [-0.42, 0.42]) {
    for (let i = 0; i < 3; i++) {
      const z = -1.06 + i * 0.36, g = -Math.PI / 2 + 0.7 * Math.sin(i * 2 + x * 3);
      s.draw([[x, y + 0.14, z], [x + Math.cos(g) * 0.1, y + 0.14, z + Math.sin(g) * 0.1]], { w: 1.1, sway: 0 });
      s.round({ near: [x, y + 0.14, z], far: [x, y, z], r: 0.12, u: X, v: Z, wall: 1, small: true });
    }
    fader(x, 0.3, 0.6, x < 0 ? 0.82 - 0.4 * (1 - cross) * on : 0.82 - 0.4 * cross * on, false);
  }
  if (!s.alone) { s.part(null); for (let i = 0; i < 9; i++) for (const x of [-0.07, 0.07]) s.draw([[x - 0.045, y, 0.5 - i * 0.15], [x + 0.045, y, 0.5 - i * 0.15]], { w: i < 2 + 6 * on * (0.55 + 0.45 * Math.sin(t * TAU * 9 + x * 20)) ? 2 : 0.5, sway: 0 }); }
  // the pads: eight to a side; the first of each lights as it plays
  s.part(4);
  for (const x0 of [-2.36, 0.88]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x = x0 + i * 0.38, z = 0.62 + j * 0.3, hit = on > 0.4 && Math.floor(t * 16) % 8 === i + j * 4;
    if (s.alone && x0 < 0) continue;
    if (hit) for (let k = 0; k < 5; k++) s.draw([[x + 0.05, y + 0.05, z + 0.04 + k * 0.045], [x + 0.27, y + 0.05, z + 0.04 + k * 0.045]], { w: 0.8, sway: 0 });
    s.box([x, y, z], [x + 0.32, y + 0.05, z + 0.25], { w: 0.95, edge: 0.4 });
  }
  if (!s.alone) {
    s.part(null);
    // the well the lifted wheel came out of
    if (apart > 0.08) { s.draw(ring([lx, y, wz], wr * 0.98), { w: 1 }); s.draw(ring([lx, y - 0.03, wz], wr * 0.9, 0.5, 1), { w: 0.6 }); s.round({ near: [lx, y, wz], far: [lx, y - 0.02, wz], r: 0.12, u: X, v: Z, wall: 0.8, small: true }); }
    const top = flat(-W, W, -D, D, y, 0.1), low = top.map(([x, , z]) => [x, y - 0.1, z]);
    s.draw(top, { w: 1.3 }); s.cover(top, 1.5); s.draw(low, { w: 1.1 }); s.cover(low, 1.5);
  }

  // the board under it
  const by = at(-0.12, -1.35), chip = (x, z, w, d, h = 0.08, wt = 1) => s.box([x, by, z - d], [x + w, by + h, z], { w: wt, edge: 0.7 });
  if (s.alone || apart > 0.08) {
    s.part(5);
    for (let i = 0; i < 6; i++) for (const e of [0, 1]) s.draw([[-0.3 + i * 0.12, by, 0.74 + 0.07 - e * 0.68], [-0.3 + i * 0.12, by, 0.74 - e * 0.54]], { w: 0.8, sway: 0, land: 1, lift: 1 });
    // a wave on the chip: numbers in, sound out
    s.draw(sweep([-0.26, by + 0.08, 0.47], [-0.12, by + 0.08, 0.34], [0.04, by + 0.08, 0.6], [0.2, by + 0.08, 0.34], [0.32, by + 0.08, 0.47]), { w: 0.9 });
    chip(-0.36, 0.74, 0.76, 0.54, 0.08, 1.2);
    s.part(6);
    const jx = -2.1, jz = D - 0.02;
    s.round({ near: [jx + 0.25, by + 0.2, jz + 0.12], far: [jx + 0.25, by + 0.2, jz], r: 0.17, bore: 0.1, wall: 1.1, small: true, inside: (m) => s.draw(arc([jx + 0.25, by + 0.2, jz + 0.02], X, up, 0.06), { w: 0.6, within: m }) });
    s.box([jx, by, jz - 0.6], [jx + 0.5, by + 0.42, jz], { w: 1.1 });
    s.part(null);
    if (!s.alone) {
      chip(0.95, 0.8, 0.42, 0.36); chip(1.65, 0.95, 0.5, 0.26); chip(-1.2, 0.9, 0.4, 0.3);
      for (const [x, z] of [[0.7, 0.9], [1.5, 0.35], [2.2, 0.4], [-0.7, 0.95]]) s.round({ near: [x, by + 0.2, z], far: [x, by, z], r: 0.09, u: X, v: Z, wall: 0.8, small: true });
      for (const p of [[[-1.55, 1.05], [-1.3, 1.05], [-1.3, 0.75], [-1.2, 0.75]], [[-0.8, 0.7], [-0.4, 0.7]], [[0.44, 0.6], [0.95, 0.6]], [[1.37, 0.7], [1.52, 0.7], [1.52, 0.82], [1.65, 0.82]]]) s.draw(p.map(([x, z]) => [x, by, z]), { w: 0.6 });
      const board = flat(-W + 0.12, W - 0.12, -D + 0.1, D - 0.08, by, 0.06), rim = board.map(([x, h, z]) => [x, h - 0.05, z]);
      s.draw(board, { w: 1.2 }); s.cover(board, 1.5); s.draw(rim, { w: 0.8 }); s.cover(rim, 1.5);
    }
  }
  if (s.alone) return s.pen;
  s.part(null);
  const uy = at(-0.1, -1.6), deep = at(0.2, 0.16), top = flat(-W, W, -D, D, uy, 0.1), low = top.map(([x, , z]) => [x, uy - deep, z]);
  s.draw(top, { w: 1.2 }); s.cover(top, 1.5); s.draw(low, { w: 1.1 }); s.cover(low, 1.5);
  return s.pen;
}
