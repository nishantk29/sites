// The device drawings, one per type. Each is a function of time: draw(t, take) with t from 0 to 1, and it starts and
// ends on the same still pose. Drawn on a 400 by 300 sheet. Front things come first; the pen stops where they cover.
import { Pen, eye, arc, bend, curve, hull, line, turn, span, ease } from './pen.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const sheet = (seed, take, weight = 3.1) => new Pen({ seed, take, weight });
// Out and back again between the given times.
const visit = (t, a, b, c, d) => span(t, a, b) - span(t, c, d);
// A knock that dies away: starts at t0, `beats` swings by the end.
const settle = (t, t0, beats, fall = 4) => (t < t0 ? 0 : Math.sin(((t - t0) / (1 - t0)) * beats * Math.PI * 2) * Math.exp((-fall * (t - t0)) / (1 - t0)) * (1 - span(t, 0.92, 1)));
const shift = (dx, dy) => (points) => points.map(([x, y]) => [x + dx, y + dy]);

// Bonnet up, a look inside, and down again with a bounce on the springs.
function cars(t, take) {
  const pen = sheet(12, take), up = visit(t, 0.05, 0.3, 0.6, 0.72), dip = settle(t, 0.7, 2.5) * 0.035 - 0.02 * up;
  const see0 = eye({ yaw: -0.62, pitch: 0.3, far: 13, scale: 87, at: [200, 172] });
  // The body rocks on its springs; the wheels do not.
  const rock = ([x, y, z]) => [x, y - dip * (0.6 + 0.5 * x), z], see = { all: (p) => p.map((q) => see0(rock(q))) }, pt = (q) => see0(rock(q));
  const W = 0.76, side = (z, list, r = 0.08) => bend(list.map(([x, y]) => [x, y, z]), r);
  // wheels on the near side, then the far front one under the nose
  for (const x of [-1.16, 1.2]) {
    const c = [x, -0.42, W + 0.02], tyre = see0.all(arc(c, X, Y, 0.38)), all = hull([...tyre, ...see0.all(arc([x, -0.42, W - 0.24], X, Y, 0.38))]);
    pen.draw(see0.all(arc(c, X, Y, 0.2)), { w: 0.8, round: 0.4, open: 0 });
    pen.draw(see0.all(arc(c, X, Y, 0.06)), { w: 0.9 });
    pen.draw(see0.all(arc(c, X, Y, 0.34, 0.5, 1.52)), { w: 2.7, round: 0.35, open: 0, lift: 18 });
    pen.cover(see0.all(arc(c, X, Y, 0.4)), 1.4);
    const arch = arc([x, -0.4, W], X, Y, 0.5, -0.02, 0.52);
    pen.draw(see.all(arch), { w: 0.95, round: 0.3, open: 0, lift: 10 });
    pen.cover([...see.all(arch), ...see0.all([[x - 0.45, -0.62, W], [x + 0.45, -0.62, W]])], 1.2);
    pen.cover(all, 1.4);
  }
  // cabin: narrower than the body, with raked glass
  const half = 0.6, lowF = 0.62, lowB = -1.2, sill = 0.3, roof = 0.86;
  const cab = (z, k = 0) => [[lowB + k * 1.3, sill + k * 0.6], [-0.86 + k, roof - k], [0.1 - k * 0.7, roof + 0.02 - k], [lowF - k * 1.4, sill + k * 0.6]].map(([x, y]) => [x, y, z + (y - sill) * -0.12]);
  // the open bonnet stands in front of the glass
  const hood = (x, z) => { const a = 0.95 * up, d = x - 0.66; return [0.66 + d * Math.cos(a), 0.31 - 0.05 * (d / 1.1) ** 2 * (1 - up) + d * Math.sin(a), z]; };
  const lid = see.all(bend([hood(0.66, 0.6), hood(1.76, 0.56), hood(1.76, -0.56), hood(0.66, -0.6)], 0.12, true));
  if (up > 0.05) {
    pen.draw(lid, { w: 1.25, round: 0.4, open: 0 });
    pen.draw(see.all(bend([hood(0.8, 0.44), hood(1.62, 0.4), hood(1.62, -0.4), hood(0.8, -0.44)], 0.1, true)), { w: 0.55 });
    pen.cover(lid, 1.6);
    pen.draw(see.all([[1.6, 0.24, -0.5], hood(1.5, -0.5)]), { w: 0.6 });
    if (up > 0.45) {
      pen.draw(see.all(bend([[0.95, 0.3, 0.26], [1.45, 0.3, 0.26], [1.45, 0.3, -0.2], [0.95, 0.3, -0.2]], 0.06, true)), { w: 0.75 });
      pen.draw(see.all(arc([1.2, 0.34, 0.03], X, Z, 0.17)), { w: 0.9 });
    }
  } else pen.draw(see.all([hood(0.95, 0.2), hood(1.68, 0.17)]), { w: 0.6, p: [0.3, 1, 0.4] });
  pen.draw(see.all(bend([hood(0.7, 0.56), [1.74, 0.25, 0.54], [1.74, 0.25, -0.54], hood(0.7, -0.56)].map((q) => (up > 0.05 ? [q[0], Math.min(q[1], 0.3), q[2]] : q)), 0.14)), { w: 0.65 });
  const nearC = see.all(bend([...cab(half)], 0.16)), farC = see.all(bend([...cab(-half)].map(([x, y, z]) => [x, y, -Math.abs(z)]), 0.16));
  const win = cab(half, 0.1);
  pen.draw(see.all(bend([win[0], win[1], [-0.38, win[1][1], win[1][2]], [-0.36, win[0][1], win[0][2]]], 0.07, true)), { w: 0.75 });
  pen.draw(see.all(bend([[-0.25, win[0][1], win[0][2]], [-0.27, win[1][1], win[1][2]], win[2], win[3]], 0.07, true)), { w: 0.75 });
  // windscreen, on the slope between the two sides
  const slope = (u, v) => [lowF + (0.1 - lowF) * v, sill + (roof - sill) * v, u * (half - 0.07 * v)];
  pen.draw(see.all(bend([slope(0.86, 0.1), slope(0.84, 0.88), slope(-0.84, 0.88), slope(-0.86, 0.1)], 0.1, true)), { w: 0.85, round: 0.3, open: 0 });
  pen.draw(see.all([slope(0.45, 0.25), slope(0.1, 0.74)]), { w: 0.55, p: [0.4, 1, 0.3] });
  pen.draw(see.all([slope(0.2, 0.22), slope(-0.18, 0.76)]), { w: 0.5, p: [0.4, 1, 0.3] });
  pen.draw(nearC, { w: 1.1, p: [0.8, 0.7, 0.8, 1], over: 2 });
  const cabin = hull([...nearC, ...farC]);
  pen.cover([...nearC, nearC[0]], 1.8);
  pen.draw(cabin, { w: 1.2, round: 0.5, open: 0.03 });
  pen.cover(cabin, 1.6);
  // front: lamps, grille, bumper
  const F = 1.93, nose = (y, z) => [F - 0.05 * Math.abs(y), y, z];
  for (const z of [0.5, -0.5]) {
    const lamp = see.all(arc(nose(0.02, z), Z, Y, 0.15));
    pen.draw(lamp, { w: 1.15, round: 0.4, open: 0 });
    pen.draw(see.all(arc(nose(0.02, z), Z, Y, 0.09, 0.3, 0.6)), { w: 0.6 });
  }
  for (let i = 0; i < 4; i++) pen.draw(see.all([nose(0.1 - i * 0.055, 0.31), nose(0.1 - i * 0.055, -0.31)]), { w: 0.6, sway: 0.3 });
  const bar = see.all(bend([[F - 0.34, -0.2, W + 0.05], [F + 0.08, -0.2, W + 0.03], [F + 0.08, -0.2, -W - 0.03]], 0.12)), bar2 = see.all(bend([[F - 0.34, -0.31, W + 0.05], [F + 0.08, -0.31, W + 0.03], [F + 0.08, -0.31, -W - 0.03]], 0.12));
  pen.draw(bar, { w: 0.9 }); pen.draw(bar2, { w: 1.7 }); pen.draw([bar[0], bar2[0]], { w: 1 });
  pen.cover([...bar, ...bar2.slice().reverse(), bar[0]], 1.4);
  // the side: shoulder line, sill, door
  const flank = [[-1.94, -0.36], [-1.96, 0.12], [-1.84, 0.26], [-1.2, 0.3], [0.62, 0.31], [1.5, 0.27], [1.88, 0.18], [1.93, -0.36]];
  pen.draw(see.all(side(W, flank, 0.14)), { w: 1.2, p: [1.3, 0.8, 0.7, 0.9, 1.2], over: 2 });
  pen.draw(see.all([[-0.62, -0.5, W], [0.68, -0.5, W]]), { w: 1.8, p: [0.6, 1.2, 0.8] });
  pen.draw(see.all([[-0.3, 0.29, W], [-0.31, -0.46, W]]), { w: 0.65 });
  pen.draw(see.all(bend([[0.6, 0.29, W], [0.62, -0.1, W], [0.56, -0.46, W]], 0.2)), { w: 0.65 });
  pen.draw(see.all([[-0.2, 0.15, W], [0.0, 0.15, W]]), { w: 1.3, land: 2, lift: 4 });
  pen.draw(see.all([[-1.8, 0.02, W], [1.72, 0.03, W]]), { w: 0.55, p: [0.3, 1, 0.5, 0.8, 0.2] });
  const nearS = see.all(side(W, flank, 0.14));
  pen.cover([...nearS, nearS[0]], 1.8);
  const shell = hull([...nearS, ...see.all(side(-W, flank, 0.14))]);
  // the far front wheel shows under the nose
  pen.draw(shell, { w: 1.35, round: 0.55, open: 0.03 });
  pen.cover(shell, 1.4);
  pen.draw(hull(see0.all([...arc([1.2, -0.42, -W + 0.22], X, Y, 0.38), ...arc([1.2, -0.42, -W], X, Y, 0.38)])), { w: 1.8, round: 0.4, open: 0 });
  pen.draw(see0.all([[-1.5, -0.83, W + 0.1], [-0.8, -0.83, W + 0.1]]), { w: 0.9, p: [0.3, 1.2, 0.2] });
  pen.draw(see0.all([[0.86, -0.83, W + 0.1], [1.62, -0.83, W + 0.1]]), { w: 0.9, p: [0.3, 1.2, 0.2] });
  return pen;
}

