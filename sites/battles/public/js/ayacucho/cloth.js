// Ayacucho as one woven cloth, drawn from the battle's own data (UNITS, VOLLEYS, the gully in ground.js). It is a pure
// function of the battle's clock: draw(view, t) can be scrubbed backwards. West is left, so Sucre's side is blue on the
// left and the king's side is red on the right. One cell is one crossing of warp and weft; its fourth number says how
// far that crossing has come undone.
import { buildArmy, poseAt } from '../engine/timeline.js';
import { UNITS } from './battle.js';

export const DYE = { k: [26, 15, 18], r: [178, 23, 31], c: [219, 46, 41], p: [219, 56, 107], o: [237, 115, 26], y: [245, 184, 43], g: [51, 107, 43], d: [43, 92, 40], l: [104, 140, 52], t: [13, 107, 115], b: [28, 56, 138], i: [18, 33, 87], s: [69, 135, 194], w: [242, 230, 199], n: [107, 56, 31], u: [66, 33, 24], q: [34, 17, 20], v: [92, 33, 94], h: [184, 107, 64], a: [204, 178, 128], e: [219, 150, 40] };
const army = buildArmy(UNITS, 1824).map((u) => ({ ...u, figures: u.figures.length }));

// A man is seven crossings wide. b is the coat, w the trousers, m the plume and cuff.
const HEAD = ['..mk...', '..kkk..', '..kkk..', '..hhh..'];
const MARCH = [...HEAD, '.bbb..k', 'bbbbbk.', 'bwbbkh.', '.bbk...', '.www...'];
const STEPS = [['.w.w...', '.w..w..', 'kk..kk.'], ['..ww...', '..ww...', '..kkk..'], ['..w.w..', '.w..w..', '.kk.kk.'], ['..ww...', '..ww...', '..kkk..']];
const AIM = [...HEAD, '.bbbkkkk', 'bbbbhh..', 'bwbb....', '.bbb....', '.www....', '.w..w...', '.w..w...', 'kk..kk..'];
const RUN = [['..mk...', '..kkk..', '..hhh..', 'h.bbb..', '.bbbbbh', '..bbb..', '..www..', '.ww.ww.', 'kw...w.', '.....kk'], ['..mk...', '..kkk..', '..hhh..', '..bbb..', '.bbbbh.', '.hbbb..', '..www..', '..ww...', '...ww..', '...kk..']];
const DOWN = ['.........', 'k..bbbww.', 'khhbbbwwk'];
const RIDER = ['.....mk.........', '.....kkk........', '.....hhh.....k..', '....bbbb...xxkx.', '....bwbbh.xxxxxx', '....bbb..kxxx.xx', 'k...yyy.kxxx....', 'kxxxyyyxxxxx....', 'k.xxwwxxxxxx....', 'k.xxxkxxxxxx....'];
const GALLOP = [['.xxx.....xxxx...', 'xx.........xxx..', 'x............xx.', 'k.............k.'], ['..xxx...xxx.....', '...xxx.xxx......', '....xx.xx.......', '....kk.kk.......']];
const FLAG = { colombia: ['yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'bbbbbbb', 'rrrrrrr'], peru: ['rrwwwrr', 'rrwywrr', 'rrwywrr', 'rrwwwrr', 'rrwwwrr'], burgundy: ['rwwwwwr', 'wrwwwrw', 'wwrrrww', 'wrwwwrw', 'rwwwwwr'] };
const COAT = { patriot: { m: 'y', x: 'n' }, royalist: { b: 'c', m: 'w', w: 'w', x: 'a' } };

// Who is woven, and in which band. The clock, the advance, the losses and the disorder all come from UNITS. Only the
// bands are arranged: at this size men are larger than the ground they stand on, so each battalion gets its own.
const LANES = [['monet1', 0, 0.9], ['monet2', 1, -0.3], ['monet3', 2, -1.1], ['monet4', 3, 0.5], ['monet5', 4, -0.6], ['viceroy', 1.5, 0], ['gerona1', 3.4, 0.4], ['fernando', 4.5, 0], ['colombianHorse', 5, 0], ['pichincha', 6, 0]];
const PITCH = 17;

/** view: { cols, rows, x, scale, bands }: the crossing count, the part of the field in its middle, crossings a unit, and which of Monet's bands fit. */
export function draw({ cols, rows, x: cx, scale, bands }, t, cells) {
  const X = (x) => (x - cx) * scale + cols / 2, TOP = 5 + Math.floor((rows - 14 - (bands[1] - bands[0] + 1) * PITCH) / 2), lane = (n) => TOP + (n - bands[0]) * PITCH, beat = Math.floor(t * 9), deep = new Uint8Array(cols * rows);
  const put = (x, y, c, loose = 0) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= cols || y >= rows) return; const at = y * cols + x, i = at * 4, d = DYE[c], low = deep[at] && c !== 'q' ? 0.66 : 1; cells[i] = d[0] * low; cells[i + 1] = d[1] * low; cells[i + 2] = d[2] * low; cells[i + 3] = loose * 255; };
  const stamp = (art, x, y, swap = {}, { flip = false, loose = 0 } = {}) => { x = Math.round(x); y = Math.round(y); art.forEach((line, v) => { for (let u = 0; u < line.length; u++) { const c = line[u]; if (c !== '.') put(x + (flip ? line.length - 1 - u : u), y + v, swap[c] ?? c, loose); } }); };
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  // The pampa, the foot of Condorcunca on the right, and the gully: walls of cut earth stepping down into the dark.
  const end = lane(5) - 3;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const m = (((x - Math.round(X(22))) % 16) + 32) % 16 - 8, q = ((y - TOP) % PITCH + PITCH) % PITCH - 8, hill = Math.floor((X(48.5) - x + Math.abs(((y - TOP + 340) % 34) - 17)) / 3);
    let c = Math.abs(m) + Math.abs(q) < 3 && Math.floor((y - TOP + 340) / PITCH + Math.floor((x - Math.round(X(22)) + 320) / 16)) % 2 ? 'l' : 'g'; if (c === 'g' && q === -8) c = 'd'; if (c === 'g' && q === 0 && x % 2) c = 'd';
    if (hill < 0) { const e = -hill; c = e === 1 ? 'y' : e === 2 ? 'o' : ['n', 'n', 'h', 'n', 'u', 'n', 'r', 'n'][e % 8]; }
    put(x, y, c);
  }
  for (let y = 0; y < Math.min(rows, end); y++) { const tooth = Math.floor(Math.abs(((y - TOP + 340) % PITCH) - 8) / 3) * 2, half = Math.min(17, 2 + Math.floor((end - y) / 2) * 3) - tooth, mid = Math.round(X(22) + (Math.floor(y / 34) % 2 ? 1 : -1)); for (let d = -half; d <= half; d++) { const e = half - Math.abs(d); put(mid + d, y, e === 0 ? 'y' : e < 3 ? 'o' : e < 5 ? 'h' : e < 7 ? 'n' : e < 9 ? 'u' : 'q'); } }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = (y * cols + x) * 4, d = DYE.q; if (cells[i] === d[0] && cells[i + 1] === d[1]) deep[y * cols + x] = 1; }

  // Every battalion stands on its own woven mat. In order, the mat is whole. As order goes the mat unravels from the
  // side the enemy is on, and its threads trail back to where it broke.
  const shown = [];
  for (const [id, band, lag] of LANES) {
    if (band < bands[0] || band > bands[1]) continue;
    const unit = army.find((u) => u.id === id), clock = t + lag, pose = poseAt(unit.keys, clock), was = poseAt(unit.keys, clock - 0.6), dx = pose.x - was.x, speed = Math.abs(dx), side = unit.side === 'patriot' ? 1 : -1, y = lane(band) + 1, mounted = unit.kind === 'lancer', swap = COAT[unit.side];
    if (unit.kind === 'general') { shown.push({ unit, one: true, x: X(pose.x + 4), y: y + 2, side, speed, swap }); continue; }
    const files = mounted ? 3 : 4, wide = mounted ? 16 : 8, h = PITCH - 2, w = files * wide + 3, x = Math.round(X(pose.x) - w / 2), away = side * dx < -0.04, undone = side > 0 ? 0 : Math.max(0, Math.min(1, (pose.wild - 0.35) * 1.7)), broke = Math.min(...[58, 61, 64, 66].filter((k) => k <= clock).map((k) => poseAt(unit.keys, k).x), pose.x);
    for (let v = 0; v < h; v++) {
      const c = v === 0 || v === h - 1 ? 'y' : v === 1 || v === h - 2 ? (side > 0 ? 's' : 'r') : side > 0 ? 'e' : 'v', left = undone ? Math.floor((w * undone * (0.15 + 0.95 * hash(v >> 1, unit.figures + band * 5))) / 2) * 2 : 0;
      for (let u = left; u < w; u++) put(x + u, y + v, c, u < left + 3 && left ? 0.5 : 0);
      if (left && v % 3 === 1) for (let u = Math.round(X(broke) - w / 2 + hash(v, band) * 12); u < x + left; u++) put(u, y + v, v % 2 ? 'c' : v % 4 ? 'p' : 'y', 1);
    }
    if (unit.flag && undone < 0.8) shown.push({ banner: unit.flag, x: side > 0 ? x : x + w - 1, y: y - 1, side });
    const lost = Math.round(files * (1 - pose.alive) + (side > 0 ? -0.4 : 0.1));
    for (let i = 0; i < files; i++) {
      const file = side > 0 ? i : files - 1 - i, luck = hash(i + band * 3, 4), rank = files === 4 ? [2, 0, 3, 1][(i + band) % 4] : i, gone = rank >= files - lost && i !== 0;
      shown.push({ unit, side, swap, mounted, gone, away, speed, i, undone, band, x: x + 2 + file * wide + (gone ? X(broke) - X(pose.x) : (luck - 0.35) * 20 * undone), y: y + 1 + Math.round((hash(i, band) - 0.5) * 4 * undone), });
    }
  }
  shown.sort((p, q) => (q.gone ? 1 : 0) - (p.gone ? 1 : 0) || p.y - q.y);
  for (const m of shown) {
    if (m.banner) { for (let k = 0; k < 15; k++) put(m.x, m.y + k, 'k'); FLAG[m.banner].forEach((line, v) => { for (let u = 0; u < 7; u++) put(m.x - m.side * (1 + u), m.y + v + (Math.floor((u + beat) / 4) % 2), line[u]); }); continue; }
    if (m.one) { const h = m.speed > 0.15 ? Math.floor(beat / 2) % 2 : 0; stamp([...RIDER, ...GALLOP[h]], m.x - 8, m.y, { m: 'w', b: 'y', x: 'w', y: 'p' }, { flip: true }); continue; }
    if (m.gone) { stamp(DOWN, m.x, m.y + 10, m.swap, { flip: m.side < 0 }); continue; }
    const back = m.away && m.undone > 0.3, flip = m.side < 0 !== back, foot = beat + m.i * 3 + m.band;
    if (m.mounted) { stamp([...RIDER, ...GALLOP[m.speed > 0.1 ? Math.floor(foot / 2) % 2 : 0]], m.x, m.y, m.swap, { flip }); for (let k = 0; k < 13; k++) put(m.x + 7 + k, m.y + 6 - Math.floor(k / 4), k > 11 ? 'w' : 'k'); for (let k = 0; k < 4; k++) { put(m.x + 14 + k, m.y + 5, 'y'); put(m.x + 14 + k, m.y + 6, 'r'); } continue; }
    const art = back ? RUN[Math.floor(foot / 2) % 2] : m.undone > 0.25 && (foot >> 3) % 2 ? AIM : m.speed < 0.12 ? AIM : [...MARCH, ...STEPS[Math.floor(foot / 2) % 4]];
    stamp(art, m.x, m.y + (back ? 3 : 1), m.swap, { flip });
  }

  // Powder smoke is undyed wool: a stepped puff that opens, then loses every other thread, and again, until none is left.
  for (const [id, band, lag] of LANES) for (const slot of [0, 1]) {
    const unit = army.find((u) => u.id === id); if (band < bands[0] || band > bands[1] || unit.kind === 'lancer' || unit.kind === 'general') continue;
    const v = unit.side === 'patriot' ? [57, 72] : id.startsWith('monet') ? [59.4, 66.5] : [63, 67], life = 2.4, since = t + lag - v[0] - slot * 1.1 - hash(band, 2), round = Math.floor(since / life), from = v[0] - lag + slot * 1.1 + hash(band, 2) + round * life; if (since < 0 || from > v[1]) continue;
    const age = (since % life) / life, pose = poseAt(unit.keys, from + lag), side = unit.side === 'patriot' ? 1 : -1, xx = Math.round(X(pose.x) + side * (21 + age * 5)), yy = lane(band) + 6 + slot * 3 - Math.round(age * 4), size = Math.floor(2 + 5 * Math.sqrt(age));
    if (age < 0.07) { for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) / 1.5 + Math.abs(y) < 2.6) put(xx + x, yy + y, Math.abs(x) + Math.abs(y) < 2 ? 'w' : 'y'); continue; }
    for (let y = -size; y <= size; y++) for (let x = -size * 2; x <= size * 2; x++) { const d = Math.floor(Math.abs(x) / 2) + Math.abs(y); if (d <= size && (age < 0.5 || (yy + y) % 2 === 0) && (age < 0.75 || (yy + y) % 4 === 0)) put(xx + x, yy + y, d > size - 1 ? 'a' : 'w', age < 0.5 ? 0.2 : 1); }
  }

  // The border that holds the cloth, as on the front page.
  const B = 9; for (let y = 0; y < B; y++) for (let x = 0; x < cols; x++) { const m = x % 12, c = y === 0 ? 'k' : y === 1 ? 'y' : m < 6 ? (y - 2 > m ? 'r' : 'o') : y - 2 > 11 - m ? 'r' : 'k'; put(x, rows - B + y, c); if (y < 4) put(x, 3 - y, 'kyrk'[y]); }
  return cells;
}
