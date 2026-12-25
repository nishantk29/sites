// Plays a lock from the first step to the last in real time, with the same stick and two buttons a person has.
// In the rooms it follows the solver; against a warden it looks half a second ahead and picks what hurts least.
//   node test/bot.mjs 1 5 12      plays those locks and says how it went
import { read, search, pass, look, special, WAYS, copy } from '../public/js/core/logic.js';
import { begin, step, tile, toward, apart, angle, inArena } from '../public/js/core/step.js';
import { LOCKS } from '../public/js/locks/index.js';

const goal = (p) => (q, L, x, y) => inArena(p, x, y, p.lock.keeper ? 0 : 1);
// the way over the squares, keeping off anything that would set something off
function path(p, L, from, to) {
  const at = from[1] * p.w + from[0], end = to[1] * p.w + to[0], up = new Map([[at, -1]]), list = [at];
  for (let k = 0; k < list.length; k++) { const j = list[k]; if (j === end) { const out = []; for (let q = j; q !== at; q = up.get(q)) out.push([q % p.w, Math.floor(q / p.w)]); return out.reverse(); } const x = j % p.w, y = Math.floor(j / p.w); if (k && special(p, L, look(p, L, x, y), false)) continue; for (let d = 0; d < 4; d++) { const m = (y + WAYS[d][1]) * p.w + x + WAYS[d][0]; if (!up.has(m) && pass(p, L, x, y, d)) { up.set(m, j); list.push(m); } } }
  return null;
}
const go = (o, x, y, near = 0.12) => { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); return d < near ? { x: 0, y: 0 } : { x: dx / d * Math.min(1, d * 6 + 0.25), y: dy / d * Math.min(1, d * 6 + 0.25) }; };

export function rooms(p, s, mind) {
  const o = s.odo, at = tile(o), arm = s.L.tools.includes('bar') && !s.L.bar;
  // whoever is close comes first
  const f = s.foes.filter((q) => q.awake || q.kind === 'tumbler').sort((a, b) => apart(a, o) - apart(b, o))[0], d = f ? apart(f, o) : 99;
  if (f && d < 1.9 && !s.prompt.use) {
    const a = toward(o, f), face = Math.abs(angle(a - o.a)) < 0.9, to = { x: Math.cos(a), y: Math.sin(a) };
    if (f.kind === 'sentry' && f.mode !== 'open' && f.mode !== 'rest') { if (arm && !s.prompt.tool && (mind.hold = (mind.hold || 0) + 1) % 900 < 240) return face || o.guard ? { x: 0, y: 0, tool: ['raise', 'lunge'].includes(f.mode) } : { x: to.x * 0.3, y: to.y * 0.3 }; const b = a + 1.7; if (d < 1.6) return { x: Math.cos(b) - to.x * 0.1, y: Math.sin(b) - to.y * 0.1 }; }
    else if (d < 1.25) return { x: face ? 0 : to.x * 0.4, y: face ? 0 : to.y * 0.4, use: face && s.t % 10 < 3 };
  }
  if (!mind.plan?.length || mind.stuck > 420) { mind.plan = search(p, s.L, at, goal(p)); mind.stuck = 0; mind.was = null; mind.plans = (mind.plans || 0) + 1; if (!mind.plan) { mind.lost = true; return {}; } }
  const q = mind.plan[0], next = () => { mind.plan.shift(); mind.stuck = 0; mind.was = null; }; mind.stuck++;
  if (q.do === 'wait') { if (s.L.dials[q.dial] === q.to) { next(); return {}; } if (!mind.was) { mind.was = 1; } mind.stuck = 0; const here = path(p, s.L, at, [q.x, q.y]); if (here && here.length) return go(o, ...here[0]); return go(o, q.x, q.y); }
  const target = [q.x, q.y], there = at[0] === q.x && at[1] === q.y;
  if (q.do === 'walk' || q.do === 'enter' || q.do === 'step') { if (there) { next(); return {}; } const r = path(p, s.L, at, target); if (!r) return {}; return go(o, ...r[0]); }
  if (!there || Math.hypot(o.x - q.x, o.y - q.y) > (look(p, s.L, q.x, q.y).t?.type === 'pull' ? 0.7 : mind.home ? 0.13 : 0.32)) { mind.home = there; if (there) return go(o, q.x, q.y); const r = path(p, s.L, at, target); if (!r) return {}; return go(o, ...r[0]); }
  mind.home = false; const w = WAYS[q.d];
  if (q.do === 'push') { mind.was ??= JSON.stringify(s.L.blocks); if (JSON.stringify(s.L.blocks) !== mind.was) { next(); return {}; } return { x: w[0], y: w[1] }; }
  mind.was ??= s.deeds; if (s.deeds > mind.was) { next(); return {}; }
  if (o.d !== q.d || Math.abs(angle(o.a - q.d * Math.PI / 2)) > 0.3) return { x: w[0] * 0.5, y: w[1] * 0.5 };
  return { [q.button]: s.t % 12 < 4, x: w[0] * 0.5, y: w[1] * 0.5 };
}

