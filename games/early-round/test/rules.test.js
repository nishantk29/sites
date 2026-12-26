import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACKS } from '../public/js/tracks/index.js';
import { makeTrack, spot } from '../public/js/core/track.js';
import { begin, step, speed, REST, clone } from '../public/js/core/step.js';
import { makeBot } from '../public/js/core/bot.js';
import { CARTS, LOAD, cartOf } from '../public/js/core/carts.js';
import { makeRun, openRun } from '../public/js/core/run.js';
import { packCart, packDrop, readCart, readDrop, take } from '../public/js/core/pack.js';

const T = makeTrack(TRACKS[0]);
// puts a cart on the main road, moving along it
const put = (s, n, at, d = 0, v = 20) => { const p = spot(T.main, at, d), c = s.carts[n]; Object.assign(c, { x: p.x, z: p.z, y: p.y, a: Math.atan2(p.tz, p.tx), vx: p.tx * v, vz: p.tz * v, road: 0, s: at, d, gone: at }); return c; };
const run = (s, steps, hands) => { const seen = []; for (let i = 0; i < steps; i++) { step(T, s, typeof hands === 'function' ? hands(s) : hands); seen.push(...s.events); } return seen; };

test('nobody moves before the start, and carts then go by themselves', () => { const s = begin(T, { wait: 60 }), was = s.carts.map((c) => c.gone); run(s, 59, s.carts.map(() => ({ ...REST }))); assert.ok(s.carts.every((c, n) => Math.abs(c.gone - was[n]) < 0.2)); run(s, 60, s.carts.map(() => ({ ...REST }))); assert.ok(s.carts.every((c) => speed(c) > 4)); });
test('a slide held long enough gives a push, and a short one gives nothing', () => {
  for (const [hold, big] of [[10, null], [40, false], [85, true]]) { const s = begin(T, { kinds: [0], wait: 0 }); put(s, 0, 20, -4, 14); s.t = 10; const seen = run(s, hold, (q) => [{ ...REST, steer: q.t === 10 ? 0.35 : -1, slide: true }]).concat(run(s, 2, [{ ...REST }])), push = seen.find((e) => e.k === 'push'); assert.equal(push ? push.big : null, big, `held ${hold}`); }
});
test('a full cart is slower to pull away than an empty one', () => { const go = (items) => { const s = begin(T, { kinds: [2], wait: 0 }); s.carts[0].items = items; run(s, 90, [{ ...REST }]); return s.carts[0].gone; }; assert.ok(go(0) > go(LOAD) + 1); });
test('six loads and no more, and coffee is a push', () => { const s = begin(T, { kinds: [cartOf('coffee')], wait: 0 }); let used = 0; for (let i = 0; i < 1200 && used < 20; i++) { step(T, s, [{ ...makeBot(T, 0)(s), slide: false, use: i % 2 === 0 }]); if (s.events.some((e) => e.coffee)) used++; } assert.equal(used, LOAD); assert.equal(s.carts[0].items, 0); });
test('milk makes whoever crosses it slip', () => { const s = begin(T, { kinds: [cartOf('milk'), cartOf('ice')], wait: 0 }); put(s, 0, 40); put(s, 1, 30); s.t = 5; const seen = run(s, 60, (q) => [{ ...REST, use: q.t === 6 }, { ...REST }]); assert.ok(seen.some((e) => e.k === 'slip' && e.n === 1 && e.by === 0)); });
test('papers stop the cart in front, and say who threw them', () => { const s = begin(T, { kinds: [cartOf('papers'), cartOf('ice')], wait: 0 }); put(s, 0, 20); put(s, 1, 34); s.t = 5; const seen = run(s, 60, (q) => [{ ...REST, use: q.t === 6 }, { ...REST }]); const hit = seen.find((e) => e.k === 'hit'); assert.deepEqual([hit?.n, hit?.by], [1, 0]); assert.ok(speed(s.carts[1]) < 24); });
test('the ice van keeps its grip on ice and others lose it', () => { const side = (kind) => { const s = begin(T, { kinds: [cartOf(kind)], wait: 0 }); const c = put(s, 0, 30, 0, 22); s.t = 5; for (let i = 0; i < 30; i++) { c.iced = 6; step(T, s, [{ ...REST, steer: 0.5 }]); } return Math.abs(-c.vx * Math.sin(c.a) + c.vz * Math.cos(c.a)); }; assert.ok(side('milk') > side('ice') * 1.5); });
test('the same hands always give the same race', () => { const go = () => { const s = begin(T, { wait: 1 }), b = s.carts.map((c) => makeBot(T, c.n, { seed: 3 })); run(s, 900, (q) => b.map((f) => f(q))); return s.carts.map((c) => [c.x, c.z, c.gone]); }; assert.deepEqual(go(), go()); });
test('drawing between two steps never changes the race', () => { const s = begin(T, { wait: 0 }), c = clone(s); run(s, 30, s.carts.map(() => ({ ...REST }))); assert.equal(c.carts[0].gone === s.carts[0].gone, false); });

test('a kept run comes back as the same line on the road', () => { const s = begin(T, { kinds: [0], wait: 1 }), b = makeBot(T, 0), keep = makeRun(), line = []; for (let i = 0; i < 600; i++) { step(T, s, [b(s)]); keep.keep(s.carts[0], s.t); line[s.t] = [s.carts[0].x, s.carts[0].z]; } const back = openRun(keep.text()); for (const t of [60, 301, 555]) { const p = back(t); assert.ok(Math.hypot(p.x - line[t][0], p.z - line[t][1]) < 0.6, `at ${t}`); } assert.equal(openRun(''), null); });

test('a cart told to another phone arrives where it was', () => {
  const s = begin(T, { wait: 0 }), b = s.carts.map((c) => makeBot(T, c.n)); run(s, 400, (q) => b.map((f) => f(q))); const c = s.carts[2], got = readCart(T, JSON.parse(JSON.stringify(packCart(c)))); assert.ok(Math.hypot(got.x - c.x, got.z - c.z) < 0.02); assert.equal(got.items, c.items); assert.equal(got.lap, c.lap);
  const far = begin(T, { wait: 0 }).carts[2]; take(far, got); assert.equal(far.x, got.x, 'far off: moved at once'); const near = { ...got, x: got.x - 1 }; take(near, got); assert.ok(near.x < got.x && Math.abs(near.ex - 1) < 1e-9, 'close by: slides over');
  assert.ok(JSON.stringify(s.carts.map(packCart)).length < 1500);
});
test('nonsense from another phone is thrown away', () => {
  const l = packCart(begin(T, {}).carts[0]); for (const bad of [null, {}, [], l.slice(1), l.map(() => 'x'), l.map((v, i) => (i === 1 ? 1e9 : v)), l.map((v, i) => (i === 8 ? 77 : v)), l.map((v, i) => (i === 5 ? 1e7 : v))]) assert.equal(readCart(T, bad), null);
  const q = { id: 4, by: 1, k: 'milk', road: 0, s: 12, d: 1, age: 0, life: 900, r: 1.75 }; const back = readDrop(T, packDrop(q)); assert.deepEqual([back.k, back.s, back.r, back.by], ['milk', 12, 1.75, 1]); for (const bad of [null, [1], packDrop({ ...q, road: 9 }), packDrop({ ...q, life: 1e6 }), packDrop({ ...q, k: 'anvil' })]) assert.equal(readDrop(T, bad), null);
});
