// Whatever moves or changes: wires, bulbs, washing, wheels, the weather and the birds.
import { shade, tone, vary, smooth } from './mesh.js';
import { T, wireY } from '../core/build.js';
import { BELT, bladeAt, blows, current, moverAt, paddleAt, ropeAt } from '../core/step.js';
import { insulator, WARM } from './scenery.js';
import { cableRuns, dice } from './shapes.js';

export const GLASS = { aqua: '#5FD0C5', amber: '#F0A23A', cobalt: '#3F6BE0', rose: '#F08AA0', smoke: '#B9A7C9', green: '#6CC36A', violet: '#A071E0' };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const K = {
  wire: shade('#33293C', '#0A0F28', { lit: 220 }), cap: shade('#4A3A40', '#262B4E'), dead: shade('#C9A892', '#55608C', { lit: 200 }), live: shade('#FFF0C4', '#FFF0C4', { lit: 0 }),
  black: shade('#1D1B2B', '#0D1128', { lit: 190 }), sheen: shade('#31527A', '#2A4C86', { lit: 200 }), white: shade('#F6E9D6', '#B9C0DC', { lit: 170 }), beak: shade('#3A3440', '#2A2F52'),
  bone: shade('#A79A98', '#7C82A4'), copper: shade('#E39555', '#DE9560', { lit: 190 }), copperDark: shade('#A05A36', '#8C5148', { lit: 190 }), ember: shade('#FF8A4A', '#FF9A5A', { lit: 0 }),
  cloud: shade('#6E6680', '#39427A', { lit: 130 }), cloudLit: shade('#8D8197', '#4C578F', { lit: 130 }), cloudDark: shade('#4C465F', '#232B58', { lit: 130 }), bolt: shade('#FFFBE6', '#F3F6FF', { lit: 0 }),
  linen: [shade('#FBF0DC', '#A9B1D3', { lit: 190 }), shade('#D9604A', '#A9506A', { lit: 190 }), shade('#4F93A0', '#4672A0', { lit: 190 })],
  wood: shade('#8F6146', '#4E4766'), woodDark: shade('#5C3B30', '#2E2A48'), iron: shade('#3A3644', '#1B2142'), water: shade('#CFE8E4', '#7FA0CF', { lit: 200, a: 190 }),
  slate: shade('#5F7C8C', '#33566E', { lit: 150 }), slateDark: shade('#3C5566', '#1F3B52', { lit: 150 }), slateLit: shade('#8FA9B2', '#4E7489', { lit: 150 }), amber: shade('#E9A03C', '#D08F44', { lit: 170 }),
  cabin: shade('#C44A33', '#8E4048'), cabinDark: shade('#8E3328', '#5C2C3C'), cream2: shade('#F4E3C0', '#8FA2B4'), pane: shade('#4A5A54', '#1A3444'), air: shade('#FFFBEA', '#CFE6EC', { lit: 0 }), leaf: shade('#B9C774', '#6FA08A'),
  snow: shade('#FFF6EE', '#A9BBE0', { lit: 120 }), snowDim: shade('#D5C6DE', '#6379B0', { lit: 130 }), ice: shade('#D9F2F7', '#8FBFE8', { lit: 170 }), iceTip: shade('#FFFFFF', '#DCEEFF', { lit: 120 }), owl: shade('#E9DDD8', '#8E9CC8', { lit: 150 }), owlDark: shade('#A3929F', '#56659A', { lit: 150 }), owlBar: shade('#6F6078', '#38477E', { lit: 150 }),
  steel: shade('#C9CCD2', '#6F7BB0', { lit: 190 }), steelDark: shade('#8B8E99', '#454F86', { lit: 170 }), flood: shade('#6FB0B4', '#2F6594', { lit: 120, a: 150 }), floodTop: shade('#DDF3EE', '#9CCBE8', { lit: 160 }), belt: shade('#2E2B38', '#141938', { lit: 160 }), beltLit: shade('#6B6672', '#3A4274', { lit: 180 }), brass: shade('#D9A24A', '#96744F', { lit: 180 }), gate: shade('#3F7363', '#1F4259', { lit: 150 }), gateDark: shade('#2A5147', '#122A40', { lit: 150 }),
  door: shade('#2F6470', '#28486A'), red: shade('#D8402B', '#C94534'), cream: shade('#FFF4DC', '#C9CEE6'),
};
const ICE = [0.55, 0.72, 1];

