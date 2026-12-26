// The rules of a race, one sixtieth of a second at a time. Nothing here draws, listens or asks the clock: the same start
// and the same steering always give the same race. Everything a cart can touch is worked out along the road (s) and
// across it (d); only the carts themselves move freely.
import { CARTS, LOAD } from './carts.js';
import { spot, find, ground, groundKind, isOpen, block, tide, past } from './track.js';

export const TICK = 60, DT = 1 / TICK, SIZE = 0.95, WAIT = 210; // half a cart's width; how long the start takes
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FALL = 24;

export function begin(T, { kinds = [0, 1, 2, 3, 4, 5], wait = WAIT, laps = T.laps } = {}) {
  const s = { t: -wait, laps, phase: 1, since: [0, -1e9, -1e9, -1e9], drops: [], next: 1, order: kinds.map((_, n) => n), done: 0, events: [], carts: [] };
  kinds.forEach((kind, n) => {
    const at = T.len - 7 - n * 3.4, p = spot(T.main, at), d = (n % 2 ? 1 : -1) * Math.min(2.4, p.w * 0.42), q = spot(T.main, at, d);
    s.carts.push({ n, kind, x: q.x, y: q.y, z: q.z, a: Math.atan2(q.tz, q.tx), vx: 0, vz: 0, vy: 0, road: 0, s: at, d, lap: -1, gone: at - T.len, air: 0, items: LOAD, cool: 0, slide: 0, skid: 0, charge: 0, push: 0, slip: 0, stun: 0, blind: 0, tow: 0, out: 0, safe: at, still: 0, done: 0, hits: 0, falls: 0, bump: 0, wet: 0, iced: 0, steer: 0 });
  });
  return s;
}
export const clone = (s) => ({ ...s, since: [...s.since], order: [...s.order], events: [], carts: s.carts.map((c) => ({ ...c })), drops: s.drops.map((q) => ({ ...q })) });
export const speed = (c) => Math.hypot(c.vx, c.vz);
export const heft = (c) => CARTS[c.kind].mass * (1 + c.items * 0.055);
export const topOf = (c) => CARTS[c.kind].top - c.items * 0.42;
export const REST = { steer: 0, slide: false, use: false, brake: false };

// hands: what each cart is told to do, by number. A cart with no hands is somebody else's and only coasts (js/party.js)
export function step(T, s, hands) {
  s.events = []; s.t++; if (s.t === 0) s.events.push({ k: 'go' }); else if (s.t < 0 && s.t % 60 === 0 && s.t >= -180) s.events.push({ k: 'ready', left: -s.t / 60 });
  for (const c of s.carts) if (hands[c.n]) drive(T, s, c, s.t < 0 ? { ...REST, steer: hands[c.n].steer } : hands[c.n]); else coast(T, s, c);
  bumps(s, hands); drops(T, s, hands);
  // the city wakes as the leader goes round
  const lead = Math.max(...s.carts.map((c) => c.gone)), phase = clamp(1 + Math.floor(3 * lead / (T.len * s.laps) + 1e-9), 1, 3);
  if (phase > s.phase) { s.phase = phase; s.since[phase] = s.t; s.events.push({ k: 'wake', phase }); }
  s.order = s.carts.map((c) => c.n).sort((a, b) => { const p = s.carts[a], q = s.carts[b]; return (p.done || 1e9) - (q.done || 1e9) || q.gone - p.gone || a - b; });
  return s;
}