// A watch on its closed strap, at eight past ten. sweep: how far round the second hand has gone.
function watch(pen, sweep) {
  const see = eye({ yaw: 0.5, pitch: 0.22, far: 11, scale: 92, at: [292, 178] });
  const F = 0.13, U = X, w = 0.27, hand = (turns, r, o) => pen.draw(see.all([[0, 0, F], [Math.sin(turns * Math.PI * 2) * r, Math.cos(turns * Math.PI * 2) * r, F]]), { w: 1.2, land: 2, lift: 3, sway: 0.2, ...o });
  hand(0.14, 0.3, { w: 1.15 }); hand(0.845, 0.2, { w: 1.6 }); hand(0.6 + sweep, 0.34, { w: 0.6 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = i % 3 ? 0.36 : 0.33; pen.draw(see.all([[Math.sin(a) * 0.4, Math.cos(a) * 0.4, F], [Math.sin(a) * r, Math.cos(a) * r, F]]), { w: i % 3 ? 0.6 : 1.05, land: 1, lift: 2, sway: 0.1 }); }
  const dial = see.all(arc([0, 0, F], U, Y, 0.5)), body = hull([...dial, ...see.all(arc([0, 0, -0.06], U, Y, 0.52))]);
  pen.draw(dial, { w: 0.95, round: 0.5, open: 0.02 }); pen.cover(dial, 1.6);
  const crown = hull(see.all([...arc([0.52, 0, 0.04], Y, Z, 0.06), ...arc([0.6, 0, 0.04], Y, Z, 0.06)]));
  pen.draw(body, { w: 1.6, round: 0.6, open: 0 }); pen.cover(body, 1.6);
  pen.draw(crown, { w: 1, round: 0.4, open: 0 }); pen.cover(crown, 1.4);
  // the strap: a loop standing behind the case, seen from its left edge
  const loop = (x, k) => see.all(arc([x, -0.04, -0.62], Y, Z, 1).map(([, y, z]) => [x, -0.04 + (y + 0.04) * (0.86 - k), -0.62 + (z + 0.62) * (0.6 - k)]));
  const outer = loop(-w, 0), inner = loop(-w, 0.07);
  pen.draw(outer, { w: 1.2, round: 0.5, open: 0 });
  pen.draw(inner, { w: 0.7, round: -0.4, open: 0 });
  pen.draw(loop(w, 0.07), { w: 0.8, within: inner });
  pen.cover(outer, 1.8);
  pen.draw(hull([...outer, ...loop(w, 0)]), { w: 1.45, round: 0.6, open: 0 });
}

// The phone is turned all the way round: glass, edge, back, edge, glass. The second hand goes round once.
function phones(t, take) {
  const pen = sheet(23, take), yaw = -0.52 - Math.PI * 2 * span(t, 0.02, 0.96), lean = 0.1 + 0.05 * Math.sin(Math.PI * span(t, 0, 1));
  const see0 = eye({ yaw, pitch: 0.16, far: 11, scale: 100, at: [128, 150] });
  const see = { all: (p) => turn(see0.all(p), [128, 150], lean) };
  watch(pen, span(t, 0.02, 0.96));
  pen.covers.length = 0;
  const W = 0.62, H = 1.25, D = 0.085, plate = (z, k = 0) => bend([[-W + k, H - k, z], [-W + k, -H + k, z], [W - k, -H + k, z], [W - k, H - k, z]], 0.19 - k, true);
  const front = Math.cos(yaw) > 0, z = front ? D : -D, face = see.all(plate(z)), flat = Math.abs(Math.cos(yaw));
  if (front) {
    if (flat > 0.2) {
      pen.draw(see.all(plate(D, 0.075)), { w: 0.75, round: 0.3, open: 0 });
      pen.draw(see.all([[-0.13, H - 0.17, D], [0.13, H - 0.17, D]]), { w: 1.7, land: 2, lift: 3, sway: 0.2 });
      pen.draw(see.all([[-0.36, 0.42, D], [0.02, 0.86, D]]), { w: 0.7, p: [0.4, 1, 0.3] });
      pen.draw(see.all([[-0.36, 0.12, D], [0.2, 0.78, D]]), { w: 0.55, p: [0.4, 1, 0.3] });
    }
  } else if (flat > 0.12) {
    const out = -D - 0.05;
    for (const y of [0.92, 0.5]) { pen.draw(see.all(arc([0.3, y, out], X, Y, 0.155)), { w: 1 }); pen.draw(see.all(arc([0.3, y, out], X, Y, 0.06)), { w: 1.2 }); }
    pen.draw(see.all(arc([0.0, 0.71, out], X, Y, 0.05)), { w: 0.8 });
    pen.draw(see.all(bend([[0.54, 1.15, out], [0.54, 0.27, out], [-0.12, 0.27, out], [-0.12, 1.15, out]], 0.17, true)), { w: 0.85, round: 0.4, open: 0 });
  }
  pen.draw(face, { w: 1.15, round: 0.55, open: 0.02 });
  pen.cover(face, 1.6);
  for (const [a, b] of [[0.62, 0.42], [0.3, -0.05]]) if (Math.sin(yaw) < -0.25) pen.draw(see.all([[W + 0.012, a, 0], [W + 0.012, b, 0]]), { w: 1.1, land: 2, lift: 3, sway: 0.2 });
  pen.draw(hull([...face, ...see.all(plate(-z))]), { w: 1.5, round: 0.6, open: 0 });
  return pen;
}

// Shut, then opened with one finger.
function computers(t, take) {
  const pen = sheet(31, take), shut = visit(t, 0.03, 0.28, 0.42, 0.8), a = 1.9 * (1 - shut) + 0.03 + settle(t, 0.78, 1.5) * 0.06;
  const see = eye({ yaw: 0.56, pitch: 0.46, far: 13, scale: 82, at: [196, 210] });
  const W = 1.42, D = 0.96, T = 0.09;
  // Points on the lid, measured from the hinge.
  const lid = (x, d, off = 0) => [x, T + 0.01 + d * Math.sin(a) + off * Math.cos(a), -D + d * Math.cos(a) - off * Math.sin(a)];
  const lidPlate = (k, off) => bend([lid(-W + k, k, off), lid(-W + k, 1.86 - k, off), lid(W - k, 1.86 - k, off), lid(W - k, k, off)], 0.12, true);
  const base = (y) => bend([[-W, y, -D], [-W, y, D], [W, y, D], [W, y, -D]], 0.14, true);
  const inner = see.all(lidPlate(0, 0)), outer = see.all(lidPlate(0, 0.05)), whole = hull([...inner, ...outer]);
  const facing = a > 0.75;
  if (facing) {
    pen.draw(see.all(lidPlate(0.13, 0)), { w: 0.8, round: 0.3, open: 0 });
    pen.draw(see.all([lid(-0.98, 1.0), lid(-0.42, 1.52)]), { w: 0.6, p: [0.4, 1, 0.3] });
    pen.draw(see.all([lid(-0.98, 0.72), lid(-0.16, 1.48)]), { w: 0.5, p: [0.4, 1, 0.3] });
    pen.draw(inner, { w: 1.1, round: 0.45, open: 0.02 });
    pen.cover(inner, 2);
    pen.draw(whole, { w: 1.3, round: 0.5, open: 0 });
  } else {
    pen.draw(outer, { w: 1.1, round: 0.5, open: 0.03 });
    pen.cover(outer, 2);
    pen.draw(whole, { w: 1.1, round: 0.5, open: 0.03 });
  }
  pen.cover(whole, 2);
  // keys: rows of short dabs, as a hand would put them down
  for (let r = 0; r < 4; r++) {
    const z = -D + 0.3 + r * 0.215;
    for (let i = 0; i < 11; i++) { const x = -W + 0.2 + i * 0.236 + r * 0.03; if (x < W - 0.28) pen.draw(see.all([[x, T, z], [x + 0.135, T, z]]), { w: 1.25, land: 2, lift: 3, sway: 0.25 }); }
  }
  pen.draw(see.all(bend([[-0.36, T, 0.36], [-0.36, T, 0.82], [0.36, T, 0.82], [0.36, T, 0.36]], 0.07, true)), { w: 0.65 });
  const deck = see.all(base(T));
  pen.draw(deck, { w: 1, round: 0.4, open: 0 });
  pen.cover(deck, 1.6);
  pen.draw(hull([...deck, ...see.all(base(-0.02))]), { w: 1.7, round: 0.5, open: 0 });
  return pen;
}

// A rally: two bats, one ball, on a set with its aerial up.
function tv(t, take) {
  const pen = sheet(45, take), see = eye({ yaw: 0.5, pitch: 0.2, far: 13, scale: 87, at: [198, 184] });
  const W = 1.34, H = 0.98, D = 0.5;
  // The ball crosses four times and ends where it began. Bats follow it.
  const leg = t * 4, k = leg % 1, way = Math.floor(leg) % 2 ? 1 - k : k, bx = -0.62 + 1.04 * way, by = 0.42 * Math.sin(t * Math.PI * 6);
  const follow = (d) => 0.42 * Math.sin((t - 0.02) * Math.PI * 6) * d * (t > 0 && t < 1 ? 1 : 1);
  const cx = -0.24, P = (x, y) => [x, y, D];
  for (const [x, y] of [[cx - 0.82 + 0.12, follow(1 - way) + 0.02], [cx + 0.82 - 0.12, follow(way) - 0.02]]) pen.draw(see.all([P(x, y + 0.17), P(x, y - 0.17)]), { w: 2.3, land: 2, lift: 2, sway: 0.2 });
  pen.dot(see(P(cx + bx + 0.1, by)), 6);
  for (let i = 0; i < 6; i++) pen.draw(see.all([P(cx, 0.6 - i * 0.22), P(cx, 0.5 - i * 0.22)]), { w: 0.7, land: 2, lift: 3, sway: 0.2 });
  // tube: bulging sides, then the surround
  const tube = (w, h, b) => curve(...see.all([P(cx - w, h * 0.72), P(cx - w * 0.8, h), P(cx, h + b), P(cx + w * 0.8, h), P(cx + w, h * 0.72), P(cx + w + b, 0), P(cx + w, -h * 0.72), P(cx + w * 0.8, -h), P(cx, -h - b), P(cx - w * 0.8, -h), P(cx - w, -h * 0.72), P(cx - w - b, 0), P(cx - w, h * 0.72)]));
  pen.draw(tube(0.86, 0.68, 0.04), { w: 1.15, round: -0.45, open: 0 });
  pen.draw(tube(0.97, 0.79, 0.03), { w: 0.7, round: 0.3, open: 0 });
  // dials and the speaker
  for (const [y, r] of [[0.58, 0.15], [0.16, 0.11]]) {
    const cap = see.all(arc([1.04, y, D + 0.1], X, Y, r)), all = hull([...cap, ...see.all(arc([1.04, y, D], X, Y, r))]);
    pen.draw(see.all([[1.04, y, D + 0.1], [1.04 + r * 0.6, y + r * 0.6, D + 0.1]]), { w: 1, land: 2, lift: 2, sway: 0.2 });
    pen.draw(cap, { w: 0.8 }); pen.cover(cap, 1.4); pen.draw(all, { w: 1.2, round: 0.4, open: 0 });
  }
  for (let i = 0; i < 6; i++) pen.draw(see.all([P(0.9, -0.2 - i * 0.1), P(1.18, -0.2 - i * 0.1)]), { w: 0.65, lift: 5, sway: 0.3 });
  const slab = (z, k = 0) => bend([[-W + k, H - k, z], [-W + k, -H + k, z], [W - k, -H + k, z], [W - k, H - k, z]], 0.2, true), face = see.all(slab(D));
  pen.draw(face, { w: 1.2, round: 0.5, open: 0.02 }); pen.cover(face, 2.4);
  const box = hull([...face, ...see.all(slab(-0.22, 0.03))]);
  pen.draw(box, { w: 1.35, round: 0.6, open: 0.03 }); pen.cover(box, 2);
  pen.draw(hull([...box, ...see.all(bend([[-0.8, 0.7, -0.72], [-0.8, -0.74, -0.72], [0.86, -0.74, -0.72], [0.86, 0.7, -0.72]], 0.2, true))]), { w: 0.95, round: 0.5, open: 0 });
  // aerial
  const foot = [0.1, H, 0.06], rod = (x, y, o) => pen.draw(see.all([foot, [x, y, 0.06]]), { p: [1.3, 0.8, 0.6], lift: 3, sway: 0.7, ...o });
  pen.draw(see.all(arc([0.1, H + 0.03, 0.06], X, [0, 0.8, 0], 0.13, 0, 0.5)), { w: 1.2 });
  rod(-0.66, 1.84, { w: 0.9 }); rod(0.98, 1.72, { w: 1.1 });
  for (const q of [[-0.66, 1.84, 0.06], [0.98, 1.72, 0.06]]) pen.dot(see(q), 4);
  for (const x of [-W + 0.34, W - 0.34]) pen.draw(see.all([[x - 0.12, -H - 0.08, D - 0.08], [x + 0.12, -H - 0.08, D - 0.08]]), { w: 1.9, land: 3, lift: 4 });
  return pen;
}

// Pulled open and let go.
function audio(t, take) {
  const pen = sheet(52, take), wide = visit(t, 0.03, 0.35, 0.42, 0.5) + settle(t, 0.46, 3, 4.5) * -0.4;
  const see = eye({ yaw: 0.62, pitch: 0.14, far: 11, scale: 88, at: [200, 158] });
  const cup = (side) => {
    const cx = side * (0.98 + 0.3 * wide), tilt = side * 0.24 * wide - side * 0.06, u = [Math.sin(tilt), Math.cos(tilt), 0], n = [Math.cos(tilt), -Math.sin(tilt), 0];
    const at = (d) => [cx + n[0] * d, -0.52 + n[1] * d, 0], disc = (d, r) => see.all(arc(at(d), Z, u.map((v) => v * 1.2), r));
    return { cx, tilt, disc, at, u, n };
  };
  const L = cup(-1), R = cup(1);
  const pad = (c, side) => {
    // side of the cup we see: the outside of the left one, the cushion of the right one
    const near = side < 0;
    if (near) {
      const face = c.disc(-0.3, 0.5);
      pen.draw(c.disc(-0.3, 0.33), { w: 0.7, round: 0.4, open: 0.05 });
      pen.draw(face, { w: 1.05, round: 0.6, open: 0.02 });
      pen.cover(face, 2);
      const shell = hull([...face, ...c.disc(-0.02, 0.56)]);
      pen.draw(shell, { w: 1.25, round: 0.6, open: 0 });
      pen.cover(shell, 2);
      pen.draw(hull([...c.disc(0.04, 0.55), ...c.disc(0.2, 0.52)]), { w: 1.9, round: 0.5, open: 0 });
      pen.cover(hull([...shell, ...c.disc(0.2, 0.55)]), 2);
    } else {
      const hole = c.disc(-0.22, 0.3), cushion = c.disc(-0.22, 0.52);
      pen.draw(hole, { w: 1.1, round: -0.5, open: 0 });
      for (let i = 0; i < 5; i++) { const h = c.disc(-0.22, 0.27 - i * 0.02), a = h[4 + i * 3], b = h[40 - i * 3]; if (a && b) pen.draw(line(a, b), { w: 0.5, within: hole }); }
      pen.draw(cushion, { w: 1.1, round: 0.5, open: 0.02 });
      const roll = hull([...cushion, ...c.disc(-0.02, 0.56)]);
      pen.cover(cushion, 2);
      pen.draw(roll, { w: 1.6, round: 0.6, open: 0 });
      pen.cover(roll, 2);
      pen.draw(hull([...roll, ...c.disc(0.26, 0.5)]), { w: 1.3, round: 0.6, open: 0 });
      pen.cover(hull([...roll, ...c.disc(0.26, 0.5)]), 2);
    }
  };
  pad(L, -1);
  pad(R, 1);
  // the band: two edges of one springy strip, and its sliders
  const strip = (z, r, from = 0, to = 1) => { const n = 30; return see.all(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (from + ((to - from) * i) / n); return [-Math.cos(a) * (L.cx * -1 + 0.06) * r, -0.1 + Math.sin(a) ** 0.8 * (1.42 - 0.16 * wide) * r, z]; })); };
  const nearEdge = strip(0.13, 1), farEdge = strip(-0.13, 1), under = strip(0.13, 0.9);
  pen.draw(strip(0.13, 1, 0.0, 1), { w: 1.35, p: [1.3, 0.8, 0.9, 1.4], land: 3 });
  pen.draw(under.slice(3, -3), { w: 0.8, p: [0.9, 0.6, 1.1] });
  pen.cover([...nearEdge, ...under.slice().reverse()], 1.5);
  pen.draw(farEdge, { w: 0.95, p: [0.8, 1, 0.6] });
  for (const c of [L, R]) for (const z of [0.1, -0.1]) pen.draw(see.all([[c.cx, 0.22, z], [c.cx, -0.1, z]]), { w: 0.8 });
  // lead
  pen.draw(curve(see(L.at(-0.1).map((v, i) => v - [0, 0.68, 0][i])), [108, 266], [150, 262], [176, 272], [214, 268]), { w: 0.9, p: [1.1, 0.8, 0.4], sway: 2 });
  return pen;
}