export function things(L) {
  const lift = new Float32Array(L.bulbs.length), shake = new Map(), dip = L.sheets.map(() => 0), bits = [], lift2 = L.tanks.map(() => 0), runs = cableRuns(L);
  return { draw, happen, bits };

  function happen(e, s) { // what the rules reported, turned into something to see
    const burst = (x, y, n, c, v = 3, g = 0.16, life = 34) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.35 + Math.random() * 0.75); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 1, g, life, age: 0, c, r: 1.3 + Math.random() * 1.5 }); } };
    if (e.k === 'bulb') { const b = L.bulbs[e.i]; lift[e.i] = 1; burst(b.x, b.y, 4, WARM, 1.7, 0.04, 22); }
    if (e.k === 'glass') { const b = L.glass[e.i]; burst(b.x, b.y, 22, hex(GLASS[b.colour]), 4, 0.1, 50); }
    if (e.k === 'cell' || e.k === 'boots' || e.k === 'kite') burst(s.hero.x, s.hero.y - 24, 14, WARM, 3);
    if (e.k === 'hook') { if (e.i !== undefined) shake.set(e.i, 1); burst(s.hero.x, s.hero.y - 58, 6, [1, 0.62, 0.3], 2.4, 0.16, 22); }
    if (e.k === 'sheet') dip[e.i] = 1;
    if (e.k === 'dig' || e.k === 'leap' || e.k === 'shatter') for (let i = 0; i < 12; i++) bits.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y - 6, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4.5, g: 0.17, life: 40, age: 0, r: 2 + Math.random() * 3, snow: true });
    if (e.k === 'zap' || e.k === 'charge') burst(e.x, (e.y ?? L.arena.y) - 40, 24, ICE, 5, 0.1, 40);
    if (e.k === 'valve') burst(e.x, e.y - 30, 14, [0.6, 0.9, 0.9], 3.4, 0.16, 34);
    if (e.k === 'beat') for (let i = 0; i < 14; i++) bits.push({ x: e.x, y: e.y - 12, vx: (Math.random() - 0.5) * 6 + (e.dir || 0) * 3, vy: -Math.random() * 5, g: 0.1, life: 46, age: 0, r: 2 + Math.random() * 2, feather: true, turn: Math.random() * 6 });
    if (e.k === 'post') burst(L.posts[e.i].x + 13, L.posts[e.i].y - 95, 16, WARM, 3.2, 0.06, 44);
    if (e.k === 'land' && e.v > 5) for (let i = 0; i < 6; i++) bits.push({ x: s.hero.x + (i - 2.5) * 4, y: s.hero.y - 2, vx: (i - 2.5) * 0.5, vy: -0.5 - Math.random(), g: 0.05, life: 20, age: 0, r: 2.6, dust: true });
    if (e.k === 'stuck' || e.k === 'thud') for (let i = 0; i < 14; i++) bits.push({ x: e.x + (Math.random() - 0.5) * 40, y: L.arena.y - 3, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 3, g: 0.1, life: 34, age: 0, r: 3.4, dust: true });
    if (e.k === 'hit' || e.k === 'beaten') { burst(e.x, e.y - 30, 26, [1, 0.6, 0.3], 6, 0.2, 50); for (let i = 0; i < 24; i++) bits.push({ x: e.x, y: e.y - 30, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 7, g: 0.12, life: 70, age: 0, r: 2.5 + Math.random() * 2.5, feather: true, turn: Math.random() * 6 }); }
  }

  // m: shapes behind Ines; over: shapes in front of her; light: lamps on the stones; glow: the shine itself
  function draw(m, over, light, glow, s, v) {
    const { t, tick, dt, x0, x1 } = v, on = (x, pad = 120) => x > x0 - pad && x < x1 + pad, h = v.hero;

    L.wires.forEach((w, i) => {
      if (w.x1 < x0 - 40 || w.x0 > x1 + 40) return;
      let q = shake.get(i) || 0; if (q) { q *= Math.pow(0.94, dt); shake.set(i, q < 0.01 ? 0 : q); }
      const pts = [], hang = h.wire === i, n = Math.ceil((w.x1 - w.x0) / 22);
      const add = (x) => { let y = wireY(w, x); if (hang) { const e = x < h.x ? (x - w.x0) / (h.x - w.x0 || 1) : (w.x1 - x) / (w.x1 - h.x || 1); y += 5 * Math.pow(Math.max(0, e), 3); } const u = (x - w.x0) / (w.x1 - w.x0); y += Math.sin(u * 9.4 + tick * 0.5) * q * 5 * Math.sin(u * 3.14) + Math.sin(t * 1.1 + w.x0) * 1.2 * Math.sin(u * 3.14); pts.push([x, y]); };
      for (let j = 0; j <= n; j++) { const x = w.x0 + (w.x1 - w.x0) * j / n; if (hang && pts.length && pts.at(-1)[0] < h.x && x > h.x) add(h.x); add(x); }
      m.line(pts, 2.1, K.wire);
      if (w.live) charged(m, light, glow, pts, current(w.live, s.t), t);
    });

    L.sheets.forEach((c, i) => {
      if (!on(c.x0)) return;
      dip[i] *= Math.pow(0.88, dt);
      const d = Math.sin(dip[i] * 9) * dip[i] * 15, w = c.x1 - c.x0, k = K.linen[c.look % 3], N = 12, a = [], b = [];
      for (let j = 0; j <= N; j++) { const u = j / N, sag = Math.sin(u * 3.1416); a.push([c.x0 + w * u, c.y + sag * d]); b.push([c.x0 + w * u + Math.sin(t * 1.6 + u * 4) * 2.4, c.y + 27 + sag * d * 0.7 + Math.sin(t * 2.1 + u * 8 + i) * 2.6]); }
      m.line([[c.x0 - 7, c.y - 11], ...a, [c.x1 + 7, c.y - 11]], 1.8, K.wire);
      for (let j = 1; j <= N; j++) { const f = 0.93 + 0.09 * Math.sin(j * 1.5 + t * 1.6); m.quad(a[j - 1], a[j], b[j], b[j - 1], tone(k, f * 1.06), tone(k, f * 0.84)); }
      m.line(a, 3, tone(k, 1.12)); for (const u of [1, 6, 11]) m.box(a[u][0] - 1.6, a[u][1] - 5, 3.2, 9, K.wood);
    });

    for (const w of L.wheels) if (on(w.x, w.r + 60)) {
      const a0 = tick / w.period * 6.28318; m.ring(w.x, w.y, w.r * 0.86, 7, K.woodDark, 44); m.ring(w.x, w.y, w.r * 0.42, 5, K.woodDark, 28);
      for (let i = 0; i < w.n * 2; i++) { const a = a0 + i / (w.n * 2) * 6.28318; m.line([[w.x, w.y], [w.x + Math.cos(a) * w.r * (i % 2 ? 0.86 : 1), w.y + Math.sin(a) * w.r * (i % 2 ? 0.86 : 1)]], i % 2 ? 3 : 5, K.woodDark); }
      m.disc(w.x, w.y, 11, K.iron); m.disc(w.x, w.y, 5, K.copper);
      for (let i = 0; i < w.n; i++) { const p = paddleAt(w, i, tick); m.box(p.x, p.y, w.len, 9, K.wood, K.woodDark); m.box(p.x, p.y, w.len, 2.6, tone(K.wood, 1.25)); if (Math.sin(a0 + i / w.n * 6.28) > 0.5) for (const u of [0.2, 0.5, 0.8]) m.line([[p.x + w.len * u, p.y + 9], [p.x + w.len * u, p.y + 24 + Math.sin(t * 9 + u * 9 + i) * 6]], [2, 0.6], K.water); }
    }
    winds(over, L, t, tick, x0, x1);
    ropes(m, L, v, on);
    cars(m, light, L, runs, v, on);
    for (const c of L.movers) { if (c.sink) continue; const p = moverAt(c, tick); if (!on(p.x)) continue;
      m.box(p.x, p.y, c.len, 9, K.wood, K.woodDark); m.box(p.x, p.y, c.len, 2.6, tone(K.wood, 1.25)); const mx = p.x + c.len / 2, up = Math.min(c.y, c.y + c.dy) - 130;
      m.line([[p.x + 6, p.y], [mx, p.y - 74]], 1.7, K.wire); m.line([[p.x + c.len - 6, p.y], [mx, p.y - 74]], 1.7, K.wire); m.line([[mx, p.y - 74], [mx, up]], 2, K.wire); m.disc(mx, p.y - 76, 5, K.copper, 12);
      m.line([[c.x + c.len / 2 - 60, up], [c.x + c.dx + c.len / 2 + 60, up]], 5, K.woodDark); }

    if (L.water !== null) river(over, L.water, t, x0, x1);

    // the bulbs
    L.bulbs.forEach((b, i) => {
      if (!on(b.x, 160)) return;
      const lit = s.lit[i]; lift[i] *= Math.pow(0.9, dt);
      const y = b.y + (b.hung ? 0 : Math.sin(t * 1.7 + b.x * 0.02) * 1.6), r = 4.7 + lift[i] * 3.4;
      if (b.hung) m.line([[b.x, y - 28], [b.x, y - 8]], 1.1, K.wire);
      m.box(b.x - 2.5, y - 9, 5, 5.4, K.cap);
      m.disc(b.x, y + 0.6, r, lit ? K.live : K.dead, 14, r * 1.12); if (!lit) m.disc(b.x - 1.5, y - 1, 1.3, K.white, 7);
      if (!lit && L.fog) glow.add(b.x, y, 20, [0.75, 0.8, 1], 0.34);
      if (lit) { light.add(b.x, y, 118, WARM, 0.36 + lift[i] * 0.6); glow.add(b.x, y, 23 + lift[i] * 26, WARM, 0.5 + lift[i] * 0.5); if (L.water !== null && L.water - y < 460) glow.add(b.x + Math.sin(t * 1.3 + b.x) * 3, L.water + 24, 9, WARM, 0.5 * (1 - (L.water - y) / 460), 34); }
    });

    L.glass.forEach((g, i) => {
      if (!on(g.x)) return;
      const c = hex(GLASS[g.colour]), y = g.y + Math.sin(t * 1.5 + i) * 3, got = s.glass[i], k = shade(GLASS[g.colour], GLASS[g.colour], { lit: 90, a: got ? 70 : 235 });
      if (!got) { light.add(g.x, y, 130, c, 0.42 + 0.1 * Math.sin(t * 2.4)); glow.add(g.x, y - 1, 40, c, 0.36); }
      insulator(m, k, g.x, y + 13, 1.55);
    });
    const battery = (x, y) => { m.box(x - 8, y - 9, 16, 20, K.red, tone(K.red, 0.75)); m.box(x - 8, y - 9, 16, 5, K.copper); m.box(x - 5, y - 13, 3.4, 4, K.iron); m.box(x + 1.6, y - 13, 3.4, 4, K.iron); m.fill([[x + 1.6, y - 2], [x - 4, y + 4], [x - 0.4, y + 4], [x - 1.6, y + 9.4], [x + 4, y + 2.8], [x + 0.6, y + 2.8]], K.cream); };
    L.cells.forEach((g, i) => { if (s.cells[i] || !on(g.x)) return; const y = g.y + Math.sin(t * 1.8 + i) * 2.5; light.add(g.x, y, 110, WARM, 0.4); glow.add(g.x, y, 32, WARM, 0.25); battery(g.x, y); });
    L.boots.forEach((g, i) => { if (s.bootsGot[i] || !on(g.x)) return; const y = g.y + Math.sin(t * 1.8 + i) * 2.5; light.add(g.x, y, 120, [1, 0.8, 0.35], 0.4); glow.add(g.x, y, 36, [1, 0.8, 0.35], 0.25);
      const k = shade('#F1C15A', '#E0B25E'); for (const [dx, q] of [[-5, 0.8], [3, 1]]) m.fill([[g.x + dx - 4, y - 11], [g.x + dx + 3, y - 11], [g.x + dx + 3, y + 2], [g.x + dx + 10, y + 5], [g.x + dx + 10, y + 10], [g.x + dx - 4, y + 10]], tone(k, q)); });

    L.kites.forEach((g, i) => { if (s.kitesGot[i] || !on(g.x)) return; const y = g.y + Math.sin(t * 1.8 + i) * 2.5; light.add(g.x, y, 130, [1, 0.85, 0.6], 0.45); glow.add(g.x, y, 40, [1, 0.8, 0.5], 0.28); over.at(g.x, y + 78, 0, 0.8); canopy(over, t); over.reset(); });

    // the switch at the end
    if (L.end) { const { x, y } = L.end, q = s.done ? Math.min(1, s.done / 14) : 0, a = -0.75 + q * 1.5;
      m.box(x - 21, y - 74, 42, 76, K.door, tone(K.door, 0.75)); m.box(x - 24, y - 79, 48, 7, K.copper, K.copperDark); m.box(x - 14, y - 64, 28, 34, tone(K.iron, 0.9)); m.box(x - 21, y - 7, 42, 9, K.iron);
      m.line([[x, y - 47], [x + Math.sin(a) * 9 - 0, y - 47 + (q * 2 - 1) * 17]], 4.4, K.copper, true); m.disc(x + Math.sin(a) * 9, y - 47 + (q * 2 - 1) * 19, 5, K.red); m.disc(x, y - 47, 3.6, K.iron);
      m.disc(x, y - 88, 6, s.done ? K.live : vary(K.red, { lit: 0 })); const c = s.done ? WARM : [1, 0.3, 0.2], k = s.done ? 1 : 0.35 + 0.25 * Math.sin(t * 4); light.add(x, y - 88, s.done ? 420 : 150, c, k); glow.add(x, y - 88, s.done ? 74 : 30, c, k * 0.7); }

    winter(m, over, light, glow, L, s, v, on);
    if (L.world === 'works') plant(m, over, light, glow, L, s, v, on, lift2);

    L.mobs.forEach((d, i) => { const p = v.mobs[i], q = s.mobs[i]; if (!q.alive || !on(p.x, 160)) return;
      if (d.kind === 'snarl') snarl(m, light, glow, p.x, p.y, t, i, q.dir); else if (d.kind === 'magpie') magpie(over, p.x, p.y, q, t, h, i); else if (d.kind === 'stoat') stoat(over, p.x, p.y, q, t); else if (d.kind === 'swift') swift(over, p.x, p.y, q.dir, t + i); else sulk(over, light, glow, p.x, p.y, q, d, t, L, s); });
    if (s.boss) (L.arena.kind === 'heron' ? heron : L.arena.kind === 'owl' ? owl : L.arena.kind === 'collector' ? collector : bailiff)(over, light, glow, v.boss, s.boss, t, L);

    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life;
      if (b.feather) { b.vx *= Math.pow(0.95, dt); b.vy = Math.min(b.vy, 1.2); over.at(b.x, b.y, b.turn + Math.sin(b.age * 0.12) * 0.9); over.fill([[-b.r * 2.6, 0], [0, -b.r * 0.8], [b.r * 2.6, 0], [0, b.r * 0.8]], vary(b.r > 3 ? K.white : K.black, { a: 255 * Math.min(1, k * 2) })); over.reset(); }
      else if (b.snow) over.disc(b.x, b.y, b.r, vary(K.snow, { a: 255 * Math.min(1, k * 2) }), 8);
      else if (b.dust) over.disc(b.x, b.y, b.r * (1.6 - k * 0.6), vary(K.cream, { a: 90 * k }), 10);
      else { glow.add(b.x, b.y, b.r * 5 * k + 1, b.c, 0.9 * k); over.disc(b.x, b.y, b.r * k * 0.8, K.live, 7); } }
  }
}

