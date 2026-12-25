// The city round a track, built once: the road, its kerbs and pavements, the houses along it, the lamps, and the towers
// everybody steers by. It is cut into squares so that only what is near and in front has to be drawn.
import { Shape, MADE as M, hex, tone, mixed, dice, mat } from './shape.js';
import { spot, ground, groundKind, isOpen, past, find } from '../core/track.js';

export const SQUARE = 56;
export const BRASS = hex('#D9A545'), IRON = hex('#2E3440'), STONE = hex('#A79E90'), CREAM = hex('#D8CDB6'), SLATE = hex('#4C5869'), WOOD = hex('#7A5236'), COPPER = hex('#5E9C88');
const TAR = hex('#5C5B63'), SETT = hex('#8C847C'), GRASS = hex('#4E6B45'), SAND = hex('#CDB48C'), PLANK = hex('#A68A68'), ICE = hex('#A9D0DE');

export function makeCity(T) {
  const L = T.spec.look, r = dice(T.id), walls = L.walls.map(hex), squares = new Map(), lamps = [], glows = [], built = [];
  const at = (x, z) => { const k = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`; if (!squares.has(k)) squares.set(k, new Shape(8000)); return squares.get(k); };
  const main = T.main, all = T.roads.flatMap((q) => q.nodes), box = [1e9, 1e9, -1e9, -1e9]; for (const q of all) { box[0] = Math.min(box[0], q.x); box[1] = Math.min(box[1], q.z); box[2] = Math.max(box[2], q.x); box[3] = Math.max(box[3], q.z); }
  // which side of the road is the outside of the loop
  const outer = main.nodes.reduce((a, q) => a + q.bend, 0) > 0 ? -1 : 1;
  // a pier or an open edge has nothing beside it; a roof stands on houses
  const decked = main.nodes.map((q, i) => groundKind(T, main, i * main.step) === 'planks');
  const land = lie();
  T.roads.forEach(road); if (L.canal != null) canal(); terrain(); houses(); if (L.mark === 'under') tunnels(); gate(); furniture(); skyline(); trees();
  return { squares, lamps, glows, land, box };

  // ---------------------------------------------------------------- the lie of the land, in squares of eight metres
  function lie() {
    const G = 8, x0 = Math.floor((box[0] - 150) / G) * G, z0 = Math.floor((box[1] - 150) / G) * G, w = Math.ceil((box[2] + 150 - x0) / G) + 1, d = Math.ceil((box[3] + 150 - z0) / G) + 1, y = new Float32Array(w * d);
    const hs = T.roads.flatMap((q) => q.nodes.filter((_, i) => i % 2 === 0).map((p, i) => [p.x, p.z, q.n === 0 && decked[i * 2] ? -3.6 : L.flat ?? p.y]));
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const x = x0 + i * G, z = z0 + j * G; let a = 0, b = 0; for (const [px, pz, py] of hs) { const f = (px - x) ** 2 + (pz - z) ** 2 + 4, k = 1 / (f * f); a += k * py; b += k; } y[j * w + i] = a / b - 0.4; if (L.canal != null && Math.abs(z - L.canal) < 7) y[j * w + i] = -4; if (L.sea) { const f = Math.sqrt(1 / Math.sqrt(b)); y[j * w + i] -= Math.max(0, f - 16) * 0.05; } }
    const get = (i, j) => y[Math.max(0, Math.min(d - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
    return Object.assign((x, z) => { const u = (x - x0) / G, v = (z - z0) / G, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j; return (get(i, j) * (1 - s) + get(i + 1, j) * s) * (1 - t) + (get(i, j + 1) * (1 - s) + get(i + 1, j + 1) * s) * t; }, { G, x0, z0, w, d, get });
  }
  function terrain() {
    const { G, x0, z0, w, d, get } = land, base = L.sea ? SAND : L.mark === 'yard' || L.mark === 'ice' ? tone(STONE, 0.72) : L.tree > 0.1 ? GRASS : tone(STONE, 0.8), N = (i, j) => { const a = get(i - 1, j) - get(i + 1, j), b = get(i, j - 1) - get(i, j + 1), l = Math.hypot(a, 2 * G, b); return [a / l, 2 * G / l, b / l]; };
    for (let j = 0; j + 1 < d; j++) for (let i = 0; i + 1 < w; i++) { const x = x0 + i * G, z = z0 + j * G, s = at(x + 1, z + 1), P = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]]; for (const k of [0, 1, 2, 0, 2, 3]) { const [a, b] = P[k], n = N(a, b); s.v(x0 + a * G, get(a, b), z0 + b * G, n[0], n[1], n[2], base, M.earth, a, b, 8); } }
  }

  // ---------------------------------------------------------------- the road
  function inAnother(me, x, z, y, room = 0) { for (const q of T.roads) { if (q === me) continue; if (!q.n && !me.n) continue; for (let i = 0; i < q.nodes.length; i += 2) { const p = q.nodes[i]; if (Math.abs(p.x - x) < 14 && Math.abs(p.z - z) < 14 && Math.abs(p.y - y) < 3) { const f = find(q, x, z, i * q.step, 6); if (f.off < 0.5 && Math.abs(f.d) < spot(q, f.s).w + room) return true; } } } return false; }
  function road(q) {
    const step = 1, N = Math.round(q.len / step); let was = null;
    for (let i = 0; i <= N; i++) {
      const s = Math.min(q.len, i * step), p = spot(q, q.closed && i === N ? 0 : s), y = ground(T, q, q.closed && i === N ? 0 : s, 0, -1e6, 1), kind = groundKind(T, q, Math.min(s, q.len - 0.01)), now = { s, p, y, kind, lift: !q.n && T.lifts.some((k) => Math.abs(past(q, s, k.s)) < k.len / 2) };
      if (was && was.y != null && y != null && !(was.lift && now.lift)) strip(q, was, now); else if (was && !now.lift && (was.y == null) !== (y == null)) lip(q, was.y == null ? now : was, was.y == null ? 1 : -1);
      was = now;
    }
  }
  function strip(q, a, b) {
    const s = at(a.p.x, a.p.z), kind = a.kind, made = kind === 'ice' ? M.ice : kind === 'planks' ? M.planks : kind === 'glass' ? M.panes : kind === 'cobble' ? M.setts : M.tar, col = kind === 'ice' ? ICE : kind === 'planks' ? PLANK : kind === 'glass' ? hex('#7C95A0') : kind === 'cobble' ? SETT : TAR, gloss = kind === 'wet' ? 118 : kind === 'cobble' ? 42 : 24, over = q.n ? 0.012 : 0;
    const slope = (b.y - a.y) / (b.s - a.s), n = Math.hypot(slope, 1), P = (e, d, up = 0) => [e.p.x - e.p.tz * d, e.y + up + over, e.p.z + e.p.tx * d], N = (e) => [-e.p.tx * slope / n, 1 / n, -e.p.tz * slope / n];
    const put = (e, d) => { const v = P(e, d), m = N(e); s.v(v[0], v[1], v[2], m[0], m[1], m[2], col, made, made === M.planks ? d : e.s, made === M.planks ? e.s : d, gloss); };
    const cuts = 4; for (let i = 0; i < cuts; i++) { const da = -a.p.w + a.p.w * 2 * i / cuts, da2 = -a.p.w + a.p.w * 2 * (i + 1) / cuts, db = -b.p.w + b.p.w * 2 * i / cuts, db2 = -b.p.w + b.p.w * 2 * (i + 1) / cuts; put(a, da2); put(b, db2); put(b, db); put(a, da2); put(b, db); put(a, da); }
    if (L.rails && !q.n) for (const c of L.rails) for (const o of [-0.7, 0.7]) s.quad(P(a, c + o + 0.05, 0.015), P(b, c + o + 0.05, 0.015), P(b, c + o - 0.05, 0.015), P(a, c + o - 0.05, 0.015), hex('#8E9299'), M.metal, null, 110);
    // the edges: a round kerb where there is one, and nothing but a lip where there isn't
    for (const k of [-1, 1]) {
      const wa = a.p.w * k, wb = b.p.w * k, open = isOpen(T, q, a.s, k), e = P(a, wa + k * 0.4); if (inAnother(q, e[0], e[2], a.y)) continue; const low = land(e[0], e[2]), high = a.y - low > 1.6, quad = (...c) => { const f = k > 0 ? c.slice(0, 4) : [c[1], c[0], c[3], c[2]]; s.quad(...f, ...c.slice(4)); }, G = q.n ? STONE : L.mark === 'pier' ? hex('#E8E0CF') : CREAM;
      if (open) quad(P(a, wa + k * 0.12, -0.5), P(b, wb + k * 0.12, -0.5), P(b, wb + k * 0.12, 0.03), P(a, wa + k * 0.12, 0.03), tone(G, 0.9)), quad(P(a, wa + k * 0.12, 0.03), P(b, wb + k * 0.12, 0.03), P(b, wb - k * 0.25, 0.03), P(a, wa - k * 0.25, 0.03), hex('#E9B949'));
      else { const prof = [[0, 0], [0.02, 0.26], [0.09, 0.36], [0.2, 0.4], [0.31, 0.36], [0.38, 0.26], [0.4, 0]]; for (let i = 0; i + 1 < prof.length; i++) { const [d0, h0] = prof[i], [d1, h1] = prof[i + 1]; const c = [P(a, wa + k * d0, h0), P(b, wb + k * d0, h0), P(b, wb + k * d1, h1), P(a, wa + k * d1, h1)], f = k > 0 ? [c[0], c[3], c[2], c[1]].reverse() : [c[0], c[3], c[2], c[1]]; const flip = k > 0; s.quad(...(flip ? c : f), tone(G, 0.92 + (Math.floor(a.s / 3) % 2) * 0.12), 0, null, 40); } }
      if (decked[Math.floor(a.s / main.step) % main.nodes.length] && !q.n) { if (Math.round(a.s) % 6 === 0) { const g = P(a, wa * 0.94, -0.2); s.tube([[g[0], g[1], g[2], 0.24], [g[0], -5, g[2], 0.26]], tone(WOOD, 0.8), 0, { sides: 8, caps: false }); } quad(P(a, wa, -0.45), P(b, wb, -0.45), P(b, wb, 0), P(a, wa, 0), tone(PLANK, 0.7)); }
      else if (high) { const f = land(e[0], e[2]) - 1, u = a.s % 1000, c = [P(a, wa + k * 0.45), P(b, wb + k * 0.45)], q1 = [[c[0][0], f, c[0][2]], [c[1][0], f, c[1][2]], c[1], c[0]], w1 = walls[Math.floor(a.s / 26) % walls.length], h = a.y - f; s.quad(...(k > 0 ? q1 : [q1[1], q1[0], q1[3], q1[2]]), w1, L.flat != null ? M.front : M.brick, k > 0 ? [u, 0.6, u + b.s - a.s, 0.6 + h] : [u + b.s - a.s, 0.6, u, 0.6 + h], 15); }
      else { const pw = 2.7, up = 0.16; quad(P(a, wa + k * 0.38, up), P(b, wb + k * 0.38, up), P(b, wb + k * pw, up), P(a, wa + k * pw, up), tone(STONE, 0.98), M.flags, k > 0 ? [a.s, 0, b.s, 2.4] : [b.s, 0, a.s, 2.4], 26); quad(P(a, wa + k * pw, up), P(b, wb + k * pw, up), P(b, wb + k * pw, -1.4), P(a, wa + k * pw, -1.4), tone(STONE, 0.7), M.brick); }
    }
  }
  // the end of a road that stops in the air
  function lip(q, e, k) { const s = at(e.p.x, e.p.z), P = (d, h, o = 0) => [e.p.x - e.p.tz * d + e.p.tx * o, e.y + h, e.p.z + e.p.tx * d + e.p.tz * o], w = e.p.w, f = [P(w, -9), P(-w, -9), P(-w, 0), P(w, 0)]; s.quad(...(k > 0 ? [f[1], f[0], f[3], f[2]] : f), walls[0], M.brick); const c = [P(w, 0.03, 0), P(w, 0.03, k * 0.6), P(-w, 0.03, k * 0.6), P(-w, 0.03, 0)]; s.quad(...(k > 0 ? c : c.reverse()), hex('#E9B949'), M.stripes, [0, 0, 0.6, w * 2]); }
  function canal() {
    const z = L.canal; for (let x = box[0] - 140; x < box[2] + 140; x += 8) for (const k of [-1, 1]) at(x, z).box(x, -5, k > 0 ? z + 7.6 : z - 8.4, x + 8, 0.06, k > 0 ? z + 8.4 : z - 7.6, tone(STONE, 0.86), M.brick, { e: 0.08, topMade: 0, top: tone(CREAM, 0.9) });
    for (const [a, c] of [[-60, '#2F5D62'], [-14, '#8E3B32'], [34, '#33507A'], [82, '#B4782E']]) boat(a, z + (a % 4 ? 3.4 : -3.6), hex(c));
  }
  function boat(x, z, c) { const s = at(x, z); s.at(x, -1.35, z); s.slab([[-7, 0], [6, 0], [8, 1.2], [-7.4, 1.05]], -1.5, 1.5, c, 0, { gloss: 60, side: tone(c, 0.9), back: true }); s.round(-5.6, 0.7, -1.15, 2.6, 2.4, 1.15, 0.22, CREAM, 0, { top: tone(c, 1.2) }); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.quad(...(k > 0 ? [[-4.8 + i * 1.8, 1.35, 1.17], [-3.8 + i * 1.8, 1.35, 1.17], [-3.8 + i * 1.8, 1.95, 1.17], [-4.8 + i * 1.8, 1.95, 1.17]] : [[-3.8 + i * 1.8, 1.35, -1.17], [-4.8 + i * 1.8, 1.35, -1.17], [-4.8 + i * 1.8, 1.95, -1.17], [-3.8 + i * 1.8, 1.95, -1.17]]), hex('#FFC873'), M.glow); s.at(-3, 2.3, 0.4).lathe([[0.14, 0], [0.12, 0.9], [0.18, 0.95], [0.18, 1.05]], IRON, M.metal, { sides: 12 }).done(); s.done(); }

  // ---------------------------------------------------------------- the houses
  function free(x, z, tx, tz, w, d, room = 0.4) { // a plot w along the road and d deep, its front middle at x, z; t runs along it and (nx, nz) goes back
    const nx = tz, nz = -tx, C = []; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) { const a = (i / 3 - 0.5) * w, b = j / 2 * d; C.push([x + tx * a + nx * b, z + tz * a + nz * b]); }
    for (const [cx, cz] of C) { if (L.canal != null && Math.abs(cz - L.canal) < 10) return false; for (const q of all) if ((q.x - cx) ** 2 + (q.z - cz) ** 2 < (q.w + 2.5 + room) ** 2) return false; }
    const mx = x + nx * d / 2, mz = z + nz * d / 2, me = { x: mx, z: mz, tx, tz, w: w / 2, d: d / 2 };
    for (const b of built) { const ox = b.x - mx, oz = b.z - mz; if (ox * ox + oz * oz > 900) continue; let apart = false; for (const [ax, az] of [[tx, tz], [nx, nz], [b.tx, b.tz], [b.tz, -b.tx]]) { const e = (q) => Math.abs((q.tx * ax + q.tz * az) * q.w) + Math.abs((q.tz * ax - q.tx * az) * q.d); if (Math.abs(ox * ax + oz * az) > e(me) + e(b) - 0.25) { apart = true; break; } } if (!apart) return false; }
    built.push(me); return true;
  }
  function houses() {
    const bare = (s) => (L.bare || []).some(([a, b]) => { const n = main.nodes[Math.floor(s / main.step) % main.nodes.length].at; return n >= a && n < b; });
    for (const row of [0, 1]) for (const q of T.roads) for (const k of [-1, 1]) {
      if (L.inside === 'park' && k !== outer && !q.n) continue; let last = -1;
      for (let s = r() * 5; s < q.len;) {
        const even = L.mark === 'crescent', w = even ? 8 : 6.5 + r() * 5.5, p = spot(q, s + w / 2), d = 7 + r() * 3, back = p.w + 2.9 + row * (13 + r() * 5) + (even ? 0 : r() * 0.5), x = p.x - p.tz * back * k, z = p.z + p.tx * back * k; s += w + (even ? 0 : r() < 0.12 ? 2 + r() * 4 : 0.1);
        if (!q.n && (bare(s) || decked[Math.floor(s / main.step) % main.nodes.length])) continue; if (!even && r() < (row ? 0.25 : 0.06)) continue;
        // t runs along the house so that its front looks at the road
        const tx = p.tx * -k, tz = p.tz * -k; if (!free(x, z, tx, tz, w, d)) continue;
        const under = L.flat != null ? land(x, z) : Math.min(p.y, land(x, z) + 0.6), up = L.flat != null ? Math.max(1, Math.round((p.y - L.flat) / 3.3 + (r() * 3 - 1.2))) : 0; let c = Math.floor(r() * walls.length); if (c === last) c = (c + 1) % walls.length; last = c; const floors = Math.max(1, up + (up ? 0 : L.high) + (even ? 0 : Math.floor(r() * 2.4 - 0.4)) + row);
        const m = at(x, z); m.at(x, 0, z, -Math.atan2(tz, tx)); house(m, -w / 2, 0, w, d, under + 0.12, 3.3 * floors, even ? walls[0] : tone(walls[c], 0.9 + r() * 0.2), { shop: !row && !even && r() < 0.62, kind: even ? 0.7 : undefined, up: even ? 1.4 : undefined, deep: 7 }); if (even && !row) porch(m, under + 0.12, w); m.done();
      }
    }
  }
  function porch(s, y, w) { for (const x of [-1.1, 1.1]) s.at(x - w / 4, y, 0.9).lathe([[0.2, 0], [0.2, 0.12], [0.15, 0.2], [0.13, 2.7], [0.2, 2.8]], CREAM, 0, { sides: 10 }).done(); s.box(-w / 4 - 1.45, y + 2.8, -0.1, -w / 4 + 1.45, y + 3.2, 1.2, CREAM, 0, { e: 0.05 }); }

  function house(s, x, z, w, d, foot, tall, wall, o = {}) {
    const x1 = x + w, zb = z - d, y = foot + tall, shop = o.shop ? M.shopfront : M.front, n = Math.max(1, Math.round(tall / 3.3)), k = n * 3.3 / tall;
    const face = (a, b, c, e, len) => { const P = [a, b, c, e], U = [[0, 0], [len, 0], [len, tall * k], [0, tall * k]], ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz); for (const i of [0, 1, 2, 0, 2, 3]) s.v(...P[i], -uz / l, 0, ux / l, wall, shop, U[i][0], U[i][1], 15); };
    const fit = Math.max(1, Math.round(w / 2.5)) * 2.5, fd = Math.max(1, Math.round(d / 2.5)) * 2.5; face([x, foot, z], [x1, foot, z], [x1, y, z], [x, y, z], fit); face([x1, foot, z], [x1, foot, zb], [x1, y, zb], [x1, y, z], fd); face([x, foot, zb], [x, foot, z], [x, y, z], [x, y, zb], fd);
    s.box(x - 0.12, foot - (o.deep ?? 3), zb, x1 + 0.12, foot + 0.1, z + 0.12, tone(wall, 0.7), M.brick, { skip: 'bd' });
    const c = tone(CREAM, 0.95); s.box(x - 0.2, y - 0.1, zb - 0.2, x1 + 0.2, y + 0.28, z + 0.3, c, 0, { e: 0.06, skip: 'b' }); if (n > 1) s.box(x - 0.06, foot + 3.2 / k, z - 0.05, x1 + 0.06, foot + 3.42 / k, z + 0.1, c, 0, { skip: 'bd' });
    const roof = o.roof || tone(mixed(SLATE, wall, r() * 0.25), 0.85 + r() * 0.35), up = o.up ?? 1.6 + r() * 1.8, ry = y + 0.26, mid = (z + zb) / 2, kind = o.kind ?? r();
    if (kind < 0.55) { s.quad([x - 0.25, ry, z + 0.3], [x1 + 0.25, ry, z + 0.3], [x1 + 0.25, ry + up, mid], [x - 0.25, ry + up, mid], roof, M.slate, null, 45); s.quad([x1 + 0.25, ry, zb], [x - 0.25, ry, zb], [x - 0.25, ry + up, mid], [x1 + 0.25, ry + up, mid], roof, M.slate, null, 45); for (const [a, q] of [[x, -1], [x1, 1]]) { const t = [[a, ry, z], [a, ry, zb], [a, ry + up, mid]]; if (q < 0) t.reverse(); for (const v of t) s.v(v[0], v[1], v[2], q, 0, 0, wall, M.brick, v[2], v[1], 15); } s.box(x - 0.27, ry + up - 0.08, mid - 0.12, x1 + 0.27, ry + up + 0.08, mid + 0.12, tone(roof, 0.8), 0); }
    else if (kind < 0.9) { // a mansard: steep, then nearly flat, with windows in the steep part
      const h2 = up + 0.8, i = 0.9; s.quad([x - 0.1, ry, z + 0.2], [x1 + 0.1, ry, z + 0.2], [x1 - 0.1, ry + h2, z - i], [x + 0.1, ry + h2, z - i], roof, M.slate, null, 45); s.quad([x1 + 0.1, ry, z + 0.2], [x1 + 0.1, ry, zb], [x1 - 0.1, ry + h2, zb + i], [x1 - 0.1, ry + h2, z - i], roof, M.slate, null, 45); s.quad([x - 0.1, ry, zb], [x - 0.1, ry, z + 0.2], [x + 0.1, ry + h2, z - i], [x + 0.1, ry + h2, zb + i], roof, M.slate, null, 45); s.quad([x, ry + h2, z - i], [x1, ry + h2, z - i], [x1, ry + h2 + 0.5, mid], [x, ry + h2 + 0.5, mid], tone(roof, 0.9), M.plain, null, 45);
      const m = Math.max(1, Math.floor(w / 3)); for (let j = 0; j < m; j++) { const q = x + (j + 0.5) * w / m; s.box(q - 0.55, ry + 0.2, z - 0.9, q + 0.55, ry + 1.7, z + 0.15, c, 0, { skip: 'bd' }); s.quad([q - 0.38, ry + 0.4, z + 0.16], [q + 0.38, ry + 0.4, z + 0.16], [q + 0.38, ry + 1.5, z + 0.16], [q - 0.38, ry + 1.5, z + 0.16], r() < 0.3 && true ? hex('#FFC36A') : hex('#26303C'), r() < 0.3 && true ? M.glow : M.metal, null, 90); }
    } else s.box(x - 0.1, ry, zb, x1 + 0.1, ry + 0.8, z + 0.1, tone(wall, 0.9), M.brick, { e: 0.05, skip: 'b' });
    if (o.pots !== false) for (let j = 0; j < 1 + Math.floor(r() * 2); j++) chimney(s, x + 0.8 + r() * (w - 1.6), mid + (r() - 0.5) * d * 0.4, ry + up * 0.5, 1.6 + r() * 1.2 + up * 0.4, tone(wall, 0.8));
  }
  function chimney(s, x, z, y, h, c) { s.box(x - 0.5, y, z - 0.32, x + 0.5, y + h, z + 0.32, c, M.brick, { skip: 'd' }); s.box(x - 0.58, y + h - 0.05, z - 0.4, x + 0.58, y + h + 0.13, z + 0.4, tone(c, 0.8)); for (const d of [-0.24, 0.24]) s.at(x + d, y + h + 0.1, z).lathe([[0.15, 0], [0.13, 0.35], [0.17, 0.4], [0.17, 0.46]], hex('#B5653F'), 0, { sides: 8 }).done(); }

  // ---------------------------------------------------------------- under the square
  function tunnels() {
    for (const q of T.roads) { let n = 0; for (let s = 0; s < q.len - 2; s += 2) { const a = spot(q, s), b = spot(q, s + 2); if (a.y > -3 || b.y > -3) continue; const m = at(a.x, a.z), P = (e, d, h) => [e.x - e.tz * d, e.y + h, e.z + e.tx * d], arch = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; arch.push([Math.cos(t), 2.6 + Math.sin(t) * 3.6]); } arch.unshift([1, 0]); arch.push([-1, 0]);
      for (let i = 0; i + 1 < arch.length; i++) { const [d0, h0] = arch[i], [d1, h1] = arch[i + 1], w = 1.0; const e = P(a, (d0 + d1) / 2 * (a.w + w), 0); if (Math.min(h0, h1) < 3.2 && inAnother(q, e[0], e[2], a.y, 0.6)) continue; m.quad(P(a, d0 * (a.w + w), h0), P(a, d1 * (a.w + w), h1), P(b, d1 * (b.w + w), h1), P(b, d0 * (b.w + w), h0), n % 4 === 0 ? tone(CREAM, 0.8) : hex('#A98F74'), n % 4 === 0 ? 0 : M.brick, [s, i, s + 2, i + 1], 40); }
      if (n % 5 === 2) { const c = P(a, 0, 5.7); m.at(...c).lathe([[0.02, -0.36], [0.3, -0.3], [0.36, 0], [0.1, 0.1]], hex('#FFD48A'), M.glow, { sides: 12 }).done(); lamps.push([c[0], c[1] - 0.4, c[2], true]); } n++; } }
  }
  // where everybody starts and finishes
  function gate() {
    const p = spot(main, 0), y = p.y, s = at(p.x, p.z), w = p.w + 1.5; for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { const d0 = -p.w + p.w * 2 * j / 16, d1 = d0 + p.w / 8, P = (u, d) => { const q = spot(main, u, d); return [q.x, ground(T, main, u, 0, -1e6, 1) + 0.02, q.z]; }; s.quad(P(i * 0.7, d1), P(i * 0.7 + 0.7, d1), P(i * 0.7 + 0.7, d0), P(i * 0.7, d0), (i + j) % 2 ? hex('#26262C') : hex('#E8E0CF'), 0, null, 20); }
    s.at(p.x, y, p.z, -Math.atan2(p.tz, p.tx)); for (const k of [-1, 1]) { s.at(0, 0, k * w).lathe([[0.75, 0], [0.75, 0.5], [0.5, 0.7], [0.42, 5.2], [0.62, 5.5], [0.62, 5.9]], CREAM, 0, { sides: 20 }).done(); } const c = tone(walls[0], 0.95); s.round(-0.55, 5.9, -w - 0.7, 0.55, 7.0, w + 0.7, 0.18, c); for (const k of [-1, 1]) { s.with(mat.chain(mat.move(0, 7.6, 0), mat.turnY(k * Math.PI / 2))); s.with(mat.size(1.05)); s.disc(1, 0.42, [255, 255, 255], M.face, { sides: 40 }); s.ring(1, 1.16, 0.2, 0.46, BRASS, M.metal); s.done().done(); } s.with(mat.chain(mat.move(0, 7.6, 0), mat.turnZ(Math.PI / 2))).lathe([[1.14, -0.4], [1.14, 0.4]], tone(c, 0.8), 0, { sides: 32 }).done(); s.done();
  }

  // ---------------------------------------------------------------- lamps, wires, trees and the towers behind
  function furniture() {
    let k = 1; for (const q of T.roads) for (let s = q.n ? 14 : 12; s < q.len - 6; s += q.n ? 26 : 21) { const p = spot(q, s); k = -k; if (L.mark === 'under' && p.y < -2.5) continue; const d = (p.w + 0.85) * k, x = p.x - p.tz * d, z = p.z + p.tx * d; if (inAnother(q, x, z, p.y, 0.6) || isOpen(T, q, s, k) || (!q.n && T.lifts.some((l) => Math.abs(past(q, s, l.s)) < 15)) || (!q.n && T.gaps.some((l) => { const u = past(q, s, l.s); return u > -3 && u < l.len + 3; }))) continue; lamp(x, p.y + 0.1, z, -Math.atan2(p.tx * -k, -p.tz * -k)); }
    if (L.rails) for (let s = 6; s < main.len - 8; s += 24) { const p = spot(main, s), m = at(p.x, p.z), P = (e, d, h) => [e.x - e.tz * d, e.y + h, e.z + e.tx * d, 0.03]; for (const c of [-1, 1]) m.tube([[...P(p, c * (p.w + 1.3), 0).slice(0, 3), 0.11], [...P(p, c * (p.w + 1.3), 6.4).slice(0, 3), 0.08]], IRON, M.metal, { sides: 8 }); m.tube([P(p, -p.w - 1.3, 6.3), P(p, 0, 6), P(p, p.w + 1.3, 6.3)], IRON, 0, { sides: 4, caps: false }); for (const c of L.rails) for (let u = 0; u < 24; u += 6) { const a = spot(main, s + u), b = spot(main, s + u + 6); m.tube([[a.x - a.tz * c, a.y + 5.7, a.z + a.tx * c, 0.02], [b.x - b.tz * c, b.y + 5.7, b.z + b.tx * c, 0.02]], IRON, 0, { sides: 3, caps: false }); } }
    const beside = (s, d, f) => { const p = spot(main, s), k = Math.sign(d), x = p.x - p.tz * d, z = p.z + p.tx * d, tx = p.tx * -k, tz = p.tz * -k; f(x, z, tx, tz, p); };
    if (L.mark === 'yard') for (let s = 30; s < main.len; s += 47) beside(s, -outer * (main.nodes[0].w + 9), (x, z, tx, tz, p) => { if (free(x, z, tx, tz, 15, 4)) { const m = at(x, z); m.at(x, p.y, z, -Math.atan2(tz, tx)); wagon(m, -7, -2, hex(['#7B3F34', '#40566B', '#6B6B45'][Math.floor(s / 47) % 3])); wagon(m, 0.6, -2, hex('#8A7A5C')); m.done(); } });
    if (L.sea) for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4, x = box[2] + 30 + r() * 60, z = (box[1] + box[3]) / 2 + (i - 4) * 34, s = at(x, z); s.at(x, -0.2, z, a); const c = hex(['#33507A', '#8E3B32', '#2F5D62', '#B4782E'][i % 4]); s.tube([[-3, 0.3, 0, 0.5], [-1.5, 0.35, 0, 0.95], [1.4, 0.4, 0, 0.9], [3.4, 0.7, 0, 0.25]], c, 0, { sides: 14, gloss: 70 }); s.round(-2, 0.8, -0.55, 0.2, 2.1, 0.55, 0.2, CREAM); s.tube([[1, 0.8, 0, 0.07], [1, 4.4, 0, 0.04]], WOOD, 0, { sides: 6 }); s.done(); }
  }
  function wagon(s, x, z, c) { s.round(x, 0.9, z - 1.3, x + 6.6, 3.2, z + 1.3, 0.16, c, 0, { top: tone(c, 0.8) }); for (const u of [1.2, 5.4]) for (const k of [-1.32, 1.12]) s.with(mat.chain(mat.move(x + u, 0.55, z + k))).ring(0, 0.5, 0, 0.2, IRON, M.metal, { steps: 18 }).done(); s.box(x + 0.1, 0.65, z - 1, x + 6.5, 0.95, z + 1, IRON, M.metal); }
  function lamp(x, y, z, yaw) { const s = at(x, z); s.at(x, y, z, yaw).lathe([[0.2, 0], [0.2, 0.16], [0.1, 0.32], [0.07, 0.5], [0.055, 3.9], [0.02, 4]], IRON, M.metal, { sides: 10 }); const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([0.45 - Math.cos(a) * 0.45, 3.9 + Math.sin(a) * 0.5, 0, 0.045]); } s.tube(pts, IRON, M.metal, { sides: 7 }); s.at(0.9, 3.5, 0).lathe([[0.03, -0.12], [0.19, -0.02], [0.23, 0.14]], hex('#FFD48A'), M.glow, { sides: 12 }).lathe([[0.3, 0.12], [0.24, 0.24], [0.06, 0.42], [0.02, 0.5]], IRON, M.metal, { sides: 12 }).done(); s.done(); lamps.push([x + Math.cos(yaw) * 0.9, y + 3.5, z - Math.sin(yaw) * 0.9, false]); }
  function tree(x, z, y, k) { const s = at(x, z); s.tube([[x, y - 0.6, z, 0.24 * k], [x + 0.1, y + 1.6 * k, z, 0.16 * k], [x, y + 3 * k, z, 0.09 * k]], hex('#4A382E'), 0, { sides: 7 }); const c = mixed(hex('#3F6A3E'), hex('#7F8A3C'), r()); for (let i = 0; i < 6; i++) { const a = i * 1.1 + r(), q = i ? 0.85 * k : 0; s.at(x + Math.cos(a) * q, y + (3.3 + (i % 3) * 0.55) * k, z + Math.sin(a) * q).ball((1.05 + r() * 0.35) * k, tone(c, 0.9), M.leaf, { sides: 11, rows: 7, y: 0.85 }).done(); } }
  function trees() {
    if (L.sea || L.tree < 0.05) return; const N = Math.round(L.tree * 380); for (let i = 0; i < N; i++) { const x = box[0] - 40 + r() * (box[2] - box[0] + 80), z = box[1] - 40 + r() * (box[3] - box[1] + 80); if (free(x, z, 1, 0, 2.6, 2.6, 0.2)) tree(x, z, land(x, z), 0.9 + r() * 0.7); }
  }
  function skyline() {
    const mx = (box[0] + box[2]) / 2, mz = (box[1] + box[3]) / 2, R = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + 42; if (L.mark === 'hill') { const p = spot(main, 0.0); void p; const x = mx, z = mz + (box[3] - box[1]) * 0.02; if (free(x, z, 1, 0, 20, 18)) dome(at(x, z), x, land(x, z) + 1, z, 0.95); }
    if (L.mark === 'market' || L.mark === 'roof') { const x = mx, z = mz; if (free(x, z, 1, 0, 40, 16)) palmHouse(at(x, z), x, land(x, z) - 6, z, 0.9); }
    if (L.mark === 'ice' || L.mark === 'dairy' || L.mark === 'yard') { const x = mx, z = mz + 8; if (free(x, z + 6, 1, 0, 22, 14)) stack(at(x, z), x, land(x, z), z, 0.8); }
    const kinds = [dome, spire, clockTower, stack], n = Math.max(9, Math.round(R / 13)); for (let i = 0; i < n; i++) { const a = (i + r() * 0.6) / n * 6.283, d = R + r() * 60, x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d; if (L.sea && x > box[2] - 30) continue; if (free(x, z, 1, 0, 16, 16)) kinds[Math.floor(r() * 4)](at(x, z), x, land(x, z), z, 1 + r() * 0.6); }
  }
  function dome(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); const c = CREAM; s.box(-9, -14, -9, 9, 13, 9, c, M.front, { e: 0.3 }); s.lathe([[7.4, 13], [7.4, 13.6], [6.6, 13.8], [6.6, 20], [7.1, 20.2], [7.1, 20.8]], c, 0, { sides: 32 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; s.at(Math.cos(a) * 6.95, 13.8, Math.sin(a) * 6.95).lathe([[0.34, 0], [0.28, 6.2]], tone(c, 1.1), 0, { sides: 8 }).done(); } const d = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; d.push([Math.cos(a) * 6.7 + 0.001, 20.8 + Math.sin(a) * 7.2]); } s.lathe(d, COPPER, M.ribs, { sides: 40, gloss: 60 }); s.lathe([[1.5, 27.6], [1.5, 30.4], [1.8, 30.6], [1.2, 31.6], [0.25, 32.4], [0.12, 35.5], [0.01, 35.6]], BRASS, M.metal, { sides: 14, gloss: 90 }); s.done().done(); }
  function spire(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); s.box(-3, -14, -3, 3, 20, 3, tone(STONE, 1.05), M.front, { e: 0.2 }); s.box(-3.4, 20, -3.4, 3.4, 20.7, 3.4, CREAM, 0, { e: 0.1 }); s.lathe([[3.6, 20.7], [0.06, 40]], SLATE, M.slate, { sides: 8, gloss: 55 }); s.lathe([[0.08, 39.6], [0.4, 40.2], [0.08, 40.8], [0.03, 43]], BRASS, M.metal, { sides: 8 }); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) s.at(a, 20.7, b).lathe([[0.7, 0], [0.7, 1.4], [0.02, 4.6]], SLATE, M.slate, { sides: 8 }).done(); s.done().done(); }
  function clockTower(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); const c = mixed(r() < 0.5 ? walls[0] : STONE, CREAM, 0.4); s.box(-3.6, -14, -3.6, 3.6, 24, 3.6, c, M.front, { e: 0.25 }); s.box(-4.2, 24, -4.2, 4.2, 25, 4.2, CREAM, 0, { e: 0.12 }); s.box(-3.9, 25, -3.9, 3.9, 33, 3.9, c, M.brick, { e: 0.2 }); s.box(-4.3, 33, -4.3, 4.3, 33.8, 4.3, CREAM, 0, { e: 0.12 }); s.lathe([[5.6, 33.8], [4.2, 36], [1.8, 41], [1.4, 41.2], [1.4, 43], [1.9, 43.2], [0.05, 48]], COPPER, M.ribs, { sides: 4, gloss: 60 }); s.at(0, 29, 0).with(mat.size(3.1)); s.disc(1, 1.29, [255, 255, 255], M.face, { sides: 40 }); s.ring(1, 1.13, 1.25, 1.33, BRASS, M.metal); s.done().done(); s.done().done(); }
  function stack(s, x, y, z, k) { s.at(x, y, z).with(mat.size(k)); s.box(-14, -14, -6, 6, 9, 6, walls[walls.length - 1], M.front, { e: 0.2 }); for (let i = 0; i < 4; i++) { const a = -14 + i * 5; s.slab([[a, 9], [a + 5, 9], [a + 5, 12.6]], -6, 6, SLATE, M.slate); } s.at(9.5, 0, 0).lathe([[2, -14], [1.9, 0], [1.25, 30], [1.6, 30.3], [1.6, 31.2], [1.1, 31.3]], hex('#8E5240'), M.brick, { sides: 20 }).done(); s.done().done(); }
  function palmHouse(s, x, y, z, k) { s.at(x, y + 9, z).with(mat.size(k * 1.2)); const c = hex('#A9CDC8'); s.box(-17, -14, -7, 17, 3, 7, CREAM, M.front, { e: 0.2 }); for (const [a, q, h] of [[-11, 5.6, 5], [11, 5.6, 5], [0, 8, 9]]) { const d = [[q, 2], [q, 5]]; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; d.push([Math.cos(t) * q + 0.001, 5 + Math.sin(t) * h]); } s.at(a, 0, 0).lathe(d, c, M.ribs, { sides: 36, gloss: 110 }).lathe([[0.9, 4.8 + h], [0.9, 6.2 + h], [0.1, 7 + h], [0.04, 8.6 + h]], CREAM, 0, { sides: 12 }).done(); } s.done().done(); }
}