// The arm comes over, the record turns, the arm goes home.
function dj(t, take) {
  const pen = sheet(61, take), over = visit(t, 0.05, 0.25, 0.78, 0.95), spin = span(t, 0.02, 1) * 3, lift = visit(t, 0, 0.07, 0.24, 0.3) + visit(t, 0.72, 0.78, 0.94, 1);
  const see = eye({ yaw: 0.5, pitch: 0.72, far: 13, scale: 88, at: [204, 146] });
  const W = 1.6, D = 1.16, y0 = 0.14, c = [-0.36, y0, 0.02], disc = (r, y = y0, a = 0, b = 1) => see.all(arc([c[0], y, c[2]], X, Z, r, a, b, 60));
  // arm: pivot, tube, headshell
  const pv = [1.17, 0.42, -0.72], ang = 1.63 + 0.46 * over + 0.07 * over * span(t, 0.25, 0.75), len = 1.62, tipY = 0.17 + 0.16 * lift;
  const reach = (d, s = 0, y = null) => [pv[0] + Math.cos(ang) * d + Math.cos(ang + Math.PI / 2) * s, y ?? pv[1] + ((tipY - pv[1]) * d) / len, pv[2] + Math.sin(ang) * d + Math.sin(ang + Math.PI / 2) * s];
  const shell = see.all(bend([reach(len - 0.08, -0.07), reach(len + 0.24, -0.09), reach(len + 0.24, 0.09), reach(len - 0.08, 0.07)], 0.04, true));
  pen.draw(shell, { w: 1.15 }); pen.cover(shell, 1.6);
  const tube = curve(see(reach(0.1)), see(reach(0.7, 0.05)), see(reach(1.2, 0.03)), see(reach(len - 0.06)));
  pen.draw(tube, { w: 1.7, p: [1, 0.9, 1], sway: 0.4 });
  pen.cover([...tube, ...shift(3, 4)(tube).reverse()], 1.6);
  const weight = hull(see.all([...arc(reach(-0.2), [-Math.sin(ang), 0, Math.cos(ang)], Y, 0.12), ...arc(reach(-0.42), [-Math.sin(ang), 0, Math.cos(ang)], Y, 0.12)]));
  pen.draw(weight, { w: 1.25, round: 0.4, open: 0 }); pen.cover(weight, 1.6);
  const cap = see.all(arc([pv[0], 0.44, pv[2]], X, Z, 0.17)), post = hull([...cap, ...see.all(arc([pv[0], y0, pv[2]], X, Z, 0.2))]);
  pen.draw(cap, { w: 0.8 }); pen.cover(cap, 1.6); pen.draw(post, { w: 1.1, round: 0.5, open: 0 }); pen.cover(post, 1.6);
  pen.draw(see.all(arc([pv[0], y0, pv[2]], X, Z, 0.33)), { w: 0.7, round: 0.5 });
  // record
  const ry = y0 + 0.06;
  pen.draw(disc(0.05, ry), { w: 1.3 });
  const a = spin * Math.PI * 2 + 0.6, dab = (r1, r2, b) => [[c[0] + Math.cos(b) * r1, ry, c[2] + Math.sin(b) * r1], [c[0] + Math.cos(b) * r2, ry, c[2] + Math.sin(b) * r2]];
  pen.draw(see.all(dab(0.13, 0.29, a)), { w: 1.9, land: 2, lift: 3, sway: 0.2 });
  pen.draw(see.all(dab(0.13, 0.24, a + Math.PI)), { w: 0.8, land: 2, lift: 3, sway: 0.2 });
  pen.draw(disc(0.38, ry), { w: 1, round: 0.4, open: 0 });
  // grooves only where the light catches: two opposite wedges that stay put while the record turns
  [0.52, 0.62, 0.71, 0.81, 0.9].forEach((r, i) => { pen.draw(disc(r, ry, 0.56 + 0.012 * i, 0.72 - 0.01 * i), { w: 0.6, p: [0.3, 1, 0.3] }); pen.draw(disc(r, ry, 0.06 + 0.012 * i, 0.2 - 0.008 * i), { w: 0.7, p: [0.3, 1, 0.3] }); });
  const rim = disc(1.04, ry);
  pen.draw(rim, { w: 1.15, round: 0.6, open: 0.03 }); pen.cover(rim, 1.6);
  pen.draw(hull([...disc(1.06, ry), ...disc(1.1, 0.06)]), { w: 1.7, round: 0.7, open: 0.05 }); pen.cover(hull([...rim, ...disc(1.1, 0.06)]), 1.6);
  // switch, then the plinth
  pen.draw(see.all(arc([-W + 0.24, y0 - 0.05, D - 0.2], X, Z, 0.1)), { w: 1 });
  pen.draw(see.all([[1.38, y0 - 0.05, 0.2], [1.38, y0 - 0.05, 0.92]]), { w: 0.7 });
  pen.draw(see.all([[1.29, y0 - 0.05, 0.56], [1.47, y0 - 0.05, 0.56]]), { w: 1.8, land: 2, lift: 3 });
  const top = (y) => bend([[-W, y, -D], [-W, y, D], [W, y, D], [W, y, -D]], 0.1, true), deck = see.all(top(0.08));
  pen.draw(deck, { w: 1.1, round: 0.5, open: 0.02 }); pen.cover(deck, 1.6);
  const box = hull([...deck, ...see.all(top(-0.22))]);
  pen.draw(see.all([[-W + 0.02, 0.04, D], [-W + 0.02, -0.2, D]]), { w: 0.9 });
  pen.draw(box, { w: 1.5, round: 0.6, open: 0 }); pen.cover(box, 1.6);
  for (const x of [-W + 0.3, W - 0.3]) pen.draw(see.all([[x - 0.12, -0.34, D - 0.05], [x + 0.12, -0.34, D - 0.05]]), { w: 2, land: 3, lift: 4 });
  return pen;
}