function snarl(m, light, glow, x, y, t, i, dir) {
  const r = 13, cy = y - r, a = x / r; // it rolls
  glow.add(x, cy, 17, [1, 0.45, 0.2], 0.4 + 0.15 * Math.sin(t * 6 + i)); light.add(x, cy, 60, [1, 0.45, 0.2], 0.25);
  m.disc(x, cy, r * 0.8, K.copperDark, 16); m.disc(x, cy, 4.4, K.ember, 12);
  for (let j = 0; j < 7; j++) { const q = a + j * 0.9, c = []; for (let u = 0; u <= 10; u++) { const w = u / 10 * 6.28; const ex = Math.cos(w) * r, ey = Math.sin(w) * r * (0.32 + 0.09 * j); c.push([x + ex * Math.cos(q) - ey * Math.sin(q), cy + ex * Math.sin(q) + ey * Math.cos(q)]); } m.line(c, 2, j % 2 ? K.copper : tone(K.copper, 0.8)); }
  for (const s of [0, 2.3, 4.1]) { const q = a + s; m.line(smooth([[x + Math.cos(q) * r, cy + Math.sin(q) * r], [x + Math.cos(q + 0.3) * (r + 5), cy + Math.sin(q + 0.3) * (r + 5)], [x + Math.cos(q + 0.8) * (r + 7), cy + Math.sin(q + 0.8) * (r + 7)]], 3, true), [2, 1], K.copper); }
}

function wing(m, x, y, len, a, k, k2, side = 1) { // long feathers fanned from the shoulder
  for (let i = 5; i >= 0; i--) { const q = a + side * (i - 1.5) * 0.17, l = len * (1 - i * 0.07), c = Math.cos(q), s = Math.sin(q); m.fill(smooth([[x, y], [x + c * l * 0.5 - s * len * 0.09, y + s * l * 0.5 + c * len * 0.09], [x + c * l, y + s * l], [x + c * l * 0.55 + s * len * 0.09, y + s * l * 0.55 - c * len * 0.09]], 3), i % 2 ? k : k2); }
}

function magpie(m, x, y, q, t, h, i) {
  const fly = q.mode === 2, f = q.mode ? (q.dir || 1) : Math.sign(h.x - x) || 1, bob = fly ? 0 : Math.abs(Math.sin(t * 1.3 + i)) * 0.8, flap = Math.sin(t * 22);
  m.at(x, y - (fly ? 10 : 13) - bob, fly ? 0 : q.mode === 1 ? 0.4 * f : 0, f, 1);
  m.line([[-7, 2], [-20, fly ? 2 : 8], [-31, fly ? 1 : 14]], [6.4, 3], K.sheen); m.line([[-7, 1], [-28, fly ? -1 : 12]], [3, 1.6], K.black);
  if (!fly) for (const d of [-1, 3]) m.line([[d, 6], [d + 1, 13]], 1.4, K.beak);
  m.fill(smooth([[-10, 1], [-5, -6], [4, -7], [9, -3], [8, 4], [1, 8], [-7, 6]], 4), K.black); m.fill(smooth([[-5, 3], [1, 0.4], [7, 2], [4, 7], [-3, 7]], 4), K.white);
  if (fly) { wing(m, -1, -3, 25, -1.9 + flap * 0.85, K.black, K.sheen, -1); m.line([[-1, -3], [-6, -14 - flap * 9]], [6, 3], K.white); } else m.fill(smooth([[4, -4], [-2, -5], [-12, 2], [-16, 6], [-5, 4]], 3), K.sheen);
  m.disc(10, -8, 5.6, K.black, 14); m.fill([[14, -10], [22, -7], [14, -5.6]], K.beak); if (q.mode === 1) m.fill([[14, -6], [20, -3], [13, -4]], K.beak);
  m.disc(11.6, -9, 1.3, K.live, 8); m.reset();
}

function sulk(m, light, glow, x, y, q, d, t, L, s) {
  const gather = q.mode === 1 ? (q.n - (d.period - 62)) / 46 : q.mode === 2 ? 1 : 0, j = gather ? Math.sin(t * 60) * gather * 1.6 : 0, w = 1 + gather * 0.1;
  const puffs = [[-24, 2, 13], [-10, -7, 17], [10, -5, 18], [25, 3, 12], [0, 4, 17]];
  for (const [a, b, r] of puffs) m.disc(x + a * w + j, y + b + 4, r * w, K.cloudDark, 20);
  for (const [a, b, r] of puffs) m.disc(x + a * w + j, y + b, r * w * 0.95, K.cloud, 20);
  for (const [a, b, r] of puffs.slice(0, 4)) m.disc(x + a * w - 2 + j, y + b - 5, r * w * 0.62, K.cloudLit, 16);
  if (gather) { light.add(x, y + 10, 110, ICE, gather * 0.7); glow.add(x, y + 8, 40, ICE, gather * (0.4 + 0.3 * Math.sin(t * 40))); for (let i = 0; i < 3; i++) if (Math.sin(t * 30 + i * 2) > 0.2) m.line([[x - 16 + i * 15, y + 15], [x - 19 + i * 15, y + 22], [x - 14 + i * 15, y + 27]], 1.5, K.bolt); }
  if (q.mode === 2) { let foot = Infinity; for (const g of L.land) if (x >= g.x0 && x < g.x1) foot = g.y0 + (g.y1 - g.y0) * (x - g.x0) / (g.x1 - g.x0); if (foot > y + 1200) foot = y + 1200;
    const age = q.n - (d.period - 16), pts = [[x, y + 12]]; for (let v = y + 34, i = 0; v < foot; v += 24, i++) pts.push([x + Math.sin(i * 12.9 + (age >> 2) * 7 + d.x) * 13, v]); pts.push([x, foot]);
    m.line(pts, [6.5, 4], K.bolt); for (let v = y + 20; v < foot; v += 90) { glow.add(x, v, 70, ICE, 0.5); light.add(x, v, 190, ICE, 0.9); } glow.add(x, foot, 60, ICE, 0.9); }
}

