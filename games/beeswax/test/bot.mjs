// A cleaner that plays by looking ahead. At each tile it tries every way on in copies of the night, keeps the best
// few, goes a dozen tiles deep, and takes the first turn of the best one. The copies get another seed, so it cannot
// know what chance will bring. It proves a floor can be won, and shows which floors are hard.
import { begin, step, clone, canEnter, steps, place, bones, HARMLESS, TICK } from '../public/js/core/step.js';
import { beside, back } from '../public/js/core/floor.js';

const dullTiles = (f, s) => f.polish.filter((i) => s.shine[i] < s.coats);
export function danger(f, s, c) {
  const p = place(f, c); let near = 99;
  for (const e of s.exhibits) { if (e.sleep || e.cover || HARMLESS.has(e.kind)) continue; for (const b of bones(f, e)) near = Math.min(near, Math.abs(b.x - p.x) + Math.abs(b.y - p.y)); }
  return near;
}
function worth(f, node, n) {
  const { s } = node, c = s.cleaners[n];
  if (s.state === 'won') return 1000 - s.t;
  const far = steps(f, s, dullTiles(f, s), false)[c.at], near = danger(f, s, c);
  return node.got - (far < 0 ? 12 : far) * (0.4 + 3 / (s.left + 1)) - Math.max(0, 5 - near) * (s.left < 4 ? 0.3 : 0.8) - s.broken * 6 - (c.stun ? 4 : 0) + (c.sheet ? 3 : 0) + (s.lost.state === 2 ? 3 : 0);
}
function onward(f, node, n, want) {
  const s = clone(node.s), c = s.cleaners[n], wants = [], from = c.at, left = s.left; wants[n] = want;
  for (let k = 0; k < 45 && s.state === 'play'; k++) { step(f, s, wants); if (c.state !== 'free') return null; if (c.at !== from && !c.wait) break; }
  return { s, ways: [...node.ways, want], got: node.got + (left - s.left) * (3 - Math.min(2, (s.t - node.t0) / 150)), t0: node.t0 };
}
export function plan(f, s, n, { deep = 12, wide = 14 } = {}) {
  const from = clone(s); from.seed = s.seed ^ 0x5bd1e995;
  let beam = [{ s: from, got: 0, t0: s.t, ways: [] }], best = null;
  for (let k = 0; k < deep; k++) {
    const next = new Map();
    for (const node of beam) {
      const c = node.s.cleaners[n], on = c.d >= 0 ? beside(f, c.at, c.d) : c.at, at = c.d >= 0 && f.lift[on] >= 0 ? f.lift[on] : on;
      for (let d = 0; d < 4; d++) {
        if (!canEnter(f, node.s, beside(f, at, d), false) && !(c.d >= 0 && d === back(c.d))) continue;
        const q = onward(f, node, n, d); if (!q) continue;
        q.worth = worth(f, q, n) + (k === 0 && c.d >= 0 && d === back(c.d) ? -1.5 : 0);
        const w = q.s.cleaners[n], key = `${w.at}/${w.d}/${q.s.left}/${q.ways[0]}`;
        if (!next.has(key) || next.get(key).worth < q.worth) next.set(key, q);
      }
    }
    if (!next.size) break;
    beam = [...next.values()].sort((a, b) => b.worth - a.worth).slice(0, wide); best = beam[0];
    if (best.s.state === 'won') break;
  }
  return best ? best.ways : [];
}
export function makeBot(f, n, how) {
  let at = -2, way = -1, want = -1, again = 0, ways = [], used = 0;
  return (s) => {
    const c = s.cleaners[n];
    if (c.state !== 'free') { at = -2; ways = []; return -1; }
    if (c.at === at && c.d === way && s.t < again) return want;
    const stale = c.at === at && s.t >= again;
    at = c.at; way = c.d; again = s.t + 45;
    // it keeps to a plan for a few tiles, unless something is close
    if (stale || used >= 5 || used >= ways.length || danger(f, s, c) < 5) { ways = plan(f, s, n, how); used = 0; }
    want = ways[used++] ?? -1;
    if (want >= 0 && c.d >= 0 && want === back(c.d)) { way = want; at = beside(f, c.at, c.d); }
    return want;
  };
}
export function playOut(f, { cleaners = 1, seed = 1, how, watch } = {}) {
  const s = begin(f, { cleaners, seed }), bots = s.cleaners.map((c) => makeBot(f, c.n, how));
  while (s.state === 'play' && s.t < 400 * TICK) { step(f, s, bots.map((b) => b(s))); watch?.(s); }
  return s;
}
