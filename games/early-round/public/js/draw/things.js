// Everything that moves or changes on a track: stalls that open, wagons, trams, bridges, the tide, and what the carts
// leave behind them. Each is made once and then only put in its place.
import { Shape, MADE as M, hex, tone, mat } from './shape.js';
import { orange, roll } from './carts.js';
import { spot, block, lifted, parted, tide, ground } from '../core/track.js';

const CREAM = hex('#EFE4CC'), WOOD = hex('#8A5C3B'), IRON = hex('#2E3440'), BRASS = hex('#DDA842'), STONE = hex('#A79E90');
const AWNING = { flowers: '#C8486A', churns: '#2F7F86', cart: '#C9782E', crates: '#5A6E7E', ice: '#6FA9CF' };
// a stall len long that reaches out over the road. Its back is at z 0 and it comes towards z out
function stall(q) {
  const s = new Shape(12000), a = -q.len / 2, b = q.len / 2, o = q.out, c = hex(AWNING[q.of] || '#C9782E');
  s.round(a + 0.2, 0, 0.1, b - 0.2, 0.9, o - 0.5, 0.08, WOOD); s.round(a + 0.05, 0.86, 0, b - 0.05, 1.0, o - 0.3, 0.05, CREAM);
  for (const x of [a + 0.1, b - 0.1]) for (const z of [0.2, o - 0.2]) s.tube([[x, 0, z, 0.05], [x, 2.7, z, 0.045]], CREAM, 0, { sides: 8 });
  const n = Math.round(q.len / 0.5); for (let i = 0; i < n; i++) { const x0 = a - 0.15 + i * (q.len + 0.3) / n, x1 = x0 + (q.len + 0.3) / n, k = i % 2 ? CREAM : c, P = (x, t) => [x, 3.1 - t * t * 0.75, t * (o + 0.2)]; for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4; s.quad(P(x0, t1), P(x1, t1), P(x1, t0), P(x0, t0), k, 0, null, 20); s.quad(P(x1, t1), P(x0, t1), P(x0, t0), P(x1, t0), tone(k, 0.6), 0, null, 10); } const e = P(x0, 1), f = P(x1, 1); s.quad([e[0], e[1] - 0.28, e[2]], [f[0], f[1] - 0.28, f[2]], f, e, k, 0, null, 20); }
  s.with(mat.move(0, 2.2, o * 0.4)).ball(0.13, hex('#FFD48A'), M.glow, { sides: 12, rows: 8 }).done();
  if (q.of === 'flowers') { const C = ['#E86A8A', '#F4C0CC', '#F2B53C', '#F6F3EA', '#8E5BA8'].map(hex); let k = 0; for (let x = a + 0.5; x < b - 0.3; x += 0.62) for (let z = 0.4; z < o - 0.6; z += 0.66) { s.at(x, 1, z); s.lathe([[0.15, 0], [0.19, 0.22]], tone(STONE, 0.9), M.metal, { sides: 10 }); const col = C[k++ % 5]; for (let i = 0; i < 7; i++) { const t = i * 2.4, d = i / 7 * 0.2; s.at(Math.cos(t) * d, 0.42 - d * 0.5, Math.sin(t) * d).ball(0.1, col, 0, { sides: 7, rows: 5 }).done(); } s.at(0, 0.24, 0).ball(0.2, hex('#4E8A4C'), M.leaf, { sides: 8, rows: 5, y: 0.5 }).done(); s.done(); } }
  else if (q.of === 'churns') for (let x = a + 0.6; x < b - 0.4; x += 0.85) for (const z of [0.6, o - 1.1]) s.at(x, 1, z).lathe([[0.27, 0], [0.29, 0.05], [0.29, 0.55], [0.17, 0.78], [0.17, 0.9], [0.23, 0.92], [0.23, 1.0], [0.05, 1.06]], hex('#B9C0C4'), M.metal, { sides: 18, gloss: 100 }).done();
  else if (q.of === 'ice') for (let x = a + 0.5; x < b - 0.8; x += 0.95) for (const z of [0.4, o - 1.5]) s.round(x, 1, z, x + 0.8, 1.6, z + 0.8, 0.08, hex('#BFE4F0'), 0, { gloss: 124 });
  else if (q.of === 'crates') { for (let x = a + 0.4; x < b - 0.8; x += 0.95) for (const z of [0.4, o - 1.5]) { s.round(x, 1, z, x + 0.8, 1.55, z + 0.8, 0.04, tone(WOOD, 1.25)); s.round(x + 0.1, 1.5, z + 0.1, x + 0.7, 1.68, z + 0.7, 0.08, hex('#7FA0A6')); } }
  else for (let x = a + 0.5; x < b - 0.4; x += 0.42) for (let z = 0.5; z < o - 0.8; z += 0.4) orange(s, x, 1.13, z, 0.16);
  return s;
}
function wagon(len) { const s = new Shape(5000), c = hex('#7B3F34'); s.round(-len, 0.75, -1.2, len, 2.5, 1.2, 0.14, c, 0, { top: tone(c, 0.75) }); s.box(-len + 0.05, 0.5, -0.9, len - 0.05, 0.85, 0.9, IRON, M.metal); for (let x = -len + 0.5; x < len; x += 0.9) for (const k of [-1, 1]) s.box(x - 0.05, 0.8, k > 0 ? 1.18 : -1.25, x + 0.05, 2.4, k > 0 ? 1.25 : -1.18, tone(c, 0.7), 0); for (const x of [-len + 0.9, len - 0.9]) for (const k of [-1, 1]) s.with(mat.chain(mat.move(x, 0.45, k * 1.02), mat.turnY(k > 0 ? 0 : Math.PI))).ring(0, 0.44, 0, 0.16, tone(IRON, 1.3), M.metal, { steps: 20 }).done(); for (const x of [-len, len]) s.with(mat.chain(mat.move(x, 1.1, 0), mat.turnZ(x > 0 ? -Math.PI / 2 : Math.PI / 2))).lathe([[0.16, 0], [0.16, 0.12], [0.26, 0.14], [0.26, 0.2], [0.02, 0.22]], IRON, M.metal, { sides: 14 }).done(); for (const x of [-len + 0.3, len - 0.3]) s.at(x, 2.55, 0).ball(0.14, hex('#FF7A4A'), M.glow, { sides: 10, rows: 7 }).done(); return s; }
function tram() {
  const s = new Shape(12000), c = hex('#A83A32'); s.round(-6, 0.45, -1.22, 6, 1.75, 1.22, 0.3, c, 0, { gloss: 85, n: 4 }); s.round(-5.9, 1.6, -1.16, 5.9, 3.0, 1.16, 0.3, CREAM, 0, { gloss: 85, n: 4 }); s.round(-5.5, 2.95, -0.95, 5.5, 3.25, 0.95, 0.14, tone(CREAM, 0.7));
  for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const x = -5.35 + i * 1.2, f = [[x, 1.85, k * 1.175], [x + 1, 1.85, k * 1.175], [x + 1, 2.7, k * 1.175], [x, 2.7, k * 1.175]]; s.quad(...(k > 0 ? f : [f[1], f[0], f[3], f[2]]), hex('#FFD293'), M.glow); }
  for (const k of [-1, 1]) { const f = [[k * 5.92, 1.85, k * -0.8], [k * 5.92, 1.85, k * 0.8], [k * 5.92, 2.75, k * 0.8], [k * 5.92, 2.75, k * -0.8]]; s.quad(...[f[1], f[0], f[3], f[2]], hex('#FFDDA8'), M.glow); s.with(mat.chain(mat.move(k * 6.02, 1.05, 0), mat.turnZ(k > 0 ? -Math.PI / 2 : Math.PI / 2))).lathe([[0.2, -0.05], [0.2, 0.02], [0.17, 0.04]], BRASS, M.metal, { sides: 16 }).lathe([[0.17, 0.035], [0.001, 0.05]], hex('#FFF4D2'), M.glow, { sides: 16 }).done(); }
  for (const x of [-3.6, 3.6]) s.round(x - 1.2, 0.1, -0.95, x + 1.2, 0.5, 0.95, 0.12, IRON, M.metal); s.tube([[0, 3.2, 0, 0.05], [-1.3, 4.4, 0, 0.04], [0.2, 5.6, 0, 0.04]], IRON, M.metal, { sides: 6 }); return s;
}
function post(r) { const s = new Shape(1500); s.lathe([[r, 0], [r, 0.12], [r * 0.8, 0.2], [r * 0.72, 0.95], [r * 0.85, 1.05], [r * 0.6, 1.25], [0.01, 1.32]], CREAM, 0, { sides: 20 }); s.lathe([[r * 0.77, 0.55], [r * 0.77, 0.78]], hex('#C9483A'), 0, { sides: 20 }); return s; }
function gateLeaf() { const s = new Shape(3000); for (let i = 0; i < 9; i++) s.quad([0, i * 0.4, 4], [0, i * 0.4, -4], [0.06, i * 0.4 + 0.38, -4], [0.06, i * 0.4 + 0.38, 4], hex('#8FA3A8'), M.metal), s.quad([0.05, i * 0.4, -4], [0.05, i * 0.4, 4], [-0.02, i * 0.4 + 0.38, 4], [-0.02, i * 0.4 + 0.38, -4], hex('#6F8389'), M.metal); return s; }