function bailiff(m, light, glow, p, b, t, L) {
  if (b.mode === 'gone' && b.n > 110) return;
  const f = b.dir || 1, up = ['hover', 'call', 'reel', 'wait'].includes(b.mode), stuck = b.mode === 'stuck', flap = Math.sin(t * (b.mode === 'reel' ? 20 : 9.5));
  let y = p.y - 26, turn = 0;
  if (b.mode === 'drop') turn = 0.95; if (stuck) { turn = 0.62 + Math.sin(t * 26) * 0.06; y += 2; } if (b.mode === 'call') turn = -0.22; if (b.mode === 'miss') turn = 0.16;
  if (b.mode === 'gone') { turn = b.n * 0.06; y -= Math.sin(Math.min(1, b.n / 60) * 3.14) * 90 - Math.max(0, b.n - 60) * 6; }
  m.at(p.x + (b.mode === 'gone' ? f * b.n * 2.4 : 0), y, turn * f, f * 1.32, 1.32);
  wing(m, 1, -9, 44, up ? -2.35 + flap * 0.6 : b.mode === 'drop' ? -3.0 : stuck ? -2.2 + Math.sin(t * 26) * 0.35 : 2.9, K.black, tone(K.sheen, 0.7), -1);
  for (const [a, l] of [[2.7, 32], [2.9, 35], [3.1, 34], [3.3, 30]]) m.line([[-12, 2], [-12 + Math.cos(a) * l, 2 + Math.sin(a) * l * 0.8]], [8, 6], a > 3 ? K.black : tone(K.sheen, 0.6));
  if (!up) for (const d of [-3, 5]) { m.line([[d, 12], [d + 1, 21]], 3, K.bone); m.line([[d - 3, 21], [d + 7, 21]], 2, K.bone); } else for (const d of [-4, 3]) m.line([[d, 11], [d - 5, 17]], 3, K.bone);
  m.fill(smooth([[-17, 2], [-11, -11], [3, -15], [15, -10], [18, 0], [11, 12], [-3, 15], [-13, 10]], 5), K.black);
  m.fill(smooth([[-10, -4], [0, -11], [10, -7], [5, -3], [-5, 1]], 4), tone(K.sheen, 0.75));
  if (up) wing(m, 3, -8, 50, -0.95 - flap * 0.75 - 0.9, K.black, K.sheen, 1); else m.fill(smooth([[8, -8], [0, -10], [-18, 2], [-27, 11], [-9, 7], [4, 3]], 4), tone(K.sheen, 0.8));
  // the chain of office, all of it stolen copper
  const chain = smooth([[3, -13], [6, 1], [14, 8], [21, 2], [20, -9]], 4, true); m.line(chain, 1.6, K.copperDark); for (let i = 0; i < chain.length; i += 2) m.disc(chain[i][0], chain[i][1], 2.2, K.copper, 9); m.disc(14, 12, 5.6, K.copper, 16); m.disc(14, 12, 3.4, K.copperDark, 12);
  const open = b.mode === 'call' ? 4.5 + Math.sin(t * 30) : 0; // rooks are bare and pale round the beak
  m.disc(18, -17, 10.6, K.black, 22); m.fill(smooth([[22, -23], [27, -20], [27, -13], [22, -11]], 4), K.bone); m.fill([[24, -21.5 - open * 0.4], [46, -15 - open], [25, -15.4]], K.bone); m.fill([[24, -15], [43, -13.6 + open], [24, -11 + open * 0.4]], tone(K.bone, 0.78));
  m.disc(19.6, -19.4, 2.6, K.white, 12); m.disc(20.4, -19.2, 1.5, K.black, 9); m.line([[15.6, -23], [23, -21.6]], 1.8, K.black);
  m.reset(); glow.add(p.x + 18 * f, y + 14, 20, [1, 0.6, 0.3], 0.18);
  if (b.mode === 'call' || (b.mode === 'drop' && b.n < 20)) { const A = L.arena, k = b.mode === 'call' ? 0.5 + 0.3 * Math.sin(t * 24) : 1; light.add(b.aim, A.y, 100, [1, 0.35, 0.2], k, 60); glow.add(b.aim, A.y, 54, [1, 0.35, 0.2], k * 0.55, 11); } // where he will land
}

// ---- the Gorge --------------------------------------------------------------------------------------------------------

// The kite: four panels of patched sailcloth on two lines. Hands at 0, -52.
const PANELS = [shade('#D8402B', '#C94534', { lit: 130 }), shade('#FFF4DC', '#C9D3E2', { lit: 130 }), shade('#2F8F8A', '#2E7F88', { lit: 130 }), shade('#F1C15A', '#CFA65C', { lit: 130 })];
export function canopy(m, t) {
  const puff = Math.sin(t * 7) * 1.4, top = (u) => [u * 40, -92 - (1 - u * u) * 17 - puff], low = (u) => [u * 42, -80 - (1 - u * u) * 8];
  for (const u of [-1, -0.34, 0.34, 1]) m.line([[u * 3, -54], low(u)], 1.1, K.wire);
  for (let i = 0; i < 4; i++) { const a = -1 + i / 2, b = a + 0.5, mid = (a + b) / 2, up = top(mid); m.fill([top(a), [up[0], up[1] - 3], top(b), low(b), [low(mid)[0], low(mid)[1] - 4], low(a)], PANELS[i]); }
  m.line(Array.from({ length: 9 }, (_, i) => top(-1 + i / 4)), 1.6, K.cream);
}

function winds(m, L, t, tick, x0, x1) {
  for (const [j, w] of L.winds.entries()) {
    if (w.x1 < x0 || w.x0 > x1) continue;
    const r = dice(j), wide = w.x1 - w.x0, tall = w.y1 - w.y0, on = blows(w, tick), n = Math.round(wide * tall / 6500), a = on ? 190 : 30;
    for (let i = 0; i < n; i++) {
      const u = r(), v = r(), speed = 0.28 + r() * 0.3, size = 26 + r() * 46, leaf = i % 6 === 0;
      const go = (v + t * speed * (w.lift ? 1 : 1.5)) % 1, fade = Math.sin(go * Math.PI);
      if (w.lift) { const x = w.x0 + 8 + u * (wide - 16) + Math.sin(go * 9 + i) * 5, y = w.y1 - go * tall; if (leaf) petal(m, x, y, t * 3 + i, fade * 255); else m.line([[x, y + size], [x + Math.sin(go * 7 + i) * 4, y + size / 2], [x, y]], [0.4, 3], vary(K.air, { a: a * fade })); }
      else { const d = Math.sign(w.push), k = d > 0 ? go : 1 - go, x = w.x0 + k * wide, y = w.y0 + u * tall + Math.sin(go * 6 + i) * 9; if (leaf && on) petal(m, x, y, t * 4 + i, fade * 255); else m.line([[x - d * size * 1.5, y + 2], [x - d * size * 0.6, y - 2], [x, y]], [0.4, 3], vary(K.air, { a: a * fade })); }
    }
  }
}
function petal(m, x, y, turn, a) { const c = Math.cos(turn), s = Math.sin(turn), k = vary(K.leaf, { a }); m.fill([[x - c * 5, y - s * 5], [x - s * 2, y + c * 2], [x + c * 5, y + s * 5], [x + s * 2, y - c * 2]], k); }

function ropes(m, L, v, on) {
  L.ropes.forEach((r, i) => {
    const p = ropeAt(r, v.ropes[i], v.tick); if (!on(p.x, 260)) return;
    if (r.dx || r.dy) { m.line([[r.x - 50, r.y - 6], [r.x + r.dx / 2, r.y + 2], [r.x + r.dx + 50, r.y - 6]].sort((a, b) => a[0] - b[0]), 2.2, K.wire); m.disc(p.x, p.y - 2, 7, K.iron, 14); m.disc(p.x, p.y - 2, 3, K.copper, 10); }
    const bow = v.ropes[i].v * 120, mx = (p.x + p.ex) / 2 - bow, my = (p.y + p.ey) / 2; // it lags a little behind its own swing
    m.line(smooth([[p.x, p.y], [mx, my], [p.ex, p.ey]], 6, true), 2.6, K.wire);
    m.at(p.ex, p.ey, -v.ropes[i].a); m.ring(0, 1, 6.6, 2.8, K.copper, 16); m.box(-4.5, -12, 9, 6, K.red); m.reset();
  });
}

