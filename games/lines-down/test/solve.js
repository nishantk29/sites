// Plays a level by searching over presses, eight steps at a time. It knows nothing about the level: it tries everything
// and keeps the runs that reach somewhere new, so what it finds, a player can do.
import { begin, step, clone, press } from '../public/js/core/step.js';

const HOLD = 8;
const MOVES = [
  press({ right: true }), press({ right: true, jump: true }), press({}), press({ jump: true }),
  press({ left: true }), press({ left: true, jump: true }), press({ right: true, swing: true }), press({ swing: true }),
];

// how warm she is, in tenths, and how much snow she has thrown aside
const state = (s) => `${Math.ceil(s.hero.heat * 10)}/${s.dug.reduce((n, v) => n + v, 0)}/${s.boss?.on ?? ''}`;
const spot = (s) => {
  const h = s.hero;
  return [Math.round(h.x / 14), Math.round(h.y / 14), h.wire, h.hang, h.hang >= 0 ? `${Math.round(s.ropes[h.hang].a * 8)}/${Math.round(s.ropes[h.hang].v * 150)}` : '', h.kite, state(s), h.ground ? 1 : 0, Math.round(h.vx / 2.5), Math.round(h.vy / 4), h.hp, s.was.jump ? 1 : 0, Math.floor((s.t % 1200) / 60)].join();
};

// Further along is better, but not without a kite that hangs on the way. With one, height is distance still to come.
const onward = (L) => (s) => {
  const h = s.hero, k = h.kite ? null : L.kites.find((q) => q.x > L.posts[s.post].x);
  return h.x - (h.kite ? h.y : 0) - (k && h.x > k.x + 40 ? 3000 : 0);
};
// Closer to a thing is better; if it hangs past a kite, the kite comes first.
export const toward = (L, q, post) => {
  const i = L.kites.findIndex((k) => k.x > L.posts[post].x && k.x < q.x), k = L.kites[i], gap = (s, p) => Math.hypot(s.hero.x - p.x, (s.hero.y - 23 - p.y) * 1.2);
  return (s) => (k && !s.hero.kite ? -9000 - gap(s, k) : -gap(s, q));
};

// want(s): stop here. Returns { moves, state, seen } or null. seen collects every bulb and glass any run touched.
export function solve(L, { from = begin(L), want = (s) => s.done > 0, limit = 400000, rate = onward(L), everything = false } = {}) {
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
      }
      if (bad) continue;
      if (want(s)) { const moves = [m]; for (let q = node; q.up; q = q.up) moves.push(q.m); return { moves: moves.reverse(), state: s, seen, n }; }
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

// The whole of a level in one list of presses, boss and all, from a post (0 is the start).
export function playThrough(L, post = 0) {
  let from = begin(L, { post }), moves = [];
  const on = (want, rate) => { const r = solve(L, { from, want, rate, limit: 600000 }); if (!r.moves) return false; moves = moves.concat(r.moves); from = r.state; return true; };
  const last = L.arena ? L.posts.findLastIndex((p) => p.x < L.arena.x0) : L.posts.length - 1;
  while (from.post < last) { const p = from.post; if (!on((s) => s.post > p)) return null; } // from pole to pole
  if (L.arena) {
    if (!on((s) => s.boss.mode !== 'wait')) return null;
    for (let hp = from.boss.hp - 1; hp >= 0; hp--) if (!on((s) => s.boss.hp === hp, bait(L))) return null;
  }
  return on((s) => s.done > 0) ? { moves, state: from } : null;
}
// Fighting the Bailiff: wait by a post until he is stuck in it, then get to him.
export const bait = (L) => ({ heron: swing, owl: still })[L.arena.kind]?.(L) ?? post(L);
// Getting past the owl: make for the nearest dark lamp, and be standing still when it looks.
const still = (L) => (s) => {
  const b = s.boss, h = s.hero, dark = L.arena.posts.filter((_, i) => !(b.on >> i & 1));
  return h.hp * 600 - Math.min(...dark.map((x) => Math.abs(x - h.x))) - (b.mode === 'swoop' ? 200 : 0) + s.t * 0.4;
};
// Fighting the heron: get on the rope by its head, get some swing up, and be there when it swallows.
const swing = (L) => (s) => {
  const b = s.boss, h = s.hero, q = h.hang >= 0 ? s.ropes[h.hang] : null, rope = Math.min(...L.ropes.map((r) => Math.abs(r.x - b.bx) + Math.abs(r.x - h.x) * 0.5));
  return h.hp * 500 + (b.mode === 'gulp' ? 900 - Math.hypot(h.x - b.x, h.y - 26 - b.y) : 0) + (q ? 260 + Math.abs(q.v) * 2500 + Math.abs(q.a) * 60 : 0) - rope * 0.4 + s.t * 0.6;
};
const post = (L) => (s) => {
  const b = s.boss, h = s.hero, near = Math.min(...L.arena.posts.map((p) => Math.abs(p - h.x)));
  if (b.mode === 'stuck') return 2000 - Math.abs(b.x - h.x) + h.hp * 400;
  return b.mode === 'drop' && b.post >= 0 ? 1000 + h.hp * 400 : -near + h.hp * 400 + s.t * 0.3;
};