function drive(T, s, c, h) {
  const K = CARTS[c.kind], road = T.roads[c.road], ev = (k, o = {}) => s.events.push({ k, n: c.n, x: c.x, y: c.y, z: c.z, ...o });
  for (const k of ['cool', 'push', 'slip', 'stun', 'blind', 'bump']) if (c[k] > 0) c[k]--;
  if (c.done) h = { steer: h.steer, slide: false, use: false, brake: speed(c) > 9 };
  if (c.out) { if (--c.out === 0) back(T, c, ev); return; }
  const fx = Math.cos(c.a), fz = Math.sin(c.a); let v = c.vx * fx + c.vz * fz, l = -c.vx * fz + c.vz * fx;
  const st = clamp(h.steer || 0, -1, 1), full = c.items / LOAD, kind = groundKind(T, road, c.s), studs = K.id === 'ice'; c.steer += (st - c.steer) * 0.28;
  const frozen = !studs && (kind === 'ice' || c.iced > 0), grip = c.slip ? 1.1 : frozen ? 2.8 : kind === 'wet' ? 6.5 : kind === 'cobble' ? 8.2 : 9.5; if (c.iced > 0) c.iced--;

  if (!c.air) {
    // ---- the engine, the hill and the brake
    const top = topOf(c) * (c.tune || 1) + (c.push ? 9 : 0) + (c.tow > 40 ? 2.2 : 0), p = spot(road, c.s), along = (p.tx * fx + p.tz * fz), hill = p.slope * along;
    if (s.t >= 0) {
      if (h.brake) v = v > 0.5 ? v - 24 * DT : Math.max(-5, v - 8 * DT);
      else if (!c.stun) v += (v < top ? K.pull * (c.push ? 1.9 : 1) * (1 - Math.max(0, v / top) ** 2.2) + (c.push ? 4 : 0) : Math.max(-9, (top - v) * 1.4)) * DT / (0.72 + heft(c) * 0.24);
      v -= hill * 9.8 * (0.42 + full * 0.42) * DT;
    } else v *= 0.8;
    if (c.stun) v *= 0.982;
    // ---- steering, and sliding: hold it into a bend and the cart turns harder than its tyres would; let go and it
    // shoots off. skid is only for the picture: how far the back has swung out
    if (!c.slide && h.slide && Math.abs(st) > 0.25 && v > 11 && !c.stun) { c.slide = Math.sign(st); c.charge = 0; ev('slide'); }
    if (c.slide && (!h.slide || v < 9 || c.stun)) { const q = c.charge; if (!h.slide && q >= 34 && v > 9) { c.push = Math.max(c.push, q >= 80 ? 104 : 56); ev('push', { big: q >= 80 }); } c.slide = 0; c.charge = 0; }
    const nimble = K.turn * (1 - full * 0.12) * clamp(v / 8, -0.6, 1) / (1 + Math.max(0, v) * 0.012);
    let w = st * 1.85 * nimble; if (c.slide) { w = (c.slide * 1.55 + st * 0.95) * nimble; c.charge += 1 + (st * c.slide > 0 ? 0.5 : 0); if (c.charge >= 34 && c.charge < 35.5) ev('spark'); }
    if (c.slip) w = w * 0.4 + Math.sin(s.t * 0.31 + c.n) * 1.5; if (frozen) w *= 0.92;
    c.a += w * DT;
    l *= Math.exp(-(c.slide ? Math.min(grip, 7) : grip) * DT / (0.86 + full * 0.14)); v -= Math.abs(l) * (c.slide ? 0.05 : 0.34) * DT;
  } else { c.a += st * 0.5 * DT; if (c.air > 18 || !h.slide) { c.charge = 0; c.slide = 0; } }
  c.skid += (c.slide * 0.5 - c.skid) * 0.14;
  if (!c.air) { // keep the speed it has, turned to the way it now points: tyres, not rails
    c.vx = fx * v - fz * l; c.vz = fz * v + fx * l;
  }
  // ---- the tide drags at a cart and pushes it across
  c.wet = 0; if (!c.air && !c.road) for (const q of T.tides) { const u = past(T.main, c.s, q.s); if (u < 0 || u > q.len) continue; const w = tide(q, s.t, s.phase); if (w > 0.15) { const p = spot(road, c.s); c.wet = w; c.vx = c.vx * (1 - 0.011 * w) - p.tz * q.side * 9 * w * DT; c.vz = c.vz * (1 - 0.011 * w) + p.tx * q.side * 9 * w * DT; } }
  c.x += c.vx * DT; c.z += c.vz * DT;
  place(T, s, c, ev); if (!c.out) solids(T, s, c, ev);
  height(T, s, c, ev);
  // ---- the load
  if (h.use && !c.cool && c.items > 0 && s.t > 0 && !c.stun && !c.air) { c.items--; c.cool = 34; use(T, s, c, ev); }
  slipstream(s, c);
  // a driver facing the wrong way, or stuck against something, is turned round
  const p = spot(T.roads[c.road], c.s); c.still = s.t > 60 && !c.done && (p.tx * c.vx + p.tz * c.vz) < 1.5 ? c.still + 1 : 0; if (c.still > 130) { c.out = 30; c.still = 0; }
}

