// Everything in the room that stays put: walls and showcases, pictures on the back wall, what stands on the showcases,
// and the light. Built once per floor, already turned to fit the screen (see `turned` in stage.js).
import { Form, lathe, ball, tube, box, raise, skirt, lid, rounded, outlines, bridge, hex, mat } from './form.js';
import { WALL } from '../core/floor.js';

const BRASS = hex('#D9A84E'), IVORY = hex('#E9DEC6'), INK = hex('#181614');
export const TOP = 0.46;
const dice = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };

// ---- small things for the tops of the showcases, all within a third of a tile
const pot = (c, line) => lathe(line, c, 0.55, 20);
const THINGS = {
  vase: (r) => pot(hex(['#B4532F', '#2E6E8E', '#D9CDB4', '#3E7A5C'][Math.floor(r() * 4)]), [[.05, 0], [.07, .01], [.12, .10], [.13, .17], [.08, .25], [.05, .28], [.07, .32], [.06, .32]]),
  urn: (r) => pot(hex(['#1E1B1A', '#9A4A2A', '#C9B58C'][Math.floor(r() * 3)]), [[.06, 0], [.04, .03], [.10, .09], [.15, .18], [.13, .24], [.07, .27], [.10, .30], [.09, .30]]),
  globe: () => new Form().add(lathe([[.09, 0], [.08, .02], [.02, .04], [.02, .10]], BRASS, 0.95, 16)).add(ball(.12, hex('#3D7C93'), 0.6).at(0, .21, 0)).add(tube([[-.13, .21, 0, .008], [-.09, .30, 0, .008], [0, .345, 0, .008], [.09, .30, 0, .008], [.13, .21, 0, .008]], BRASS, 0.95, 6)),
  obelisk: () => raise([[-.09, -.09], [.09, -.09], [.09, .09], [-.09, .09]], [[0, 0], [0, .03], [.02, .03], [.045, .29], [.088, .36]], hex('#B98A55'), 0.4),
  books: (r) => { const f = new Form(); ['#7C2230', '#1F3F66', '#C79A4B'].forEach((c, k) => f.add(box(.26 - k * .03, .05, .18, hex(c), 0.2, .006).turned(0, r() * .7 - .3, 0).at(0, k * .05, 0))); return f; },
  shell: () => { const p = []; for (let k = 0; k < 26; k++) { const a = k * .55, q = .13 * Math.exp(-k * .09); p.push([Math.cos(a) * q, .07 + k * .002, Math.sin(a) * q, .062 * Math.exp(-k * .08)]); } return tube(p, hex('#E3B79A'), 0.7, 10); },
  frame: (r) => { const c = hex(['#C06A3C', '#3E7A8C', '#8E9A4C', '#B6893E'][Math.floor(r() * 4)]); return new Form().add(box(.34, .26, .03, BRASS, 0.92, .008)).add(box(.27, .19, .01, c, 0.1, .002).at(0, .035, .021)).turned(-.35, 0, 0).at(0, .02, 0); },
  boat: () => { const f = new Form(); f.add(raise([[-.17, 0], [-.10, -.05], [.10, -.05], [.18, 0], [.10, .05], [-.10, .05]], [[.03, 0], [.005, .05], [0, .07]], hex('#7A4526'), 0.3)); f.add(tube([[0, .07, 0, .008], [0, .34, 0, .006]], hex('#C9A46A'), .2, 6)); f.add(box(.15, .17, .008, IVORY, 0.1, .002).at(.02, .13, 0)); return f; },
  clock: () => new Form().add(box(.20, .26, .11, hex('#5A3220'), 0.5, .02)).add(lathe([[0, 0], [.075, 0], [.075, .012], [0, .012]], IVORY, 0.4, 20).turned(Math.PI / 2, 0, 0).at(0, .16, .056)).add(ball(.02, BRASS, .95, 8, 6).at(0, .29, 0)),
  bones: () => new Form().add(ball(.07, IVORY, 0.4).sized(1, .85, 1.35).at(0, .09, .04)).add(tube([[-.13, .03, -.05, .018], [.13, .03, -.09, .018]], IVORY, .3, 8)),
  butterfly: (r) => { const f = new Form(), c = hex(['#2F78B8', '#D98A2B', '#B8405A'][Math.floor(r() * 3)]); f.add(box(.26, .02, .26, hex('#E9DEC6'), 0.1, .004)); for (const s of [-1, 1]) { f.add(ball(.055, c, .5, 10, 6).sized(1, .18, 1.25).at(s * .058, .04, -.03)); f.add(ball(.04, c, .5, 10, 6).sized(1, .18, 1.1).at(s * .045, .04, .06)); } f.add(tube([[0, .045, -.08, .01], [0, .045, .09, .008]], INK, .2, 6)); return f; },
  cone: () => lathe([[.13, 0], [.13, .02], [.11, .02], [.015, .33], [0, .34]], hex('#C9793C'), 0.2, 18),
  crate: (r) => box(.30, .24, .26, hex('#8A6338'), 0.05, .01).turned(0, r() - .5, 0),
  helm: () => lathe([[.10, 0], [.11, .05], [.12, .14], [.09, .22], [.02, .26], [0, .30]], hex('#8E969C'), 0.95, 20),
  coral: (r) => { const f = new Form(); for (let k = 0; k < 7; k++) { const a = k * .9 + r(), q = .03 + r() * .09; f.add(tube([[0, 0, 0, .025], [Math.cos(a) * q * .6, .12, Math.sin(a) * q * .6, .02], [Math.cos(a) * q * 1.6, .2 + r() * .12, Math.sin(a) * q * 1.6, .012]], hex('#D86E5A'), .3, 7)); } return f; },
};
const SHELF = {
  cloakroom: ['books', 'urn', 'helm'], 'long-gallery': ['frame', 'helm', 'vase'], 'marble-hall': ['urn', 'vase', 'cone'], moths: ['butterfly', 'butterfly', 'books'], bones: ['bones', 'shell', 'bones'], clocks: ['clock', 'clock', 'globe'],
  'map-room': ['globe', 'books', 'frame'], ceramics: ['vase', 'urn', 'vase'], egypt: ['obelisk', 'urn', 'obelisk'], ships: ['boat', 'boat', 'globe'], mirrors: ['vase', 'frame', 'clock'], whale: ['shell', 'coral', 'shell'], lab: ['frame', 'urn', 'books'], stores: ['crate', 'crate', 'crate'], 'opening-time': ['vase', 'globe', 'obelisk'],
};