// The button goes down and the blades close and open.
function cameras(t, take) {
  const pen = sheet(4, take), press = visit(t, 0.08, 0.2, 0.62, 0.8), iris = 1 - 0.86 * visit(t, 0.22, 0.4, 0.46, 0.66), kick = settle(t, 0.4, 2) * 0.02;
  const see = eye({ yaw: -0.62 + kick, pitch: 0.3, far: 14, scale: 86, at: [204, 166] });
  const ring = (r, z, a = 0.33, b = 1.35) => see.all(arc([0, 0, z], X, Y, r, a, b, 56));
  const W = 1.62, H = 0.98, D = 0.36, nose = 1.05;
  const inner = 0.1 + 0.36 * iris, rim = 0.64, plate = ring(rim, nose - 0.12, 0, 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6 + 0.05 - iris * 0.07) * Math.PI * 2, b = a + 1.45, p = [Math.cos(a) * inner, Math.sin(a) * inner], q = [Math.cos(b) * rim, Math.sin(b) * rim], m = [(p[0] + q[0]) / 2 + Math.cos(a + 0.7) * 0.1, (p[1] + q[1]) / 2 + Math.sin(a + 0.7) * 0.1];
    pen.draw(see.all([0, 0.25, 0.5, 0.75, 1].map((u) => [0, 1].map((k) => (1 - u) ** 2 * p[k] + 2 * u * (1 - u) * m[k] + u * u * q[k]).concat(nose - 0.12))), { w: 0.85, p: [1.2, 0.9, 0.5], land: 2, within: ring(0.7, nose, 0, 1) });
  }
  pen.draw(ring(0.7, nose), { w: 0.85, round: 0.6, open: 0.05, lift: 24 });
  pen.draw(ring(0.88, nose), { w: 1.05, round: 0.75, open: 0.05, lift: 26 });
  pen.cover(ring(0.88, nose, 0, 1), 2.4);
  for (let i = 0; i < 9; i++) { const k = i / 8, a = (0.79 + 0.24 * k) * Math.PI * 2, c = [Math.cos(a) * 0.9, Math.sin(a) * 0.9]; pen.draw(line(see([...c, nose - 0.14]), see([...c, nose - 0.4])), { w: 0.5 + 0.4 * Math.sin(k * Math.PI), land: 3, lift: 6, sway: 0.4 }); }
  const barrel = hull([...ring(0.88, nose, 0, 1), ...ring(0.9, D, 0, 1)]);
  pen.draw(barrel, { w: 1.45, round: 0.9, open: 0.12, lift: 12 }); pen.cover(barrel, 2.4);
  const slab = (z) => bend([[-W, H, z], [-W, -H, z], [W, -H, z], [W, H, z]], 0.24, true), face = see.all(slab(D));
  pen.draw(ring(1.04, D), { w: 0.8, round: 0.7, open: 0.06 }); pen.cover(ring(1.04, D, 0, 1), 2);
  pen.draw(see.all(bend([[-W + 0.44, H - 0.08, D], [-W + 0.52, 0, D], [-W + 0.44, -H + 0.06, D]], 0.6)), { w: 0.8 });
  pen.draw(see.all(arc([W - 0.34, H - 0.34, D], X, Y, 0.11)), { w: 0.85 });
  const hump = (z) => bend([[-0.54, H, z], [-0.36, H + 0.42, z], [0.36, H + 0.42, z], [0.54, H, z]], 0.12), front = see.all(hump(D)), block = hull([...front, ...see.all(hump(-D * 0.8))]);
  pen.draw(front, { w: 1.1, over: 3 }); pen.cover([...front, front[0]]);
  pen.draw(block, { round: 0.6, w: 1.15, open: 0.05 }); pen.cover(block);
  const knob = (x, z, r, tall) => {
    const top = see.all(arc([x, H + tall, z], X, Z, r)), side = hull([...top, ...see.all(arc([x, H, z], X, Z, r))]);
    pen.draw(top, { w: 0.9, round: 0.5, open: 0 }); pen.cover(top); pen.draw(side, { round: 0.6, w: 1.2, open: 0 }); pen.cover(side);
  };
  knob(-1.2, 0.05, 0.19, 0.24 - 0.15 * press);
  knob(1.08, 0, 0.29, 0.2);
  pen.draw(face, { round: 0.55, w: 1.3, open: 0.02 }); pen.cover(face, 3);
  pen.draw(hull([...face, ...see.all(slab(-D))]), { round: 0.7, w: 1.4, open: 0.04 });
  return pen;
}