// which road it is on, and what is at its edges
function place(T, s, c, ev) {
  let road = T.roads[c.road], q = find(road, c.x, c.z, c.s, 8), w = spot(road, q.s).w;
  const other = (near) => { let best = null; for (const r of T.roads) { if (r === road || s.phase < r.wake) continue; let at; if (r.n === 0) at = road.from + q.s / road.len * road.span; else { if (road.n) continue; const u = past(T.main, q.s, r.from); if (u < -4 || u > r.span + 4) continue; at = null; } const f = at == null ? closest(r, c) : find(r, c.x, c.z, at, 26), p = spot(r, f.s); if (f.off < 1 && Math.abs(f.d) < p.w - (near ? 0 : 0.2) && Math.abs(p.y - c.y) < 2.5 && (!best || Math.abs(f.d) / p.w < best.k)) best = { r, f, k: Math.abs(f.d) / p.w, w: p.w }; } return best; };
  if (road.n && (q.s < 0.5 || q.s > road.len - 0.5 || q.off > 0.3)) { const o = other(true); if (o) { c.road = o.r.n; road = o.r; q = o.f; w = o.w; } }
  if (Math.abs(q.d) > w - SIZE) { const o = other(false); if (o && o.k < Math.abs(q.d) / w) { c.road = o.r.n; road = o.r; q = o.f; w = o.w; } }
  const edge = w - SIZE;
  if (Math.abs(q.d) > edge && !(isOpen(T, road, q.s, q.d) || c.y > spot(road, q.s).y + 4.5)) {
    const p = spot(road, q.s), k = Math.sign(q.d), out = (-c.vx * p.tz + c.vz * p.tx) * k, over = Math.abs(q.d) - edge; c.x += p.tz * k * over; c.z -= p.tx * k * over; q.d = k * edge;
    if (out > 0) {
      const kick = out * 1.22; c.vx += p.tz * k * kick; c.vz -= p.tx * k * kick; const rub = 1 - Math.min(0.42, out * 0.026); c.vx *= rub; c.vz *= rub;
      const way = Math.atan2(p.tz, p.tx), off = Math.atan2(Math.sin(way - c.a), Math.cos(way - c.a)); if (Math.abs(off) < 1.9) c.a += off * Math.min(0.4, 0.05 + out * 0.03);
      if (out > 4.5 && !c.bump) { c.bump = 24; c.slide = 0; c.charge = 0; if (out > 6) c.hits++; ev('wall', { hard: out }); } else if (s.t % 5 === 0) ev('scrape');
    }
  }
  c.s = q.s; c.d = q.d;
  // how far it has gone altogether, along the main road
  const at = road.n ? road.from + q.s / road.len * road.span : q.s, u = past(T.main, at % T.len, ((c.gone % T.len) + T.len) % T.len);
  c.gone += u; const lap = Math.floor(c.gone / T.len); if (lap > c.lap) { c.lap = lap; if (lap > 0 && lap < s.laps) ev('lap', { lap }); if (lap >= s.laps && !c.done) { c.done = Math.max(1, s.t); s.done++; ev('done', { t: c.done }); } }
}
function closest(r, c) { let best = 0, far = 1e9; for (let i = 0; i < r.nodes.length; i += 3) { const q = r.nodes[i], f = (q.x - c.x) ** 2 + (q.z - c.z) ** 2; if (f < far) { far = f; best = i; } } return find(r, c.x, c.z, best * r.step, 9); }

