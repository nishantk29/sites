// The city a level runs through, built once: the road and what holds it up, the street of houses behind it, the roofs
// beyond and the towers on the skyline. Everything follows the road down the hill.
import { Shape, MADE as M, hex, tone, mixed, dice, mat } from './shape.js';
import { height, lean, GAP } from '../core/track.js';

export const WIDE = 1.9, CHUNK = 48; // half the width of the road; how much of the level each kept piece covers
const BRASS = hex('#D9A545'), IRON = hex('#2E3440'), STONE = hex('#A79E90'), CREAM = hex('#D8CDB6'), SLATE = hex('#4C5869'), WOOD = hex('#7A5236'), COPPER = hex('#5E9C88');
const WALLS = {
  night: ['#8C5F4E', '#A47B5C', '#6F6A78', '#8E8474', '#7B4E46', '#5F6B7A'], dawn: ['#A2705A', '#6E7F88', '#B08C68', '#8B5B4F', '#C0A684', '#6B6470'],
  day: ['#C08A66', '#D6B88C', '#A8644E', '#B9A892', '#8E9AA0', '#D9C8A8', '#9C5B48'],
};
const set = (h) => (h < 4 ? WALLS.night : h < 7 ? WALLS.dawn : WALLS.day).map(hex);

export function makeCity(L) {
  const r = dice(L.id), walls = set(L.hour), chunks = new Map(), lamps = [], at = (x) => { const i = Math.floor(x / CHUNK); if (!chunks.has(i)) chunks.set(i, new Shape(16000)); return chunks.get(i); };
  // the lie of the land: a slow curve under the lowest road, so rows of houses step down the hill together
  const N = Math.ceil((L.end.x + 260) / 8), ground = [];
  for (let i = -16; i < N; i++) { const x = i * 8; let y = 1e9; for (const p of L.paths) if (x >= p.x0 - 12 && x <= p.x1 + 12) y = Math.min(y, height(p, Math.max(p.x0, Math.min(p.x1, x)))); ground.push(y); }
  for (let i = 1; i < ground.length; i++) if (ground[i] > 1e8) ground[i] = ground[i - 1]; for (let i = ground.length - 2; i >= 0; i--) if (ground[i] > 1e8) ground[i] = ground[i + 1];
  const land = (x, n = 3) => { let s = 0; for (let k = -n; k <= n; k++) s += ground[Math.max(0, Math.min(ground.length - 1, Math.round(x / 8) + 16 + k))]; return s / (n * 2 + 1); };

  // what a place is known by: chimneys over the works, glass roofs over the gardens
  const KNOWN = { works: [stack, stack, clockTower, stack], glasshouse: [palmHouse, spire, palmHouse, dome] };
  for (const p of L.paths) road(p);
  street(); beyond(); skyline(); furniture();
  return { chunks, lamps, land };

  // ---------------------------------------------------------------- the road itself
  function road(p) {
    const thin = p.thin || p.kind === 'rail', stone = L.hour < 4 ? tone(STONE, 0.86) : STONE, top = p.kind === 'wet' ? M.wet : p.kind === 'belt' ? M.belt : M.flags, col = p.kind === 'belt' ? hex('#5A4A40') : p.kind === 'wet' ? hex('#8FA0A6') : L.id === 'roofs' ? hex('#8791A0') : stone;
    if (p.kind === 'rail') return rail(p); if (p.kind === 'glass') return pane(p);
    const deck = p.bridge || thin, step = 1;
    for (let x = p.x0; x < p.x1 - 0.01; x += step) {
      const b = Math.min(p.x1, x + step), y0 = height(p, x), y1 = height(p, b), s = at(x), made = L.id === 'roofs' && p.kind === 'stone' ? M.slate : top, uv = [x, -WIDE, b, WIDE];
      const m0 = lean(p, x), m1 = lean(p, b), n0 = 1 / Math.hypot(1, m0), n1 = 1 / Math.hypot(1, m1);
      const A = [x, y0, WIDE, -m0 * n0, n0], B = [b, y1, WIDE, -m1 * n1, n1], put = (q, z) => s.v(q[0], q[1], z, q[3], q[4], 0, col, p.kind === 'belt' ? M.belt : made, q[0], z, made === M.slate ? 50 : 30);
      put(A, WIDE); put(B, WIDE); put(B, -WIDE); put(A, WIDE); put(B, -WIDE); put(A, -WIDE); void uv;
      // a lip along the near edge, with its top edge taken off
      const lip = tone(col, 1.12), t = 0.34; s.quad([x, y0 - t, WIDE + 0.14], [b, y1 - t, WIDE + 0.14], [b, y1 - 0.05, WIDE + 0.14], [x, y0 - 0.05, WIDE + 0.14], lip, 0, null, 30); s.quad([x, y0 - 0.05, WIDE + 0.14], [b, y1 - 0.05, WIDE + 0.14], [b, y1 + 0.02, WIDE + 0.02], [x, y0 + 0.02, WIDE + 0.02], tone(lip, 1.15), 0, null, 40); s.quad([x, y0 + 0.02, WIDE + 0.02], [b, y1 + 0.02, WIDE + 0.02], [b, y1 + 0.02, WIDE - 0.22], [x, y0 + 0.02, WIDE - 0.22], tone(lip, 1.05), 0, null, 40);
      if (deck) { s.quad([x, y0 - 0.75, WIDE], [b, y1 - 0.75, WIDE], [b, y1 - t, WIDE], [x, y0 - t, WIDE], tone(IRON, 1.3), M.metal); s.quad([b, y1 - 0.75, -WIDE], [x, y0 - 0.75, -WIDE], [x, y0, -WIDE], [b, y1, -WIDE], tone(col, 0.7)); s.quad([x, y0 - 0.75, -WIDE], [b, y1 - 0.75, -WIDE], [b, y1 - 0.75, WIDE], [x, y0 - 0.75, WIDE], tone(IRON, 0.9)); }
    }
    for (const [x, y, k] of [[p.x0, p.ys[0], -1], [p.x1, p.ys.at(-1), 1]]) if (!L.paths.some((q) => q !== p && !q.thin && Math.abs((k < 0 ? q.x1 : q.x0) - x) < 0.3 && Math.abs((k < 0 ? q.ys.at(-1) : q.ys[0]) - y) < 0.5)) { const s = at(Math.min(x, p.x1 - 0.1)), f = [[x, y - (deck ? 0.75 : 40), k * WIDE], [x, y - (deck ? 0.75 : 40), -k * WIDE], [x, y + 0.02, -k * WIDE], [x, y + 0.02, k * WIDE]]; s.quad(...f, deck ? IRON : tone(walls[p.n % walls.length], 0.9), deck ? 0 : M.brick, [0, 0, WIDE * 2, deck ? 0.75 : 40]); s.box(x - (k > 0 ? 0.3 : 0), y - 0.36, -WIDE - 0.1, x + (k > 0 ? 0 : 0.3) + k * 0.16, y + 0.03, WIDE + 0.16, tone(CREAM, 0.95), 0, { e: 0.04 }); }
    if (deck) { for (let x = p.x0 + 2; x < p.x1 - 1; x += 9) { const y = height(p, x) - 0.7; let foot = y - 30; for (const q of L.paths) if (q !== p && !q.thin && x > q.x0 && x < q.x1) { const h = height(q, x); if (h < y - 2) foot = Math.max(foot, h); } const s = at(x); s.box(x - 0.16, foot, -WIDE + 0.05, x + 0.16, y, -WIDE + 0.37, IRON, M.metal); for (const d of [-1, 1]) s.tube([[x, y - 1.7, -WIDE + 0.2, 0.08], [x + d * 0.6, y - 0.6, -WIDE + 0.2, 0.08], [x + d * 1.6, y, -WIDE + 0.2, 0.08]], IRON, M.metal, { sides: 6, caps: false }); } return; }
    // houses under the road, their fronts to us
    let x = p.x0; let last = -1;
    while (x < p.x1 - 0.1) {
      const w = Math.min(p.x1 - x, [5, 7.5, 10, 7.5][Math.floor(r() * 4)]), end = p.x1 - x - w < 3 ? p.x1 : x + w; let k = Math.floor(r() * walls.length); if (k === last) k = (k + 1) % walls.length; last = k;
      const arch = L.id === 'aqueduct' || L.id === 'observatory' && r() < 0.3, wall = arch ? tone(STONE, 0.95) : walls[k], s = at(x), foot = Math.min(height(p, x), height(p, end)) - 34;
      for (let a = x; a < end - 0.01; a += arch ? 0.25 : 1) { const b = Math.min(end, a + (arch ? 0.25 : 1)), t0 = height(p, a) - 0.34, t1 = height(p, b) - 0.34, base = Math.min(height(p, x), height(p, end)) - 0.34; const uy = (y) => y - (base - 33.45); s.quad([a, foot, WIDE], [b, foot, WIDE], [b, t1, WIDE], [a, t0, WIDE], wall, 0, null, 10); if (!arch) front(s, a, b, x, foot, t0, t1, uy, wall); else stonework(s, a, b, x, end, foot, t0, t1, wall); }
      s.box(x - 0.09, foot, WIDE, x + 0.09, Math.min(height(p, x), height(p, x + 0.2)) - 0.36, WIDE + 0.07, tone(wall, 0.72), 0, { skip: 'bd' });
      x = end;
    }
  }
  function front(s, a, b, x0, foot, t0, t1, uy, wall) { const z = WIDE + 0.004, y = Math.min(t0, t1) - 0.02, P = [[a, foot], [b, foot], [b, y], [a, t0 === t1 ? y : y]]; const c = [P[0], P[1], P[2], P[0], P[2], P[3]]; for (const q of c) s.v(q[0], q[1], z, 0, 0, 1, wall, M.front, q[0] - x0, uy(q[1]), 15); }
  function stonework(s, a, b, x0, x1, foot, t0, t1, wall) { // an arch: the opening is a dark face set back
    const z = WIDE + 0.005, w = x1 - x0, mid = (x0 + x1) / 2, half = w / 2 - 0.9, open = (x) => { const d = Math.abs(x - mid); return d < half ? Math.sqrt(half * half - d * d) : -1; }, top = Math.min(t0, t1), crown = Math.min(t0, t1) - 1.4;
    for (const q of [[a, foot], [b, foot], [b, top], [a, foot], [b, top], [a, top]]) s.v(q[0], q[1], z, 0, 0, 1, wall, M.brick, q[0] * 0.6, q[1] * 0.6, 15);
    const oa = open(a), ob = open(b), spring = crown - half; if (oa >= 0 || ob >= 0) s.quad([a, foot, z + 0.01], [b, foot, z + 0.01], [b, spring + Math.max(0, ob), z + 0.01], [a, spring + Math.max(0, oa), z + 0.01], tone(wall, 0.42), M.brick, [a * 0.6, foot * 0.6, b * 0.6, spring * 0.6], 5);
  }
  function rail(p) {
    for (let x = p.x0; x < p.x1 - 0.01; x += 1) { const b = Math.min(p.x1, x + 1), y0 = height(p, x), y1 = height(p, b), s = at(x); for (const z of [-0.42, 0.42]) { s.quad([x, y0 - 0.16, z + 0.09], [b, y1 - 0.16, z + 0.09], [b, y1, z + 0.09], [x, y0, z + 0.09], tone(BRASS, 0.75), M.metal, null, 90); s.quad([x, y0, z + 0.09], [b, y1, z + 0.09], [b, y1, z - 0.09], [x, y0, z - 0.09], tone(BRASS, 1.1), M.metal, null, 110); } if (Math.round(x) % 2 === 0) s.box(x + 0.3, y0 - 0.34, -0.85, x + 0.62, y0 - 0.15 + (y1 - y0) * 0.4, 0.85, WOOD, M.planks); }
    for (let x = p.x0 + 1.5; x < p.x1; x += 8) { const y = height(p, x) - 0.3, s = at(x); for (const [a, b] of [[-0.9, -2.2], [0.9, 2.2]]) s.tube([[x, y, a * 0.6, 0.09], [x, y - 12, b, 0.12], [x, y - 34, b * 1.7, 0.14]], IRON, M.metal, { sides: 7, caps: false }); s.tube([[x, y - 5, -1.1, 0.06], [x, y - 5, 1.1, 0.06]], IRON, M.metal, { sides: 6, caps: false }); s.box(x - 0.12, y - 0.1, -0.9, x + 0.12, y + 0.02, 0.9, IRON, M.metal); }
  }
  function pane(p) { // the iron frame stays when the glass has gone
    const s = at(p.x0), y = p.ys[0]; for (const z of [-WIDE, WIDE]) s.box(p.x0, y - 0.3, z - 0.07, p.x1, y - 0.02, z + 0.07, tone(CREAM, 1.05), 0, { e: 0.03 }); for (const x of [p.x0, p.x1 - 0.14]) s.box(x, y - 0.3, -WIDE, x + 0.14, y - 0.02, WIDE, tone(CREAM, 1.05), 0, { e: 0.03 });
    for (const z of [-WIDE, WIDE]) for (const [a, b] of [[p.x0 + 0.1, 1], [p.x1 - 0.1, -1]]) s.tube([[a, y - 3.2, z, 0.05], [a + b * 0.3, y - 1.4, z, 0.05], [a + b * 1.4, y - 0.25, z, 0.05]], CREAM, 0, { sides: 6, caps: false }); s.box(p.x0, y - 34, -0.2, p.x0 + 0.24, y - 0.3, 0.2, tone(CREAM, 0.9), 0);
  }

  // ---------------------------------------------------------------- a house: front to us, a pitched roof, chimneys
  function house(s, x, z, w, d, foot, tall, wall, o = {}) {
    const x1 = x + w, zb = z - d, y = foot + tall, shop = o.shop ? M.shopfront : M.front, n = Math.max(1, Math.round(tall / 3.3)), k = n * 3.3 / tall;
    const face = (a, b, c, e, len) => { const P = [a, b, c, e], U = [[0, 0], [len, 0], [len, tall * k], [0, tall * k]], ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz); for (const i of [0, 1, 2, 0, 2, 3]) s.v(...P[i], -uz / l, 0, ux / l, wall, shop, U[i][0], U[i][1], 15); };
    const fit = Math.max(1, Math.round(w / 2.5)) * 2.5, fd = Math.max(1, Math.round(d / 2.5)) * 2.5; face([x, foot, z], [x1, foot, z], [x1, y, z], [x, y, z], fit); face([x1, foot, z], [x1, foot, zb], [x1, y, zb], [x1, y, z], fd); face([x, foot, zb], [x, foot, z], [x, y, z], [x, y, zb], fd);
    s.box(x - 0.12, foot - 40, zb, x1 + 0.12, foot + 0.1, z + 0.12, tone(wall, 0.7), M.brick, { skip: 'bd' });
    const c = tone(CREAM, 0.95); s.box(x - 0.2, y - 0.1, zb - 0.2, x1 + 0.2, y + 0.28, z + 0.3, c, 0, { e: 0.06, skip: 'b' }); if (n > 1) s.box(x - 0.06, foot + 3.2 / k, z - 0.05, x1 + 0.06, foot + 3.42 / k, z + 0.1, c, 0, { skip: 'bd' });
    const roof = o.roof || tone(mixed(SLATE, wall, r() * 0.25), 0.85 + r() * 0.35), up = o.up ?? 1.6 + r() * 1.8, ry = y + 0.26, mid = (z + zb) / 2, kind = o.kind ?? r();
    if (kind < 0.55) { s.quad([x - 0.25, ry, z + 0.3], [x1 + 0.25, ry, z + 0.3], [x1 + 0.25, ry + up, mid], [x - 0.25, ry + up, mid], roof, M.slate, null, 45); s.quad([x1 + 0.25, ry, zb], [x - 0.25, ry, zb], [x - 0.25, ry + up, mid], [x1 + 0.25, ry + up, mid], roof, M.slate, null, 45); for (const [a, q] of [[x, -1], [x1, 1]]) { const t = [[a, ry, z], [a, ry, zb], [a, ry + up, mid]]; if (q < 0) t.reverse(); for (const v of t) s.v(v[0], v[1], v[2], q, 0, 0, wall, M.brick, v[2], v[1], 15); } s.box(x - 0.27, ry + up - 0.08, mid - 0.12, x1 + 0.27, ry + up + 0.08, mid + 0.12, tone(roof, 0.8), 0); }
    else if (kind < 0.9) { // a mansard: steep, then nearly flat, with windows in the steep part
      const h2 = up + 0.8, i = 0.9; s.quad([x - 0.1, ry, z + 0.2], [x1 + 0.1, ry, z + 0.2], [x1 - 0.1, ry + h2, z - i], [x + 0.1, ry + h2, z - i], roof, M.slate, null, 45); s.quad([x1 + 0.1, ry, z + 0.2], [x1 + 0.1, ry, zb], [x1 - 0.1, ry + h2, zb + i], [x1 - 0.1, ry + h2, z - i], roof, M.slate, null, 45); s.quad([x - 0.1, ry, zb], [x - 0.1, ry, z + 0.2], [x + 0.1, ry + h2, z - i], [x + 0.1, ry + h2, zb + i], roof, M.slate, null, 45); s.quad([x, ry + h2, z - i], [x1, ry + h2, z - i], [x1, ry + h2 + 0.5, mid], [x, ry + h2 + 0.5, mid], tone(roof, 0.9), M.plain, null, 45);
      const m = Math.max(1, Math.floor(w / 3)); for (let j = 0; j < m; j++) { const q = x + (j + 0.5) * w / m; s.box(q - 0.55, ry + 0.2, z - 0.9, q + 0.55, ry + 1.7, z + 0.15, c, 0, { skip: 'bd' }); s.quad([q - 0.38, ry + 0.4, z + 0.16], [q + 0.38, ry + 0.4, z + 0.16], [q + 0.38, ry + 1.5, z + 0.16], [q - 0.38, ry + 1.5, z + 0.16], r() < 0.3 && L.hour < 7 ? hex('#FFC36A') : hex('#26303C'), r() < 0.3 && L.hour < 7 ? M.glow : M.metal, null, 90); }
    } else s.box(x - 0.1, ry, zb, x1 + 0.1, ry + 0.8, z + 0.1, tone(wall, 0.9), M.brick, { e: 0.05, skip: 'b' });
    if (o.pots !== false) for (let j = 0; j < 1 + Math.floor(r() * 2); j++) chimney(s, x + 0.8 + r() * (w - 1.6), mid + (r() - 0.5) * d * 0.4, ry + up * 0.5, 1.6 + r() * 1.2 + up * 0.4, tone(wall, 0.8));
  }
  function chimney(s, x, z, y, h, c) { s.box(x - 0.5, y, z - 0.32, x + 0.5, y + h, z + 0.32, c, M.brick, { skip: 'd' }); s.box(x - 0.58, y + h - 0.05, z - 0.4, x + 0.58, y + h + 0.13, z + 0.4, tone(c, 0.8)); for (const d of [-0.24, 0.24]) s.at(x + d, y + h + 0.1, z).lathe([[0.15, 0], [0.13, 0.35], [0.17, 0.4], [0.17, 0.46]], hex('#B5653F'), 0, { sides: 8 }).done(); }

  // the terrace that runs along behind the road
  function street() {
    for (let x = -40; x < L.end.x + 70;) {
      const w = 6 + r() * 7, roads = L.paths.filter((p) => p.x1 > x - 1 && p.x0 < x + w + 1).map((p) => Math.max(height(p, x), height(p, x + w), height(p, x + w / 2))), top = roads.length ? Math.max(...roads) : land(x), low = roads.length ? Math.min(...roads) : land(x);
      const open = r() < 0.17; if (!open) { const tall = Math.min(top - low, 9) + 3.3 * (1 + Math.floor(r() * 2.6)), foot = low - 0.1 - (r() < 0.3 ? 0.4 : 0); house(at(x), x, -4.4 - r() * 1.2, w, 7 + r() * 3, foot, tall, walls[Math.floor(r() * walls.length)], { shop: r() < 0.6 }); }
      else if (L.hour > 5 || r() < 0.5) tree(at(x), x + w / 2, land(x + w / 2, 0) - 0.4, -5.5 - r() * 2, 1 + r() * 0.5);
      x += w + (r() < 0.25 ? 0.8 + r() * 2 : 0);
    }
    // the pavement between the road and the houses
    for (const p of L.paths) if (!p.bridge && !p.thin && p.kind !== 'rail') for (let x = p.x0; x < p.x1 - 0.01; x += 2) { const b = Math.min(p.x1, x + 2), y0 = height(p, x) - 0.06, y1 = height(p, b) - 0.06; at(x).quad([x, y0, -WIDE], [b, y1, -WIDE], [b, y1, -8], [x, y0, -8], tone(STONE, 0.8), M.flags, [x, 0, b, 6], 20); }
  }
  function tree(s, x, y, z, k) { s.box(x - 1.3, y - 34, z - 1.2, x + 1.3, y + 0.35, z + 1.2, tone(STONE, 0.8), M.brick, { e: 0.08 }); s.tube([[x, y - 1, z, 0.22 * k], [x + 0.1, y + 1.6 * k, z, 0.15 * k], [x, y + 3 * k, z, 0.09 * k]], hex('#4A382E'), 0, { sides: 7 }); for (let i = 0; i < 6; i++) { const a = i * 1.1 + r(), q = i ? 0.85 * k : 0; s.at(x + Math.cos(a) * q, y + (3.3 + (i % 3) * 0.55) * k, z + Math.sin(a) * q).ball((1.05 + r() * 0.35) * k, tone(mixed(hex('#3F6A3E'), hex('#6F7F3C'), r()), L.hour < 6 ? 0.62 : 0.92), M.leaf, { sides: 12, rows: 8, y: 0.85 }).done(); } }

  // rows of roofs further off, simpler with distance
  function beyond() {
    for (const [z, gap, up, drop] of [[-19, 9, 1, 3], [-34, 11, 3, 5], [-54, 14, 5, 8]]) for (let x = -60; x < L.end.x + 160; x += gap * (0.75 + r() * 0.5)) {
      const w = gap * (0.7 + r() * 0.35), foot = land(x, 7) - drop, tall = 3.3 * (2 + Math.floor(r() * 3)) + up; house(at(x), x, z - r() * 5, w, 8 + r() * 4, foot, tall, mixed(walls[Math.floor(r() * walls.length)], STONE, 0.15), { pots: z > -40 });
    }
  }
  // the towers everybody steers by
  function skyline() {
    let n = Math.floor(r() * 4); for (let x = -20; x < L.end.x + 220; x += 38 + r() * 34) {
      const z = -46 - r() * 70, y = land(x, 9) - 6, s = at(x), k = 1 + r() * 0.55; (KNOWN[L.id] || [dome, spire, clockTower, stack])[n++ % 4](s, x, y, z, k);
    }
  }
  function dome(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); const c = CREAM; s.box(-9, -30, -9, 9, 13, 9, c, M.front, { e: 0.3 }); s.lathe([[7.4, 13], [7.4, 13.6], [6.6, 13.8], [6.6, 20], [7.1, 20.2], [7.1, 20.8]], c, 0, { sides: 32 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; s.at(Math.cos(a) * 6.95, 13.8, Math.sin(a) * 6.95).lathe([[0.34, 0], [0.28, 6.2]], tone(c, 1.1), 0, { sides: 8 }).done(); } const d = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; d.push([Math.cos(a) * 6.7 + 0.001, 20.8 + Math.sin(a) * 7.2]); } s.lathe(d, COPPER, M.ribs, { sides: 40, gloss: 60 }); s.lathe([[1.5, 27.6], [1.5, 30.4], [1.8, 30.6], [1.2, 31.6], [0.25, 32.4], [0.12, 35.5], [0.01, 35.6]], BRASS, M.metal, { sides: 14, gloss: 90 }); s.done().done(); }
  function spire(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); s.box(-3, -30, -3, 3, 20, 3, tone(STONE, 1.05), M.front, { e: 0.2 }); s.box(-3.4, 20, -3.4, 3.4, 20.7, 3.4, CREAM, 0, { e: 0.1 }); s.lathe([[3.6, 20.7], [0.06, 40]], SLATE, M.slate, { sides: 8, gloss: 55 }); s.lathe([[0.08, 39.6], [0.4, 40.2], [0.08, 40.8], [0.03, 43]], BRASS, M.metal, { sides: 8 }); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) s.at(a, 20.7, b).lathe([[0.7, 0], [0.7, 1.4], [0.02, 4.6]], SLATE, M.slate, { sides: 8 }).done(); s.done().done(); }
  function clockTower(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); const c = mixed(walls[0], CREAM, 0.4); s.box(-3.6, -30, -3.6, 3.6, 24, 3.6, c, M.front, { e: 0.25 }); s.box(-4.2, 24, -4.2, 4.2, 25, 4.2, CREAM, 0, { e: 0.12 }); s.box(-3.9, 25, -3.9, 3.9, 33, 3.9, c, M.brick, { e: 0.2 }); s.box(-4.3, 33, -4.3, 4.3, 33.8, 4.3, CREAM, 0, { e: 0.12 }); s.lathe([[5.6, 33.8], [4.2, 36], [1.8, 41], [1.4, 41.2], [1.4, 43], [1.9, 43.2], [0.05, 48]], COPPER, M.ribs, { sides: 4, gloss: 60 }); s.at(0, 29, 0).with(mat.size(3.1)); s.disc(1, 1.29, [255, 255, 255], M.face, { sides: 40 }); s.ring(1, 1.13, 1.25, 1.33, BRASS, M.metal); s.done().done(); s.done().done(); }
  function stack(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); s.box(-14, -30, -6, 6, 9, 6, walls[2], M.front, { e: 0.2 }); for (let i = 0; i < 4; i++) { const a = -14 + i * 5; s.slab([[a, 9], [a + 5, 9], [a + 5, 12.6]], -6, 6, SLATE, M.slate); } s.at(9.5, 0, 0).lathe([[2, -30], [1.9, 0], [1.25, 30], [1.6, 30.3], [1.6, 31.2], [1.1, 31.3]], hex('#8E5240'), M.brick, { sides: 20 }).done(); s.done().done(); }

  function palmHouse(s, x, y, z, k) { s.at(x, y + 9, z).with(mat.size(k * 1.2)); const c = hex('#A9CDC8'); s.box(-17, -30, -7, 17, 3, 7, CREAM, M.front, { e: 0.2 }); for (const [a, q, h] of [[-11, 5.6, 5], [11, 5.6, 5], [0, 8, 9]]) { const d = [[q, 2], [q, 5]]; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; d.push([Math.cos(t) * q + 0.001, 5 + Math.sin(t) * h]); } s.at(a, 0, 0).lathe(d, c, M.ribs, { sides: 36, gloss: 110 }).lathe([[0.9, 4.8 + h], [0.9, 6.2 + h], [0.1, 7 + h], [0.04, 8.6 + h]], CREAM, 0, { sides: 12 }).done(); } s.done().done(); }
  // a ship tied up behind the houses: three masts, their yards, and the sails rolled up
  function ship(s, x, y, z, k) {
    const wood = tone(WOOD, 0.8); s.at(x, y, z).with(mat.size(k)); s.slab([[-11, -3], [9, -3], [12.5, 1.6], [-12, 1.2]], -2.6, 2.6, hex('#2B3A46'), 0); s.tube([[11, 1.2, 0, 0.24], [17, 3.6, 0, 0.1]], wood, 0, { sides: 8 });
    for (const [a, h] of [[-7.5, 15], [0, 19], [6.8, 17]]) { s.tube([[a, 0, 0, 0.28], [a, h * 0.6, 0, 0.2], [a, h, 0, 0.07]], wood, 0, { sides: 8 }); for (const [f, w] of [[0.38, 4.2], [0.62, 3.2], [0.82, 2.2]]) { s.tube([[a - w, h * f, 0.2, 0.06], [a, h * f + 0.05, 0.2, 0.12], [a + w, h * f, 0.2, 0.06]], wood, 0, { sides: 6 }); s.tube([[a - w * 0.92, h * f + 0.16, 0.2, 0.1], [a, h * f + 0.3, 0.2, 0.24], [a + w * 0.92, h * f + 0.16, 0.2, 0.1]], CREAM, 0, { sides: 8 }); } for (const d of [-1, 1]) s.tube([[a, h * 0.8, 0, 0.03], [a + d * 3.4, 0.6, 2.2, 0.03]], IRON, 0, { sides: 4, caps: false }); }
    s.done().done();
  }
  // tall columns and a gable, for banks
  function portico(s, x, y, w) { const n = Math.round(w / 2.2), z = -3.3; s.box(x, y - 0.4, z - 1.1, x + w, y + 0.25, z + 0.4, CREAM, 0, { e: 0.04 }); for (let i = 0; i < n; i++) s.at(x + 0.6 + i * (w - 1.2) / (n - 1), y + 0.25, z).lathe([[0.42, 0], [0.42, 0.15], [0.33, 0.3], [0.27, 5.2], [0.4, 5.4], [0.4, 5.6]], tone(CREAM, 1.08), 0, { sides: 14 }).done(); s.box(x - 0.1, y + 5.85, z - 1.1, x + w + 0.1, y + 6.6, z + 0.5, CREAM, 0, { e: 0.04 }); s.slab([[x - 0.2, y + 6.6], [x + w + 0.2, y + 6.6], [x + w / 2, y + 8.6]], z - 1.1, z + 0.45, tone(CREAM, 1.04), 0); }

  // ---------------------------------------------------------------- lamps along the road, and what each place is known by
  function furniture() {
    for (const p of L.paths) { if (p.thin || p.kind === 'rail' || p.x1 - p.x0 < 14) continue; for (let x = Math.ceil((p.x0 + 4) / 17) * 17; x < p.x1 - 3; x += 17) lamp(x, height(p, x)); }
    if (L.id === 'dock') for (let x = 20; x < L.end.x + 60; x += 34 + r() * 16) ship(at(x), x, land(x, 5) - 0.5, -15.5, 1 + r() * 0.2);
    if (L.id === 'exchange') for (const p of L.paths) if (!p.bridge && !p.thin) for (let x = p.x0 + 8; x < p.x1 - 14; x += 44) if (Math.abs(height(p, x) - height(p, x + 10)) < 0.3 && !roadsAbove(x, x + 10, height(p, x))) portico(at(x), x, height(p, x), 10);
    if (L.id === 'observatory') { const s = at(2); s.at(-3, L.start.y - 0.5, -9); s.lathe([[7, -3], [7, 5], [7.4, 5.1], [7.4, 5.7], [6.8, 5.8]], CREAM, M.brick, { sides: 36 }); const d = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; d.push([Math.cos(a) * 6.8 + 0.001, 5.8 + Math.sin(a) * 6.4]); } s.lathe(d, COPPER, M.ribs, { sides: 40, gloss: 60 }); s.with(mat.chain(mat.move(1, 9, 2), mat.turnZ(-0.75))); s.lathe([[0.9, 0], [0.9, 5], [1.05, 5], [1.05, 5.6], [0.85, 5.6]], BRASS, M.metal, { sides: 20, gloss: 90 }); s.done().done(); }
  }
  function roadsAbove(a, b, y) { return L.paths.some((p) => p.x0 < b && p.x1 > a && Math.max(height(p, a), height(p, b)) > y + 1) || L.doors.some((d) => d.x > a - 1.5 && d.x < b + 1.5); }
  function lamp(x, y) { const s = at(x), z = -WIDE - 0.55; s.at(x, y - 0.06, z).lathe([[0.2, 0], [0.2, 0.16], [0.1, 0.32], [0.07, 0.5], [0.055, 3.1], [0.12, 3.16], [0.05, 3.25]], IRON, M.metal, { sides: 10 }).lathe([[0.1, 3.25], [0.24, 3.75]], hex('#FFD48A'), M.glow, { sides: 8 }).lathe([[0.29, 3.75], [0.2, 3.92], [0.05, 4.02], [0.02, 4.2]], IRON, M.metal, { sides: 8 }).done(); lamps.push([x, y + 3.45, z + 0.1]); }
}
export { BRASS, IRON, STONE, CREAM, SLATE, WOOD, COPPER, GAP };
