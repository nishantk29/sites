// Whatever moves or changes: wires, bulbs, washing, wheels, the weather and the birds.
import { shade, tone, vary, smooth } from './mesh.js';
import { T, wireY } from '../core/build.js';
import { moverAt, paddleAt } from '../core/step.js';
import { insulator, WARM } from './scenery.js';

export const GLASS = { aqua: '#5FD0C5', amber: '#F0A23A', cobalt: '#3F6BE0', rose: '#F08AA0', smoke: '#B9A7C9', green: '#6CC36A', violet: '#A071E0' };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const K = {
  wire: shade('#33293C', '#0A0F28', { lit: 220 }), cap: shade('#4A3A40', '#262B4E'), dead: shade('#C9A892', '#55608C', { lit: 200 }), live: shade('#FFF0C4', '#FFF0C4', { lit: 0 }),
  black: shade('#1D1B2B', '#0D1128', { lit: 190 }), sheen: shade('#31527A', '#2A4C86', { lit: 200 }), white: shade('#F6E9D6', '#B9C0DC', { lit: 170 }), beak: shade('#3A3440', '#2A2F52'),
  bone: shade('#A79A98', '#7C82A4'), copper: shade('#E39555', '#DE9560', { lit: 190 }), copperDark: shade('#A05A36', '#8C5148', { lit: 190 }), ember: shade('#FF8A4A', '#FF9A5A', { lit: 0 }),
  cloud: shade('#6E6680', '#39427A', { lit: 130 }), cloudLit: shade('#8D8197', '#4C578F', { lit: 130 }), cloudDark: shade('#4C465F', '#232B58', { lit: 130 }), bolt: shade('#FFFBE6', '#F3F6FF', { lit: 0 }),
  linen: [shade('#FBF0DC', '#A9B1D3', { lit: 190 }), shade('#D9604A', '#A9506A', { lit: 190 }), shade('#4F93A0', '#4672A0', { lit: 190 })],
  wood: shade('#8F6146', '#4E4766'), woodDark: shade('#5C3B30', '#2E2A48'), iron: shade('#3A3644', '#1B2142'), water: shade('#CFE8E4', '#7FA0CF', { lit: 200, a: 190 }),
  door: shade('#2F6470', '#28486A'), red: shade('#D8402B', '#C94534'), cream: shade('#FFF4DC', '#C9CEE6'),
};
const ICE = [0.55, 0.72, 1];