function cars(m, light, L, runs, v, on) {
  const at = (i) => { const c = L.movers[i], p = moverAt(c, v.tick); return { x: p.x, y: p.y + v.sink[i], c }; };
  for (const run of runs) {
    if (run.b[0] < v.x0 || run.a[0] > v.x1) continue;
    const tops = run.cars.map((i) => { const q = at(i); return [q.x + q.c.len / 2, q.y - 92]; });
    m.line([run.a, ...tops, run.b], 2.4, K.wire);
  }
  L.movers.forEach((c, i) => {
    if (!c.sink) return; const p = at(i); if (!on(p.x)) return;
    const w = c.len, mx = p.x + w / 2, x = p.x, y = p.y;
    m.line([[mx, y], [mx, y - 80]], 4.4, K.iron); m.disc(mx, y - 90, 6, K.iron, 14); m.disc(mx, y - 90, 2.6, K.copper, 8); m.box(mx - 9, y - 84, 18, 5, K.iron);
    m.fill([[x + 2, y + 5], [x + w - 2, y + 5], [x + w - 4, y + 40], [x + w - 13, y + 50], [x + 13, y + 50], [x + 4, y + 40]], K.cabin);
    m.box(x + 4, y + 33, w - 8, 5, K.cream2); for (let j = 0; j < 3; j++) { const q = x + 9 + j * (w - 16) / 3; m.box(q, y + 11, (w - 16) / 3 - 4, 18, vary(K.pane, { sw: Math.max(1, x - 40) })); }
    m.box(x - 3, y, w + 6, 7, K.cream2, K.cream2); m.box(x - 3, y + 6, w + 6, 2, K.cabinDark); m.box(x + 11, y + 50, w - 22, 4, K.iron);
    light.add(mx, y + 30, 70, WARM, 0.18);
  });
}

function river(m, y, t, x0, x1) {
  const crest = []; for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) crest.push([x, y + Math.sin(x * 0.021 + t * 1.6) * 2.2 + Math.sin(x * 0.053 - t * 2.1) * 1.3]);
  m.line(crest, 2.4, vary(K.water, { a: 210 }));
  for (let x = Math.floor(x0 / 47) * 47; x < x1; x += 47) { const n = Math.abs(Math.sin(x * 12.9898) * 43758.5) % 1, d = 12 + n * 86, l = 18 + n * 30, u = x + Math.sin(t * 0.7 + n * 9) * 16; m.line([[u - l, y + d], [u, y + d - 1.6], [u + l, y + d]], [0.5, 2], vary(K.water, { a: 40 + 90 * Math.max(0, Math.sin(t * 1.4 + n * 20)) })); }
}

function swift(m, x, y, dir, t) { // a sickle of a bird, all wing
  const f = dir || 1, flap = Math.sin(t * 13) * (Math.sin(t * 1.9) > -0.2 ? 1 : 0.12);
  m.at(x, y - 9, -0.05 * f, f * 1.15, 1.15);
  m.fill(smooth([[-1, -3], [-9, -9 - flap * 11], [-23, -10 - flap * 19], [-12, -4 - flap * 8], [-6, 2]], 4), K.sheen);
  m.tri([-10, 1], [-22, -3], [-15, 2], K.black); m.tri([-10, 1], [-22, 6], [-15, 1], K.black);
  m.fill(smooth([[-12, 0], [-3, -5], [8, -4], [12, 0], [7, 4], [-4, 4]], 4), K.black); m.fill(smooth([[5, 0], [11, 0], [8, 3.6], [3, 3]], 3), K.white);
  m.fill(smooth([[3, -3], [-3, -10 - flap * 12], [-17, -13 - flap * 22], [-8, -4 - flap * 9], [-3, 2]], 4), K.black);
  m.disc(8.6, -1.8, 1, K.live, 6); m.reset();
}