// stalls, posts, wagons and trams: pushed out of whichever side is nearest
function solids(T, s, c, ev) {
  for (const q of T.solid) {
    if (q.road !== c.road) continue; const b = block(T, q, s.t, s.phase, s.t - s.since[q.wake]); if (!b) continue;
    const road = T.roads[c.road], u = past(road, c.s, b.s), dl = b.l + 1.05 - Math.abs(u), dw = b.w + SIZE - 0.1 - Math.abs(c.d - b.d); if (dl <= 0 || dw <= 0) continue; if (c.y > spot(road, c.s).y + (q.k === 'post' ? 1.3 : 3.2)) continue;
    const p = spot(road, c.s); let vs = c.vx * p.tx + c.vz * p.tz, vd = -c.vx * p.tz + c.vz * p.tx, hard = 0;
    if (dw < dl) { const k = Math.sign(c.d - b.d) || 1; c.x -= p.tz * k * dw; c.z += p.tx * k * dw; const rel = (vd - b.vd) * k; if (rel < 0) { hard = -rel; vd = b.vd - rel * 0.25 * k; vs *= 1 - Math.min(0.2, hard * 0.02); } }
    else { const k = Math.sign(u) || -1; c.x += p.tx * k * dl; c.z += p.tz * k * dl; const rel = (vs - b.vs) * k; if (rel < 0) { hard = -rel; vs = b.vs - rel * 0.35 * k; } if (Math.abs(b.vs) < 1 && k < 0) { const side = Math.sign(c.d - b.d) || 1; vd += side * 2.5; } }
    c.vx = p.tx * vs - p.tz * vd; c.vz = p.tz * vs + p.tx * vd; if (hard > 4 && !c.bump) { c.bump = 24; c.slide = 0; c.charge = 0; if (hard > 6) c.hits++; ev('wall', { hard, on: q.k }); }
    place(T, s, c, ev);
  }
}

function height(T, s, c, ev) {
  const road = T.roads[c.road], g = ground(T, road, c.s, c.d, s.t, s.phase), base = spot(road, c.s).y;
  if (g == null) { c.air++; c.vy -= FALL * DT; c.y += c.vy * DT; if (c.y < base - 5) fall(c, ev); return; }
  if (!c.air) {
    const free = c.y + (c.vy - FALL * DT) * DT; if (g < free - 0.07) { c.air = 1; c.vy -= FALL * DT; c.y = free; } else { c.vy = clamp((g - c.y) / DT, -14, 14); if (g > c.y + 1.2) { c.y = g; c.vy = 0; } c.y = g; }
  } else {
    c.air++; c.vy -= FALL * DT; c.y += c.vy * DT;
    if (c.y <= g) { if (g - c.y > 1.5) { c.vx *= -0.2; c.vz *= -0.2; if (c.y < g - 3) fall(c, ev); return; } if (c.air > 8) ev('land', { hard: -c.vy }); c.y = g; c.air = 0; c.vy = 0; }
  }
  if (!c.air && !c.road && s.t % 6 === 0 && !T.gaps.some((q) => { const u = past(T.main, c.s, q.s); return u > -32 && u < q.len + 2; }) && !T.lifts.some((q) => Math.abs(past(T.main, c.s, q.s)) < q.len / 2 + 14)) c.safe = c.s;
}
function fall(c, ev) { c.out = 62; c.falls++; c.slide = 0; c.charge = 0; c.push = 0; c.vx = c.vz = 0; ev('fall'); }
// put back on the road where it was last safe, rolling
function back(T, c, ev) {
  const road = T.roads[0], at = c.road ? T.roads[c.road].from + c.s / T.roads[c.road].len * T.roads[c.road].span : c.safe, p = spot(road, at, clamp(c.d * 0.4, -2, 2)); c.road = 0; c.s = ((at % T.len) + T.len) % T.len; c.x = p.x; c.z = p.z; c.y = p.y; c.a = Math.atan2(p.tz, p.tx); c.vx = p.tx * 11; c.vz = p.tz * 11; c.vy = 0; c.air = 0; c.slip = 0; c.stun = 0; c.still = 0; const u = past(T.main, c.s, ((c.gone % T.len) + T.len) % T.len); c.gone += u; ev('back');
}