export function things(L) {
  const lift = new Float32Array(L.bulbs.length), shake = new Map(), dip = L.sheets.map(() => 0), bits = [];
  return { draw, happen, bits };

  function happen(e, s) { // what the rules reported, turned into something to see
    const burst = (x, y, n, c, v = 3, g = 0.16, life = 34) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (0.35 + Math.random() * 0.75); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 1, g, life, age: 0, c, r: 1.3 + Math.random() * 1.5 }); } };
    if (e.k === 'bulb') { const b = L.bulbs[e.i]; lift[e.i] = 1; burst(b.x, b.y, 4, WARM, 1.7, 0.04, 22); }
    if (e.k === 'glass') { const b = L.glass[e.i]; burst(b.x, b.y, 22, hex(GLASS[b.colour]), 4, 0.1, 50); }
    if (e.k === 'cell' || e.k === 'boots') burst(s.hero.x, s.hero.y - 24, 14, WARM, 3);
    if (e.k === 'hook') { shake.set(e.i, 1); burst(s.hero.x, s.hero.y - 58, 6, [1, 0.62, 0.3], 2.4, 0.16, 22); }
    if (e.k === 'sheet') dip[e.i] = 1;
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
    for (const c of L.movers) { const p = moverAt(c, tick); if (!on(p.x)) continue;
      m.box(p.x, p.y, c.len, 9, K.wood, K.woodDark); m.box(p.x, p.y, c.len, 2.6, tone(K.wood, 1.25)); const mx = p.x + c.len / 2, up = Math.min(c.y, c.y + c.dy) - 130;
      m.line([[p.x + 6, p.y], [mx, p.y - 74]], 1.7, K.wire); m.line([[p.x + c.len - 6, p.y], [mx, p.y - 74]], 1.7, K.wire); m.line([[mx, p.y - 74], [mx, up]], 2, K.wire); m.disc(mx, p.y - 76, 5, K.copper, 12);
      m.line([[c.x + c.len / 2 - 60, up], [c.x + c.dx + c.len / 2 + 60, up]], 5, K.woodDark); }

    // the bulbs
    L.bulbs.forEach((b, i) => {
      if (!on(b.x, 160)) return;
      const lit = s.lit[i]; lift[i] *= Math.pow(0.9, dt);
      const y = b.y + (b.hung ? 0 : Math.sin(t * 1.7 + b.x * 0.02) * 1.6), r = 4.7 + lift[i] * 3.4;
      if (b.hung) m.line([[b.x, y - 28], [b.x, y - 8]], 1.1, K.wire);
      m.box(b.x - 2.5, y - 9, 5, 5.4, K.cap);
      m.disc(b.x, y + 0.6, r, lit ? K.live : K.dead, 14, r * 1.12); if (!lit) m.disc(b.x - 1.5, y - 1, 1.3, K.white, 7);
      if (lit) { light.add(b.x, y, 118, WARM, 0.36 + lift[i] * 0.6); glow.add(b.x, y, 23 + lift[i] * 26, WARM, 0.5 + lift[i] * 0.5); }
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

    // the switch at the end
    if (L.end) { const { x, y } = L.end, q = s.done ? Math.min(1, s.done / 14) : 0, a = -0.75 + q * 1.5;
      m.box(x - 21, y - 74, 42, 76, K.door, tone(K.door, 0.75)); m.box(x - 24, y - 79, 48, 7, K.copper, K.copperDark); m.box(x - 14, y - 64, 28, 34, tone(K.iron, 0.9)); m.box(x - 21, y - 7, 42, 9, K.iron);
      m.line([[x, y - 47], [x + Math.sin(a) * 9 - 0, y - 47 + (q * 2 - 1) * 17]], 4.4, K.copper, true); m.disc(x + Math.sin(a) * 9, y - 47 + (q * 2 - 1) * 19, 5, K.red); m.disc(x, y - 47, 3.6, K.iron);
      m.disc(x, y - 88, 6, s.done ? K.live : vary(K.red, { lit: 0 })); const c = s.done ? WARM : [1, 0.3, 0.2], k = s.done ? 1 : 0.35 + 0.25 * Math.sin(t * 4); light.add(x, y - 88, s.done ? 420 : 150, c, k); glow.add(x, y - 88, s.done ? 74 : 30, c, k * 0.7); }

    L.mobs.forEach((d, i) => { const p = v.mobs[i], q = s.mobs[i]; if (!q.alive || !on(p.x, 160)) return;
      if (d.kind === 'snarl') snarl(m, light, glow, p.x, p.y, t, i, q.dir); else if (d.kind === 'magpie') magpie(over, p.x, p.y, q, t, h, i); else sulk(over, light, glow, p.x, p.y, q, d, t, L, s); });
    if (s.boss) bailiff(over, light, glow, v.boss, s.boss, t, L);

    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life;
      if (b.feather) { b.vx *= Math.pow(0.95, dt); b.vy = Math.min(b.vy, 1.2); over.at(b.x, b.y, b.turn + Math.sin(b.age * 0.12) * 0.9); over.fill([[-b.r * 2.6, 0], [0, -b.r * 0.8], [b.r * 2.6, 0], [0, b.r * 0.8]], vary(b.r > 3 ? K.white : K.black, { a: 255 * Math.min(1, k * 2) })); over.reset(); }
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