function heron(m, light, glow, p, b, t, L) {
  if (b.mode === 'gone' && b.n > 150) return;
  const A = L.arena, out = b.mode === 'gone' ? b.n : 0, f = -b.side, air = b.mode === 'cross' && b.n > 26 && b.n < 104 || out > 20;
  const bx = p.bx + (out ? b.side * Math.max(0, out - 20) * 5 : 0), by = p.by - (out ? Math.max(0, out - 20) * 3.4 : 0) + (b.mode === 'lower' || b.mode === 'lance' ? 12 : 0), hx = out ? bx + f * 40 : p.x, hy = out ? by - 60 : p.y, flap = Math.sin(t * 8);
  const P = (u, v) => [bx + f * u, by + v];
  if (air) wing(m, bx, by - 14, 128, f > 0 ? -2.2 + flap * 0.7 : -0.95 - flap * 0.7, K.slateDark, K.slate, f > 0 ? -1 : 1);
  // legs like two bent rods
  for (const [d, k] of [[-12, K.iron], [9, K.bone]]) {
    if (air) { m.line([P(-14, 20), P(-60, 34 + d * 0.4), P(-104, 38 + d * 0.4)], [4.4, 3], k); continue; }
    const foot = [bx + f * (d * 1.5), A.y], knee = [bx + f * (d * 0.8 - 12), (by + A.y) / 2 + 6]; m.line([P(d * 0.6, 18), knee, foot], [4.8, 3.6], k); m.disc(knee[0], knee[1], 3.6, k, 10); for (const q of [-13, 4, 15]) m.line([foot, [foot[0] + f * q, A.y - 0.5]], [3, 1.6], k);
  }
  m.fill(smooth([P(-68, 18), P(-40, -8), P(-8, -24), P(24, -16), P(33, 3), P(18, 21), P(-16, 26), P(-44, 22)], 6), K.slate); m.fill(smooth([P(20, -8), P(33, 4), P(20, 21), P(0, 25), P(12, 8)], 4), K.white);
  // the neck: folded when it stands, laid out long when it strikes
  const low = Math.max(0, Math.min(1, (hy - (A.y - 6 * T)) / (5 * T))), c0 = P(24, -8), turn = b.mode === 'gulp' ? -0.75 : b.mode === 'stab' ? Math.atan2(b.aimY - b.fy, Math.abs(b.aim - b.fx) + 1) : b.mode === 'lower' || b.mode === 'lance' ? 0.02 : b.mode === 'eye' ? -0.35 : 0.2;
  const c1 = [c0[0] + f * (46 * (1 - low) + 26 * low), c0[1] - 4 + 34 * low], c2 = [hx - f * (34 + 60 * low), hy + 36 * (1 - low) - 14 * low], N = 16, neck = [];
  for (let i = 0; i <= N; i++) { const u = i / N, w = 1 - u; neck.push([w * w * w * c0[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * (hx - f * 6), w * w * w * c0[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * (hy + 3)]); }
  m.line(neck, [25, 13], K.slate, true); m.line(neck.map(([x, y]) => [x + f * 2, y + 3.5]), [10, 5], K.white); for (let i = 3; i < N; i += 2) m.disc(neck[i][0] + f * 2, neck[i][1] + 3, 1.7, K.slateDark, 6);
  if (b.mode === 'gulp' && b.n < 120) { const q = neck[Math.max(0, N - 2 - Math.floor(b.n / 11))]; m.disc(q[0] + f * 4, q[1] + 2, 12 - b.n * 0.03, K.slateLit, 16); } // the fish going down
  { const q = neck[3], w = neck[5]; m.line([[q[0] - f * 13, q[1] + 2], [q[0] + f * 13, q[1] + 11]], 4, K.copper, true); for (const [u, k] of [[4, K.copper], [13, K.amber]]) m.disc(w[0] - f * 5 + f * u, q[1] + 17, 4, k, 10); } // a ring of taken wire, and what hangs from it
  // the head
  m.at(hx, hy, turn * f, f * 1.25, 1.25);
  m.fill([[4, -5.5], [46, -0.6], [46, 0.6], [4, 1.4]], K.amber); const gape = b.mode === 'gulp' ? 2 : b.mode === 'eye' ? 3 : 0; m.fill([[4, 0.8], [42, 1 + gape], [42, 2 + gape], [4, 5.4]], tone(K.amber, 0.78));
  m.fill(smooth([[-9, 0], [-5, -8], [4, -8.4], [11, -3], [9, 4], [0, 7], [-8, 5]], 4), K.white); m.fill(smooth([[7, -5], [0, -9.6], [-9, -7], [-34, 3], [-46, 10], [-26, 2], [-8, -1], [2, -4]], 4), K.black);
  m.disc(5, -2.6, 2.9, K.amber, 12); m.disc(5.6, -2.6, 1.5, K.black, 9); m.reset();
  if (air) wing(m, bx, by - 14, 136, f > 0 ? -2.45 - flap * 0.75 : -0.7 + flap * 0.75, K.slate, K.slateLit, f > 0 ? -1 : 1); else m.fill(smooth([P(16, -16), P(-10, -20), P(-46, 0), P(-78, 24), P(-40, 18), P(-4, 12), P(18, 2)], 5), K.slateDark);
  const red = [1, 0.35, 0.2];
  if (b.mode === 'lower') { const k = Math.min(1, b.n / 20) * (0.6 + 0.4 * Math.sin(t * 24)), end = b.side > 0 ? A.x0 : A.x1; for (let i = 0; i < 7; i++) glow.add(hx + (end - hx) * i / 6, A.y - 8, 70, red, 0.34 * k, 12); light.add((hx + end) / 2, A.y, 380, red, 0.7 * k, 60); }
  if (b.mode === 'eye' || (b.mode === 'stab' && b.n < 12)) { const k = 0.6 + 0.4 * Math.sin(t * 24); glow.add(b.aim || hx, b.aimY || hy, 44, red, 0.6 * k); light.add(b.aim || hx, b.aimY || hy, 90, red, 0.8 * k); }
  if (b.mode === 'gulp') { light.add(hx, hy, 120, WARM, 0.8); glow.add(hx, hy, 52, WARM, 0.35 + 0.15 * Math.sin(t * 9)); }
}

// ---- the Pass ---------------------------------------------------------------------------------------------------------

function winter(m, over, light, glow, L, s, v, on) {
  const { t } = v;
  L.drifts.forEach((d, i) => { // snow up to her knees, one heap to a tile, run together
    if (s.dug[i] || !on(d.x0)) return;
    const a = L.drifts[i - 1]?.x1 === d.x0 && !s.dug[i - 1], b = L.drifts[i + 1]?.x0 === d.x1 && !s.dug[i + 1], h = 20 + 4 * Math.sin(d.x0), y = d.y + 3, w = d.x1 - d.x0;
    over.fillDown(smooth([[d.x0 - (a ? 5 : 2), y], [d.x0 + (a ? -3 : 4), y - h * (a ? 0.94 : 0.55)], [d.x0 + w * 0.5, y - h - 2], [d.x1 - (b ? -3 : 4), y - h * (b ? 0.94 : 0.55)], [d.x1 + (b ? 5 : 2), y]], 4), K.snow, K.snowDim, y - h, y);
  });
  for (const q of L.stoves) if (on(q.x, 200)) { const k = 0.85 + 0.15 * Math.sin(t * 9 + q.x) * Math.sin(t * 5.3); m.box(q.x + 3, q.y - 34, 24, 18, K.ember); for (const u of [9, 15, 21]) m.box(q.x + u, q.y - 34, 2, 18, K.iron); light.add(q.x + 10, q.y - 30, 230, [1, 0.6, 0.28], 0.95 * k); glow.add(q.x + 15, q.y - 25, 62, [1, 0.56, 0.22], 0.6 * k); for (let i = 0; i < 4; i++) { const g = (t * 0.22 + i / 4) % 1; over.disc(q.x + 16 + g * 34 + Math.sin(g * 7 + i) * 5, q.y - 144 - g * 74, 5 + g * 13, vary(K.white, { a: 70 * (1 - g) }), 12); } }
  L.icicles.forEach((d, i) => { const q = s.ice[i]; if (!on(d.x)) return; const grow = q.n < 0 ? Math.max(0, 1 + q.n / 120) : 1; if (!grow) return; const x = d.x + (q.n > 0 && q.n < 24 ? Math.sin(t * 70) * 1.6 : 0), y = q.n < 0 ? d.y : q.y;
    m.fill([[x - 7 * grow, y], [x + 7 * grow, y], [x + 3 * grow, y + 18 * grow], [x, y + 36 * grow]], K.ice); m.fill([[x - 4 * grow, y], [x - 1 * grow, y], [x, y + 28 * grow]], K.iceTip); });
  if (L.arena?.kind === 'owl') L.arena.posts.forEach((x, i) => { const lit = s.boss.on >> i & 1, y = L.arena.y - 84; over.disc(x, y, 8.4, lit ? K.live : K.dead, 16, 10); if (lit) { light.add(x, y, 260, WARM, 1); glow.add(x, y, 74, WARM, 0.85); } else glow.add(x, y, 20, WARM, 0.16 + 0.1 * Math.sin(t * 3)); });
  if (L.world !== 'pass') return;
  const w = v.x1 - v.x0, h = v.y1 - v.y0, wild = L.storm ? 2.6 : 1, n = Math.round(w * h / (L.storm ? 3600 : 6400)); // falling snow, near and far
  for (let i = 0; i < n; i++) {
    const a = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.1) % 1, z = 0.4 + (i % 5) * 0.2;
    const x = (((a * w - v.x0 * z - t * 46 * z * wild + Math.sin(t * 0.9 + i) * 12) % w) + w) % w + v.x0, y = (((b * h - v.y0 * z + t * 58 * z * (0.8 + wild * 0.2)) % h) + h) % h + v.y0, r = 0.9 + z * 1.2;
    if (L.storm) over.line([[x + 15 * z, y - 7 * z], [x, y]], r, vary(K.snow, { a: 170 }), true); else over.disc(x, y, r, vary(K.snow, { a: 215 }), 7);
  }
}

function stoat(m, x, y, q, t) {
  const f = q.dir || 1;
  if (q.mode < 2) { const j = q.mode === 1 ? Math.sin(t * 50) * 2 : 0; m.line(smooth([[x - f * 6 + j, y + 1], [x - f * 9 + j, y - 9], [x - f * 5 + j, y - 17]], 3, true), [5, 4], K.white); m.disc(x - f * 5 + j, y - 18, 3, K.black, 9); if (q.mode === 1) m.fill(smooth([[x - 18, y + 2], [x - 9, y - 7 - Math.abs(j) * 2], [x + 8, y - 9 - Math.abs(j)], [x + 19, y + 2]], 4), K.snow); return; }
  const air = q.mode === 2, k = air ? q.n / 40 : 0.5; m.at(x, y - 8, (air ? (k - 0.5) * 1.3 : 0) * f, f * 1.1, 1.1);
  m.line(smooth([[-13, 0], [-22, -5], [-30, -3 - Math.sin(t * 9) * 3]], 3, true), [5, 3.4], K.white); m.disc(-31, -3 - Math.sin(t * 9) * 3, 2.8, K.black, 8);
  for (const u of air ? [[-12, -20], [10, 20]] : [[-9, -10], [8, 9]]) m.line([[u[0], 2], [u[1], 8]], [4, 2.6], K.white);
  m.line(smooth([[-14, 0], [-4, air ? -4 : -7], [7, -2], [14, -5]], 4, true), [11, 8], K.white, true); m.fill(smooth([[11, -10], [19, -9], [25, -4], [18, -1], [11, -2]], 3), K.white); m.disc(13, -10.4, 2.3, K.white, 8); m.disc(25, -4.4, 1.3, K.black, 6); m.disc(18.6, -6.2, 1.3, K.black, 7); m.reset();
}

function owl(m, light, glow, p, b, t, L) {
  if (b.mode === 'gone' && b.n > 120) return;
  const A = L.arena, bx = (A.x0 + A.x1) / 2, by = A.y - 4.7 * T, tick = 34 - (3 - b.hp) * 5, heard = b.mode === 'away' ? Math.min(b.count, Math.ceil(b.n / tick)) : b.mode === 'wait' ? 0 : b.count;
  if (b.mode !== 'wait' && b.mode !== 'gone') for (let i = 0; i < b.count; i++) { const x = bx + (i - (b.count - 1) / 2) * 38, on = i < heard, hot = b.mode === 'look' || b.mode === 'turn'; m.line([[x, by + 10], [x, by + 22]], 1.2, K.wire); m.disc(x, by + 27, 6.4, on ? (hot ? K.ember : K.live) : K.dead, 12); if (on) glow.add(x, by + 27, 24, hot ? [1, 0.35, 0.2] : WARM, 0.6); }
  const fly = ['swoop', 'rise', 'gone'].includes(b.mode), out = b.mode === 'gone' ? b.n : 0, x = p.x + out * out * 0.03, y = p.y + 26 - out * out * 0.045, flap = Math.sin(t * (b.mode === 'swoop' ? 5 : 13));
  if (fly) { wing(m, x - 8, y - 12, 92, -2.75 - flap * 0.6, K.owlDark, K.owl, 1); wing(m, x + 8, y - 12, 92, -0.4 + flap * 0.6, K.owlDark, K.owl, -1); }
  const lean = b.mode === 'dazzle' ? Math.sin(t * 24) * 0.09 : 0; m.at(x, y, lean, 1.18, 1.18);
  for (const s of [-8, 8]) { m.line([[s, 20], [s, fly ? 36 : 28]], 5, K.owlDark); for (const u of [-4, 0, 4]) m.line([[s, fly ? 35 : 27], [s + u, fly ? 42 : 32]], 2, K.iron); }
  m.fill(smooth([[-22, -8], [-24, 10], [-12, 27], [12, 27], [24, 10], [22, -8], [0, -20]], 5), K.owl);
  const face = { turn: Math.min(1, b.n / 16), look: 1, swoop: 1, rise: 1, dazzle: 1, gone: 1, away: Math.max(0, 1 - b.n / 12) }[b.mode] || 0;
  if (face < 0.5) for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) m.box(i * 9 - 3 + (j % 2) * 4, -8 + j * 7, 5, 2.6, K.owlBar); else for (let j = 0; j < 4; j++) for (let i = -1; i <= 1; i++) m.tri([i * 11 - 4 + (j % 2) * 5, -1 + j * 7], [i * 11 + 4 + (j % 2) * 5, -1 + j * 7], [i * 11 + (j % 2) * 5, 3 + j * 7], K.owlDark);
  if (!fly) for (const s of [-1, 1]) m.fill(smooth([[s * 19, -10], [s * 27, 6], [s * 20, 27], [s * 13, 14]], 4), K.owlDark);
  // the head turns on its own, which is the whole trouble with owls
  m.disc(0, -26, 21, K.owl, 26, 18.5); for (const s of [-1, 1]) m.fill([[s * 9, -41], [s * 19, -50], [s * 19, -33]], K.owlDark);
  if (face > 0) {
    const w = Math.max(0.08, face), wide = b.mode === 'look' || b.mode === 'swoop';
    for (const s of [-1, 1]) { const ex = s * 8.6 * w; m.disc(ex, -26, 9.6 * w, K.white, 20, 10); m.ring(ex, -26, 8.6 * w, 1.8, K.copper, 20); const shut = b.mode === 'dazzle'; if (shut) m.line([[ex - 5 * w, -25], [ex, -23], [ex + 5 * w, -25]], 2, K.black); else { m.disc(ex, -26, (wide ? 6.4 : 5) * w, K.amber, 16, wide ? 6.4 : 5); m.disc(ex, -26, 2.6 * w, K.black, 10, 2.6); } }
    m.line([[-2 * w, -27], [2 * w, -27]], 1.8, K.copper); m.fill([[-2.6 * w, -22], [2.6 * w, -22], [0, -14.6]], K.iron);
  } else for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) m.box(i * 10 - 3 + (j % 2) * 3, -36 + j * 7, 5, 2.4, K.owlBar);
  m.reset();
  if (b.mode === 'turn' || b.mode === 'look') { // where it is looking: everywhere
    const k = b.mode === 'turn' ? face * 0.5 : 1, c = shade('#FF9A5A', '#FF8A50', { lit: 0, a: 66 * k }), e = vary(c, { a: 10 * k }); m.tri([x, y - 30], [A.x0 - 40, A.y + 4], [A.x1 + 40, A.y + 4], c, e, e);
    light.add(bx, A.y, (A.x1 - A.x0) * 0.62, [1, 0.45, 0.22], 0.5 * k, 90); for (const s of [-10, 10]) glow.add(x + s, y - 30, 26, [1, 0.5, 0.2], 0.8 * k);
  }
}

