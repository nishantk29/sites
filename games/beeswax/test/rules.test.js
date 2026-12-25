import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, RIGHT, LEFT, UP, DOWN } from '../public/js/core/floor.js';
import { begin, step, clone, KEYS, COVERED, DOOR, LAMP, PACE, hour, limit, watched, doorOpen } from '../public/js/core/step.js';
import { pack, unpack } from '../public/js/core/pack.js';
import { PLANS } from '../public/js/floors/index.js';
import { makeBot } from './bot.mjs';

// a ring of lanes with a corridor across it, and whatever the test puts in the corridor
const floor = (rows, more = {}) => plan({ id: 'test', name: 'Test', look: 'green', time: 60, par: 30, line: '', tip: '', map: rows, ...more });
const ring = (mid, more) => floor(['###########', '#1.......2#', '#.#######.#', `#${mid}#`, '#.#######.#', '#3.......4#', '###########'], more);
const run = (f, s, n, want = -1) => { const seen = []; for (let k = 0; k < n; k++) { step(f, s, [want]); seen.push(...s.events.map((e) => ({ ...e }))); want = -1; } return seen; };
const put = (f, c, x, y, d = -1) => Object.assign(c, { at: y * f.w + x, d, p: 0, v: 0, want: d, face: d < 0 ? c.face : d });

test('a cleaner keeps going until turned, shines each tile once, and slides faster over shine', () => {
  const f = ring('.........'), s = begin(f), c = s.cleaners[0], left = s.left;
  run(f, s, 60, RIGHT); assert.equal(c.d, RIGHT); assert.equal(s.left, left - c.polished + 1); assert.ok(c.v <= PACE.dull + 0.01);
  run(f, s, 60); assert.equal(c.at % f.w, 9); assert.equal(c.d, -1, 'stops at the wall');
  const was = s.left; run(f, s, 40, LEFT); assert.ok(c.v > PACE.dull); assert.equal(s.left, was, 'no more shine to give');
});
test('a turn asked for early is taken at the next opening, and turning back works at once', () => {
  const f = ring('.........'), s = begin(f), c = s.cleaners[0]; run(f, s, 20, RIGHT);
  run(f, s, 2, LEFT); assert.equal(c.d, LEFT); run(f, s, 40, DOWN); assert.equal(c.d, DOWN); assert.equal(c.at % f.w, 1);
});
test('touching an exhibit means a case, a spare key lets you out, and with none left the night is over', () => {
  const f = ring('....A....'), s = begin(f), c = s.cleaners[0], e = s.exhibits[0]; let used = 0;
  while (s.state === 'play') {
    c.safe = 0; e.sleep = 0; put(f, c, 3, 3); put(f, e, 3, 3);
    const seen = run(f, s, 1); assert.ok(seen.some((q) => q.k === 'caught')); assert.equal(c.state, 'case'); run(f, s, 110);
    if (s.state === 'play') { assert.equal(c.state, 'free'); assert.equal(s.used, ++used); assert.ok(c.safe > 0); }
  }
  assert.equal(s.state, 'shut'); assert.equal(used, KEYS);
});
test('a friend lets you out by touching the case, and no key is used', () => {
  const f = ring('....A....'), s = begin(f, { cleaners: 2 }), [a, b] = s.cleaners; s.exhibits[0].sleep = 0; put(f, a, 3, 3); put(f, s.exhibits[0], 3, 3); run(f, s, 1); assert.equal(a.state, 'case');
  s.exhibits[0].sleep = 9999; run(f, s, 40); put(f, b, 3, 3); const seen = run(f, s, 1); assert.equal(a.state, 'free'); assert.equal(b.freed, 1); assert.equal(s.keys, KEYS); assert.ok(seen.some((e) => e.k === 'freed'));
});
test('someone who leaves does not hold the others up', () => {
  const f = ring('....A....'), s = begin(f, { cleaners: 2 }); s.cleaners[1].state = 'gone'; s.exhibits[0].sleep = 0; put(f, s.cleaners[0], 3, 3); put(f, s.exhibits[0], 3, 3); run(f, s, 1); assert.ok(s.locked); run(f, s, 110); assert.equal(s.cleaners[0].state, 'free'); assert.equal(s.cleaners[1].state, 'gone');
});
test('a dust sheet covers the first exhibit it meets, for a while', () => {
  const f = ring('.s..A....'), s = begin(f), c = s.cleaners[0], e = s.exhibits[0]; put(f, c, 1, 3, RIGHT); run(f, s, 30); assert.equal(c.sheet, 1);
  e.sleep = 0; put(f, e, c.at % f.w + 1, 3); const seen = run(f, s, 30); assert.ok(seen.some((q) => q.k === 'cover')); assert.equal(c.state, 'free'); assert.equal(c.sheet, 0); assert.ok(e.cover > 0 && e.cover <= COVERED);
});
test('a marble bust only moves while nobody looks at it', () => {
  const f = ring('........B'), s = begin(f), c = s.cleaners[0], e = s.exhibits[0]; e.sleep = 0; put(f, c, 2, 3); c.face = RIGHT;
  assert.ok(watched(f, e, [c])); const at = e.at; run(f, s, 40); assert.equal(e.at, at); c.face = LEFT; run(f, s, 40); assert.notEqual(e.at, at);
});
test('a lamp draws the moths, and burns out', () => {
  const f = ring('l.......M'), s = begin(f), c = s.cleaners[0]; put(f, c, 1, 2, DOWN); const seen = run(f, s, 20); assert.ok(seen.some((e) => e.k === 'lamp')); assert.equal(s.lamp, 0);
  s.exhibits[0].sleep = 9999; assert.ok(run(f, s, LAMP + 5).some((e) => e.k === 'dark')); assert.equal(s.lamp, -1);
});
test('doors swap over on the clock', () => {
  const f = ring('..a...b..'), s = begin(f); const [a, b] = f.doors.map((i) => f.cell[i]); assert.notEqual(doorOpen(s, a), doorOpen(s, b)); const was = doorOpen(s, a); s.t = DOOR; assert.notEqual(doorOpen(s, a), was);
});
test('running into a vase breaks it and dulls the floor round it, walking into it does not', () => {
  const f = floor(['#########', '#1.....v#', '#.#####.#', '#2.3.4..#', '#########']), s = begin(f), c = s.cleaners[0]; run(f, s, 120, RIGHT); assert.equal(s.vases[0], 1, 'a slow first pass');
  run(f, s, 90, LEFT); const was = s.left; const seen = run(f, s, 90, RIGHT); assert.ok(seen.some((e) => e.k === 'smash')); assert.equal(s.vases[0], 0); assert.ok(s.left > was); assert.equal(c.state, 'free');
});
test('a lift comes out at its other end', () => {
  const f = floor(['#########', '#1..5#..#', '#.#.#.#.#', '#2.3#5.4#', '#.#.#.#.#', '#...#...#', '#########']), s = begin(f); assert.ok(run(f, s, 120, RIGHT).some((e) => e.k === 'lift')); assert.ok(s.cleaners[0].at % f.w > 4);
});
test('the wax pot dulls shine until its lid goes on', () => {
  const f = ring('....W....'), s = begin(f), e = s.exhibits[0]; e.sleep = 0; s.shine.fill(1); s.left = 0; s.left = 5; assert.ok(run(f, s, 200).some((q) => q.k === 'scuff'));
  e.cover = 0; put(f, e, 5, 3); put(f, s.cleaners[0], 5, 3); s.cleaners[0].safe = 0; assert.ok(run(f, s, 1).some((q) => q.k === 'lid')); assert.equal(s.cleaners[0].state, 'free');
});
test('something left behind turns up at half shine and can be fetched', () => {
  const f = ring('....k....'), s = begin(f); s.left = Math.floor(f.polish.length / 2) - 1; run(f, s, 1); assert.equal(s.lost.state, 1); put(f, s.cleaners[0], f.lost % f.w, Math.floor(f.lost / f.w)); run(f, s, 1); assert.equal(s.lost.state, 2);
});
test('the night ends at six', () => { const f = ring('.........'), s = begin(f); assert.equal(hour(f, s), 0); s.t = limit(f) - 1; run(f, s, 1); assert.equal(s.state, 'late'); assert.equal(hour(f, s), 6); });