// g: { w, h, at(x, y) } the plan as it lies on screen
export function makeRoom(f, g, look) {
  const still = new Form(), [foot, side, rim, top] = look.wall, r = dice(f.id.length * 977 + f.w), loops = outlines(g.w, g.h, (x, y) => g.at(x, y) === WALL);
  const steps = [[.05, 0], [.05, .07], [.08, .09], [.08, TOP - .06], [.055, TOP - .045], [.055, TOP - .012], [.075, TOP]], cols = [foot, foot, side, rim, rim, rim], shine = [.5, .5, .25, .93, .93, .93];
  const holes = loops.filter((l) => l.hole), edge = (l) => skirt(still, rounded(l.pts, .16), steps, cols, shine);
  const inner = holes.map(edge);
  for (const l of loops) {
    if (l.hole) continue;
    const ring = l.pts.some((p) => p[0] === 0 && p[1] === 0) && holes.length;
    let pts = edge(l); if (ring) for (const q of inner) pts = bridge(pts, q);
    lid(still, pts, TOP, top, .18);
  }
  if (!f.whale) stand(f, g, still, r); else plinth(f, g, still, look);
  backWall(f, g, still, look, r);
  return still;
}
function stand(f, g, still, r) {
  const kinds = SHELF[f.id] || ['vase'], wall = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.at(x, y) === WALL;
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    if (!wall(x, y) || (x + y * 2) % 2) continue;
    // alone, or in a row: something in the middle of every other cell
    if (wall(x - 1, y) !== wall(x + 1, y) && r() < 0.35) continue;
    if (r() < 0.45) continue;
    const thing = THINGS[kinds[Math.floor(r() * kinds.length)]](r);
    still.add(lathe([[.25, 0], [.25, .025], [.235, .035], [0, .035]], hex('#1A1715'), .5, 22).at(x + .5, TOP, y + .5));
    still.add(thing, mat.chain(mat.move(x + .5, TOP + .03, y + .5), mat.turnY(r() * .8 - .4), mat.size(1.35)));
  }
}
function plinth(f, g, still, look) {
  const [x0, y0, x1, y1] = g.box(f.whale), pts = [[x0 + .9, y0 + .9], [x1 + .1, y0 + .9], [x1 + .1, y1 + .1], [x0 + .9, y1 + .1]];
  still.add(raise(pts, [[0, TOP], [0, TOP + .06], [.03, TOP + .08]], [look.wall[2]], .93, .5, hex('#16324A')));
}
// The far wall, with pictures, brass lamps and a door at each end of the night.
function backWall(f, g, still, look, r) {
  const tall = 2.05, z = .06;
  still.add(box(g.w - .1, tall, .22, look.tall, .12, .02).at(g.w / 2, TOP * .5, z - .05));
  still.add(box(g.w - .02, .07, .30, look.wall[2], .93, .015).at(g.w / 2, TOP * .5 + tall, z - .05));
  still.add(box(g.w - .1, .035, .25, look.wall[2], .93, .008).at(g.w / 2, TOP + .28, z - .04));
  const n = Math.max(2, Math.floor(g.w / 2.6)), gap = g.w / n, paint = ['#B4532F', '#2E6E8E', '#C9A24E', '#4E7A58', '#8E3B46', '#D9C9A4', '#3B4E7A'];
  for (let k = 0; k < n; k++) {
    const x = gap * (k + .5), w = 1.0 + r() * .75, h = .78 + r() * .28, y = TOP + .48;
    if (f.id === 'stores') { still.add(box(w + .3, .04, .3, hex('#6E7A84'), .4, .01).at(x, TOP + .5, z + .14)); for (let q = 0; q < 3; q++) still.add(box(.26, .16 + r() * .14, .22, hex(['#8A6338', '#A47B48', '#6E5132'][q]), .05, .01).at(x - .4 + q * .4, TOP + .54, z + .16)); continue; }
    still.add(box(w + .12, h + .12, .06, look.wall[2], .93, .025).at(x, y - .06, z + .08));
    const c = Math.floor(r() * paint.length), a = hex(paint[c]), b = hex(paint[(c + 3) % paint.length]), d = hex(paint[(c + 5) % paint.length]);
    still.add(box(w, h, .02, a, .12, .004).at(x, y, z + .115));
    // a picture of nothing in particular: land, a hill and something bright above it
    still.add(box(w * .98, h * (.25 + r() * .2), .012, b, .1, .002).at(x, y + .01, z + .124));
    still.add(ball(h * .16, d, .1, 14, 8).sized(1, 1, .12).at(x + (r() - .5) * w * .5, y + h * .72, z + .128));
    still.add(tube([[x - .16, y + h + .16, z + .22, .018], [x + .16, y + h + .16, z + .22, .018]], BRASS, .95, 8));
  }
}