// Tipped at the wrist, a thin stream, and set down.
function kitchen(t, take) {
  const pen = sheet(75, take), tilt = visit(t, 0.04, 0.3, 0.7, 0.95), pour = visit(t, 0.27, 0.36, 0.68, 0.74);
  const tip = (p) => turn(p, [212, 160], -0.44 * tilt, [-18 * tilt, -22 * tilt]);
  const draw = (p, o) => pen.draw(tip(p), o), U = [1, 0], lipAt = tip([[119, 116]])[0];
  // cup
  pen.draw(arc([82, 212], U, [0, 0.26], 31, 0.55, 1.6), { w: 0.95, round: 0.4, open: 0 });
  if (pour > 0.02) {
    const top = lipAt, end = 176 + 42 * pour, x = top[0] - 5;
    pen.draw(curve([top[0], top[1]], [x, top[1] + 9], [x - 2, (top[1] + end) / 2], [x - 2, end]), { w: 0.95, p: [1.3, 0.8, 0.6, 0.9], sway: 0.5, lift: 4 });
  }
  pen.draw(curve([51, 213], [54, 238], [66, 252], [82, 254], [98, 252], [109, 238], [113, 213]), { w: 1.3, p: [0.7, 1, 1.5, 0.8] });
  pen.draw(curve([52, 222], [36, 219], [32, 232], [42, 241], [57, 239]), { w: 1 });
  pen.draw(curve([58, 260], [84, 262], [116, 259]), { w: 0.9, p: [0.3, 1.2, 0.2] });
  // kettle: lid, body, spout, handle
  draw(arc([232, 91], U, [0, 0.8], 8, 0.62, 1.7), { w: 1.15 });
  pen.cover(tip(arc([232, 91], U, [0, 0.8], 9)), 1);
  draw(curve([198, 112], [212, 102], [232, 99], [252, 102], [266, 112]), { w: 1 });
  draw(arc([232, 114], U, [0, 0.2], 37, 0.98, 1.54), { w: 0.95 });
  draw(curve([194, 113], [184, 150], [172, 196], [170, 232]), { w: 1.05, p: [0.8, 0.6, 1.1], over: 2 });
  draw(curve([270, 113], [281, 150], [293, 196], [296, 232]), { w: 1.6, p: [0.8, 1.3, 1.1], over: 2 });
  draw(arc([233, 233], [63, 0], [0, 17], 1, 0.985, 1.52), { w: 1.8, p: [0.9, 1.3, 0.8] });
  draw(arc([233, 224], [62, 0], [0, 16], 1, 0.02, 0.3), { w: 0.6 });
  draw(curve([198, 206], [203, 170], [210, 138]), { w: 0.55, p: [0.3, 1, 0.3] });
  const body = [[192, 111], [272, 111], [298, 236], [233, 252], [168, 236]];
  pen.cover(tip([...body, body[0]]), 1.6);
  draw(curve([174, 208], [150, 212], [139, 192], [146, 160], [146, 132], [134, 119], [120, 118]), { w: 1.2, p: [1.2, 1.1, 0.8, 0.7] });
  draw(curve([178, 188], [163, 194], [155, 184], [160, 160], [158, 128], [142, 109], [119, 111]), { w: 0.95, p: [0.9, 0.7, 0.9, 0.8] });
  draw(line([119, 110], [120, 119]), { w: 1 });
  draw(curve([274, 124], [300, 112], [330, 118], [339, 144], [330, 184], [318, 204]), { w: 2.5, p: [0.6, 1, 1.1, 0.7], lift: 8 });
  draw(curve([276, 136], [298, 127], [318, 130], [324, 146], [317, 180]), { w: 0.7 });
  if (tilt < 0.5) pen.draw(curve([178, 260], [236, 263], [304, 258]), { w: 1.1 * (1 - tilt * 1.6), p: [0.3, 1.4, 0.2] });
  return pen;
}

