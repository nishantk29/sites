// Plays a level by search. At each moment it tries running on, tucking and jumping, throws away the runs that look alike
// and keeps the most promising. It proves a level can be finished, and that a given door can be reached.
import { begin, cartAt, clone, press, step } from '../public/js/core/step.js';

const MOVES = [press(), press({ tuck: true }), press({ jump: true })];
const HOLD = 7;
export function solve(L, { from = begin(L), want = (s) => s.done, width = 60, ahead = 0, lazy = false, limit = 1100, until = Infinity } = {}) {
  let front = [{ s: from, trail: null }], best = 0;
  for (let n = 0; n < limit && front.length; n++) {
    const next = new Map();
    for (const q of front) for (let m = 0; m < MOVES.length; m++) {
      if (q.s.mode === 'climb' || q.s.mode === 'wheel') { if (m) continue; }
      if (m === 2 && q.s.mode === 'air' && !q.s.rise && !L.hooks.length && q.s.vy > -6) continue;
      if (lazy && m === 1 && !L.bars.some((b) => b.x > q.s.x - 1 && b.x < q.s.x + 7)) continue; // a player who never tucks for speed
      const s = clone(q.s); if (m === 2 && s.held && !s.rise) s.held = false;
      let lost = false; for (let i = 0; i < HOLD && !lost; i++) { step(L, s, MOVES[m]); if (s.mode === 'lost' || s.x > until) lost = true; if (want(s)) { const moves = [m]; for (let t = q.trail; t; t = t.up) moves.push(t.m); return { moves: moves.reverse(), s, best: s.x }; } }
      if (lost || s.knocks > from.knocks + ahead) continue;
      const key = `${Math.round(s.x)}/${Math.round(s.y)}/${Math.round(s.v / 3)}/${s.mode}${s.mode === 'air' ? Math.round(s.vy / 5) : ''}`, was = next.get(key), score = s.x + s.secs / 400;
      if (!was || score > was.score) next.set(key, { s, score, trail: { m, up: q.trail } });
      best = Math.max(best, s.x);
    }
    // half for whoever is furthest on, half spread over the different heights, so a slow high road isn't forgotten
    const all = [...next.values()].sort((a, b) => b.score - a.score), rows = new Map(), pick = all.splice(0, width / 2);
    for (const q of all) { const r = Math.round(q.s.y / 2); if ((rows.get(r) || 0) < width / 8) { rows.set(r, (rows.get(r) || 0) + 1); pick.push(q); } if (pick.length >= width * 1.5) break; }
    front = pick;
  }
  return { moves: null, best };
}

// Somebody ordinary: jumps when an edge or a cart is close, a little late now and then, and tucks for beams and, if `leans`,
// on the way downhill. `taken` is what it pressed at each step, 1 for jump and 2 for tuck. It looks no further ahead than a player would, so a level it can finish is a fair one.
export function stroll(L, { leans = false, seed = 7, most = 60 * 240, until = Infinity } = {}) {
  const s = begin(L), falls = [], taken = []; let hold = 0, late = 0, r = seed; const roll = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < most && !s.done && s.x < until && falls.length < 12; i++) {
    let jump = hold > 0, tuck = false; if (hold) hold--;
    const p = L.paths[s.path];
    if (s.mode === 'run' && p) {
      const joined = L.paths.some((q) => q !== p && Math.abs(q.x0 - p.x1) < 0.3 && Math.abs(q.ys[0] - p.ys.at(-1)) < 0.5);
      if (!joined && p.x1 - s.x < s.v * 0.09 + 0.6 * late) { jump = true; hold = 22; late = roll(); }
      L.carts.forEach((c, k) => { const far = cartAt(c, s.t) - c.w / 2 - s.x; if (!s.broke[k] && Math.abs(c.y - s.y) < 2 && far > 0 && far < s.v * (0.13 + 0.12 * late) + 1) { jump = true; hold = 12; late = roll(); } });
      if (leans && s.vy / s.vx < -0.12) tuck = true;
    }
    for (const b of L.bars) if (b.x > s.x - 1 && b.x < s.x + s.v * 0.35 && Math.abs(b.y - s.y) < 3) { tuck = true; jump = false; }
    if (s.mode === 'hook' && s.a > 0.45 && s.w > 0) jump = true;
    taken.push((jump ? 1 : 0) + (tuck ? 2 : 0)); step(L, s, press({ jump, tuck })); for (const e of s.events) if (e.k === 'fell' || e.k === 'stopped') falls.push(Math.round(s.x));
  }
  return { s, falls, taken };
}
