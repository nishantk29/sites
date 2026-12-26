// Where everything stands on the plate, in plate units, for a wide box and for a tall one. No drawing here, so it can be tested.
const DEG = Math.PI / 180;
export const WIDE = {
  size: [12.8, 4.9],
  magnet: [-4.95, 0.58], cables: [-2.42, 0.53], dial: [-0.08, 0.65], meter: [2.1, 0.53], switch: [4.1, 0.59], socket: [5.72, 0.53],
  labels: [[-4.95, -1.72], [-2.42, -1.72], [-0.08, -1.72], [2.1, -1.72], [4.2, -1.72]], label: [1.0, 0.4],
};
export const TALL = {
  size: [5, 9.5],
  magnet: [-1.12, 3.4], cables: [1.2, 1.72], dial: [-1.3, -0.02], meter: [1.28, -1.62], switch: [-1.15, -3.12], socket: [1.35, -4.1],
  labels: [[1.33, 3.72], [-1.25, 1.72], [1.1, 0.02], [-1.15, -1.62], [1.2, -2.98]], label: [1.0, 0.36],
};
export const PARTS = ['magnet', 'cables', 'dial', 'meter', 'switch'];
export const REACH = { magnet: 1.19, cables: 0.98, dial: 0.8, meter: 0.8, switch: 0.86, socket: 0.42 };
// Down a page the cable runs on beneath each part, so no end of it shows.
const UNDER = { magnet: 0.5, cables: 0.3, dial: 0.7, meter: 0.7, switch: 0.4, socket: 0.3 };
export const CABLES = [[0, 0.5], [-0.56, -0.38], [0.56, -0.38]];
export const COILS = Array.from({ length: 6 }, (_, k) => [Math.cos(k * 60 * DEG), Math.sin(k * 60 * DEG)]);

/** One part on its own, filling a 3 by 2 picture unless `size` says otherwise. The others stand far away on each side, so its copper still runs through. */
export function closeUp(name, size = [3.9, 2.6]) {
  const layout = { size, labels: [], label: [0, 0], alone: name }, all = [...PARTS, 'socket'], at = all.indexOf(name);
  all.forEach((p, i) => (layout[p] = i === at ? [0, name === 'cables' ? -0.05 : 0] : [(i - at) * 40, 0]));
  return layout;
}

export const layoutFor = (w, h) => (w / h > 1.25 ? WIDE : TALL);

/** Plate units to a percentage of the box, from its top left corner. The plate is centred and always fits. */
export function toPercent([x, y], layout, w, h) {
  const unit = Math.min(w / layout.size[0], h / layout.size[1]);
  return { x: 50 + (x * unit * 100) / w, y: 50 - (y * unit * 100) / h };
}
const named = (layout) => PARTS.map((name, i) => ({ name, ...toPercent(layout[name], layout, ...layout.size), label: toPercent(layout.labels[i], layout, ...layout.size) }));
/** The middle of each part and of the clear space kept for its name, in the order of the five sections. */
export const POINTS = { wide: named(WIDE), tall: named(TALL) };

/**
 * The whole front page as one plate. `spots` says where each part and the socket stand, `clear` lists the blocks of words
 * [x, y, half width, half height] the filings keep off, and `gutter`, on a phone, is where the copper runs past the words.
 */
export const pagePlate = ({ size, spots, clear, gutter = null }) => ({ size, ...spots, labels: [], label: [0, 0], clear, gutter, page: true });

const cubic = (a, c, d, b, steps) => Array.from({ length: steps + 1 }, (_, k) => { const t = k / steps, s = 1 - t; return [0, 1].map((n) => s * s * s * a[n] + 3 * s * s * t * c[n] + 3 * s * t * t * d[n] + t * t * t * b[n]); });
/** A bend that leaves `a` and reaches `b` straight up and down. */
const drop = (a, b, steps) => { const mid = (a[1] + b[1]) / 2; return cubic(a, [a[0], mid - 0.35], [b[0], mid + 0.35], b, steps); };
/** Down a page: straight from part to part, or out to the gutter, past the words, and back. */
function downPage(a, b, { gutter, clear }) {
  if (gutter == null) return drop(a, b, 90);
  const words = clear.find(([, y]) => y < a[1] && y > b[1]);
  if (!words) return drop(a, b, 60);
  const out = [gutter, words[1] + words[3] + 0.05], back = [gutter, words[1] - words[3] - 0.05];
  return [...drop(a, out, 40), ...cubic(out, [gutter, out[1] - 0.1], [gutter, back[1] + 0.1], back, 60).slice(1), ...drop(back, b, 40).slice(1)];
}