// Pushed out along the floor; the hose stretches and the body follows.
function cleaning(t, take) {
  const pen = sheet(82, take), swing = (d) => 0.5 - 0.5 * Math.cos(Math.PI * 4 * span(t, d, 1)), n = -0.42 * swing(0), b = -0.24 * swing(0.05);
  const see = eye({ yaw: 0.46, pitch: 0.3, far: 13, scale: 82, at: [214, 166] });
  const tubeRing = (c, u, v, r) => arc(c, u, v, r, 0, 1, 20);
  // floor head
  const head = (y, k = 0) => bend([[-1.98 + n + k, y, -0.3 + k], [-1.98 + n + k, y, 0.62 - k], [-1.56 + n - k, y, 0.62 - k], [-1.56 + n - k, y, -0.3 + k]], 0.1, true);
  // wand: a straight tube up to the grip
  const lo = [-1.7 + n, -0.66, 0.16], hi = [-0.72 + n * 0.8, 1.22, 0.16], dir = lo.map((v, i) => hi[i] - v), len = Math.hypot(...dir), D = dir.map((v) => v / len), S = [D[1], -D[0], 0];
  const on = (k, s = 0) => lo.map((v, i) => v + dir[i] * k + S[i] * s);
  const joint = hull(see.all([...tubeRing(on(0.46), S, Z, 0.075), ...tubeRing(on(0.53), S, Z, 0.075)]));
  pen.draw(joint, { w: 1, round: 0.5, open: 0 }); pen.cover(joint, 1.4);
  pen.draw(see.all([on(0, -0.045), on(1, -0.045)]), { w: 0.8 }); pen.draw(see.all([on(0, 0.045), on(1, 0.045)]), { w: 1.4 });
  pen.cover(see.all([on(0, -0.05), on(1, -0.05), on(1, 0.05), on(0, 0.05), on(0, -0.05)]), 1.4);
  const neck = hull(see.all([...tubeRing(on(-0.01), S, Z, 0.08), ...tubeRing([-1.76 + n, -0.78, 0.16], X, Z, 0.1)]));
  pen.draw(neck, { w: 1.1, round: 0.5, open: 0 }); pen.cover(neck, 1.4);
  const plate = see.all(head(-0.78, 0.05)), block = hull([...plate, ...see.all(head(-0.92))]);
  pen.draw(plate, { w: 0.8, round: 0.4, open: 0.03 }); pen.cover(plate, 1.6);
  pen.draw(block, { w: 1.6, round: 0.6, open: 0 }); pen.cover(block, 1.6);
  // grip and hose
  const g = hi, e = [g[0] + 0.55, g[1] + 0.12, 0.16], q = [0.52 + b, -0.12, 0.05], slack = (b - n) * 1.1;
  pen.draw(curve(...see.all([on(0.97), [g[0] + 0.12, g[1] + 0.2, 0.16], [g[0] + 0.34, g[1] + 0.25, 0.16], e])), { w: 2.3, p: [0.8, 1.1, 0.9], lift: 5 });
  const spine = curve(...see.all([e, [e[0] + 0.42, e[1] - 0.12 + slack * 0.2, 0.2], [e[0] + 0.66 - slack * 0.3, e[1] - 0.6, 0.3], [q[0] - 0.02 - slack * 0.4, q[1] + 0.62, 0.34], [q[0] - 0.24, q[1] + 0.26, 0.2], q]));
  const edge = (d) => spine.map((c, i) => { const a = spine[Math.max(0, i - 1)], z = spine[Math.min(spine.length - 1, i + 1)], l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; return [c[0] - ((z[1] - a[1]) / l) * d, c[1] + ((z[0] - a[0]) / l) * d]; });
  const up = edge(-6.5), under = edge(6.5);
  // ribs bow with the tube, close together, so the hose reads as round
  for (let i = 3; i < spine.length - 2; i += 3) pen.draw(curve(up[i], [spine[i + 1][0], spine[i + 1][1]], under[i]), { w: 0.62, p: [0.5, 1, 0.8], land: 2, lift: 3, sway: 0.15 });
  pen.draw(up, { w: 0.8, sway: 0.5 }); pen.draw(under, { w: 1.25, sway: 0.5 });
  pen.cover([...up, ...under.slice().reverse(), up[0]], 1.2);
  // body: a low rounded shell between two big wheels
  const c = [1.02 + b, -0.5, 0.56], R = 0.42, tyre = see.all(arc(c, X, Y, R)), roll = -b / R;
  pen.draw(see.all(arc(c, X, Y, 0.06)), { w: 0.9 });
  for (let i = 0; i < 5; i++) { const a = roll + (i * Math.PI * 2) / 5 + 0.4, f = (k) => [c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k, c[2]]; pen.draw(see.all([f(0.1), f(0.22)]), { w: 0.65, land: 2, lift: 2, sway: 0.2 }); }
  pen.draw(see.all(arc(c, X, Y, 0.26)), { w: 0.8, round: 0.4, open: 0 });
  pen.draw(see.all(arc(c, X, Y, R - 0.03, 0.4, 1.42)), { w: 1.9, round: 0.4, open: 0, lift: 18 });
  pen.cover(tyre, 1.6);
  const wheel = hull([...tyre, ...see.all(arc([c[0], c[1], 0.4], X, Y, R))]);
  pen.draw(wheel, { w: 1.2, round: 0.5, open: 0 }); pen.cover(wheel, 1.6);
  const castor = hull(see.all([...arc([0.2 + b, -0.8, 0.2], X, Y, 0.11), ...arc([0.2 + b, -0.8, 0.1], X, Y, 0.11)]));
  pen.draw(castor, { w: 1.5, round: 0.3, open: 0 }); pen.cover(castor, 1.4);
  const flank = see.all(shell3(b, 0.4));
  pen.draw(flank, { w: 0.95, p: [1, 0.7, 0.8, 0.9], over: 1 });
  for (let i = 0; i < 4; i++) pen.draw(see.all([[0.42 + i * 0.1 + b, -0.3 + i * 0.035, 0.4], [0.42 + i * 0.1 + b, -0.45 + i * 0.03, 0.4]]), { w: 0.8, land: 2, lift: 4, sway: 0.3 });
  pen.draw(see.all([[0.16 + b, -0.58, 0.4], [0.6 + b, -0.56, 0.4]]), { w: 0.6 });
  // carrying handle over the top
  pen.draw(curve(...see.all([[0.72 + b, 0.04, 0], [0.8 + b, 0.22, 0], [1.06 + b, 0.24, 0], [1.22 + b, 0.02, 0]])), { w: 1.7, p: [0.9, 1, 1.1, 0.9], lift: 5 });
  pen.cover([...flank, flank[0]], 1.6);
  const all = hull([...flank, ...see.all(shell3(b, -0.4))]);
  pen.draw(all, { w: 1.35, round: 0.65, open: 0.04 });
  pen.draw(see.all([[0.5 + b, -0.93, 0.62], [1.5 + b, -0.93, 0.62]]), { w: 0.9, p: [0.3, 1.2, 0.2] });
  return pen;
}
// The vacuum's side profile at depth z.
const shell3 = (b, z) => bend([[0.12, -0.8], [0.12, -0.4], [0.5, -0.04], [1.24, 0.0], [1.6, -0.36], [1.58, -0.8]].map(([x, y]) => [x + b, y, z]), 0.3);

// Numerals as a hand writes them, in a box one unit high.
const NUMERAL = {
  0: [curve([0.32, 0.98], [0.06, 0.8], [0.02, 0.4], [0.24, 0.02], [0.5, 0.2], [0.56, 0.66], [0.32, 0.98])],
  6: [curve([0.48, 0.94], [0.2, 0.78], [0.05, 0.36], [0.22, 0.03], [0.5, 0.14], [0.5, 0.42], [0.28, 0.52], [0.07, 0.34])],
  7: [curve([0.02, 0.93], [0.3, 0.96], [0.58, 0.95]), curve([0.58, 0.95], [0.36, 0.5], [0.24, 0])],
  8: [curve([0.48, 0.84], [0.28, 0.98], [0.1, 0.82], [0.26, 0.56], [0.52, 0.28], [0.3, 0.02], [0.05, 0.22], [0.28, 0.54], [0.49, 0.8])],
  9: [curve([0.52, 0.8], [0.32, 0.98], [0.08, 0.8], [0.14, 0.52], [0.4, 0.52], [0.53, 0.8]), curve([0.54, 0.86], [0.52, 0.4], [0.42, 0])],
};

// The ring of a wall thermostat turns up two degrees, and back.
function smarthome(t, take) {
  const pen = sheet(93, take), heat = 2 * visit(t, 0.06, 0.4, 0.62, 0.94), shown = String(68 + Math.round(heat)), spin = heat * 0.09;
  const see = eye({ yaw: 0.62, pitch: 0.2, far: 13, scale: 91, at: [204, 151] });
  const F = 0.56, ring = (r, z, a = 0, b = 1) => see.all(arc([0, 0, z], X, Y, r, a, b, 72)), polar = (r, a, z) => [Math.cos(a * Math.PI * 2) * r, Math.sin(a * Math.PI * 2) * r, z];
  // the reading
  [...shown].forEach((n, i) => { for (const stroke of NUMERAL[n]) pen.draw(see.all(stroke.map(([x, y]) => [-0.36 + i * 0.4 + x * 0.52, -0.24 + y * 0.52, F - 0.05])), { w: 1.35, land: 3, lift: 6, sway: 0.4 }); });
  // the scale runs over the top, from low on the left to low on the right; it is inked darker up to the setting
  const n = 27, at = (k) => 0.64 - 0.78 * k, set = 0.46 + heat * 0.115;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), a = at(k), on = k < set; pen.draw(see.all([polar(0.86, a, F - 0.05), polar(0.72, a, F - 0.05)]), { w: on ? 1.05 : 0.5, land: 2, lift: 4, sway: 0.15 }); }
  pen.draw(see.all([polar(0.9, at(set), F - 0.05), polar(0.58, at(set), F - 0.05)]), { w: 2.1, land: 2, lift: 4, sway: 0.15 });
  // glass, bezel, and the cut edge that the fingers turn
  pen.draw(ring(0.96, F, 0.33, 1.35), { w: 0.8, round: -0.4, open: 0, lift: 22 });
  const front = ring(1.13, F);
  pen.draw(ring(1.13, F, 0.33, 1.35), { w: 1.1, round: 0.7, open: 0.04, lift: 26 }); pen.cover(front, 2.2);
  const cuts = 64;
  for (let i = 0; i < cuts; i++) {
    const a = (((i / cuts - spin) % 1) + 1) % 1;
    // seen only on the near flank, lighter where it turns up to the light
    if (a > 0.3 && a < 0.72) pen.draw(see.all([polar(1.14, a, F - 0.08), polar(1.14, a, F - 0.27)]), { w: 0.45 + 0.75 * span(a, 0.42, 0.7), land: 2, lift: 4, sway: 0.2 });
  }
  const barrel = hull([...front, ...ring(1.13, 0.24)]);
  pen.draw(barrel, { w: 1.4, round: 0.8, open: 0.05, lift: 12 }); pen.cover(barrel, 2.2);
  const neck = hull(ring(1.0, 0.24).concat(ring(1.0, 0.05)));
  pen.draw(neck, { w: 1.2, round: 0.6, open: 0 }); pen.cover(neck, 2);
  // the plate on the wall
  const plate = (z) => bend([[-1.36, 1.3, z], [-1.36, -1.3, z], [1.36, -1.3, z], [1.36, 1.3, z]], 0.3, true), face = see.all(plate(0.05));
  pen.draw(face, { w: 0.9, round: 0.55, open: 0.03 }); pen.cover(face, 1.8);
  pen.draw(hull([...face, ...see.all(plate(-0.06))]), { w: 1.4, round: 0.7, open: 0.04 });
  return pen;
}

