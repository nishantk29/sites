// Adwa's figures are jointed cut-outs, like puppets cut from painted card: a body, a head, arms and legs in two pieces each, a
// weapon, a shield. This file says which pieces there are, where each hangs and in what order they are laid down. It draws nothing
// and moves nothing: sprites.js paints the pieces, joints.js sets the angles, painting.js hands both to the graphics card.
//
// Every length is in the units the figures are drawn in: a man stands in a space 128 wide and 192 high with y running down,
// his feet at 184, and he faces left. A piece is painted as it hangs with every angle at nought: limbs straight down, weapon upright.

export const PARTS = 14;
// Which angle belongs to which piece. A horse has other pieces in the same places.
export const J = { body: 0, head: 1, armR: 2, foreR: 3, armF: 4, foreF: 5, thighA: 6, shinA: 7, thighB: 8, shinB: 9, tool: 10, x1: 11, x2: 12, x3: 13 };
export const H = { body: 0, neck: 1, hindB: 2, shankB: 3, hindA: 4, shankA: 5, foreB: 6, cannonB: 7, foreA: 8, cannonA: 9, tail: 10, rider: 11, face: 12, spear: 13 };
export const GROUND = 184;
/** Upper arm and forearm, thigh and shin. */
export const ARM = 20, LEG = 27, SOLE = 178;

// A piece: the point it turns about, the box it is painted in (from that point: left, up, wide, high), what it hangs from,
// how dark it is (the far leg is in the near one's shade), and `like`, another piece whose picture it shares.
const piece = (at, box, from = null, more = {}) => ({ at, box, from, shade: 1, ...more });

function man({ right, front, hips, order, tool = [-11, -98, 22, 136], extras = {}, body = [-40, -64, 80, 88] }) {
  const [rx, ry] = right, [fx, fy] = front, [ha, hb] = hips;
  return {
    order,
    parts: {
      body: piece([64, 126], body), head: piece([64, 76], [-36, -74, 72, 80], 'body'),
      armR: piece([rx, ry], [-10, -10, 20, 40], 'body'), foreR: piece([rx, ry + ARM], [-10, -9, 20, 38], 'armR'),
      armF: piece([fx, fy], [-10, -10, 20, 40], 'body', { like: 'armR', shade: 0.95 }), foreF: piece([fx, fy + ARM], [-10, -9, 20, 38], 'armF', { like: 'foreR', shade: 0.95 }),
      thighA: piece([ha, 124], [-11, -10, 22, 48]), shinA: piece([ha, 124 + LEG], [-19, -9, 32, 46], 'thighA'),
      thighB: piece([hb, 124], [-11, -10, 22, 48], null, { like: 'thighA', shade: 0.84 }), shinB: piece([hb, 124 + LEG], [-19, -9, 32, 46], 'thighB', { like: 'shinA', shade: 0.84 }),
      tool: piece([rx, ry + ARM * 2], tool, 'foreR'), ...extras,
    },
  };
}
const LEGS = ['thighB', 'shinB', 'thighA', 'shinA'];
const FRONT = { right: [79, 85], front: [49, 85], hips: [70, 58] }, SIDE = { right: [66, 87], front: [61, 87], hips: [66, 63] };
const cloak = () => piece([80, 80], [-14, -8, 34, 70], 'body', { shade: 0.88 }), SPEAR = [-10, -104, 20, 180];
// Three streamers on one staff, and a flag of three upright bands: each piece is moved by the wind a little after the last.
const streamer = (k) => piece([79, 27 + k * 17], [-4, -10, 60, 22], 'tool');