function slipstream(s, c) {
  let near = false; const v = speed(c); if (v > 14 && !c.air) for (const q of s.carts) { if (q === c || q.out) continue; const dx = q.x - c.x, dz = q.z - c.z, f = dx * Math.cos(c.a) + dz * Math.sin(c.a), l = Math.abs(-dx * Math.sin(c.a) + dz * Math.cos(c.a)); if (f > 2.4 && f < 12 && l < 1.5 && speed(q) > 12 && Math.abs(q.y - c.y) < 2) near = true; }
  c.tow = near ? Math.min(70, c.tow + 1) : Math.max(0, c.tow - 3);
}

function bumps(s, hands) {
  for (let i = 0; i < s.carts.length; i++) for (let j = i + 1; j < s.carts.length; j++) {
    const a = s.carts[i], b = s.carts[j]; if (a.out || b.out || Math.abs(a.y - b.y) > 1.3) continue; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= SIZE * 2.1 || d < 1e-6) continue; dx /= d; dz /= d;
    const ma = hands[i] ? heft(a) : 1e6, mb = hands[j] ? heft(b) : 1e6, over = SIZE * 2.1 - d, ka = mb / (ma + mb), kb = 1 - ka; if (ma > 1e5 && mb > 1e5) continue;
    a.x -= dx * over * ka; a.z -= dz * over * ka; b.x += dx * over * kb; b.z += dz * over * kb;
    const rel = (b.vx - a.vx) * dx + (b.vz - a.vz) * dz; if (rel < 0) { const p = -rel * 1.35; a.vx -= dx * p * ka; a.vz -= dz * p * ka; b.vx += dx * p * kb; b.vz += dz * p * kb; if (rel < -2.5) s.events.push({ k: 'bump', n: i, m: j, hard: -rel, x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2 }); }
  }
}