/** Where the copper meets a part: its middle, but down a page the top one of the three cables, which hides the end. */
const joint = (layout, name) => (layout.page && name === 'cables' ? [layout.cables[0], layout.cables[1] + CABLES[0][1]] : layout[name]);

/** The copper that joins one part to the next: points along it, each with its distance from the start. */
export function copper(layout) {
  const stops = [...PARTS, 'socket'], runs = [];
  const reach = layout.page ? UNDER : REACH;
  let along = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = joint(layout, stops[i]), b = joint(layout, stops[i + 1]), tall = layout.size[1] > layout.size[0];
    const bend = tall ? [[a[0], (a[1] + b[1]) / 2 - 0.35], [b[0], (a[1] + b[1]) / 2 + 0.35]] : [[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]]];
    const line = [];
    for (const p of layout.page ? downPage(a, b, layout) : cubic(a, ...bend, b, layout.alone ? 800 : 48)) {
      const from = Math.hypot(p[0] - a[0], p[1] - a[1]), to = Math.hypot(p[0] - b[0], p[1] - b[1]);
      if (from < reach[stops[i]] - 0.06 || to < reach[stops[i + 1]] - 0.06) continue;
      const last = line[line.length - 1];
      if (last) along += Math.hypot(p[0] - last.x, p[1] - last.y);
      line.push({ x: p[0], y: p[1], along });
    }
    line.forEach((q, k) => { const m = line[Math.max(0, k - 1)], n = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(n.x - m.x, n.y - m.y) || 1; q.tx = (n.x - m.x) / l; q.ty = (n.y - m.y) / l; });
    runs.push(line);
    along += reach[stops[i + 1]] * 2;
  }
  return runs;
}

/** The nearest place on the copper to a point: how far, how far along, and which way it runs there. */
export function nearest(runs, x, y) {
  let best = null, least = Infinity;
  for (const run of runs) for (const q of run) { const u = q.x - x, v = q.y - y, d = u * u + v * v; if (d < least) { least = d; best = q; } }
  if (!best) return { far: Infinity, along: 0, tx: 1, ty: 0 };
  return { far: Math.hypot(best.x - x, best.y - y), along: best.along + (x - best.x) * best.tx + (y - best.y) * best.ty, tx: best.tx, ty: best.ty };
}

/** How likely a filing is to lie at a point: thick by the parts and the copper, thin between, none where a name goes. */
export function thickness(layout, x, y, wire) {
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let near = wire.far + 0.25;
  for (const name of [...PARTS, 'socket']) near = Math.min(near, Math.hypot(x - layout[name][0], y - layout[name][1]) - REACH[name]);
  const [w, h] = layout.label;
  const clear = (layout.clear ?? layout.labels.map(([lx, ly]) => [lx, ly, w, h])).reduce((k, [lx, ly, a, b]) => k * smooth(0, 0.3, Math.max(Math.abs(x - lx) - a, Math.abs(y - ly) - b)), 1);
  const edge = smooth(0, layout.alone ? 0.5 : 0.9, layout.size[1] / 2 - Math.abs(y));
  if (Math.abs(x - layout.switch[0]) < 0.9 && Math.abs(y - layout.switch[1]) < 0.56) return 0;
  const stray = layout.page ? 0 : 0.02; // down a page a lone filing looks like dirt
  return Math.min(1, Math.exp(-((Math.max(0, near - 0.1) / 0.62) ** 2)) + stray) * clear * edge;
}

/** Everything that makes a magnetic field at one moment. Wires: x, y, current. Magnets: x, y, pull along x, pull along y, size. */
export function sources(layout, { angle, power = 1, sway = 0 }) {
  const [mx, my] = layout.magnet, [cx, cy] = layout.cables, [ex, ey] = layout.meter, [sx, sy] = layout.socket, wires = [];
  COILS.forEach(([x, y], k) => wires.push([mx + x, my + y, 0.16 * power * Math.sin(angle - k * 60 * DEG)]));
  CABLES.forEach(([x, y], k) => wires.push([cx + x, cy + y, power * (0.30 + 0.10 * Math.sin(angle - k * 120 * DEG)) * (k ? -1 : 1.15)]));
  wires.push([ex - 0.86, ey, 0.2 * power], [ex + 0.86, ey, -0.2 * power], [sx - 0.13, sy, 0.12 * power], [sx + 0.13, sy, -0.12 * power]);
  return { wires, magnets: [[mx, my, Math.cos(angle), Math.sin(angle), 0.62], [layout.dial[0], layout.dial[1], 0.34 * Math.sin(sway), 0.34 * Math.cos(sway), 0.8]] };
}