const clone = (s) => ({ ...s, events: [], shots: s.shots.map((q) => ({ ...q })), loose: [], foes: [], prompt: {}, odo: { ...s.odo }, L: { ...s.L }, boss: { ...s.boss, props: s.boss.props.map((q) => ({ ...q })), pins: s.boss.pins?.map((q) => ({ ...q })), rings: s.boss.rings.map((q) => ({ ...q })), drops: s.boss.drops.map((q) => ({ ...q })), back: s.boss.back ? [...s.boss.back] : null } });
// where to be, against each of them
function want(p, s) {
  const b = s.boss, o = s.odo, k = b.as || b.kind, mid = { x: p.lock.arena[0] + (p.lock.arena[2] - 1) / 2, y: p.lock.arena[1] + (p.lock.arena[3] - 1) / 2 }, by = (a, r) => ({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r }), off = () => { const a = toward(b, mid) , far = apart(b, o) < 3.2 ? toward(b, o) : a; return { x: b.x + Math.cos(far) * 4, y: b.y + Math.sin(far) * 4 }; };
  const hit = (r = b.r + 0.6) => ({ ...by(toward(b, o), r), hit: true }), free = b.props.filter((q) => !q.on && !q.flat && !q.solid).sort((a, c) => apart(a, o) - apart(c, o));
  if (k === 'usher') return b.hold === b.face ? hit() : { ...b.props.find((q) => q.n === b.face), use: true };
  if (k === 'sisters') { if (b.mode === 'rest') return hit(); const q = b.pins.filter((c, i) => !c.set && i !== b.at).sort((c, e) => apart(c, o) - apart(e, o))[0] || b; return { x: q.x, y: q.y + 1 }; }
  if (k === 'combination') return { ...by(b.gap - b.way * 0.15, b.r + 0.62), hit: true, near: true };
  if (k === 'joiner') return b.mode === 'rest' ? { ...by(b.a + b.side * Math.PI / 2, b.r + 0.62), hit: true, near: true } : off();
  if (b.open > 24) return hit();
  if (k === 'weigher' || k === 'shackle') return free[0] ? { ...free[0], use: true } : off();
  if (k === 'lodestone') return b.way > 0 && free.length ? { ...free[0], use: true } : { x: free[0]?.x ?? mid.x, y: free[0]?.y ?? mid.y };
  if (k === 'reader') { const q = b.props.find((c) => !c.on && c.ch === b.word[b.got]); return q ? { x: q.x, y: q.y, read: true } : off(); }
  if (k === 'copyist') { const t = b.props.at(-1); const jog = Math.floor(b.t / 100); if (b.t > 260 && jog % 2) return { x: mid.x + ((jog * 37) % 9) - 4, y: mid.y + ((jog * 23) % 7) - 3 }; return { x: p.lock.arena[0] * 2 + p.lock.arena[2] - 1 - t.x, y: p.lock.arena[1] * 2 + p.lock.arena[3] - 1 - t.y }; }
  return off();
}
export function fight(p, s, mind) {
  const b = s.boss, o = s.odo; if (b.dead || b.intro > 0) return {}; if (s.t % 5 && mind.act) return { ...mind.act, use: false };
  const w = want(p, s), a = toward(o, b);
  const list = [{ x: 0, y: 0 }]; for (let k = 0; k < 16; k += mind.keys ? 2 : 1) list.push({ x: Math.cos(k * Math.PI / 8), y: Math.sin(k * Math.PI / 8) }); if (s.L.tools.includes('bar')) list.push({ x: 0, y: 0, tool: true });
  let best = null; const [ax, ay, aw, ah] = p.lock.arena, tx = Math.max(ax, Math.min(ax + aw - 1, w.x)), ty = Math.max(ay, Math.min(ay + ah - 1, w.y));
  for (const m of list) { const c = clone(s); let bad = 0; for (let k = 0; k < 34; k++) { step(p, c, k < 14 ? m : m.tool ? m : { x: 0, y: 0 }); if (c.boss && c.boss.got < b.got) bad += 2; if (c.mode === 'lost') { bad += 50; break; } } const v = (s.pins - c.pins) * 20 + bad + Math.hypot(c.odo.x - tx, c.odo.y - ty) + (m.tool ? 0.6 : 0) + (mind.act && mind.act.x === m.x && mind.act.y === m.y ? -0.05 : 0); if (!best || v < best.v) best = { v, m }; }
  mind.act = best.m; const d = apart(o, b);
  if (w.hit && d < b.r + 0.9 && b.hurt <= 0 && o.swing === 0) { const face = Math.abs(angle(a - o.a)); if (best.v < 15) { if (face < 0.7) return { x: 0, y: 0, use: !o.use }; return mind.act = { x: Math.cos(a) * 0.3, y: Math.sin(a) * 0.3 }; } }
  if (w.use && s.prompt.use && !o.use) return { ...best.m, use: true };
  return best.m;
}