export function makeThings(T, gfx) {
  const made = new Map(), keep = (k, f) => { if (!made.has(k)) made.set(k, gfx.keep(f())); return made.get(k); }, puddle = keep('milk', () => new Shape(400).with(mat.turnX(-Math.PI / 2)).disc(1, 0, hex('#F4F1E8'), 0, { sides: 26, gloss: 120 }).done()), sheet = keep('ice', () => new Shape(600).with(mat.turnX(-Math.PI / 2)).disc(1, 0, hex('#BFE4F0'), M.ice, { sides: 34, gloss: 124 }).done()), paper = keep('paper', () => roll(new Shape(600))), ball = keep('orange', () => { const s = new Shape(900); orange(s, 0, 0, 0, 0.3); return s; });
  const frame = (road, s, d, up = 0, turn = 0) => { const p = spot(road, s, d); return mat.chain(mat.move(p.x, p.y + up, p.z), mat.turnY(-Math.atan2(p.tz, p.tx) + turn), mat.turnZ(turn ? 0 : Math.atan(p.slope))); };
  // the two halves of a bridge, each lying along x from its hinge
  const leaves = T.lifts.map((q) => { const p = spot(T.main, q.s), h = q.len / 2, s = new Shape(3000), w = p.w; for (let x = 0; x < h; x += 1) s.quad([x, 0, w], [x + 1, 0, w], [x + 1, 0, -w], [x, 0, -w], hex('#8F7458'), M.planks, [-w, x, w, x + 1]); s.box(0, -0.55, -w - 0.3, h, -0.02, w + 0.3, IRON, M.metal, { skip: 't' }); for (const k of [-1, 1]) { s.round(0, -0.1, k > 0 ? w : -w - 0.4, h, 0.5, k > 0 ? w + 0.4 : -w, 0.12, hex('#C9483A')); } s.quad([h - 0.7, 0.02, w], [h, 0.02, w], [h, 0.02, -w], [h - 0.7, 0.02, -w], hex('#E9B949'), M.stripes, [0, 0, 0.7, w * 2]); return { q, h, f: gfx.keep(s) }; });
  const waters = T.tides.map((q) => { const s = new Shape(3000); for (let x = 0; x < q.len; x += 2) for (let z = -12; z < 12; z += 4) { const P = (a, b) => { const p = spot(T.main, q.s + a, b); return [p.x, p.y, p.z]; }; s.quad(P(x, z + 4), P(x + 2, z + 4), P(x + 2, z), P(x, z), hex('#4E8C96'), M.water, [x, z, x + 2, z + 4], 110); } return { q, f: gfx.keep(s) }; });
  const sea = T.spec.look.sea || T.spec.look.canal != null ? gfx.keep((() => { const s = new Shape(400), y = T.spec.look.sea ? -0.45 : -1.4, c = T.spec.look.canal, w = T.spec.look.sea ? 900 : 7.7; for (let i = -10; i < 10; i++) for (let j = w > 100 ? -10 : 0; j < (w > 100 ? 10 : 1); j++) { const z0 = w > 100 ? j * 90 : c - w, z1 = w > 100 ? z0 + 90 : c + w; s.quad([i * 90, y, z1], [i * 90 + 90, y, z1], [i * 90 + 90, y, z0], [i * 90, y, z0], hex(w > 100 ? '#3F7482' : '#2F5560'), M.water, [i * 90, z0, i * 90 + 90, z1], 110); } return s; })()) : null;
  const near = (road, s, at, far) => { const p = spot(road, s); return (p.x - at[0]) ** 2 + (p.z - at[2]) ** 2 < far * far; };
  function place(list, clear, puffs, s, t, at) {
    if (sea) list.push({ f: sea, flat: true });
    for (const q of T.things) {
      const road = T.roads[q.road]; if (q.k !== 'tram' && !near(road, q.s, at, 170)) continue;
      if (q.k === 'stall') { const b = block(T, q, t, 3, s.t - s.since[q.wake]) , w = spot(road, q.s).w, e = s.phase >= q.wake ? b.out : 0, g = 1 - (1 - e) ** 3; list.push({ f: keep(`stall${q.n}`, () => stall(q)), m: mat.mul(frame(road, q.s, q.side * (w + 0.9 + (1 - g) * (q.out + 2.2)), 0.02, q.side > 0 ? Math.PI : 0.0001), mat.size(1, 0.8 + 0.2 * g, 1)) }); }
      else if (q.k === 'post') { if (s.phase >= q.wake) { const e = Math.min(1, (s.t - s.since[q.wake]) / 30); list.push({ f: keep(`post${q.r}`, () => post(q.r ?? 0.5)), m: frame(road, q.s, q.d, (e - 1) * 1.4, 0.0001) }); } }
      else if (q.k === 'wagon') { const b = block(T, q, t, s.phase); if (b) { list.push({ f: keep(`wagon${q.long}`, () => wagon(q.long ?? 2.6)), m: mat.mul(frame(road, q.s, b.d, 0.02, 0.0001), mat.turnY(q.dir > 0 ? -Math.PI / 2 : Math.PI / 2)) }); } }
      else if (q.k === 'tram') { const b = block(T, q, t, s.phase); if (b && near(T.main, b.s, at, 230)) list.push({ f: keep('tram', tram), m: frame(T.main, b.s, b.d, 0.02, q.dir > 0 ? 0.0001 : Math.PI) }); }
    }
    for (const w of T.roads.slice(1)) if (w.wake > 1) for (const u of [5, w.len - 5]) { const e = s.phase >= w.wake ? Math.min(1, (s.t - s.since[w.wake]) / 60) : 0; if (e < 1 && near(w, u, at, 160)) list.push({ f: keep('gate', gateLeaf), m: mat.mul(frame(w, u, 0, e * 3.2, 0.0001), mat.size(1, 1 - e * 0.9, 1.1)) }); }
    for (const { q, h, f } of leaves) { if (!near(T.main, q.s, at, 190)) continue; const up = lifted(q, t, s.phase), hole = parted(up) / 2, a = Math.atan2(up, h - hole), k = Math.hypot(up, h - hole) / h; for (const d of [-1, 1]) { const p = spot(T.main, q.s + d * h); list.push({ f, m: mat.chain(mat.move(p.x, p.y + 0.01, p.z), mat.turnY(-Math.atan2(p.tz, p.tx) + (d > 0 ? Math.PI : 0)), mat.turnZ(a), mat.size(k, 1, 1)) }); } }
    for (const { q, f } of waters) { const w = tide(q, t, s.phase); if (w > 0.01 && near(T.main, q.s, at, 190)) clear.push({ f, m: mat.move(0, -0.25 + w * 0.42, 0), alpha: 1 }), list.push({ f, m: mat.move(0, -0.25 + w * 0.42, 0), flat: true }); }
    for (const q of s.drops) {
      const road = T.roads[q.road], grow = Math.min(1, q.age / 12), left = Math.min(1, (q.life - q.age) / 40), g = ground(T, road, q.s, q.d, t, s.phase); if (g == null) continue; const lift = g - spot(road, q.s).y;
      if (q.k === 'milk') list.push({ f: puddle, m: mat.mul(frame(road, q.s, q.d, 0.03 + lift + (q.id % 3) * 0.006), mat.size(q.r * grow * left * (1 + (q.id % 3) * 0.12), 1, q.r * grow * left)), flat: true });
      if (q.k === 'ice') list.push({ f: sheet, m: mat.mul(frame(road, q.s, q.d, 0.028 + lift), mat.size(q.r * grow * left * 1.08, 1, q.w * grow * left * 1.12)), flat: true });
      if (q.k === 'paper') list.push({ f: paper, m: mat.chain(frame(road, q.s, q.d, 1.0), mat.turnY(q.age * 0.5)) });
      if (q.k === 'orange') list.push({ f: ball, m: mat.chain(frame(road, q.s, q.d, 0.3 + lift + Math.abs(Math.sin(q.age * 0.12)) * 0.18 * left), mat.turnZ(q.age * 0.2)) });
      if (q.k === 'petals') { const p = spot(road, q.s, q.d), C = [[0.85, 0.3, 0.42], [0.95, 0.72, 0.78], [0.96, 0.7, 0.25], [1, 0.97, 0.94]]; for (let i = 0; i < 70; i++) { const a = i * 2.4 + q.age * 0.012 * (1 + (i % 5) * 0.3), d = q.r * Math.sqrt(((i * 37) % 70) / 70) * grow, y = 0.3 + ((i * 53) % 70) / 70 * 2.8 + Math.sin(q.age * 0.06 + i) * 0.2, c = C[i % 4]; puffs.push(p.x + Math.cos(a) * d, p.y + y, p.z + Math.sin(a) * d, 0.42, c[0], c[1], c[2], 0.92 * left); } }
    }
  }
  return { place, drop() { for (const f of made.values()) gfx.drop(f); for (const q of leaves) gfx.drop(q.f); for (const q of waters) gfx.drop(q.f); if (sea) gfx.drop(sea); } };
}
