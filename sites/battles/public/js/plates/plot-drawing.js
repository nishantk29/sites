// Midway as the plotters saw it: a chart on lit glass, painted wooden ships, and grease pencil for what happened.
// Units are a hundredth of the picture's height, on the table as seen from above and a little to the south.
export const HEIGHT = 100;

// Block letters a plotter would write, one unbroken stroke per list, in a box 4 wide and 6 tall.
const LETTERS = { A: [[[0, 6], [2, 0], [4, 6]], [[0.8, 4], [3.2, 4]]], K: [[[0, 0], [0, 6]], [[3.8, 0], [0.2, 3.4], [4, 6]]], G: [[[3.9, 1.2], [2.6, 0], [0.9, 0.5], [0, 3], [1, 5.6], [2.8, 6], [4, 5], [4, 3.4], [2.4, 3.4]]], I: [[[0.4, 0], [0.4, 6]]], S: [[[3.8, 1], [2.2, 0], [0.4, 0.9], [0.7, 2.5], [3.3, 3.5], [3.9, 5], [2, 6], [0, 5.1]]], O: [[[2, 0], [0.4, 1.2], [0, 3.2], [0.8, 5.4], [2.2, 6], [3.6, 5], [4, 2.8], [3.4, 0.8], [2, 0]]], R: [[[0, 6], [0, 0], [2.8, 0.1], [3.8, 1.5], [2.8, 3.1], [0.1, 3.2]], [[1.8, 3.2], [4, 6]]], Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [1.9, 6]]], U: [[[0, 0], [0.1, 4.4], [1.4, 6], [3, 5.8], [3.9, 4.4], [4, 0]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3.1], [4, 2.9]]], M: [[[0, 6], [0.4, 0], [2.2, 4], [4, 0], [4.4, 6]]], D: [[[0, 0], [0, 6], [2.4, 5.8], [4, 3.6], [3.6, 1.2], [1.8, 0], [0, 0]]], W: [[[0, 0], [1, 6], [2.2, 2], [3.4, 6], [4.4, 0]]], 1: [[[0.6, 1.2], [2, 0], [2, 6]]], 0: [[[2, 0], [0.4, 1.4], [0.2, 4], [1.6, 6], [3.2, 5.2], [3.8, 2.6], [3, 0.6], [2, 0]]], 2: [[[0.2, 1.4], [1.6, 0], [3.4, 0.6], [3.4, 2.2], [0.2, 6], [3.9, 5.9]]], ':': [[[1, 2], [1.1, 2.3]], [[1, 4.6], [1.1, 4.9]]] };

export const write = (text, x, y, size) => { const out = []; let at = x; for (const ch of text) { for (const line of LETTERS[ch] ?? []) out.push(line.map(([u, v]) => [at + u * size / 6, y + v * size / 6])); at += (ch === 'I' ? 2 : ch === ':' ? 2.6 : ch === ' ' ? 3 : 5.6) * size / 6; } return out; };

const ring = (x, y, r, turns = 1.12, from = -1.9) => Array.from({ length: 34 }, (_, i) => { const a = from + (i / 33) * turns * Math.PI * 2, k = r * (1 + 0.05 * Math.sin(a * 2.3)); return [x + Math.cos(a) * k * 1.55, y + Math.sin(a) * k * 0.8]; });

/** Where everything stands. Heading is measured on the table, in radians, with 0 to the east. */
export function layoutFor(W) {
  const wide = W > 200, ship = (name, x, y, heading, kind, hit) => ({ name, x, y, heading, kind, hit, size: wide ? 1.32 : 0.92 });
  const japan = wide ? [ship('KAGA', 44, 64, 0.42, 0, 5.2), ship('AKAGI', 102, 42, 0.36, 0, 5.9), ship('SORYU', 116, 76, 0.46, 0, 6.6), ship('HIRYU', 52, 20, 0.3, 0, 0)] : [ship('KAGA', 27, 72, 0.5, 0, 5.2), ship('AKAGI', 46, 47, 0.42, 0, 5.9), ship('SORYU', 80, 78, 0.55, 0, 6.6), ship('HIRYU', 24, 24, 0.36, 0, 0)];
  const america = wide ? [ship('', W - 26, 30, 3.5, 1, 0), ship('', W - 38, 55, 3.5, 1, 0), ship('', W - 63, 21, 3.5, 1, 0)] : [ship('', W - 16, 24, 3.5, 1, 0)];
  return { wide, ships: [...japan, ...america], home: wide ? { x: W - 52, y: 38 } : { x: W - 20, y: 28 }, atoll: wide ? { x: W - 84, y: 80 } : { x: W - 18, y: 92 } };
}