// ---- what a load does. Everything left on the road is kept by road, s and d
function use(T, s, c, ev) {
  const id = CARTS[c.kind].id, put = (o) => { const q = { id: s.next++, by: c.n, road: c.road, s: c.s, d: c.d, age: 0, ...o }; s.drops.push(q); ev('drop', { drop: q }); }, road = T.roads[c.road], on = (u) => { const q = c.s + u; return road.closed ? (q + road.len) % road.len : clamp(q, 0, road.len); };
  if (id === 'milk') for (const u of [-2.4, -5, -7.6]) put({ k: 'milk', s: on(u), d: c.d + (u === -5 ? 0.7 : 0), life: 1100, r: 1.75 });
  if (id === 'flowers') put({ k: 'petals', s: on(-3.5), life: 330, r: 3.6 });
  if (id === 'ice') put({ k: 'ice', s: on(15), life: 560, r: 8, w: 3.6, d: clamp(c.d, -2, 2) });
  if (id === 'papers') put({ k: 'paper', s: on(2), life: 95, r: 1.3, v: Math.max(20, speed(c)) + 17, y: 1 });
  if (id === 'coffee') { c.push = Math.max(c.push, 48); ev('push', { big: true, coffee: true }); }
  if (id === 'oranges') for (let i = 0; i < 5; i++) put({ k: 'orange', s: on(-2.2 - i * 0.5), d: c.d + (i - 2) * 0.75, life: 640, r: 0.95, v: 4 + (i % 3) * 1.4, vd: (i - 2) * 1.1 });
}
function drops(T, s, hands) {
  for (const q of s.drops) {
    q.age++; const road = T.roads[q.road];
    if (q.k === 'paper') { let near = null; for (const c of s.carts) { if (c.n === q.by || c.out || c.road !== q.road) continue; const u = past(road, c.s, q.s); if (u > -1 && u < 34 && (!near || u < near.u)) near = { u, d: c.d }; } if (near) q.d += clamp(near.d - q.d, -0.085, 0.085); q.s += q.v * DT; if (road.closed) q.s %= road.len; else if (q.s >= road.len) q.age = q.life; }
    if (q.k === 'orange') { const p = spot(road, q.s); q.v += (p.slope * 9.8 * 0.9 - q.v * 0.10) * DT; q.s -= q.v * DT; if (road.closed) q.s = (q.s + road.len) % road.len; else if (q.s < 0) q.age = q.life; q.d += q.vd * DT; if (Math.abs(q.d) > p.w - 0.4) { q.d = Math.sign(q.d) * (p.w - 0.4); q.vd *= -0.8; } }
    if (q.age < 8) continue;
    for (const c of s.carts) {
      if (c.out || c.air || c.road !== q.road || (c.n === q.by && (q.k === 'paper' || q.k === 'ice' || q.age < 70))) continue;
      const u = past(road, c.s, q.s), l = c.d - q.d; if (q.k === 'ice' ? Math.abs(u) > q.r || Math.abs(l) > q.w : u * u + l * l > (q.r + 0.5) ** 2) continue; const mine = !!hands[c.n], ev = (k, o) => s.events.push({ k, n: c.n, by: q.by, x: c.x, y: c.y, z: c.z, ...o });
      if (q.k === 'milk' && mine && !c.slip) { c.slip = 46; c.slide = 0; ev('slip', { by: q.by }); }
      if (q.k === 'ice' && mine) { if (!c.iced && CARTS[c.kind].id !== 'ice') ev('iced'); c.iced = 6; }
      if (q.k === 'petals' && mine) { if (!c.blind) ev('petals'); c.blind = 110; c.vx *= 0.9965; c.vz *= 0.9965; }
      if (q.k === 'paper') { if (mine) { c.stun = 40; c.slide = 0; c.charge = 0; c.push = 0; c.vx *= 0.72; c.vz *= 0.72; } ev('hit', { by: q.by }); q.age = q.life; }
      if (q.k === 'orange') { if (mine) { c.slip = 26; c.slide = 0; c.vx *= 0.86; c.vz *= 0.86; } ev('squash'); q.age = q.life; }
    }
  }
  s.drops = s.drops.filter((q) => q.age < q.life);
}
// somebody else's cart between messages: carry on as it was going, and close the gap to where it said it was
function coast(T, s, c) {
  if (c.out) { c.out = Math.max(1, c.out - 1); return; } c.x += c.vx * DT; c.z += c.vz * DT; if (c.ex) { c.x += c.ex * 0.12; c.z += c.ez * 0.12; c.a += c.ea * 0.16; c.ex *= 0.88; c.ez *= 0.88; c.ea *= 0.84; }
  const road = T.roads[c.road], q = find(road, c.x, c.z, c.s, 10); c.s = q.s; c.d = q.d; const g = ground(T, road, c.s, c.d, s.t, s.phase); if (c.air || g == null) { c.vy -= FALL * DT; c.y += c.vy * DT; if (g != null && c.y < g) { c.y = g; c.air = 0; c.vy = 0; } } else c.y = g; if (c.cool) c.cool--;
}
// how a race went for one cart
export const placeOf = (s, n) => s.order.indexOf(n) + 1;
