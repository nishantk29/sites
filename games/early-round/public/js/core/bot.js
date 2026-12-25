// The computer's drivers. They steer with the same three controls as anybody: a stick, a slide and a load. They look a
// little way ahead along the gentlest line, move off it for whatever is in the way, and slide when a bend is too tight.
import { CARTS } from './carts.js';
import { spot, past, lineAt, turnAt, block, isOpen, tide } from './track.js';
import { speed } from './step.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// skill: 0 (gentle) to 1 (as good as they get)
export function makeBot(T, n, { skill = 0.8, seed = 1 } = {}) {
  let r = (seed * 7919 + n * 104729) % 2147483647 || 1; const rnd = () => { r = (r * 48271) % 2147483647; return r / 2147483647; };
  const own = (rnd() - 0.5) * 2; let way = null, wayAt = -1, lane = 0, wait = 60 + rnd() * 200, slide = false, noise = 0;
  // a point this far on, on whichever road it means to take
  function ahead(c, u, shift) {
    const road = T.roads[c.road], put = (q, s) => { const p = spot(q, s), k = clamp(lineAt(q, s) + shift, -(p.w - 1.6), p.w - 1.6); return spot(q, s, k); };
    if (road.n) return c.s + u < road.len ? put(road, c.s + u) : put(T.main, road.to + c.s + u - road.len);
    if (way) { const w = T.roads[way], to = past(T.main, w.from, c.s); if (to < u && to > -w.span) return put(w, clamp(u - to, 0, w.len)); }
    return put(T.main, c.s + u);
  }
  function bendAhead(c, u) { const road = T.roads[c.road]; if (road.n) return c.s + u < road.len ? turnAt(road, c.s + u) : 0; if (way) { const w = T.roads[way], to = past(T.main, w.from, c.s); if (to < u && to > -w.span) return turnAt(w, clamp(u - to, 0, w.len)); } return turnAt(T.main, c.s + u); }
  // what is in the way over the next stretch, as [how far, where across, how wide, how bad]
  function trouble(s, c, v) {
    const road = T.roads[c.road], list = [], far = 10 + v * 1.35;
    for (const q of T.solid) { if (q.road !== c.road) continue; const b0 = block(T, q, s.t, s.phase, s.t - s.since[q.wake]); if (!b0) continue; const u0 = past(road, b0.s, c.s), eta = clamp(u0 / Math.max(4, v - b0.vs), 0, 3); if (u0 < -8 || (b0.vs ? eta > 2.2 || (u0 > 70) : u0 > far)) continue; const b = block(T, q, s.t + eta * 60, s.phase, s.t - s.since[q.wake] + eta * 60) || b0; list.push([Math.max(0, u0), b.d, b.w + 1.5, 60]); }
    for (const q of s.drops) { if (q.road !== c.road || (q.by === c.n && q.k === 'ice') || q.k === 'paper') continue; const u = past(road, q.s, c.s); if (u < 0 || u > far * 0.8) continue; if (q.k === 'ice') continue; list.push([u, q.d + (q.vd || 0) * u / Math.max(5, v), q.r + 0.8, q.k === 'petals' ? 4 : 22]); }
    for (const q of s.carts) { if (q === c || q.out || q.road !== c.road) continue; const u = past(road, q.s, c.s); if (u > 1.5 && u < 9 && speed(q) < v - 1) list.push([u, q.d, 1.9, 9]); }
    return list;
  }
  return function hands(s) {
    const c = s.carts[n], v = Math.max(3, speed(c)), out = { steer: 0, slide: false, use: false, brake: false }; if (c.out) { slide = false; return out; }
    if (c.lap !== wayAt) { wayAt = c.lap; const open = T.roads.slice(1).filter((w) => w.wake <= s.phase); way = open.length && rnd() < open.length / (open.length + 0.8) ? open[Math.floor(rnd() * open.length)].n : null; }
    if (s.t % 40 === 0) noise = (rnd() - 0.5) * 2;
    // choose where across the road to be
    const road = T.roads[c.road], p = spot(road, c.s), list = trouble(s, c, v), base = own * (1 - skill) * 1.6 + own * 0.35; let best = 1e9;
    if (list.length) { for (let i = -6; i <= 6; i++) { const q = i * (p.w - 1.4) / 6; let cost = Math.abs(q - c.d) * 0.5 + Math.abs(q - lineAt(road, c.s + 12)) * 0.7; for (const [u, d, w, bad] of list) { const over = w - Math.abs(q - d); if (over > 0) cost += bad * (0.4 + over / w) * (1.3 - u / 60); } if (cost < best) { best = cost; lane = q; } } } else lane = null;
    const look = 5 + v * 0.42, bend = bendAhead(c, look * 0.8), at = ahead(c, look, base + noise * (1 - skill)); let tx = at.x, tz = at.z;
    if (lane != null) { const q = spot(road, c.s + Math.min(look, 14), clamp(lane, -(p.w - 1.3), p.w - 1.3)); tx = q.x; tz = q.z; }
    const want = Math.atan2(tz - c.z, tx - c.x), go = v > 5 ? Math.atan2(c.vz, c.vx) : c.a, lead = 0.25, face = c.a + Math.atan2(Math.sin(go - c.a), Math.cos(go - c.a)) * lead, off = Math.atan2(Math.sin(want - face), Math.cos(want - face));
    out.steer = clamp(off * 3.2 + bend * 6, -1, 1); if (c.blind) out.steer = clamp(out.steer + noise * 0.35, -1, 1);
    // slide through a bend that is too tight for the tyres
    let tight = 0; for (let u = 2; u < 6 + v * 0.75; u += 4) { const b = bendAhead(c, u); if (Math.abs(b) > Math.abs(tight)) tight = b; }
    let swing = 0; for (let u = 0; u < 34; u += 4) swing += bendAhead(c, u) * 4; // how far the road turns from here
    const hold = CARTS[c.kind].turn * 1.85 / (1 + v * 0.012) / v, need = Math.abs(tight);
    if (!slide && need > hold * (0.75 + (1 - skill) * 0.5) && Math.abs(out.steer) > 0.3 && Math.sign(out.steer) === Math.sign(tight) && v > 13 && skill > 0.25 && swing * Math.sign(tight) > 0.75) slide = true;
    if (slide && (Math.abs(bendAhead(c, 3)) < hold * 0.28 && Math.abs(bendAhead(c, 9)) < hold * 0.3 || Math.sign(tight) !== c.slide && c.slide || (off * c.slide < -0.08))) slide = false;
    out.slide = slide;
    const most = Math.sqrt((c.slide || slide ? 30 : 24) * (0.86 + skill * 0.34) / Math.max(0.004, need)); if (v > most + 1.5 && v > 9) out.brake = true;
    if (T.gaps.some((q) => { const u = past(T.main, q.s, c.s); return u > -3 && u < 30; }) || T.lifts.some((q) => { const u = past(T.main, q.s, c.s); return u > -2 && u < 26; })) out.brake = false;
    if (v < 5) out.brake = false;
    // spend the load where it will do some good
    if (s.t > 120 && --wait < 0 && c.items) {
      const id = CARTS[c.kind].id, behind = s.carts.some((q) => { const u = c.gone - q.gone; return q !== c && u > 3 && u < 16; }), infront = s.carts.some((q) => { const u = past(T.main, q.s, c.s); return q !== c && q.road === c.road && u > 4 && u < 30 && Math.abs(q.d - c.d) < 3.5; }), clear = Math.abs(tight) < 0.02, left = T.len * s.laps - c.gone, late = left < T.len * 0.9;
      if (id === 'papers' ? infront : id === 'coffee' ? clear && !c.push : id === 'ice' ? (behind || infront) && need > 0.02 : behind || late) { out.use = true; wait = 90 + rnd() * (560 - skill * 260); }
    }
    void isOpen; void tide;
    return out;
  };
}

// How good the computer's drivers are. tune: their top speed against yours. wait: how much of it they give up when they
// are a long way ahead of every person.
export const PACES = { gentle: { name: 'Gentle', tune: 0.8, skill: 0.35, wait: 0.12 }, steady: { name: 'Steady', tune: 0.9, skill: 0.7, wait: 0.06 }, quick: { name: 'Quick', tune: 1, skill: 1, wait: 0 } };
export function ease(s, person, pace) { const lead = Math.max(...s.carts.filter((c) => person(c.n)).map((c) => c.gone)); for (const c of s.carts) if (!person(c.n)) c.tune = pace.tune - Math.max(0, Math.min(1, (c.gone - lead) / 160)) * pace.wait; }
