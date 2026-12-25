// Plays a level by searching over presses, eight steps at a time. It knows nothing about the level: it tries everything
// and keeps the runs that reach somewhere new, so what it finds, a player can do.
import { begin, step, clone, press } from '../public/js/core/step.js';

const HOLD = 8;
const MOVES = [
  press({ right: true }), press({ right: true, jump: true }), press({}), press({ jump: true }),
  press({ left: true }), press({ left: true, jump: true }), press({ right: true, swing: true }), press({ swing: true }),
];

const spot = (s) => {
  const h = s.hero;
  return [Math.round(h.x / 14), Math.round(h.y / 14), h.wire, h.ground ? 1 : 0, Math.round(h.vx / 2.5), Math.round(h.vy / 4), h.hp, s.was.jump ? 1 : 0, Math.floor((s.t % 1200) / 60)].join();
};

// want(s): stop here. Returns { moves, state, seen } or null. seen collects every bulb and glass any run touched.
export function solve(L, { from = begin(L), want = (s) => s.done > 0, limit = 400000, rate = (s) => s.hero.x, everything = false } = {}) {
  const seen = { bulbs: new Set(), glass: new Set() }, been = new Set(), heap = [];
  const push = (n) => { let i = heap.push(n) - 1; while (i && heap[(i - 1) >> 1].f < heap[i].f) { const j = (i - 1) >> 1; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const a = heap[0], b = heap.pop(); if (heap.length) { heap[0] = b; let i = 0; for (;;) { let k = i, l = 2 * i + 1; if (heap[l] && heap[l].f > heap[k].f) k = l; if (heap[l + 1] && heap[l + 1].f > heap[k].f) k = l + 1; if (k === i) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return a; };
  push({ s: from, f: 0, up: null, m: -1 });
  let n = 0;
  while (heap.length && n < limit) {
    const node = pop();
    for (let m = 0; m < MOVES.length; m++) {
      const s = clone(node.s), falls = s.falls;
      n++;
      let bad = false;
      for (let i = 0; i < HOLD; i++) {
        step(L, s, MOVES[m]);
        for (const e of s.events) { if (e.k === 'bulb') seen.bulbs.add(e.i); if (e.k === 'glass') seen.glass.add(e.i); }
        if (s.falls > falls) { bad = true; break; }
        if (want(s)) { const moves = [m]; for (let q = node; q.up; q = q.up) moves.push(q.m); return { moves: moves.reverse(), state: s, seen, n }; }
      }
      if (bad) continue;
      const k = spot(s);
      if (been.has(k)) continue;
      been.add(k);
      push({ s, f: everything ? -s.t + Math.random() * 400 : rate(s) - s.t * 0.05, up: node, m });
    }
  }
  return { moves: null, seen, n, best: from };
}

export function replay(L, moves, from = begin(L)) {
  const s = clone(from);
  for (const m of moves) for (let i = 0; i < HOLD; i++) step(L, s, MOVES[m]);
  return s;
}