// ---- the Old Works ----------------------------------------------------------------------------------------------------

// a wire with current in it: it spits before it goes live, so there is time to let go
function charged(m, light, glow, pts, on, t) {
  if (!on) return;
  if (on === 2) { m.line(pts.map(([x, y], i) => [x, y + Math.sin(i * 7.3 + t * 90) * 3.2]), 1.7, K.bolt); m.line(pts, 3.4, vary(K.bolt, { a: 120 })); }
  for (let i = 1; i < pts.length; i++) { const k = on === 2 ? 0.6 : Math.max(0, Math.sin(i * 12.9 + Math.floor(t * 16) * 4.7)) ** 6 * 0.9; if (k < 0.05) continue; const [x, y] = pts[i]; glow.add(x, y, on === 2 ? 26 : 13, ICE, k); if (i % 4 === 0) light.add(x, y, 90, ICE, k * 0.6); }
}

function plant(m, over, light, glow, L, s, v, on, lifted) {
  const { t, tick, dt, x0, x1 } = v;
  for (const g of L.land) if ((g.look === 'belt' || g.look === 'back') && g.x1 > x0 && g.x0 < x1) {
    const go = g.look === 'belt' ? 1 : -1, y = g.y0, off = ((tick * BELT * go) % 26 + 26) % 26; over.box(g.x0, y, g.x1 - g.x0, 13, K.belt); over.box(g.x0, y, g.x1 - g.x0, 2.4, K.beltLit);
    for (let x = g.x0 + off - 26; x < g.x1; x += 26) if (x > g.x0 + 2 && x < g.x1 - 12 && x > x0 && x < x1) over.fill([[x, y + 4], [x + 4, y + 4], [x + 4 + go * 4, y + 7.5], [x + 4, y + 11], [x, y + 11], [x + go * 4, y + 7.5]], K.brass);
    for (let x = g.x0 + 9; x < g.x1; x += 30) if (x > x0 && x < x1) { over.disc(x, y + 20, 6, K.steelDark, 14); over.line([[x, y + 20], [x + Math.cos(tick * BELT * go / 6) * 5, y + 20 + Math.sin(tick * BELT * go / 6) * 5]], 1.8, K.belt); }
  }
  L.tanks.forEach((d, i) => {
    const q = s.tanks[i]; lifted[i] = q.m === 2 ? Math.min(1, lifted[i] + dt / 34) : 0; if (d.x1 < x0 - 60 || d.x0 > x1 + 60) return;
    const bed = L.land.find((g) => d.x0 + 40 >= g.x0 && d.x0 + 40 < g.x1).y0; // the chamber's floor
    if (q.y < bed) {
      const a = Math.max(d.x0, x0), b = Math.min(d.x1, x1), n = Math.ceil((b - a) / 14); over.box(a, q.y + 2, b - a, bed - q.y - 2, K.flood, tone(K.flood, 0.7)); const line = []; for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n; line.push([x, q.y + Math.sin(x * 0.045 + t * 2.6) * 2.2 + Math.sin(x * 0.11 - t * 3.7)]); } over.line(line, 3, K.floodTop);
      if (q.m === 1) for (const x of [d.x0 + 70, d.x1 - 90]) if (on(x)) { const w = 9 + Math.sin(t * 13 + x) * 1.6; over.quad([x - w, q.y - 330], [x + w, q.y - 330], [x + w * 1.3, q.y], [x - w * 1.3, q.y], vary(K.floodTop, { a: 60 }), vary(K.floodTop, { a: 170 })); for (let j = 0; j < 5; j++) over.disc(x + Math.sin(t * 9 + j * 2) * 20, q.y - Math.abs(Math.sin(t * 7 + j)) * 9, 2.6, K.floodTop, 8); }
    }
    const x = d.x, y = d.y - 34, turn = lifted[i] * 7, hot = q.m < 2; if (on(x)) {
      m.line([[x, d.y], [x, y]], 7, K.brass); m.disc(x, y, 5, K.iron); m.ring(x, y, 16, 5, K.red, 26); for (let j = 0; j < 4; j++) { const a = turn + j * 1.5708; m.line([[x, y], [x + Math.cos(a) * 15, y + Math.sin(a) * 15]], 3.2, K.red); } m.disc(x, y, 4, K.brass);
      if (hot) { const k = 0.4 + 0.2 * Math.sin(t * 5); light.add(x, y, 110, [1, 0.5, 0.35], k); glow.add(x, y, 36, [1, 0.45, 0.3], k * 0.6); }
    }
  });
  for (const b of L.blocks) if (b.gate !== undefined && on(b.x0)) {
    const h = b.y1 - b.y0, k = lifted[b.gate], up = k * k * (3 - 2 * k) * h, w = b.x1 - b.x0; if (k < 1) { m.box(b.x0, b.y0, w, h - up, K.gate, K.gateDark); for (let y = b.y0 + 14; y < b.y1 - up - 6; y += 34) { m.box(b.x0 - 3, y, w + 6, 6, K.brass); } m.box(b.x0 - 4, b.y1 - up - 9, w + 8, 9, K.iron); }
    for (const x of [b.x0 - 7, b.x1 + 2]) m.box(x, b.y0, 5, h, K.iron);
  }
  for (const d of L.rotors) if (on(d.x, d.r + 60)) {
    m.ring(d.x, d.y, d.r + 7, 3.4, K.steelDark, 48); for (const a of [0.8, 2.35, 3.93, 5.5]) m.line([[d.x + Math.cos(a) * (d.r + 7), d.y + Math.sin(a) * (d.r + 7)], [d.x + Math.cos(a) * (d.r + 34), d.y + Math.sin(a) * (d.r + 34)]], 5, K.steelDark);
    for (let i = 0; i < d.n; i++) { const a = bladeAt(d, i, tick), c = Math.cos(a), q = Math.sin(a), p = (l, w) => [d.x + c * l - q * w, d.y + q * l + c * w], f = Math.sign(d.period);
      for (let j = 1; j < 4; j++) { const z = a - f * j * 0.055; over.tri([d.x, d.y], [d.x + Math.cos(z) * d.r, d.y + Math.sin(z) * d.r], [d.x + Math.cos(z - f * 0.055) * d.r, d.y + Math.sin(z - f * 0.055) * d.r], vary(K.steel, { a: 34 - j * 8 })); }
      over.fill([p(12, -5), p(d.r * 0.55, -11), p(d.r, -8), p(d.r + 2, 5), p(d.r * 0.5, 8), p(12, 6)], K.steel); over.fill([p(12, 0), p(d.r * 0.55, 0), p(d.r, -1), p(d.r + 2, 5), p(d.r * 0.5, 8), p(12, 6)], K.steelDark); over.fill([p(d.r * 0.86, -9), p(d.r, -8), p(d.r + 2, 5), p(d.r * 0.86, 6)], K.red); }
    over.disc(d.x, d.y, 17, K.brass, 26); over.disc(d.x, d.y, 11, K.gateDark, 20); over.disc(d.x, d.y, 4, K.brass, 12);
  }
  for (const d of L.sparks) if (on(d.x)) {
    const k = current(d, s.t); over.box(d.x - 11, d.y1 - 9, 22, 10, K.iron); over.disc(d.x, d.y1 - 13, 7, K.copper, 16); m.line([[d.x, d.y0 - 14], [d.x, d.y0 - 460]], 3, K.wire); over.disc(d.x, d.y0 - 4, 9, K.copper, 18); over.box(d.x - 5, d.y0 - 20, 10, 11, K.iron);
    if (k) for (const y of [d.y0 - 2, d.y1 - 13]) glow.add(d.x, y, k === 2 ? 46 : 26, ICE, k === 2 ? 0.9 : 0.35 + 0.35 * Math.sin(t * 40));
    if (k === 2) spit(over, light, glow, d.x, d.y0 + 2, d.y1 - 16, t);
  }
}
function spit(m, light, glow, x, y0, y1, t) { // a spark that never takes the same way twice
  for (const [n, w, a] of [[1, 3.4, 255], [2, 1.6, 190]]) { const p = [[x, y0]]; for (let y = y0 + 16; y < y1 - 6; y += 16) p.push([x + Math.sin(Math.floor(t * 22) * 7.7 * n + y * 1.37) * 11, y]); p.push([x, y1]); m.line(p, w, vary(K.bolt, { a })); }
  for (let y = y0; y < y1; y += 44) { glow.add(x, y, 40, ICE, 0.5); light.add(x, y, 130, ICE, 0.7); }
}