// The antennas fold down, then stand up one after another.
function networking(t, take) {
  const pen = sheet(104, take), see = eye({ yaw: 0.5, pitch: 0.4, far: 13, scale: 90, at: [200, 206] });
  const W = 1.62, D = 0.78, T = 0.4, down = span(t, 0.02, 0.2);
  const lean = [-0.26, -0.08, 0.09, 0.27], xs = [-1.26, -0.44, 0.42, 1.24];
  const plate = (y, k = 0) => bend([[-W + k, y, -D + k], [-W + k, y, D - k], [W - k, y, D - k], [W - k, y, -D + k]], 0.26, true);
  const top = see.all(plate(T)), side = hull([...top, ...see.all(plate(0.02, 0.04))]);
  // folded, an antenna lies along the back edge; it hides nothing on the box, so the box comes first
  const poles = xs.map((x, i) => {
    const up = 1 - down + span(t, 0.3 + i * 0.12, 0.52 + i * 0.12), over = settle(t, 0.5 + i * 0.1, 3, 6) * 0.1;
    const a = lean[i] * up + 1.5 * (1 - up) * (i < 2 ? 1 : 1) + over, z = -D - 0.08, L = 1.72;
    const dir = [Math.sin(a), Math.cos(a)], nrm = [Math.cos(a), -Math.sin(a)], p = (d, s) => see([x + dir[0] * d + nrm[0] * s, 0.24 + dir[1] * d + nrm[1] * s, z]);
    return { p, L };
  });
  for (let i = 0; i < 5; i++) { const x = -1.1 + i * 0.22; pen.draw(see.all([[x, 0.2, D + 0.01], [x + 0.07, 0.2, D + 0.01]]), { w: 1.5, land: 1, lift: 2, sway: 0.2 }); }
  for (let i = 0; i < 5; i++) pen.draw(see.all([[0.42 + i * 0.2, T, -0.36], [0.26 + i * 0.2, T, 0.2]]), { w: 0.7, sway: 0.4 });
  pen.draw(top, { w: 1, round: 0.5, open: 0.03 }); pen.cover(top, 1.8);
  pen.draw(side, { w: 1.55, round: 0.6, open: 0 }); pen.cover(side, 1.8);
  for (const { p, L } of poles) {
    pen.draw(bend([p(0.24, -0.05), p(L, -0.075), p(L, 0.075), p(0.24, 0.05)], 7), { w: 1.15, p: [0.8, 0.8, 1.2, 1.5], sway: 0.6 });
    pen.draw([p(0.24, -0.09), p(0.24, 0.09)], { w: 1.2, land: 2, lift: 3, sway: 0.2 });
    pen.draw([p(0, -0.08), p(0.23, -0.08)], { w: 0.9 }); pen.draw([p(0, 0.08), p(0.23, 0.08)], { w: 1.3 });
    pen.cover([p(0, -0.09), p(L, -0.08), p(L, 0.08), p(0, 0.09), p(0, -0.09)], 1.6);
  }
  const f = see.all([[-W + 0.3, -0.05, D], [W - 0.2, -0.05, D]]);
  pen.draw(curve(f[0], [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2 + 3], f[1]), { w: 1, p: [0.3, 1.2, 0.2] });
  return pen;
}

// Trigger in, the bit turns, trigger out.
function tools(t, take) {
  const pen = sheet(113, take), pull = visit(t, 0.04, 0.12, 0.76, 0.86), turned = ease(Math.min(1, t / 0.92)) * 6, kick = pull * Math.sin(t * 90) * 0.006 + settle(t, 0.78, 1.5) * 0.03;
  const see = eye({ yaw: -0.52 + kick * 0.4, pitch: 0.24, far: 13, scale: 101, at: [170 - 2.5 * pull + kick * 60, 96] });
  const ring = (x, r, a = 0, b = 1) => see.all(arc([x, 0, 0], Z, Y, r, a, b));
  // A turned part between two rings: its near end, then its outline.
  const turnedPart = (parts, o = {}, end = {}) => {
    const near = ring(...parts.at(-1)), all = hull(parts.flatMap((q) => ring(...q)));
    pen.draw(near, { w: 0.85, round: 0.5, open: 0.03, ...end }); pen.cover(near, 1.8);
    pen.draw(all, { w: 1.25, round: 0.75, open: 0.06, ...o }); pen.cover(all, 1.8);
  };
  // bit: two edges and the flute winding along it
  const x0 = 1.12, x1 = 1.92, r = 0.052, ph = turned % 1, at = (x, y) => see([x, y, 0]);
  for (let i = -1; i < 5; i++) { const a = x0 + (i + ph) * 0.17, b = a + 0.12; if (a > x0 - 0.02 && b < x1 - 0.06) pen.draw([at(a, -r), at(b, r)], { w: 1.35, land: 2, lift: 3, sway: 0.2 }); }
  pen.draw([at(x0, r), at(x1 - 0.07, r)], { w: 0.65, sway: 0.3 });
  pen.draw([at(x0, -r), at(x1 - 0.07, -r)], { w: 1.05, sway: 0.3 });
  pen.draw([at(x1 - 0.07, r), at(x1 + 0.02, 0), at(x1 - 0.07, -r)], { w: 0.9, land: 2, lift: 3, sway: 0.2 });
  // chuck, with the grooves that show it turning
  const hold = (n, xa, ra, xb, rb, off, o) => { for (let i = 0; i < n; i++) { const a = ((i + off) / n) * Math.PI * 2, f = (q) => [Math.cos(a) * q, Math.sin(a) * q]; if (Math.cos(a) > -0.1) pen.draw([see([xa, f(ra)[1], f(ra)[0]]), see([xb, f(rb)[1], f(rb)[0]])], { w: 0.75, land: 2, lift: 4, sway: 0.2, ...o }); } };
  const nose = ring(1.1, 0.13);
  pen.draw(nose, { w: 0.85 }); pen.cover(nose, 1.4);
  hold(9, 0.98, 0.215, 0.72, 0.265, (turned * 2) % 1);
  turnedPart([[0.64, 0.28], [0.96, 0.24], [1.1, 0.13]], { w: 1.3 }, { w: 0.01 });
  turnedPart([[0.5, 0.37], [0.62, 0.34]], { w: 1.2 });
  // housing: seam and vents on the side toward us
  for (let i = 0; i < 5; i++) { const x = -0.92 + i * 0.12; pen.draw(see.all(arc([x, 0, 0], Z, Y, 0.45, -0.02, 0.1)), { w: 0.95, land: 3, lift: 5, sway: 0.4 }); }
  pen.draw(see.all([[-0.24, 0.1, 0.44], [0.4, 0.09, 0.42]]), { w: 0.6, p: [0.3, 1, 0.3] });
  pen.draw(see.all([[-0.2, 0.0, 0.45], [0.14, 0.0, 0.44]]), { w: 0.5, p: [0.3, 1, 0.3] });
  // where the handle leaves the housing the underside is open, so the outline stops there
  const housing = hull([[-1.2, 0.26], [-1.1, 0.38], [-0.9, 0.45], [0.2, 0.46], [0.48, 0.41]].flatMap((q) => ring(...q)));
  const root = see.all([[-0.38, -0.3, 0.2], [0.24, -0.3, 0.2], [0.2, -0.75, 0.2], [-0.42, -0.75, 0.2], [-0.38, -0.3, 0.2]]), front = ring(0.48, 0.41);
  pen.draw(front, { w: 0.85, round: 0.5, open: 0.03 }); pen.cover(front, 1.8);
  pen.cover(root, 0); pen.draw(housing, { w: 1.4, round: 0.7, open: 0.05 }); pen.covers.pop(); pen.cover(housing, 0.6);
  // trigger, handle, battery
  const px = -0.09 * pull, trig = hull(see.all([[0.18, -0.44, 0.09], [0.37 + px, -0.47, 0.09], [0.34 + px, -0.72, 0.09], [0.14, -0.78, 0.09], [0.37 + px, -0.47, -0.09], [0.34 + px, -0.72, -0.09]]));
  pen.draw(trig, { w: 1.3, round: 0.5, open: 0 }); pen.cover(trig, 1.4);
  const h = (z) => [[-0.42, -0.36, z], [-0.46, -0.8, z], [-0.64, -1.24, z], [-0.14, -1.24, z], [0.06, -0.8, z], [0.2, -0.4, z]];
  for (let i = 0; i < 6; i++) { const y = -0.66 - i * 0.09, d = -0.05 * i; pen.draw(see.all(bend([[-0.36 + d, y, 0.21], [-0.22 + d, y - 0.035, 0.21], [-0.06 + d, y, 0.21]], 0.2)), { w: 0.6, lift: 8 }); }
  pen.draw(see.all(bend(h(0.2).slice(3), 0.3)), { w: 1.15, over: 2 });
  pen.draw(see.all(bend(h(0.2).slice(0, 3), 0.3)), { w: 1.15, over: 2 });
  pen.draw(see.all(bend(h(-0.12).slice(3), 0.3)).map(([x, y]) => [x + 1, y]), { w: 1.4 });
  const grip = see.all([...h(0.2), h(0.2)[0]]);
  pen.cover(hull([...see.all(h(0.2).slice(2, 5)), ...see.all(h(-0.12).slice(3, 5))]), 1.6); pen.cover(grip, 1.6);
  const top = (y, k = 0) => bend([[-0.82 + k, y, -0.3 + k], [-0.82 + k, y, 0.32 - k], [0.16 - k, y, 0.32 - k], [0.16 - k, y, -0.3 + k]], 0.12, true), lid = see.all(top(-1.22, 0.04));
  pen.draw(lid, { w: 0.9, round: 0.4, open: 0 }); pen.cover(lid, 1.6);
  pen.draw(see.all(bend([[-0.82, -1.36, 0.2], [-0.82, -1.36, 0.32], [0.16, -1.36, 0.32], [0.16, -1.36, -0.2]], 0.12)), { w: 0.7 });
  pen.draw(see.all([[-0.1, -1.47, 0.32], [0.02, -1.47, 0.32]]), { w: 1.4, land: 2, lift: 3 });
  const pack = hull([...lid, ...see.all(top(-1.32)), ...see.all(top(-1.6, 0.02))]);
  pen.draw(pack, { w: 1.6, round: 0.6, open: 0 });
  pen.draw(see.all([[-0.86, -1.66, 0.36], [0.2, -1.66, 0.36], ]), { w: 0.9, p: [0.3, 1.2, 0.2] });
  return pen;
}