// what it would do now: { x, y, use, tool }. mind: an empty object at the start, then its own notes. keys: it has only
// four arrow keys, all the way down or not at all, so a small move is a tap
const key = (v) => (v > 0.38 ? 1 : v < -0.38 ? -1 : 0);
export function hands(p, s, mind, keys = false) {
  mind.keys = keys; const w = { x: 0, y: 0, ...(s.mode !== 'play' ? {} : s.boss ? fight(p, s, mind) : rooms(p, s, mind)) }, far = Math.hypot(w.x, w.y);
  if (keys && far) { const tap = far < 0.6 && s.t % 7; w.x = tap ? 0 : key(w.x / far); w.y = tap ? 0 : key(w.y / far); }
  return w;
}

// each: called after every step with the state and what was pressed; true stops it
export function play(n, { most = 60 * 60 * 14, pins = 5, keys = false, each } = {}) {
  const p = read(LOCKS[n - 1]), s = begin(p, { pins }), mind = {}; let k = 0, met = 0, wounds = 0, falls = 0;
  for (; k < most && s.mode !== 'won' && !mind.lost; k++) { if (s.boss && !met) met = s.t; const h = hands(p, s, mind, keys); step(p, s, h); if (each?.(s, h)) break; for (const e of s.events) { if (e.k === 'hurt') wounds++; if (e.k === 'lost') falls++; if (e.k === 'again') { mind.plan = null; } } if (globalThis.process?.env.TRACE && s.t % process.env.TRACE === 0) console.log(s.t, s.odo.x.toFixed(1), s.odo.y.toFixed(1), s.pins, s.boss ? `${s.boss.as || s.boss.kind} ${s.boss.hp} ${s.boss.mode} ${s.boss.t}` : JSON.stringify(mind.plan?.[0])); }
  return { name: p.lock.name, won: s.mode === 'won', time: Math.round(s.t / 60), rooms: Math.round(met / 60), wounds, falls, hp: s.boss?.hp, stuck: mind.lost, plans: mind.plans, at: tile(s.odo), next: mind.plan?.[0] };
}
void copy;
if (globalThis.process?.argv[1]?.endsWith('bot.mjs')) for (const n of process.argv.slice(2)) console.log(n, JSON.stringify(play(+n)));