function collector(m, light, glow, p, b, t, L) {
  const A = L.arena;
  A.boxes.forEach((x, i) => { const hot = b.hot && b.coil === i, c = hot ? ICE : [1, 0.4, 0.25], k = b.mode === 'gone' ? 0 : hot ? 1 : 0.4 + 0.25 * Math.sin(t * 5); m.disc(x, A.y - 43, 4.4, hot ? K.bolt : K.red, 12); m.line([[x, A.y - 33], [x + (hot ? 7 : -7), A.y - 29]], 3, K.steel); if (k) { glow.add(x, A.y - 43, 24, c, k * 0.7); light.add(x, A.y - 43, 90, c, k * 0.5); } });
  if (b.hot && b.mode !== 'gone') { const x = A.posts[b.coil], y = A.y - 112; if (b.hot > 110) glow.add(x, y, 60, ICE, 0.4 + 0.4 * Math.sin(t * 50)); else { for (const s of [-1, 1]) { const q = []; for (let j = 0; j <= 7; j++) q.push([x + s * (14 + Math.sin(Math.floor(t * 20) * 5.1 + j * 2.2) * 9), y + j * 15]); m.line(q, 2.6, K.bolt); } glow.add(x, y, 86, ICE, 0.9); glow.add(x, A.y - 40, 60, ICE, 0.6); light.add(x, y + 40, 240, ICE, 1); } }
  if (b.mode === 'gone' && b.n > 130) return;
  const f = b.dir || 1, fly = ['sweep', 'up', 'gone'].includes(b.mode), down = b.mode === 'down', out = b.mode === 'gone' ? b.n : 0, flap = Math.sin(t * (b.mode === 'sweep' ? 11 : 17)), lean = b.mode === 'call' ? 0.34 : down ? 0.42 + Math.sin(t * 30) * 0.05 : out ? -0.3 : 0;
  if (!fly && !down) { const x = p.x, y = p.y + 8; m.box(x - 34, y, 68, 7, K.iron); m.line([[x, y], [x, y - 900]], 2.4, K.wire); } // the hook it perches on
  m.at(p.x + out * f * 3.4, p.y - (down ? 18 : 27) - out * out * 0.03, lean * f, f * 1.9, 1.9);
  if (fly) wing(m, 0, -5, 34, -2.5 + flap * 0.75, K.black, tone(K.sheen, 0.8), -1);
  m.line([[-9, 2], [-24, fly ? 1 : 8], [-42, fly ? -1 : 13]], [7, 3.4], K.sheen); m.line([[-9, 0], [-38, fly ? -4 : 9]], [3.4, 1.8], K.black);
  for (const d of [-2, 4]) m.line([[d, 7], [d + (fly ? -5 : 0), fly ? 11 : 16]], 1.7, K.beak);
  m.fill(smooth([[-13, 1], [-6, -8], [5, -9], [11, -4], [10, 5], [1, 10], [-9, 8]], 5), K.black); m.fill(smooth([[-7, 4], [1, 0], [9, 2], [5, 9], [-4, 9]], 4), K.white);
  if (fly) { wing(m, 1, -4, 40, -1.0 - flap * 0.8, K.black, K.sheen, 1); m.line([[1, -4], [10, -13 - flap * 7]], [6, 3], K.white); } else m.fill(smooth([[5, -6], [-3, -7], [-17, 2], [-22, 8], [-7, 5]], 4), K.sheen);
  const chain = smooth([[4, -9], [6, 0], [13, 3], [17, -4]], 4, true); for (let i = 0; i < chain.length; i += 2) m.disc(chain[i][0], chain[i][1], 1.5, K.copper, 8); m.disc(11, 4, 3, K.brass, 12); // rings of wire about its neck
  const open = b.mode === 'call' ? 3 : 0; m.disc(13, -11, 7, K.black, 18); m.fill([[18, -14 - open * 0.3], [30, -10 - open], [18, -9]], K.beak); m.fill([[18, -9.4], [28, -8 + open], [17, -7]], K.beak);
  if (down) { m.line([[13, -13.4], [17, -10.6]], 1.3, K.live); m.line([[17, -13.4], [13, -10.6]], 1.3, K.live); } else { m.disc(15, -12, 2, K.live, 10); m.disc(15.5, -12, 1, K.ember, 8); } m.reset();
  if (down) { for (let i = 0; i < 4; i++) glow.add(p.x + Math.sin(t * 23 + i * 2) * 30, p.y - 20 - i * 6, 12, ICE, 0.5); light.add(p.x, p.y - 20, 100, ICE, 0.4); }
  if (b.mode === 'call') { const k = 0.4 + 0.3 * Math.sin(t * 24); glow.add((A.x0 + A.x1) / 2, A.y - 4, (A.x1 - A.x0) * 0.46, [1, 0.35, 0.2], k * 0.4, 12); } // the floor it is about to sweep
}