// A cushion plumped up off the seat and dropped back, with a bounce.
function furniture(t, take) {
  const pen = sheet(131, take), up = visit(t, 0.06, 0.26, 0.38, 0.5), dip = settle(t, 0.46, 2.6) * 0.045, lift = 0.34 * up + dip;
  const see = eye({ yaw: 0.58, pitch: 0.3, far: 13, scale: 92, at: [200, 168] });
  // A block: outline, then the three edges that meet at the corner nearest us.
  const block = (x0, x1, y0, y1, z0, z1, o = {}) => {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const all = bend(hull(see.all(c)).slice(0, -1), o.r ?? 7, true);
    pen.draw(all, { w: 1.3, round: 0.7, open: 0.04, ...o });
    pen.draw(see.all([[x0, y1, z1], [x1, y1, z1]]), { w: 0.75, sway: 0.4 });
    pen.draw(see.all([[x0, y1, z1], [x0, y0, z1]]), { w: 0.75, sway: 0.4 });
    pen.draw(see.all([[x0, y1, z1], [x0, y1, z0]]), { w: 0.75, sway: 0.4 });
    pen.cover(all, 1.6);
  };
  // nearest first: left arm, cushion, seat, right arm, back, legs
  block(-1.2, -0.9, -0.5, 0.5, -0.72, 0.72);
  const cu = see.all(bend([[-0.88, 0.12 + lift, 0.7], [0.88, 0.12 + lift, 0.7], [0.88, 0.12 + lift, -0.5], [-0.88, 0.12 + lift, -0.5]], 0.1, true));
  block(-0.88, 0.88, 0.12 + lift, 0.36 + lift, -0.5, 0.7, { w: 1.25, r: 11 });
  pen.draw(see.all(curve([-0.7, 0.36 + lift, 0.7], [0, 0.4 + lift, 0.7], [0.7, 0.36 + lift, 0.7])), { w: 0.5, p: [0.3, 1, 0.3] });
  void cu;
  block(-0.9, 0.9, -0.5, 0.12, -0.72, 0.72);
  block(0.9, 1.2, -0.5, 0.5, -0.72, 0.72);
  block(-0.86, 0.86, 0.12, 1.0, -0.5, -0.3, { r: 12 });
  block(-1.2, 1.2, -0.5, 1.15, -0.95, -0.5);
  for (const [x, z] of [[1.05, -0.8], [-1.05, 0.58], [1.05, 0.58], [-1.05, -0.8]]) {
    pen.draw(see.all([[x, -0.5, z], [x * 0.96, -0.82, z]]), { w: 1.5, land: 2, lift: 3, sway: 0.3 });
  }
  pen.draw(curve(...see.all([[-1.3, -0.84, 0.9], [0, -0.88, 1.1], [1.3, -0.84, 0.9]])), { w: 0.9, p: [0.3, 1.2, 0.2] });
  return pen;
}

// The flaps lift, something comes up out of the box to look, and it all closes again.
function other(t, take) {
  const pen = sheet(137, take), open = visit(t, 0.06, 0.3, 0.68, 0.92), rise = visit(t, 0.2, 0.46, 0.5, 0.74) * 0.6;
  const see = eye({ yaw: 0.55, pitch: 0.32, far: 13, scale: 84, at: [196, 148] });
  const W = 0.95, D = 0.7, top = 0.4, bottom = -0.75, a = 1.95 * open, hinge = (z, s) => (d) => [0, 0, 0].map((_, i) => i).length && [0, top + Math.sin(a) * d, z + s * -Math.cos(a) * d];
  const flap = (z, s, len) => {
    const at = (x, d) => [x, top + Math.sin(a) * d, z - s * Math.cos(a) * d];
    return see.all(bend([at(-W, 0), at(W, 0), at(W - 0.05, len), at(-W + 0.05, len)], 0.06, true));
  };
  void hinge;
  const front = flap(D, 1, D), back = flap(-D, -1, D);
  pen.draw(front, { w: 1.25, round: 0.5, open: 0 }); pen.cover(front, 1.6);
  const c = [[-W, bottom, -D], [W, bottom, -D], [W, top, -D], [-W, top, -D], [-W, bottom, D], [W, bottom, D], [W, top, D], [-W, top, D]];
  const body = hull(see.all(c)), mouth = see.all([[-W, top, D], [W, top, D], [W, top, -D], [-W, top, -D]]);
  pen.draw(mouth, { w: 0.9, round: 0.3, open: 0 });
  pen.draw(see.all([[-W, top, D], [-W, bottom, D]]), { w: 0.8, sway: 0.4 });
  pen.draw(see.all([[-W, top, D], [-W, top, -D]]), { w: 0.8, sway: 0.4 });
  // tape and a hand hole on the side toward us
  pen.draw(see.all(curve([-0.28, top, D], [-0.28, 0.05, D], [-0.28, -0.3, D])), { w: 0.55, p: [0.3, 1, 0.5] });
  pen.draw(see.all(bend([[-0.55, -0.35, D], [-0.1, -0.35, D], [-0.1, -0.55, D], [-0.55, -0.55, D]], 0.08, true)), { w: 0.8, round: 0.3, open: 0 });
  pen.draw(see.all(bend([[0.25, 0.12, D], [0.75, 0.12, D]], 0.05)), { w: 0.55, p: [0.3, 1, 0.3] });
  pen.draw(see.all([[-W, -0.55, D], [-W, -0.55, -D]]), { w: 0.6, p: [0.3, 1, 0.3] });
  pen.draw(body, { w: 1.4, round: 0.7, open: 0.04 });
  pen.cover(body, 1.6, open > 0.05 ? mouth : null);
  // the thing in the box: a round lamp shade on a short stem
  if (rise > 0.01) {
    const y = top - 0.5 + rise * 1.4;
    pen.draw(see.all(arc([0, y + 0.3, 0], X, Y, 0.34)), { w: 1.2, round: 0.6, open: 0 });
    pen.draw(see.all(arc([0, y + 0.3, 0], X, Z, 0.34, 0.1, 0.5)), { w: 0.6, sway: 0.3 });
    pen.draw(see.all([[0, y - 0.2, 0], [0, y - 0.04, 0]]), { w: 1.2, land: 2, lift: 3 });
  }
  pen.draw(back, { w: 1.25, round: 0.5, open: 0 });
  return pen;
}

// seconds: how long the movement takes.
export const DRAWINGS = {
  cars: { draw: cars, seconds: 2.8 },
  phones: { draw: phones, seconds: 2.4 },
  computers: { draw: computers, seconds: 2.3 },
  tv: { draw: tv, seconds: 3.2 },
  audio: { draw: audio, seconds: 1.8 },
  dj: { draw: dj, seconds: 3.6 },
  cameras: { draw: cameras, seconds: 1.6 },
  kitchen: { draw: kitchen, seconds: 3 },
  cleaning: { draw: cleaning, seconds: 3 },
  smarthome: { draw: smarthome, seconds: 3.2 },
  networking: { draw: networking, seconds: 2.4 },
  tools: { draw: tools, seconds: 2 },
  furniture: { draw: furniture, seconds: 2.4 },
  other: { draw: other, seconds: 2.6 },
};