export const RIGS = {
  rifle: man({ ...FRONT, order: ['x2', ...LEGS, 'body', 'x1', 'armR', 'tool', 'foreR', 'head', 'armF', 'foreF'], extras: { x1: piece([88, 106], [-20, -14, 40, 40], 'body'), x2: cloak() } }),
  spear: man({ ...FRONT, tool: SPEAR, order: ['x2', ...LEGS, 'body', 'tool', 'head', 'armR', 'foreR', 'armF', 'foreF', 'x1'], extras: { x1: piece([49, 121], [-23, -23, 46, 46], 'foreF'), x2: cloak() } }),
  chief: man({ ...FRONT, tool: [-56, -66, 66, 84], body: [-44, -64, 88, 88], order: ['x2', ...LEGS, 'body', 'tool', 'head', 'armR', 'foreR', 'armF', 'foreF', 'x1'], extras: { x1: piece([49, 121], [-23, -23, 46, 46], 'foreF'), x2: cloak() } }),
  pennant: man({ ...FRONT, tool: [-8, -112, 16, 174], order: ['tool', 'x1', 'x2', 'x3', ...LEGS, 'body', 'head', 'armR', 'foreR', 'armF', 'foreF'], extras: { x1: streamer(0), x2: streamer(1), x3: streamer(2) } }),
  // Side-on, as the painters showed the enemy: a haversack on the hip, and the plume on the helmet or the tassel on the tarbush.
  side: man({ ...SIDE, tool: [-10, -112, 20, 150], order: ['thighB', 'shinB', 'armF', 'foreF', 'thighA', 'shinA', 'x3', 'body', 'x2', 'head', 'tool', 'armR', 'foreR'], extras: { x2: piece([75, 108], [-13, -6, 26, 32], 'body'), x3: piece([72, 28], [-12, -28, 36, 58], 'head') } }),
  sabre: man({ ...SIDE, tool: [-14, -74, 28, 88], order: ['thighB', 'shinB', 'armF', 'foreF', 'thighA', 'shinA', 'x3', 'body', 'x2', 'head', 'tool', 'armR', 'foreR'], extras: { x2: piece([75, 108], [-13, -6, 26, 32], 'body'), x3: piece([72, 28], [-12, -28, 36, 58], 'head') } }),
  flag: man({ ...SIDE, tool: [-8, -122, 16, 182], order: ['thighB', 'shinB', 'tool', 'x1', 'x2', 'x3', 'armF', 'foreF', 'thighA', 'shinA', 'body', 'head', 'armR', 'foreR'], extras: {
    x1: piece([67, 30], [-3, -23, 29, 48], 'tool'), x2: piece([90, 30], [-3, -23, 29, 48], 'x1'), x3: piece([113, 30], [-3, -23, 29, 48], 'x2') } }),
  // The court: robes to the ground, an umbrella of honour behind, a cape that moves.
  court: man({ ...FRONT, body: [-34, -48, 68, 108], tool: [-18, -104, 36, 180], order: ['x1', ...LEGS, 'body', 'x2', 'tool', 'armR', 'foreR', 'armF', 'foreF', 'head'], extras: { x1: piece([102, 184], [-92, -186, 104, 190]), x2: piece([64, 84], [-40, -6, 80, 68], 'body') } }),
  // The altar tablet goes on the priest's head, and both his hands go up to it.
  tablet: man({ ...FRONT, body: [-34, -48, 68, 108], order: [...LEGS, 'body', 'armR', 'armF', 'head', 'x1', 'foreR', 'foreF'], extras: { x1: piece([64, 46], [-38, -38, 76, 44], 'head') } }),
  horse: { beast: true, order: ['hindB', 'shankB', 'foreB', 'cannonB', 'tail', 'body', 'hindA', 'shankA', 'foreA', 'cannonA', 'neck', 'rider', 'face', 'spear'], parts: {
    body: piece([68, 124], [-46, -24, 90, 44]), neck: piece([42, 116], [-44, -64, 64, 78], 'body'),
    hindB: piece([92, 130], [-12, -12, 24, 44], 'body', { like: 'hindA', shade: 0.8 }), shankB: piece([92, 130 + LEG], [-10, -7, 20, 38], 'hindB', { like: 'shankA', shade: 0.8 }),
    hindA: piece([97, 130], [-12, -12, 24, 44], 'body'), shankA: piece([97, 130 + LEG], [-10, -7, 20, 38], 'hindA'),
    foreB: piece([46, 130], [-12, -12, 24, 44], 'body', { like: 'hindA', shade: 0.8 }), cannonB: piece([46, 130 + LEG], [-10, -7, 20, 38], 'foreB', { like: 'shankA', shade: 0.8 }),
    foreA: piece([41, 130], [-12, -12, 24, 44], 'body', { like: 'hindA' }), cannonA: piece([41, 130 + LEG], [-10, -7, 20, 38], 'foreA', { like: 'shankA' }),
    tail: piece([106, 116], [-8, -6, 30, 58], 'body'), rider: piece([66, 118], [-32, -60, 60, 108], 'body'), face: piece([66, 66], [-26, -48, 52, 54], 'rider'), spear: piece([82, 76], [-14, -80, 34, 184], 'rider') } },
  gun: { beast: true, order: ['body', 'neck'], parts: { body: piece([66, 158], [-62, -42, 118, 72]), neck: piece([66, 158], [-28, -28, 56, 56]) } },
};
export const KINDS = Object.keys(RIGS), KIND = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const slotOf = (rig, name) => (rig.beast ? H : J)[name];