test('the same presses give the same night, and a packed night plays on the same way', () => {
  for (const id of [4, 8, 11, 13]) {
    const f = PLANS[id], s = begin(f, { cleaners: 2, seed: 9 }), bots = s.cleaners.map((c) => makeBot(f, c.n, { deep: 3, wide: 4 })), log = [];
    for (let k = 0; k < 900 && s.state === 'play'; k++) { const w = bots.map((b) => b(s)); log.push(w); step(f, s, w); }
    const again = begin(f, { cleaners: 2, seed: 9 }); for (const w of log) step(f, again, w); assert.deepEqual({ ...again, events: [] }, { ...s, events: [] });
    const text = JSON.stringify(pack(f, s)); assert.ok(text.length < 2600, `${text.length} letters`);
    const a = clone(s), b = unpack(f, JSON.parse(text)); for (let k = 0; k < 90; k++) { step(f, a, [UP, RIGHT]); step(f, b, [UP, RIGHT]); }
    assert.equal(b.left, a.left); assert.deepEqual(b.cleaners.map((c) => [c.at, c.d, c.state]), a.cleaners.map((c) => [c.at, c.d, c.state])); assert.deepEqual(b.exhibits.map((e) => [e.at, e.d]), a.exhibits.map((e) => [e.at, e.d]));
  }
  assert.equal(unpack(PLANS[0], pack(PLANS[1], begin(PLANS[1]))), null);
});