/** The pencil marks: { points, tint: 'pale' | 'red', when, long } in the order they are made. */
export function marks(W) {
  const plan = layoutFor(W), out = [], size = plan.wide ? 4.4 : 4;
  const mark = (points, tint, when, long = 0.4, weight = 0.5) => out.push({ points, tint, when, long, weight });
  plan.ships.forEach((s, i) => {
    if (s.kind) return;
    // The course each ship had sailed, dashed, then its name.
    const c = Math.cos(s.heading), d = Math.sin(s.heading) * 0.8;
    for (let k = 0; k < 3; k++) mark([[s.x - c * (17 + k * 4.4) * s.size, s.y - d * (17 + k * 4.4) * s.size], [s.x - c * (19.4 + k * 4.4) * s.size, s.y - d * (19.4 + k * 4.4) * s.size]].map(([x, y]) => [x, y]), 'pale', 0.4 + i * 0.35 + (3 - k) * 0.1, 0.1, 0.42);
    let t = 0.9 + i * 0.4; for (const line of write(s.name, s.x - 5, s.y + 8.6 * s.size, size)) { mark(line, 'pale', t, 0.12); t += 0.08; }
    if (s.hit) { mark(ring(s.x, s.y - 1, 11.5 * s.size), 'red', s.hit + 0.5, 0.7, 0.85); }
  });
  // The flight out from the American carriers, one line for each ship struck.
  plan.ships.filter((s) => s.hit).forEach((s, i) => { const { x, y } = plan.home, n = 26; for (let k = 2; k < n - 8; k += 2) { const p = (u) => [x + (s.x - x) * u, y + (s.y - 3 - y) * u - Math.sin(u * Math.PI) * (6 - i * 5)]; mark([p(k / n), p((k + 1.1) / n)], 'pale', 2.4 + i * 0.3 + (k / n) * 2, 0.08, 0.36); } });
  if (plan.wide) { let t = 7.6; for (const line of write('1022', W - 37, 72, 8.4)) { mark(line, 'red', t, 0.2, 0.85); t += 0.2; } mark([[W - 38, 84.4], [W - 24, 83.6], [W - 8, 84.2]], 'red', t, 0.2, 0.7); }
  let t = 0.2; for (const line of write('MIDWAY', plan.atoll.x + 7, plan.atoll.y - 2.4, plan.wide ? 3.6 : 3)) { if (plan.wide) mark(line, 'pale', t, 0.1, 0.42); t += 0.07; }
  return out;
}

/** The dive bombers: three flights, each to its own ship, coming down steeply and pulling away. */
export function flights(W) {
  const plan = layoutFor(W), out = [];
  plan.ships.filter((s) => s.hit).forEach((s, i) => { for (let k = 0; k < 5; k++) out.push({ from: plan.home, to: s, start: 2.2 + i * 0.35, hit: s.hit + k * 0.13, slot: k, bend: 6 - i * 5 }); });
  return out;
}

/** Where one bomber is at time t: { x, y, high, turn, seen }. */
export function bomberAt(f, t) {
  const u = (t - f.start) / (f.hit - f.start), side = [0, -1, 1, -2, 2][f.slot], back = Math.abs(side) * 4.4;
  if (u < 0 || u > 1.55) return { x: 0, y: 0, high: 0, turn: 0, seen: 0 };
  const dx = f.to.x - f.from.x, dy = f.to.y - 3 - f.from.y, len = Math.hypot(dx, dy), spread = 1 - 0.75 * Math.max(0, Math.min(1, (u - 0.7) / 0.3));
  const at = (v) => [f.from.x + dx * v - (dx / len) * back * spread - (dy / len) * side * 4 * spread, f.from.y + dy * v - Math.sin(Math.min(1, v) * Math.PI) * f.bend - (dy / len) * back * spread + (dx / len) * side * 4 * spread];
  const [x, y] = at(u), [px, py] = at(u - 0.01), dive = Math.max(0, Math.min(1, (u - 0.72) / 0.28)), away = Math.max(0, u - 1) / 0.55;
  return { x, y, high: u <= 1 ? 13 * Math.min(1, u * 6) * (1 - 0.72 * dive * dive) : 3.6 + 12 * away, turn: Math.atan2((y - py) / 0.8, x - px), seen: Math.min(1, u * 8) * (1 - Math.max(0, away - 0.6) / 0.4) };
}