/** Lays boxes of [wide, high] on a sheet `wide` across, each as high up as it goes: a list of [x, y], and how far down the last one reaches. */
export function pack(boxes, wide, gap) {
  const sky = new Array(Math.ceil(wide)).fill(0), spots = []; let deep = 0;
  for (const i of boxes.map((_, k) => k).sort((a, b) => boxes[b][1] - boxes[a][1] || boxes[b][0] - boxes[a][0])) {
    const w = Math.ceil(boxes[i][0] + gap), h = boxes[i][1] + gap; let best = Infinity, at = -1;
    for (let x = 0; x + w <= sky.length; x++) { let top = 0; for (let k = x; k < x + w && top < best; k++) if (sky[k] > top) top = sky[k]; if (top < best) { best = top; at = x; } }
    if (at < 0) throw new Error('a box wider than the sheet');
    spots[i] = [at, best]; sky.fill(best + h, at, at + w); deep = Math.max(deep, best + h);
  }
  return { spots, deep };
}
// The pieces of one rig share a plate, and everyone of that rig is painted on such a plate: the narrowest waste of a few widths tried.
for (const rig of Object.values(RIGS)) {
  const own = Object.values(rig.parts).filter((p) => !p.like), boxes = own.map((p) => [p.box[2], p.box[3]]); let best = null;
  for (let w = Math.max(...boxes.map((b) => b[0])) + 5; w <= 260; w += 6) { const got = pack(boxes, w, 5); if (!best || w * got.deep < best.w * best.h) best = { w, h: got.deep, spots: got.spots }; }
  own.forEach((p, i) => { p.spot = best.spots[i]; });
  for (const p of Object.values(rig.parts)) if (p.like) p.spot = rig.parts[p.like].spot;
  rig.plate = { w: best.w, h: best.h };
}

/** Three rows of numbers for every rig, for the graphics card: the box; the spot on the plate and which piece comes n-th; the point, the parent and the shade. */
export function rigTable() {
  const out = new Float32Array(PARTS * 4 * 3 * KINDS.length);
  KINDS.forEach((kind, r) => {
    const rig = RIGS[kind], row = (n, j) => ((r * 3 + n) * PARTS + j) * 4;
    for (const [name, p] of Object.entries(rig.parts)) { const j = slotOf(rig, name); out.set(p.box, row(0, j)); out.set(p.spot, row(1, j)); out.set([p.at[0], p.at[1], p.from ? slotOf(rig, p.from) : -1, p.shade], row(2, j)); }
    for (let n = 0; n < PARTS; n++) out[row(1, n) + 2] = n < rig.order.length ? slotOf(rig, rig.order[n]) : -1;
  });
  return out;
}

/** Where a point of a piece is once every joint is turned: what the graphics card works out too. `v` is in the units of the drawing. */
export function whereIs(kind, name, v, angles, out = [0, 0]) {
  const rig = RIGS[kind]; let p = rig.parts[name], x = v[0] - p.at[0], y = v[1] - p.at[1], a = angles[slotOf(rig, name)];
  let c = Math.cos(a), s = Math.sin(a), px = x * c - y * s, py = x * s + y * c;
  while (p.from) { const up = rig.parts[p.from]; a = angles[slotOf(rig, p.from)]; c = Math.cos(a); s = Math.sin(a); x = p.at[0] - up.at[0]; y = p.at[1] - up.at[1]; px += x * c - y * s; py += x * s + y * c; p = up; }
  out[0] = px + p.at[0] + angles[14]; out[1] = py + p.at[1] + angles[15];
  return out;
}