// ---- light. A small picture of the room from above: soft lamps, darker by the walls.
export function lightOf(f, g, look) {
  const k = 8, w = g.w * k, h = g.h * k, solid = new Float32Array(w * h), px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) solid[y * w + x] = g.at(Math.floor(x / k), Math.floor(y / k)) === WALL ? 1 : 0;
  const blur = (a, r) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let q = -r; q <= r; q++) s += a[Math.max(0, Math.min(h - 1, y + dy * q)) * w + Math.max(0, Math.min(w - 1, x + dx * q))]; b[y * w + x] = s / (2 * r + 1); } a = b; } return a; };
  const near = blur(blur(solid, 2), 2), lamps = [], n = Math.max(2, Math.round(g.w / 4.4)), m = Math.max(2, Math.round(g.h / 4.4));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) lamps.push([(i + .5 + (j % 2 ? .22 : -.22)) * g.w / n, (j + .5) * g.h / m, 2.05]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = (x + .5) / k, Y = (y + .5) / k, i = y * w + x, l = [...look.air]; let s = 0;
    for (const q of lamps) { const d = Math.hypot(X - q[0], Y - q[1]) / q[2]; s += .72 * Math.exp(-d * d * 1.1); }
    s += .30 * Math.exp(-Y * .9);
    const ao = solid[i] ? 1.08 : 1 - .62 * Math.max(0, near[i] - .28);
    for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.min(255, (l[c] + look.lamp[c] * s * 1.25) * ao * 127);
    px[i * 4 + 3] = 255;
  }
  return { w, h, px };
}
