import assert from 'node:assert/strict';
import test from 'node:test';
import { read, fresh, search, dial, look, pass, copy } from '../public/js/core/logic.js';
import { begin, step, freeze, rewind, apart } from '../public/js/core/step.js';
import { next } from '../public/js/hint.js';
import { LOCKS } from '../public/js/locks/index.js';
import { WARDENS } from '../public/js/core/wardens.js';
import { LABELS, TIPS, TOOLS, DEEDS } from '../public/js/words.js';

const lock = (id) => read(LOCKS.find((l) => l.id === id)), still = { x: 0, y: 0, use: false, tool: false };
const run = (p, s, h, n) => { const seen = []; for (let i = 0; i < n; i++) { step(p, s, { ...still, ...h }); seen.push(...s.events.map((e) => e.k)); } return seen; };

test('there are twelve locks, each with its own warden, tip and three labels, and every tool is explained', () => {
  assert.equal(LOCKS.length, 12); assert.equal(new Set(LOCKS.map((l) => l.warden)).size, 12);
  for (const l of LOCKS) { assert.ok(WARDENS[l.warden], l.id); assert.ok(TIPS[l.warden], l.id); assert.equal(LABELS[l.id].length, 3, l.id); assert.equal(read(l).labels.length, 3, l.id); for (const t of l.tools) assert.ok(t === 'pick' || TOOLS[t], t); }
  assert.ok(Object.values(DEEDS).every((w) => w.endsWith('.')));
});
test('walking stops at walls and goes the way the stick points', () => {
  const p = lock('latch'), s = begin(p), { x, y } = s.odo; run(p, s, { x: 1 }, 20); assert.ok(s.odo.x > x + 0.8 && Math.abs(s.odo.y - y) < 0.01);
  run(p, s, { x: -1 }, 400); assert.ok(s.odo.x > 0.7 && s.odo.x < 1, String(s.odo.x));
});
test('a lever slides the floor, and carries whoever stands on it', () => {
  const p = lock('latch'), L = fresh(p), a = look(p, L, 2, 7); assert.deepEqual(dial(p, L, 'bar', 1, [2, 7]), [6, 7]); assert.equal(look(p, L, 6, 7).i, a.i);
  assert.equal(pass(p, L, 1, 7, 0), false); // the end of the bar has left a gap
});
test('a blow costs one pin, then nothing for a moment; with none left he wakes at the last mat with what he found', () => {
  const p = lock('latch'), s = begin(p); s.foes = [{ ...s.foes[0], x: s.odo.x + 0.6, y: s.odo.y, awake: true, mode: 'wait' }]; let k = 0;
  while (s.pins === 5 && k++ < 600) step(p, s, still); assert.equal(s.pins, 4); const at = s.t; while (s.pins === 4 && k++ < 1200) step(p, s, still); assert.ok(s.t - at >= 60);
  s.L.coins = 1; s.L.done[p.labels[0]] = 1; let falls = 0; while (!falls && k++ < 6000) { step(p, s, still); if (s.events.some((e) => e.k === 'again')) falls++; }
  assert.equal(falls, 1); assert.equal(s.pins, 5); assert.equal(s.L.coins, 1); assert.equal(s.L.done[p.labels[0]], 1); assert.ok(apart(s.odo, { x: p.start[0], y: p.start[1] }) < 0.01);
});
test('a block drawn up against him lets him out sideways, and never through a wall', () => {
  const p = lock('magnet'), s = begin(p); s.foes = []; Object.assign(s.odo, { x: 9.72, y: 17.91 }); s.L.blocks[1] = { ...s.L.blocks[1], x: 9, y: 18 }; s.L.grid = null;
  run(p, s, { y: -1 }, 1); assert.ok(s.odo.y < 18, String(s.odo.y)); run(p, s, { y: 1 }, 30); assert.ok(s.odo.y < 18.3); assert.ok(s.odo.x > 9.77, String(s.odo.x));
});
test('a mat saves the lock, and going back puts every part where it was', () => {
  const p = lock('latch'), s = begin(p); const kept = JSON.stringify(freeze(s).L.dials); dial(p, s.L, 'bar', 1, [2, 2]); assert.notEqual(JSON.stringify(s.L.dials), kept);
  const n = rewind(p, s); assert.equal(JSON.stringify(n.L.dials), kept); const again = begin(p, { from: JSON.parse(JSON.stringify(s.save)) }); assert.equal(JSON.stringify(again.L.dials), kept);
});
test('the hint gives a next step from the start of every quick lock, and knows a jammed one', () => {
  for (const id of ['latch', 'levers', 'warded', 'pins', 'padlock', 'letters']) { const p = lock(id), r = next(p, fresh(p), p.start); assert.ok(r.deed && r.path.length, id); }
  const p = lock('pins'), all = []; search(p, fresh(p), p.start, () => false, { most: 3000, all, labels: true });
  const jam = all.find((q) => { const r = next(p, copy(q.L), [q.x, q.y]); return r.stuck; }); assert.ok(jam, 'pins can be jammed');
});
test('a search that gives up early says it can’t tell, not that there is no way', () => { const p = lock('wheel'); assert.equal(search(p, fresh(p), p.start, () => false, { most: 50 }), undefined); });
