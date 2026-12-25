// Panipat's figures, painted once onto a single sheet when the page opens. Everything is drawn here in code, in the
// manner of the Mughal court workshops of the 1590s: flat opaque colour, a fine dark outline, figures in profile.
// Nothing is traced from a surviving painting. Each painter draws in its own small grid of units, facing right,
// standing on the bottom edge.

export const INK = '#35251a';
export const P = {
  vermilion: '#c8402a', orange: '#d9772b', saffron: '#e0a526', gold: '#c9a13b', gilt: '#e8cb6c',
  lapis: '#2a4f8f', blue: '#5b86b3', malachite: '#3f7d5c', green: '#6f9a55', violet: '#7c5a8e', rose: '#d99a9a',
  white: '#f1ead8', cream: '#ead9b0', black: '#2b2622', skin: '#c99670', skinDark: '#a87450',
  steel: '#aab2b4', mail: '#8b9498', wood: '#7a5232', woodPale: '#a9793f', rope: '#d8c08a', hide: '#5b2a1a',
  bronze: '#b8862f', ivory: '#f4ecd6', hideGrey: '#6f7680', hideDark: '#565d68',
};

export const shade = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`;

export function shape(c, d, fill, line = 0.8, stroke = INK) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.lineWidth = line; c.strokeStyle = stroke; c.stroke(p); }
}
export function stroke(c, d, colour, width, cap = 'round') {
  c.lineCap = cap; c.lineJoin = 'round'; c.lineWidth = width; c.strokeStyle = colour; c.stroke(new Path2D(d));
}
export function dot(c, x, y, r, fill, line = 0) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
}
// Points along a cubic curve.
export function curve(a, b, d, e, n = 18) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = 1 - t;
    out.push([m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * d[0] + t * t * t * e[0],
      m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * d[1] + t * t * t * e[1]]);
  }
  return out;
}
// A tapering limb: a run of discs along a line of points, outlined. Legs, trunks and tails are made this way.
export function limb(c, pts, r0, r1, fill, edge = 0.6) {
  const run = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let done = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 0.5));
    for (let k = 0; k <= n; k++) {
      const u = k / n, at = (done + len * u) / total;
      run.push([ax + (bx - ax) * u, ay + (by - ay) * u, r0 + (r1 - r0) * at]);
    }
    done += len;
  }
  if (edge) { c.fillStyle = INK; for (const [x, y, r] of run) { c.beginPath(); c.arc(x, y, r + edge, 0, 7); c.fill(); } }
  c.fillStyle = fill; for (const [x, y, r] of run) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
}

// --- horses ---------------------------------------------------------------------------------------------------
// 100 by 100 units, ground at 96. `gait`: stand, or the "flying gallop" every painter of the time used.
const COATS = [
  { coat: '#8a4b2a', hair: '#2a1d16' }, { coat: '#b0622f', hair: '#6b3418' }, { coat: '#ece5d5', hair: '#8d877b' },
  { coat: '#2f2a27', hair: '#151210' }, { coat: '#c9a56a', hair: '#3a2a1c' }, { coat: '#9aa0a2', hair: '#4a4e52' },
];
const LEGS = {
  stand: { ff: [[61, 62], [61.5, 79], [61, 94]], nf: [[65, 63], [66.5, 79], [66, 94]], fh: [[29, 60], [33, 71], [28, 82], [29.5, 94]], nh: [[33, 61], [37.5, 72], [33, 83], [34.5, 94]] },
  // A walk in two drawn steps: each pair of legs is planted in one and lifted in the other.
  walk0: { ff: [[61, 62], [58.5, 79], [56, 94]], nf: [[65, 63], [71, 73], [69, 86]], fh: [[29, 60], [36, 70], [34, 82], [38, 94]], nh: [[33, 61], [34, 72], [27, 83], [26, 94]] },
  walk1: { ff: [[61, 62], [68, 73], [66, 86]], nf: [[65, 63], [63.5, 79], [61, 94]], fh: [[29, 60], [30, 71], [23, 82], [22, 94]], nh: [[33, 61], [40, 71], [38, 82], [42, 94]] },
  // The gallop the painters used, legs flung out, and the moment between when they are gathered under the horse.
  gallop0: { ff: [[62, 63], [73, 69], [83, 75]], nf: [[65, 62], [77, 65], [88, 69]], fh: [[30, 61], [21, 70], [11, 77]], nh: [[32, 60], [20, 66], [7, 69]] },
  gallop1: { ff: [[62, 63], [68, 75], [60, 84]], nf: [[65, 62], [73, 72], [66, 82]], fh: [[30, 61], [39, 72], [47, 82]], nh: [[32, 60], [43, 69], [52, 78]] },
};
function horse(c, { coat, hair }, gait, cloth, trim = P.gold) {
  const legs = LEGS[gait], far = shade(coat, 0.72), fly = gait.startsWith('gallop');
  const hoof = (p) => dot(c, p[0], p[1] + 0.4, 1.5, '#241a14');
  for (const k of ['ff', 'fh']) { limb(c, legs[k], 2.1, 1.25, far); hoof(legs[k].at(-1)); }
  // Tail: streaming when galloping, hanging when not.
  shape(c, gait === 'gallop1' ? 'M24 50 C14 42 6 40 1 45 C8 45 15 49 25 56 Z' : fly ? 'M24 50 C15 45 7 46 1 53 C8 51 15 53 25 56 Z' : gait === 'walk1' ? 'M23.5 51 C13 53 8 64 9 80 C13 70 18 62 25.5 56 Z' : 'M23.5 51 C15 52 11 64 13.5 82 C16.5 71 19.5 62 25.5 56 Z', hair, 0.6);
  for (const k of ['nf', 'nh']) { limb(c, legs[k], 2.4, 1.35, coat); hoof(legs[k].at(-1)); }
  shape(c, 'M24 50 C30 44.5 44 46.5 56 47 C60.5 44 64.5 34 70 26 C72 22.5 75.5 21.5 77.5 23.5 L78.6 19.4 L80.4 24.4 C84 29 88 36 89 40 C89.6 43.2 86.2 44.4 84 42.6 C81.2 39.4 78.6 37.6 76.4 37.6 C74.4 42 72.4 50 68.4 56 C69 60 67.2 64.2 64 66 C54 69.4 40 69.4 32 65.4 C22.4 64.2 19 55 24 50 Z', coat, 0.85);
  stroke(c, 'M58.5 45.5 C62 41 65.5 33 70.5 25.5 C72.5 23 74.5 22.4 76.5 23.2', hair, 2.1);
  dot(c, 81.2, 30.2, 0.75, '#1b1411');
  stroke(c, 'M86.8 37.2 L77.6 27', P.vermilion, 0.8); stroke(c, 'M83.4 41.6 L79.6 35.4', P.vermilion, 0.7);
  stroke(c, 'M85 41.4 C76 47 66 46 58 44.6', '#5b2a1a', 0.55);
  stroke(c, 'M67.6 55 C62.6 54 58.6 52 56.6 49', trim, 1); stroke(c, 'M25.4 53 C30.4 50 35.4 49 40.4 49.6', trim, 0.9);
  shape(c, 'M27.6 47.6 C36 45.4 48 46 58.6 46.6 L63.4 63.6 C52 68.4 39 68 29.4 64.4 C25 60 25 52 27.6 47.6 Z', cloth, 0.8);
  stroke(c, 'M29.6 49.6 C37 47.6 48 48 57 48.6 L61 62 C51 66 40 65.6 31 62.6 C28 59 28 53 29.6 49.6 Z', trim, 0.9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) dot(c, 35 + i * 8 + j * 3, 53 + j * 6, 0.8, trim);
  shape(c, 'M63.6 44 C66 40 68.4 35 71.4 30 L75.4 36.6 C73 42 71 48 68.6 54 Z', cloth, 0.7);
}

// --- people ---------------------------------------------------------------------------------------------------
export function head(c, x, y, { skin = P.skin, beard = true, hat, hatColour = P.white, plume }) {
  dot(c, x, y, 3.5, skin, 0.7);
  shape(c, `M${x + 3.1} ${y - 0.6} L${x + 4.3} ${y + 0.5} L${x + 3} ${y + 1.1} Z`, skin, 0.5);
  stroke(c, `M${x + 1.2} ${y - 0.7} L${x + 2.3} ${y - 0.7}`, '#1b1411', 0.55);
  if (beard) stroke(c, `M${x - 1.4} ${y + 2.4} C${x} ${y + 4} ${x + 2.4} ${y + 3.6} ${x + 3.1} ${y + 1.9}`, '#2a1d16', 1.5);
  if (hat === 'helmet') {
    shape(c, `M${x - 3.3} ${y - 4.6} L${x - 1.9} ${y - 4.6} L${x - 1.5} ${y + 3.8} L${x - 4.3} ${y + 4.4} Z`, P.mail, 0.6);
    shape(c, `M${x - 3.9} ${y - 1.2} C${x - 4} ${y - 6.6} ${x + 3.9} ${y - 6.6} ${x + 3.8} ${y - 1.2} Z`, P.steel, 0.7);
    stroke(c, `M${x - 3.7} ${y - 1.4} L${x + 3.7} ${y - 1.4}`, P.gold, 0.9);
    stroke(c, `M${x} ${y - 5.2} L${x} ${y - 8.6}`, INK, 0.7);
    shape(c, `M${x} ${y - 8.4} C${x - 2.6} ${y - 10.6} ${x - 3.4} ${y - 8} ${x - 2.2} ${y - 6.6} Z`, plume || P.vermilion, 0.4);
  } else {
    c.save(); c.translate(x - 0.4, y - 3.3); c.rotate(-0.12);
    c.beginPath(); c.ellipse(0, 0, 4.8, 2.9, 0, 0, 7); c.fillStyle = hatColour; c.fill(); c.lineWidth = 0.7; c.strokeStyle = INK; c.stroke();
    stroke(c, 'M-4 0.6 C-1.4 -1.6 1.6 -1.8 4.2 -0.2', shade(hatColour, 0.72), 0.5); stroke(c, 'M-3 -1.3 C-0.6 -2.6 1.8 -2.6 3.6 -1.4', shade(hatColour, 0.72), 0.45);
    c.restore();
    if (plume) shape(c, `M${x + 1} ${y - 5.6} C${x + 1.6} ${y - 10} ${x + 4} ${y - 10.4} ${x + 3.2} ${y - 7.2} Z`, plume, 0.4);
  }
}

// A rider's body from the saddle up. `does`: bow, lance, sword, flag, parasol.
function rider(c, { coat, sash = P.gold, legs = P.white, does, hat, hatColour, plume, skin, beard, flag = P.vermilion, shield }) {
  const lance = (x0, y0, x1, y1) => stroke(c, `M${x0} ${y0} L${x1} ${y1}`, '#4a2f1c', 1);
  if (does === 'flag' || does === 'parasol') lance(46.5, 47, 45.5, does === 'parasol' ? 9 : 4);
  if (does === 'flag') {
    shape(c, 'M45.6 4.6 L27 8.6 L45.3 14.6 Z', flag, 0.6); stroke(c, 'M43.6 6.6 L32 8.8 L43.4 12.6', P.gilt, 0.7);
    dot(c, 45.5, 3.4, 1.3, P.gilt, 0.5); stroke(c, 'M45.6 15.4 C44 19 44.4 21 45.4 22.6', '#2a1d16', 1.6);
  }
  if (does === 'parasol') {
    shape(c, 'M31 11.4 C35 2.6 56 2.6 60 11.4 C54 9.4 37 9.4 31 11.4 Z', P.vermilion, 0.7);
    stroke(c, 'M31.4 11.6 C37 9.8 54 9.8 59.6 11.6', P.gilt, 1.3); dot(c, 45.5, 3.6, 1.3, P.gilt, 0.5);
    for (let x = 33; x < 59; x += 2.6) stroke(c, `M${x} 11.4 L${x} 13.4`, P.gilt, 0.6);
  }
  // Quiver and sword hang behind the leg.
  shape(c, 'M37.6 40 L42 41.8 L39.4 54.6 L35.4 53 Z', P.hide, 0.6); stroke(c, 'M38.6 40 L37 35.2 M40 40.6 L39.4 35.6', '#f1ead8', 0.6);
  stroke(c, 'M44.4 48.6 C40.4 54 37.4 57.6 33.4 60', '#1f1a18', 1.5); stroke(c, 'M34.6 59.2 L33.2 60.2', P.gilt, 1.5);
  limb(c, [[47, 48], [54, 54.4]], 2.5, 2.2, legs); limb(c, [[54, 54.4], [52.4, 61]], 1.9, 1.7, legs);
  limb(c, [[52.4, 61], [52, 66.4], [56, 67]], 1.7, 1.3, '#2a1f1b');
  shape(c, 'M42 44 L53.2 44 C57 50 58 54 57 58.4 L49.4 55.4 L41 57.4 C40 52 41 48 42 44 Z', coat, 0.8);
  shape(c, 'M42.4 45 C42 38 43 33.4 45 31 L51.2 31 C53.6 34 53.6 40 53.2 45 Z', coat, 0.8);
  stroke(c, 'M42.6 44.2 L53.2 44.2', sash, 1.9, 'butt'); stroke(c, 'M47.6 31.4 L50.4 37 L48.2 43', shade(coat, 0.72), 0.5);
  const arm = (pts) => limb(c, pts, 1.6, 1.4, coat);
  if (shield) { dot(c, 46, 39, 5.4, shield, 0.8); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) dot(c, 46 + dx, 39 + dy, 0.7, P.gilt); }
  if (does === 'bow') {
    stroke(c, 'M64.6 19 L47.6 31.4 L64.6 43', '#f6f0e0', 0.5); stroke(c, 'M47.6 31.4 L73 30.4', INK, 0.6);
    shape(c, 'M73 29.2 L76.4 30.3 L73 31.5 Z', P.steel, 0.4);
    arm([[45.6, 34], [40.6, 35], [47.2, 31.8]]); arm([[50, 33.6], [64, 31]]);
    stroke(c, 'M64.6 19 C69.4 22 67.4 28 64.6 31 C67.4 34 69.4 40 64.6 43', '#3a2415', 1.3);
    dot(c, 64.4, 31, 1.3, skin || P.skin, 0.5); dot(c, 47.4, 31.6, 1.2, skin || P.skin, 0.5);
  } else if (does === 'lance') {
    lance(36, 60, 80, 6); shape(c, 'M80 6 L82.6 1.4 L82 7 Z', P.steel, 0.5); shape(c, 'M77.4 9.2 L69 9.6 L75.6 13.4 Z', flag, 0.5);
    arm([[49.6, 34], [55, 40], [58.4, 33]]); dot(c, 58.4, 33, 1.3, skin || P.skin, 0.5);
  } else if (does === 'sword') {
    arm([[49.6, 34], [56, 32], [59, 25]]); dot(c, 59, 25, 1.3, skin || P.skin, 0.5);
    stroke(c, 'M59 25 C63 20 68 15 75 12.4', INK, 1.7); stroke(c, 'M59 25 C63 20 68 15 75 12.4', '#dfe3e2', 1);
  } else {
    arm([[49.6, 34], [53, 40], [47.4, 44]]); dot(c, 47.2, 44, 1.3, skin || P.skin, 0.5);
  }
  head(c, 48.2, 25.2, { skin, beard, hat, hatColour, plume });
}

// A man on foot. `does`: matchlock, spear, linstock.
function footman(c, { coat, sash = P.gold, legs = P.white, bare, does, hatColour = P.white, skin, shield = P.black, hat, stride = 0 }) {
  const x = 48, flesh = skin || P.skin, a = -4 - stride * 5, b = 5 + stride * 5, up = stride < 0 ? 3 : 0;
  limb(c, [[x - 2, 68], [x + a * 0.4, 81], [x + a, 93 - up]], 1.9, 1.5, bare ? shade(flesh, 0.85) : shade(legs, 0.85)); limb(c, [[x + 2, 68], [x + b * 0.7, 81], [x + b, 93]], 1.9, 1.5, bare ? flesh : legs);
  stroke(c, `M${x + a - 1} ${94.4 - up} L${x + a + 3.4} ${94.6 - up} M${x + b - 1} 94.4 L${x + b + 3.6} 94.6`, '#2a1f1b', 1.9);
  if (does === 'spear') { stroke(c, 'M59 95 L61.4 24', '#4a2f1c', 1); shape(c, 'M61.4 24.4 L62 17 L63 24.6 Z', P.steel, 0.5); }
  shape(c, `M${x - 4.6} 46 C${x - 5.2} 52 ${x - 6} 58 ${x - 8.4} ${bare ? 70 : 76} L${x + 9} ${bare ? 70 : 76} C${x + 7} 62 ${x + 6} 52 ${x + 5.4} 46 Z`, coat, 0.8);
  shape(c, `M${x - 4.6} 59 C${x - 5} 52 ${x - 4} 47 ${x - 2.4} 44 L${x + 3.6} 44 C${x + 5.8} 47 ${x + 5.6} 54 ${x + 5.6} 59 Z`, coat, 0.8);
  stroke(c, `M${x - 4.8} 58.6 L${x + 5.6} 58.6`, sash, 2, 'butt');
  const arm = (pts) => limb(c, pts, 1.6, 1.4, coat);
  if (does === 'matchlock') {
    stroke(c, 'M38 49.4 L88 43.6', '#3a2415', 1.9); stroke(c, 'M56 46.8 L88 43.2', P.steel, 0.9);
    stroke(c, 'M52 47 C53 44 55 44 55.4 46', P.vermilion, 0.5);
    arm([[x + 1, 47], [x + 14, 46.4]]); arm([[x - 2, 47.4], [x + 4, 49.4], [x + 7, 47.4]]);
    dot(c, x + 14.4, 46.2, 1.3, flesh, 0.5); dot(c, x + 7, 47.2, 1.2, flesh, 0.5);
  } else if (does === 'load') {
    // The gun stood on its butt, the ramrod driven down the barrel.
    stroke(c, `M${x + 12} 94 L${x + 14} 36`, '#3a2415', 1.9); stroke(c, `M${x + 13} 70 L${x + 14} 36`, P.steel, 0.9);
    stroke(c, `M${x + 14.2} 40 L${x + 14.8} 16`, INK, 0.7);
    arm([[x + 2, 47], [x + 9, 40], [x + 14.6, 27]]); arm([[x - 2, 48], [x + 6, 54], [x + 13, 56]]);
    dot(c, x + 14.6, 26.6, 1.3, flesh, 0.5); dot(c, x + 13, 56, 1.2, flesh, 0.5);
  } else if (does === 'blow') {
    // The gun held low across the body while he blows on the slow match to keep it alight.
    stroke(c, `M${x - 9} 64 L${x + 30} 44`, '#3a2415', 1.9); stroke(c, `M${x + 6} 56 L${x + 30} 43.6`, P.steel, 0.9);
    arm([[x - 2, 48], [x + 4, 56], [x + 9, 55]]); arm([[x + 2, 47], [x + 9, 46], [x + 8, 40.6]]);
    stroke(c, `M${x + 8} 40.6 C${x + 11} 44 ${x + 9} 50 ${x + 12} 54`, P.rope, 0.6);
    dot(c, x + 8, 40.2, 1.3, flesh, 0.5); dot(c, x + 9.4, 38.8, 1.5, P.saffron); dot(c, x + 9.4, 38.8, 0.8, P.vermilion);
  } else if (does === 'spear') {
    arm([[x + 2, 47], [x + 8, 53], [x + 11.6, 49]]); dot(c, x + 11.8, 48.8, 1.3, flesh, 0.5);
    dot(c, x - 1, 56, 6.6, shield, 0.8); dot(c, x - 1, 56, 1.3, P.gilt); for (let a = 0; a < 6; a++) dot(c, x - 1 + Math.cos(a) * 4, 56 + Math.sin(a) * 4, 0.6, P.gilt);
    stroke(c, `M${x - 3} 60 C${x - 8} 66 ${x - 11} 70 ${x - 14} 72`, '#1f1a18', 1.4);
  } else {
    stroke(c, `M${x + 12} 50 L${x + 27} 43`, '#4a2f1c', 0.9); dot(c, x + 27, 43, 1, P.vermilion);
    arm([[x + 2, 47], [x + 8, 52], [x + 12, 50]]); dot(c, x + 12, 50, 1.3, flesh, 0.5);
  }
  head(c, x + 0.6, 38.6, { skin, hat, hatColour, beard: true });
}

// --- elephants ------------------------------------------------------------------------------------------------
// 140 by 150 units, ground at 146. `rank`: war (two fighting men in the howdah) or royal (the Sultan under a canopy).
function elephant(c, { cloth = P.vermilion, step = 0, rank = 'war', trunk = 0, cap = P.lapis }) {
  const y = 30, g = P.hideGrey, far = P.hideDark;
  const leg = (x, lift, fill) => {
    limb(c, [[x, 74 + y], [x + lift * 0.5, 96 + y - lift * 0.4], [x + lift * 0.9, 111 + y - lift]], 6.2, 5.2, fill, 0.8);
    shape(c, `M${x + lift * 0.9 - 6.4} ${116 + y - lift} L${x + lift * 0.9 - 5.6} ${109 + y - lift} L${x + lift * 0.9 + 5.6} ${109 + y - lift} L${x + lift * 0.9 + 6.8} ${116 + y - lift} Z`, fill, 0.8);
    for (const d of [-3, 0.4, 3.8]) stroke(c, `M${x + lift * 0.9 + d} ${115.6 + y - lift} c0.6 -2 2 -2 2.4 0`, '#d9d2c2', 0.8);
  };
  leg(41 + step * 3, step > 0 ? 3 : 0, far); leg(92 - step * 3, step < 0 ? 3 : 0, far);
  limb(c, [[21, 50 + y], [16, 64 + y], [17, 82 + y]], 1.5, 0.8, g); dot(c, 17, 84 + y, 1.6, '#2b2622');
  c.beginPath(); c.ellipse(60, 60 + y, 40, 27, 0, 0, 7); c.fillStyle = g; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
  leg(31 - step * 3, step < 0 ? 3 : 0, g); leg(83 + step * 3, step > 0 ? 3 : 0, g);
  // Head, trunk and tusk.
  // The trunk hangs and curls, or is thrown up when the animal balks.
  limb(c, trunk ? curve([110, 50 + y], [128, 54 + y], [136, 36 + y], [128, 20 + y]).concat(curve([128, 20 + y], [124, 13 + y], [117, 16 + y], [120, 22 + y], 8))
    : curve([108, 52 + y], [121, 60 + y], [121, 82 + y], [116, 94 + y]).concat(curve([116, 94 + y], [114, 101 + y], [120, 104 + y], [125, 98 + y], 8)), 8, 2.6, g, 0.8);
  dot(c, 99, 49 + y, 15.4, g, 0.9);
  shape(c, `M103 ${63 + y} C109 ${69 + y} 118 ${71 + y} 126 ${66 + y} C119 ${75 + y} 108 ${74 + y} 101 ${68 + y} Z`, P.ivory, 0.7);
  shape(c, `M88 ${39 + y} C79 ${35 + y} 71 ${44 + y} 75 ${59 + y} C77 ${67 + y} 86 ${69 + y} 90 ${61 + y} C93 ${54 + y} 92 ${45 + y} 88 ${39 + y} Z`, shade(g, 1.12), 0.8);
  stroke(c, `M86 ${43 + y} C80 ${46 + y} 78 ${54 + y} 81 ${62 + y}`, '#b98f8a', 0.8);
  dot(c, 102.4, 47 + y, 1, '#1b1411');
  shape(c, `M96 ${35.4 + y} C102 ${35 + y} 108 ${39 + y} 110.6 ${45 + y} C105 ${43 + y} 100 ${41 + y} 96 ${35.4 + y} Z`, cap, 0.5);
  for (const [dx, dy] of [[100, 38.4], [103.6, 40.4], [107, 43]]) dot(c, dx, dy + y, 0.7, P.gilt);
  // The cloth over its back, with a gilt border and a fringe.
  shape(c, `M33 ${37 + y} C48 ${31 + y} 66 ${30 + y} 81 ${34 + y} L84.4 ${66 + y} L31.4 ${68.4 + y} Z`, cloth, 0.8);
  stroke(c, `M35.4 ${39.6 + y} C49 ${34 + y} 66 ${33 + y} 79 ${36.6 + y} L81.8 ${63.6 + y} L34 ${65.6 + y} Z`, P.gilt, 1.3);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) dot(c, 43 + i * 10 + (j % 2) * 4, 43 + j * 7.4 + y, 0.9, P.gilt);
  for (let x = 32.4; x < 84; x += 2.6) stroke(c, `M${x} ${67.6 + y - (x - 32) * 0.04} L${x} ${71 + y - (x - 32) * 0.04}`, P.gilt, 0.7);
  stroke(c, `M92 ${37 + y} C90 ${47 + y} 92 ${57 + y} 96 ${63.6 + y}`, P.gilt, 1.1); for (const [bx, by] of [[91.4, 44], [92, 52], [94.6, 60]]) dot(c, bx, by + y, 1.1, P.gilt, 0.4);
  for (let x = 36; x < 82; x += 6.6) { stroke(c, `M${x} ${70.6 + y} l0 3`, INK, 0.5); dot(c, x, 74.6 + y, 1.5, P.gilt, 0.5); }
  shape(c, `M104 ${40 + y} C110 ${44 + y} 113 ${50 + y} 112.6 ${57 + y} C108 ${54 + y} 105 ${48 + y} 104 ${40 + y} Z`, P.steel, 0.6);
  // The driver on its neck.
  const man = (x, top, coat, does) => {
    shape(c, `M${x - 4} ${top + 15} C${x - 4.4} ${top + 9} ${x - 3} ${top + 6} ${x - 1.4} ${top + 4.6} L${x + 3} ${top + 4.6} C${x + 5} ${top + 8} ${x + 5} ${top + 12} ${x + 4.6} ${top + 15} Z`, coat, 0.7);
    if (does === 'goad') { limb(c, [[x + 2.4, top + 7.6], [x + 9, top + 9.6]], 1.3, 1.2, coat); stroke(c, `M${x + 9} ${top + 9.6} L${x + 14} ${top + 4} M${x + 14} ${top + 4} C${x + 16} ${top + 3.4} ${x + 16.4} ${top + 5.4} ${x + 15} ${top + 6.2}`, INK, 0.8); }
    if (does === 'bow') { stroke(c, `M${x + 12} ${top - 2} C${x + 16} ${top + 1} ${x + 14.6} ${top + 5} ${x + 12} ${top + 7.4} C${x + 14.6} ${top + 10} ${x + 16} ${top + 14} ${x + 12} ${top + 17}`, '#3a2415', 1.1); limb(c, [[x + 2.4, top + 7.6], [x + 12, top + 7.4]], 1.3, 1.2, coat); }
    if (does === 'spear') { stroke(c, `M${x + 6} ${top + 16} L${x + 12} ${top - 14}`, '#4a2f1c', 0.9); shape(c, `M${x + 12} ${top - 14} L${x + 12.8} ${top - 19} L${x + 13.4} ${top - 13.6} Z`, P.steel, 0.4); limb(c, [[x + 2.4, top + 7.6], [x + 8, top + 6]], 1.3, 1.2, coat); }
    c.save(); c.translate(x + 0.6, top); c.scale(0.86, 0.86); head(c, 0, 0, { hatColour: does === 'goad' ? P.white : P.saffron, beard: true }); c.restore();
  };
  man(87, 20.4 + y, P.white, 'goad');
  if (rank === 'royal') {
    // An open seat with a gilt canopy.
    stroke(c, `M44 ${30 + y} L44 ${2 + y} M74 ${29 + y} L74 ${2 + y}`, P.gold, 1.2);
    shape(c, `M38 ${3 + y} C44 ${-12 + y} 74 ${-12 + y} 80 ${3 + y} Z`, P.gold, 0.8); stroke(c, `M41 ${1 + y} C47 ${-8 + y} 71 ${-8 + y} 77 ${1 + y}`, P.gilt, 1.1);
    dot(c, 59, -11.4 + y, 1.6, P.gilt, 0.5); for (let x = 40; x < 80; x += 3) stroke(c, `M${x} ${3 + y} L${x} ${5.6 + y}`, P.vermilion, 0.8);
    man(57, 13 + y, P.white, 'none'); dot(c, 57.6, 13 + y - 4.4, 1, P.gilt);
  } else {
    man(50, 15 + y, P.lapis, 'spear'); man(64, 15 + y, P.malachite, 'bow');
  }
  shape(c, `M40 ${28 + y} L78 ${27 + y} L79 ${36 + y} L39 ${37.4 + y} Z`, P.woodPale, 0.8);
  stroke(c, `M41 ${30.4 + y} L77.4 ${29.4 + y}`, P.gilt, 1.1); for (let x = 44; x < 78; x += 5) stroke(c, `M${x} ${30 + y} L${x} ${36.6 + y}`, P.wood, 0.7);
}

// --- carts, guns and scenery ------------------------------------------------------------------------------------
function wheel(c, x, y, r) {
  dot(c, x, y, r, 'rgba(0,0,0,0)', 0); c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 2.2; c.strokeStyle = P.wood; c.stroke();
  for (let a = 0; a < 8; a++) stroke(c, `M${x} ${y} L${x + Math.cos(a * 0.785) * r} ${y + Math.sin(a * 0.785) * r}`, P.wood, 1);
  dot(c, x, y, 2.4, P.woodPale, 0.6);
}
// 150 by 70, ground at 66. The rawhide ropes that tie cart to cart are painted on the ground, so they join up
// from any side.
function cart(c) {
  stroke(c, 'M96 38 L128 62', INK, 3); stroke(c, 'M96 38 L128 62', P.wood, 1.8);
  shape(c, 'M30 22 L96 22 L98 39 L28 39 Z', P.woodPale, 0.9);
  for (let x = 37; x < 96; x += 7) stroke(c, `M${x} 22.6 L${x} 38.6`, P.wood, 0.7);
  stroke(c, 'M29 30.4 L97 30.4', P.wood, 0.8); stroke(c, 'M26 39.6 L100 39.6', INK, 2.6); stroke(c, 'M26 39.6 L100 39.6', P.wood, 1.5);
  wheel(c, 62, 48, 17);
}
// A wooden screen for the matchlock men to shoot from behind. 60 by 70.
function mantlet(c) {
  stroke(c, 'M40 30 L52 66', '#4a2f1c', 1.6);
  shape(c, 'M12 14 L40 10 L44 62 L14 66 Z', P.woodPale, 0.9);
  for (let i = 1; i < 6; i++) stroke(c, `M${12.3 + i * 0.35} ${14 + i * 8.6} L${40.6 + i * 0.6} ${10 + i * 8.6}`, P.wood, 0.7);
  stroke(c, 'M21 13 L23.6 65 M31.6 11.6 L34.6 63.6', P.wood, 0.9);
}
// A small bronze gun on a wooden bed, and the man who fires it. 110 by 100, ground at 96.
function gun(c) {
  c.save(); c.translate(-24, 0); footman(c, { coat: P.orange, does: 'linstock', hatColour: P.white }); c.restore();
  wheel(c, 70, 82, 12.4);
  stroke(c, 'M50 92 L84 72', INK, 4.4); stroke(c, 'M50 92 L84 72', P.wood, 3);
  limb(c, [[58, 76], [100, 62]], 4.6, 3.2, P.bronze, 0.8);
  for (const u of [0.08, 0.5, 0.94]) stroke(c, `M${58 + 42 * u - 1.4} ${76 - 14 * u - 4.4} L${58 + 42 * u + 1.4} ${76 - 14 * u + 4.4}`, shade(P.bronze, 0.7), 1);
  dot(c, 56, 76.6, 2, shade(P.bronze, 0.8), 0.6);
}
// Trees as the workshops painted them: a pale twisting trunk and a crown built of leaf clusters. 110 by 150.
function tree(c, kind, rand) {
  if (kind === 'cypress') {
    limb(c, [[55, 146], [55, 120]], 2.2, 1.8, '#7b5a3c');
    shape(c, 'M55 12 C66 44 70 96 62 124 C58 130 52 130 48 124 C40 96 44 44 55 12 Z', '#27503a', 0.9);
    for (let i = 0; i < 40; i++) { const y = 26 + rand() * 96, w = 3 + (y - 12) * 0.06; stroke(c, `M${55 + (rand() - 0.5) * w * 2} ${y} l${(rand() - 0.5) * 3} -4`, '#4d7f58', 0.7); }
    return;
  }
  const leaf = kind === 'flower' ? '#5d8a4a' : '#2f6a43', light = kind === 'flower' ? '#a9c076' : '#74a85c';
  limb(c, curve([56, 146], [50, 128], [60, 112], [54, 92]), 4.2, 2.6, '#a98a66', 0.8);
  limb(c, curve([55, 104], [62, 96], [70, 92], [76, 82], 10), 2, 1.4, '#a98a66', 0.7); limb(c, curve([54, 100], [46, 94], [40, 90], [36, 82], 10), 2, 1.4, '#a98a66', 0.7);
  const lobes = [];
  for (let i = 0; i < 15; i++) { const a = rand() * 6.3, r = rand() * 26; lobes.push([55 + Math.cos(a) * r * 1.25, 58 + Math.sin(a) * r, 11 + rand() * 7]); }
  lobes.sort((p, q) => p[1] - q[1]);
  for (const [x, y, r] of lobes) dot(c, x, y, r + 0.9, INK);
  for (const [x, y, r] of lobes) dot(c, x, y, r, leaf);
  for (const [x, y, r] of lobes) for (let k = 0; k < 9; k++) {
    const a = k * 0.7 + rand(), rr = r * (0.3 + rand() * 0.55);
    c.save(); c.translate(x + Math.cos(a) * rr, y + Math.sin(a) * rr); c.rotate(a);
    c.beginPath(); c.ellipse(0, 0, 2.6, 1.1, 0, 0, 7); c.fillStyle = light; c.fill(); c.restore();
    if (kind === 'flower' && k % 3 === 0) dot(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr - 2, 1.2, k % 2 ? '#f3e3e0' : '#d9667a');
  }
}
// The town of Panipat, in elevation as a painter would show it: wall and gate in front, houses and a dome behind.
// 260 by 190, ground at 186.
function town(c, rand) {
  const wall = '#d7a58a', pale = '#f0e6d2', buff = '#e4cf9f', pink = '#e3b7a4', tile = P.lapis;
  const house = (x, y, w, h, fill) => {
    shape(c, `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`, fill, 0.9);
    for (let i = x + 1; i < x + w - 2; i += 4.4) shape(c, `M${i} ${y} L${i} ${y - 2.6} L${i + 2.4} ${y - 2.6} L${i + 2.4} ${y} Z`, fill, 0.6);
    for (let i = x + 6; i < x + w - 6; i += 11) shape(c, `M${i} ${y + 20} L${i} ${y + 11} C${i} ${y + 6} ${i + 5} ${y + 6} ${i + 5} ${y + 11} L${i + 5} ${y + 20} Z`, '#3a2a2a', 0.6);
    stroke(c, `M${x} ${y + 5} L${x + w} ${y + 5}`, shade(fill, 0.8), 0.7);
  };
  for (const [x, k] of [[36, 'plain'], [226, 'plain'], [196, 'cypress']]) { c.save(); c.translate(x - 28, 20); c.scale(0.52, 0.72); tree(c, k, rand); c.restore(); }
  // The people of the town, come up to watch.
  const watcher = (x, y, coat) => { shape(c, `M${x - 2.6} ${y + 1} C${x - 2.6} ${y - 6} ${x + 2.6} ${y - 6} ${x + 2.6} ${y + 1} Z`, coat, 0.6); dot(c, x, y - 7.4, 2, P.skin, 0.5); shape(c, `M${x - 2.4} ${y - 8} C${x - 2} ${y - 11.4} ${x + 2} ${y - 11.4} ${x + 2.4} ${y - 8} Z`, P.white, 0.5); };
  for (const [x, y, k] of [[28, 90, 0], [36, 90, 3], [52, 90, 5], [72, 68, 1], [84, 68, 4], [94, 68, 0], [156, 98, 2], [168, 98, 5], [188, 82, 1], [200, 82, 3], [214, 82, 0], [224, 82, 4]]) watcher(x, y, [P.white, P.rose, P.saffron, P.green, '#c9b28a', P.violet][k]);
  house(20, 92, 46, 70, buff); house(178, 84, 54, 78, pink); house(64, 70, 40, 92, pale); house(150, 100, 34, 62, buff);
  // The domed building in the middle, with a tiled arch.
  shape(c, 'M100 96 L156 96 L156 166 L100 166 Z', pale, 0.9);
  shape(c, 'M106 96 C100 70 112 50 128 44 C144 50 156 70 150 96 Z', '#f4efe2', 0.9); stroke(c, 'M128 44 L128 34', P.gold, 1.4); dot(c, 128, 33, 2, P.gilt, 0.5);
  stroke(c, 'M112 92 C110 74 118 58 128 52', '#cfc6b2', 0.7);
  shape(c, 'M112 166 L112 118 C112 104 144 104 144 118 L144 166 Z', tile, 0.8); shape(c, 'M118 166 L118 124 C118 113 138 113 138 124 L138 166 Z', '#3a2a2a', 0.6);
  for (let i = 0; i < 6; i++) dot(c, 115 + i * 5.2, 110 - Math.sin(i / 5 * 3.14) * 5, 0.9, P.gilt);
  for (const x of [98, 158]) { shape(c, `M${x - 4} 166 L${x - 4} 84 L${x + 4} 84 L${x + 4} 166 Z`, pale, 0.8); shape(c, `M${x - 5} 84 C${x - 5} 75 ${x + 5} 75 ${x + 5} 84 Z`, tile, 0.7); }
  for (const [x, k] of [[30, 2], [44, 0], [60, 4], [78, 1], [96, 3], [166, 0], [182, 5], [204, 1], [228, 2]]) watcher(x, 147, [P.white, P.rose, P.saffron, P.green, '#c9b28a', P.violet][k]);
  // The wall and its gate.
  shape(c, 'M4 150 L256 150 L256 186 L4 186 Z', wall, 0.9);
  for (let x = 5; x < 254; x += 7) shape(c, `M${x} 150 L${x} 145 L${x + 2} 143 L${x + 4} 145 L${x + 4} 150 Z`, wall, 0.6);
  for (let y = 158; y < 186; y += 7) stroke(c, `M4 ${y} L256 ${y}`, shade(wall, 0.84), 0.5);
  for (let y = 0; y < 4; y++) for (let x = 8 + (y % 2) * 6; x < 254; x += 12) stroke(c, `M${x} ${151 + y * 7} l0 7`, shade(wall, 0.84), 0.5);
  shape(c, 'M112 186 L112 138 L148 138 L148 186 Z', pink, 0.9); shape(c, 'M119 186 L119 160 C119 148 141 148 141 160 L141 186 Z', '#4a2f1c', 0.7);
  stroke(c, 'M130 152 L130 186', '#2a1d16', 0.6); stroke(c, 'M114 142 L146 142', tile, 2.2, 'butt');
  for (const x of [14, 244]) { shape(c, `M${x - 8} 186 L${x - 8} 138 L${x + 8} 138 L${x + 8} 186 Z`, wall, 0.9); shape(c, `M${x - 9} 138 C${x - 9} 127 ${x + 9} 127 ${x + 9} 138 Z`, pale, 0.8); }
}
// A camp tent. 90 by 80, ground at 76.
function tent(c, cloth, band) {
  stroke(c, 'M45 6 L45 20', INK, 1); shape(c, 'M45 4 L56 7.4 L45 10.6 Z', band, 0.5);
  shape(c, 'M45 16 C50 34 66 46 82 52 L78 76 L12 76 L8 52 C24 46 40 34 45 16 Z', cloth, 0.9);
  stroke(c, 'M8.6 52.6 C30 58 60 58 81.4 52.6', band, 2.4, 'butt'); stroke(c, 'M38 76 C38 62 52 62 52 76', INK, 0.8);
  shape(c, 'M38 76 C38 62 52 62 52 76 Z', shade(cloth, 0.6), 0); stroke(c, 'M45 17 C45 30 45 40 45 55', shade(cloth, 0.75), 0.6);
  stroke(c, 'M30 40 C26 46 22 50 18 54 M60 40 C64 46 68 50 72 54', shade(cloth, 0.75), 0.6);
}
// Rocks in the Persian manner: soft stacked lobes in colours no rock ever was. 170 by 90, ground at 88.
function rocks(c, rand) {
  const hues = ['#b9a6c9', '#dcb3a8', '#d9bd84', '#9fb2c0', '#c7c0a0', '#c79aa6'];
  const lobes = [];
  for (let i = 0; i < 9; i++) { const x = 22 + rand() * 126, h = 26 + rand() * 46 * (1 - Math.abs(x - 85) / 110); lobes.push([x, h, 16 + rand() * 16, hues[i % hues.length]]); }
  lobes.sort((p, q) => q[1] - p[1]);
  for (const [x, h, w, hue] of lobes) {
    shape(c, `M${x - w} 88 C${x - w} ${88 - h * 0.7} ${x - w * 0.5} ${88 - h} ${x} ${88 - h} C${x + w * 0.6} ${88 - h} ${x + w} ${88 - h * 0.6} ${x + w} 88 Z`, hue, 0.8);
    for (let k = 1; k < 4; k++) stroke(c, `M${x - w * 0.6 + k * 3} ${88 - h * 0.25 * k} C${x - w * 0.2} ${88 - h * (0.3 + 0.2 * k)} ${x + w * 0.2} ${88 - h * (0.3 + 0.2 * k)} ${x + w * 0.5 - k * 2} ${88 - h * 0.22 * k}`, shade(hue, 0.78), 0.6);
  }
}
// Gun smoke, drawn as the curling cloud the painters borrowed from China. 100 by 100.
function smoke(c) {
  const lobes = [[50, 56, 22], [30, 60, 15], [70, 60, 16], [40, 40, 16], [62, 38, 17], [50, 24, 12], [24, 46, 10], [78, 44, 10]];
  for (const [x, y, r] of lobes) dot(c, x, y, r + 1, 'rgba(53,37,26,0.75)');
  for (const [x, y, r] of lobes) dot(c, x, y, r, '#efe9dc');
  for (const [x, y, r] of lobes) stroke(c, `M${x + r * 0.5} ${y} C${x + r * 0.5} ${y - r * 0.6} ${x - r * 0.5} ${y - r * 0.6} ${x - r * 0.5} ${y} C${x - r * 0.5} ${y + r * 0.4} ${x + r * 0.2} ${y + r * 0.4} ${x + r * 0.2} ${y}`, '#9aa0a8', 0.9);
}
function flash(c) {
  shape(c, 'M2 15 C14 4 28 8 38 15 C28 22 14 26 2 15 Z', P.saffron, 0.5); shape(c, 'M6 15 C14 10 22 11 28 15 C22 19 14 20 6 15 Z', P.vermilion, 0);
}
function arrow(c) {
  stroke(c, 'M5 38 L5 4', INK, 1.1, 'butt'); shape(c, 'M5 0 L7.4 6 L2.6 6 Z', P.steel, 0.4);
  stroke(c, 'M5 38 L2.4 33 M5 38 L7.6 33 M5 35 L2.4 30 M5 35 L7.6 30', '#f1ead8', 0.8);
}

// --- the sheet --------------------------------------------------------------------------------------------------
const WARM = [P.vermilion, P.orange, '#e0612a', '#b5342a', '#e39a3c', '#cf5a3a'];
const COOL = [P.lapis, '#3d64a8', P.blue, '#dfe6ee', '#2f6f73', '#4b5f9e'];
const WARM_CLOTH = ['#b5342a', P.vermilion, P.orange, '#e39a3c', '#a82f24', '#d9772b'];
const COOL_CLOTH = [P.blue, P.lapis, '#8fb0d0', '#2f6f73', '#3d64a8', '#6f8fc0'];

// Paints every sprite and returns { canvas, at }, where at[name] = { u0, v0, u1, v1, w, h } and w, h are the
// sprite's size on the field in world units.
export function paintSheet(rand, more, wide = 4096, tall = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = wide; canvas.height = tall;
  const c = canvas.getContext('2d');
  const at = {};
  let x = 0, y = 0, row = 0;
  // w, h in the painter's units; px is how many pixels one unit gets; world is how big one unit is on the field.
  const add = (name, w, h, px, world, paint) => {
    const pw = Math.ceil(w * px) + 8, ph = Math.ceil(h * px) + 8;
    if (x + pw > wide) { x = 0; y += row; row = 0; }
    if (y + ph > tall) throw new Error(`no room on the sheet for ${name}`);
    c.save(); c.translate(x + 4, y + 4); c.scale(px, px);
    c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.lineJoin = 'round';
    paint(c);
    c.restore();
    at[name] = { u0: (x + 4) / wide, v0: (y + 4) / tall, u1: (x + 4 + w * px) / wide, v1: (y + 4 + h * px) / tall, w: w * world, h: h * world };
    x += pw; row = Math.max(row, ph);
  };
  const H = 0.05; // a horseman's 100 units make 5 on the field
  const GAITS = ['stand', 'walk0', 'walk1', 'gallop0', 'gallop1'];
  // Turned in the saddle to shoot over the horse's tail: the same rider, painted facing the other way.
  const turned = (k, paint) => { k.save(); k.translate(97, 0); k.scale(-1, 1); paint(); k.restore(); };
  for (let i = 0; i < 6; i++) {
    const archer = { coat: WARM[i], does: 'bow', hat: i % 3 === 2 ? 'turban' : 'helmet', hatColour: P.white, plume: i % 2 ? P.saffron : P.vermilion, legs: i % 2 ? P.white : P.cream, skin: i % 4 === 1 ? P.skinDark : P.skin };
    const afghan = { coat: COOL[i], sash: i % 2 ? P.white : P.gold, does: i % 2 ? 'sword' : 'lance', hat: 'turban', hatColour: i % 3 ? P.white : '#a9c3de', flag: P.lapis, shield: i % 2 ? '#2d2a2e' : '#22345c', skin: i % 3 === 0 ? P.skinDark : P.skin };
    for (const gait of GAITS) {
      add(`archer${i}${gait}`, 100, 100, 1.5, H, (k) => { horse(k, COATS[(i * 5 + 2) % 6], gait, WARM_CLOTH[i], P.gilt); rider(k, archer); });
      add(`afghan${i}${gait}`, 100, 100, 1.5, H, (k) => { horse(k, COATS[(i * 5 + 3) % 6], gait, COOL_CLOTH[i], P.cream); rider(k, afghan); });
    }
    add(`archer${i}back`, 100, 100, 1.5, H, (k) => { horse(k, COATS[(i * 5 + 2) % 6], 'gallop0', WARM_CLOTH[i], P.gilt); turned(k, () => rider(k, archer)); });
    more.fallen(add, `archer${i}`, COATS[(i * 5 + 2) % 6], WARM_CLOTH[i], { coat: WARM[i], hat: P.white, weapon: 'bow' });
    more.fallen(add, `afghan${i}`, COATS[(i * 5 + 3) % 6], COOL_CLOTH[i], { coat: COOL[i], hat: i % 3 ? P.white : '#a9c3de', weapon: i % 2 ? 'sword' : 'lance' });
  }
  for (const gait of GAITS) {
    add(`archerFlag${gait}`, 100, 100, 1.5, H, (k) => { horse(k, COATS[3], gait, P.vermilion); rider(k, { coat: P.orange, does: 'flag', hat: 'helmet', flag: P.vermilion }); });
    add(`afghanFlag${gait}`, 100, 100, 1.5, H, (k) => { horse(k, COATS[1], gait, P.lapis, P.cream); rider(k, { coat: '#dfe6ee', sash: P.lapis, does: 'flag', hat: 'turban', hatColour: P.blue, flag: P.lapis }); });
    add(`babur${gait}`, 100, 100, 1.7, H * 1.12, (k) => { horse(k, COATS[2], gait, P.vermilion, P.gilt); rider(k, { coat: P.gold, sash: P.vermilion, does: 'parasol', hat: 'turban', hatColour: P.white, plume: P.black }); });
  }
  for (let i = 0; i < 3; i++) {
    for (const does of ['matchlock', 'load', 'blow']) add(`${does}${i}`, 100, 100, 1.5, 0.046, (k) => footman(k, { coat: WARM[i * 2], does, hatColour: i ? P.white : P.saffron, legs: P.white }));
    for (const stride of [0, -1, 1]) add(`foot${i}${stride}`, 100, 100, 1.3, 0.046, (k) => footman(k, { coat: ['#dfe6ee', P.blue, '#2f6f73'][i], sash: P.lapis, bare: true, does: 'spear', hatColour: ['#a9c3de', P.white, P.blue][i], shield: i === 1 ? '#22345c' : '#2d2a2e', skin: i === 2 ? P.skinDark : P.skin, stride }));
    for (const step of [-1, 1]) for (const trunk of [0, 1]) add(`elephant${i}${step}${trunk ? 'up' : ''}`, 140, 150, 1.7, 0.062, (k) => elephant(k, { cloth: [P.lapis, '#3d64a8', '#2f6f73'][i], step, trunk, cap: [P.blue, P.lapis, P.blue][i] }));
  }
  more.fallen(add, 'matchlock', null, null, { coat: P.vermilion, hat: P.white, weapon: 'gun' });
  more.fallen(add, 'foot', null, null, { coat: P.blue, hat: '#a9c3de', weapon: 'lance', bare: true });
  for (const step of [-1, 1]) add(`sultan${step}`, 140, 150, 1.8, 0.07, (k) => elephant(k, { cloth: P.lapis, step, rank: 'royal', cap: P.blue }));
  add('gun', 110, 100, 1.4, 0.05, gun);
  add('cart', 150, 70, 1.3, 0.036, cart);
  add('mantlet', 60, 70, 1.2, 0.04, mantlet);
  add('tree0', 110, 150, 1.4, 0.075, (k) => tree(k, 'plain', rand));
  add('tree1', 110, 150, 1.4, 0.07, (k) => tree(k, 'flower', rand));
  add('tree2', 110, 150, 1.2, 0.08, (k) => tree(k, 'cypress', rand));
  add('town', 260, 190, 2.4, 0.135, (k) => town(k, rand));
  add('tent0', 90, 80, 1.3, 0.085, (k) => tent(k, P.lapis, P.cream));
  add('tent1', 90, 80, 1.3, 0.075, (k) => tent(k, P.white, P.lapis));
  add('tent2', 90, 80, 1.3, 0.08, (k) => tent(k, P.vermilion, P.gilt));
  add('tent3', 90, 80, 1.3, 0.07, (k) => tent(k, P.cream, P.vermilion));
  add('rocks0', 170, 90, 1.5, 0.11, (k) => rocks(k, rand));
  add('rocks1', 170, 90, 1.5, 0.09, (k) => rocks(k, rand));
  add('smoke', 100, 100, 1.4, 0.07, smoke);
  add('flash', 40, 30, 2, 0.07, flash);
  add('arrow', 10, 40, 2.4, 0.05, arrow);
  more.extras(add, rand);
  return { canvas, at };
}
