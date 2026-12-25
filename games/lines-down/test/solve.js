// Plays a level by searching over presses, eight steps at a time. It knows nothing about the level: it tries everything
// and keeps the runs that reach somewhere new, so what it finds, a player can do.
import { begin, step, clone, press } from '../public/js/core/step.js';

const HOLD = 8;
const MOVES = [
  press({ right: true }), press({ right: true, jump: true }), press({}), press({ jump: true }),
  press({ left: true }), press({ left: true, jump: true }), press({ right: true, swing: true }), press({ swing: true }),
];

// how warm she is, in tenths, and how much snow she has thrown aside
const state = (s) => `${Math.ceil(s.hero.heat * 10)}/${s.dug.reduce((n, v) => n + v, 0)}/${s.boss?.on ?? ''}/${s.tanks.map((q) => q.m).join('')}/${s.boss?.hot ? 1 : ''}`;
const spot = (s) => {
  const h = s.hero;
  return [Math.round(h.x / 14), Math.round(h.y / 14), h.wire, h.hang, h.hang >= 0 ? `${Math.round(s.ropes[h.hang].a * 8)}/${Math.round(s.ropes[h.hang].v * 150)}` : '', h.kite, state(s), h.ground ? 1 : 0, Math.round(h.vx / 2.5), Math.round(h.vy / 4), h.hp, s.was.jump ? 1 : 0, Math.floor((s.t % 1200) / 60)].join();
};

// Further along is better, but not without a kite that hangs on the way. With one, height is distance still to come.
// A chamber's gate stays shut until its valve is turned, so inside one the valve comes first.
const valve = (L, s) => {
  const i = L.tanks.findIndex((q, j) => s.tanks[j].m < 2 && s.hero.x > q.x0 && s.hero.x < q.x1 + 40 && L.blocks.some((b) => b.gate === j)), q = L.tanks[i];
  return q ? -5000 - Math.hypot(s.hero.x - q.x, (s.hero.y - q.y) * 1.6) : 0;
};
const onward = (L) => (s) => {
  const wet = valve(L, s), open = s.tanks.filter((q) => q.m === 2).length * 6000;
  if (wet) return open + 4000 + L.posts[s.post].x + wet * 0.5;
  const h = s.hero, k = h.kite ? null : L.kites.find((q) => q.x > L.posts[s.post].x);
  return h.x + open - (h.kite ? h.y : 0) - (k && h.x > k.x + 40 ? 3000 : 0);
};
// Closer to a thing is better; if it hangs past a kite, the kite comes first.
export const toward = (L, q, post) => {
  const i = L.kites.findIndex((k) => k.x > L.posts[post].x && k.x < q.x), k = L.kites[i], gap = (s, p) => Math.hypot(s.hero.x - p.x, (s.hero.y - 23 - p.y) * 1.2);
  return (s) => {
    const g = L.tanks.findIndex((d, j) => s.tanks[j].m < 2 && d.x1 < q.x && d.x0 > L.posts[post].x && L.blocks.some((b) => b.gate === j)); // a shut gate on the way: its valve first
    if (g >= 0) return -9000 - Math.hypot(s.hero.x - L.tanks[g].x, (s.hero.y - L.tanks[g].y) * 1.6);
    return k && !s.hero.kite ? -9000 - gap(s, k) : -gap(s, q);
  };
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
export const bait = (L) => ({ heron: swing, owl: still, collector: spring })[L.arena.kind]?.(L) ?? post(L);
// Getting past the owl: make for the nearest dark lamp, and be standing still when it looks.
const still = (L) => (s) => {
  const b = s.boss, h = s.hero, dark = L.arena.posts.filter((_, i) => !(b.on >> i & 1));
  return h.hp * 600 - Math.min(...dark.map((x) => Math.abs(x - h.x))) - (b.mode === 'swoop' ? 200 : 0) + s.t * 0.4;
};
// Fighting the Collector: knock on a breaker as it calls, keep out of the way, and be there when it drops.
const spring = (L) => (s) => {
  const b = s.boss, h = s.hero;
  return h.hp * 700 + (b.mode === 'down' ? 1600 - Math.abs(b.x - h.x) : b.hot ? 500 : -Math.min(...L.arena.boxes.map((x) => Math.abs(x - h.x)))) + s.t * 0.4;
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
