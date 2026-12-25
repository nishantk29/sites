// A man in wool: each limb is a small patch of laid stitches with a sewn outline, kept in its own coordinates so it can
// swing from its joint. Units are a hundredth of the picture's height; the feet stand at y 0 and he faces right.
export const DYES = { madder: [0.70, 0.17, 0.10], weld: [0.90, 0.67, 0.22], woad: [0.17, 0.33, 0.55], sky: [0.42, 0.60, 0.68], green: [0.27, 0.42, 0.22], moss: [0.45, 0.53, 0.25], cream: [0.93, 0.87, 0.72], skin: [0.90, 0.70, 0.52], brown: [0.38, 0.22, 0.12], tan: [0.62, 0.42, 0.24], steel: [0.74, 0.79, 0.81], dim: [0.47, 0.52, 0.55], ink: [0.09, 0.075, 0.085], mud: [0.33, 0.20, 0.115], wet: [0.21, 0.125, 0.08] };
export const PARTS = ['farArm', 'farThigh', 'farShin', 'thigh', 'shin', 'body', 'head', 'arm', 'tool', 'bow', 'string'];

/** Fills an outline with rows of laid stitches. */
export function lay(add, outline, dye, angle, rand, gap = 0.9, long = 4.4) {
  const c = Math.cos(angle), s = Math.sin(angle), turned = outline.map(([x, y]) => [x * c + y * s, -x * s + y * c]), ys = turned.map((p) => p[1]), y0 = Math.min(...ys), rows = Math.ceil((Math.max(...ys) - y0) / gap);
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 0.5) * gap, cuts = [];
    turned.forEach((a, i) => { const b = turned[(i + 1) % turned.length]; if ((a[1] <= y) !== (b[1] <= y)) cuts.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const n = Math.max(1, Math.round((cuts[i + 1] - cuts[i]) / long)), d = (cuts[i + 1] - cuts[i]) / n;
      for (let k = 0; k < n; k++) { const m = cuts[i] + (k + 0.5) * d, tone = 0.86 + rand() * 0.28; add(m * c - y * s, m * s + y * c, angle + (rand() - 0.5) * 0.08, d + 0.2, gap * 1.15, DYES[dye].map((v) => v * tone)); }
    }
  }
}
/** Works a line in stem stitch. */
export function stem(add, points, dye, weight, rand) {
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / Math.max(1.3, weight * 2.4)));
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, tone = 0.88 + rand() * 0.24; add(ax + (bx - ax) * u, ay + (by - ay) * u, Math.atan2(by - ay, bx - ax) - 0.12, (len / n) * 1.35, weight, DYES[dye].map((v) => v * tone)); }
  }
}
const loop = (o) => [...o, o[0]];

/** One man's stitches, limb by limb. kind: 'french' | 'english' | 'archer'. */
export function sewMan({ kind, coat, trim, hose }, rand) {
  const out = [], bow = kind === 'archer', plate = bow ? hose : 'steel';
  const on = (part) => (x, y, angle, long, thick, dye) => out.push({ part: PARTS.indexOf(part), x, y, angle, long, thick, dye, luck: rand() });
  const patch = (part, outline, dye, angle, edge = 0.55) => { lay(on(part), outline, dye, angle, rand); if (edge) stem(on(part), loop(outline), 'ink', edge, rand); };
  // Limbs hang down from their joint at 0,0.
  const thigh = [[-1.9, -0.5], [1.9, -0.5], [1.6, 6.2], [-1.4, 6.2]], shin = [[-1.4, -0.2], [1.5, -0.2], [1.2, 4.9], [4, 6], [3.8, 7], [-1.5, 7]];
  const arm = [[-1.5, -1.2], [1.5, -1.2], [1.8, 3.6], [6.4, 5.2], [6, 7.4], [0.2, 6.3], [-1.3, 4]];
  patch('farArm', arm, bow ? coat : 'dim', 1.2); patch('farThigh', thigh, bow ? hose : 'dim', 1.5); patch('farShin', shin, bow ? hose : 'dim', 1.5);
  patch('thigh', thigh, plate, 1.5); patch('shin', shin, plate, 1.5);
  patch('body', [[-3, -9.6], [0.6, -10.4], [3.2, -8.8], [3.4, -2.6], [4.2, 3.6], [1.4, 2.8], [-0.6, 4], [-3.8, 3], [-3.1, -2.6]], coat, 1.45); stem(on('body'), [[-3, -2.4], [3.4, -2.2]], bow ? 'ink' : 'weld', 0.8, rand);
  if (kind === 'english') { stem(on('body'), [[0.6, -9], [0.8, 2.6]], 'madder', 1.15, rand); stem(on('body'), [[-2.4, -6], [3, -5.8]], 'madder', 1.15, rand); }
  if (kind === 'french') for (const [x, y] of [[-1.2, -6.6], [1.7, -6], [0.2, 0.6]]) lay(on('body'), [[x, y - 1.5], [x + 1, y], [x, y + 1.5], [x - 1, y]], trim, 1.57, rand);
  if (bow) { patch('head', [[-1.6, 0.6], [-1.9, -3.4], [0.6, -5.4], [2.6, -3.4], [2.8, -1.6], [1.4, 0.4]], 'skin', 0.4, 0.45); patch('head', [[-2.6, 1], [-2.7, -3.6], [-0.6, -6.6], [2.2, -5.6], [1.4, -4.2], [0, -3.2], [-0.2, 0.8]], trim, 1.2, 0.45); }
  else { patch('head', [[-2.6, 0.9], [-2.6, -3.4], [-0.6, -6.8], [1.8, -5], [2.4, -3.2], [5, -1.8], [2.4, 0], [1.6, 1]], 'steel', 1.1, 0.55); stem(on('head'), [[1.4, -2.8], [3.6, -2.2]], 'ink', 0.6, rand); }
  // What he carries turns about his hand.
  if (bow) {
    // His bow while the arrows last; then whatever comes to hand: a sword, an axe or the mallet that drove the stakes.
    stem(on('bow'), [[-2.6, -11.5], [0.4, -8], [1.7, -3], [1.9, 0], [1.7, 3], [0.4, 8], [-2.6, 11.5]], 'tan', 1.15, rand); stem(on('string'), [[0, -11.4], [0, 0], [0, 11.4]], 'cream', 0.42, rand);
    const at = rand(); stem(on('tool'), [[0, 2], [0, at < 0.4 ? -2 : -7]], at < 0.4 ? 'brown' : 'tan', 0.95, rand);
    if (at < 0.4) { lay(on('tool'), [[-0.7, -2], [0.7, -2], [0.5, -11], [0, -13], [-0.5, -11]], 'steel', 1.57, rand, 0.7); stem(on('tool'), [[-2, -2], [2, -2]], 'weld', 0.8, rand); }
    else if (at < 0.7) patch('tool', [[0, -8.4], [2.2, -9.6], [3.6, -7], [2.2, -4.6], [0, -5.8]], 'steel', 1.4, 0.45);
    else patch('tool', [[-1.9, -6.4], [2.1, -6.4], [2.1, -8.8], [-1.9, -8.8]], 'tan', 0, 0.45);
  }
  else { const reach = kind === 'french' ? 17 : 14; stem(on('tool'), [[-7, 0], [reach, 0]], 'tan', 0.95, rand); lay(on('tool'), [[reach, -1], [reach + 4, 0], [reach, 1]], 'steel', 0, rand, 0.7); }
  patch('arm', arm, bow ? coat : 'steel', 1.2);
  out.sort((a, b) => a.part - b.part);
  return out;
}
