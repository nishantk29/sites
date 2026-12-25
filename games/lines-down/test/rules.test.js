// The rules in RULES.md, one test each, on a small level made for the purpose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { level, T, wireY } from '../public/js/core/build.js';
import { begin, clone, FULL, HERO, keep, press, step } from '../public/js/core/step.js';

const yard = (place, land = [[60, 4]]) => level({ id: 't', name: 'Test' }, land, (p) => { p.post(3, 4); place?.(p); });
const run = (L, s, input, n, seen = []) => { for (let i = 0; i < n; i++) { step(L, s, press(input)); seen.push(...s.events.map((e) => e.k)); } return seen; };

test('the same presses give the same run', () => {
  const L = yard((p) => { p.snarl(20, 15, 25); p.wire(8, 8, 18, 7, 1, 3); }), a = begin(L), b = begin(L);
  for (let i = 0; i < 400; i++) { const p = press({ right: true, jump: i % 50 < 20, swing: i % 70 === 0 }); step(L, a, p); step(L, b, p); }
  assert.deepEqual(a, b);
});
test('holding Jump goes higher than tapping it', () => {
  const L = yard(), high = (n) => { const s = begin(L); let top = 0; for (let i = 0; i < 80; i++) { step(L, s, press({ jump: i < n })); top = Math.max(top, L.posts[0].y - s.hero.y); } return top; };
  assert.ok(high(30) > high(2) * 1.6);
});
test('a jump pressed just after an edge still counts', () => {
  const L = yard(null, [[10, 4], [20], [10, 4]]), s = begin(L);
  while (s.hero.ground) step(L, s, press({ right: true }));
  run(L, s, { right: true }, 3);
  assert.ok(run(L, s, { right: true, jump: true }, 1).includes('jump'));
});
test('the pole hooks a wire, she slides downhill, and a jump lets go with the speed kept', () => {
  const L = yard((p) => p.wire(5, 8.5, 25, 6.5, 0.5)), s = begin(L);
  let n = 0; while (s.hero.wire < 0 && n++ < 200) step(L, s, press({ right: true, jump: true }));
  assert.equal(s.hero.wire, 0);
  assert.ok(Math.abs(s.hero.y - HERO.reach - wireY(L.wires[0], s.hero.x)) < 1);
  const before = s.hero.wv; run(L, s, {}, 30); assert.ok(s.hero.wv > before);
  const v = s.hero.wv; assert.ok(run(L, s, { jump: true }, 1).includes('jump')); assert.equal(s.hero.wire, -1); assert.ok(s.hero.vx > v * 0.8);
});
test('washing throws her, higher with Jump held', () => {
  const L = yard((p) => p.sheet(3, 5, 3)), high = (jump) => { const s = begin(L); s.hero.y -= 3 * T; s.hero.ground = false; let top = 0; for (let i = 0; i < 90; i++) { step(L, s, press({ jump: jump && i > 5 })); top = Math.max(top, L.posts[0].y - s.hero.y); } return top; };
  assert.ok(high(false) > 3 * T); assert.ok(high(true) > high(false));
});
test('a bulb lights once and stays lit through a fall', () => {
  const L = yard((p) => p.row(6, 4.8, 2), [[14, 4], [30]]), s = begin(L), seen = run(L, s, { right: true }, 60);
  assert.equal(seen.filter((k) => k === 'bulb').length, 2);
  let n = 0; while (!s.falls && n++ < 400) step(L, s, press({ right: true }));
  assert.deepEqual([...s.lit], [1, 1]); assert.equal(s.falls, 1);
});
test('brambles cost a bar, boots make them harmless, and a battery gives a bar back up to three', () => {
  const L = yard((p) => p.bramble(6, 4)), s = begin(L); s.hero.safe = 0; assert.ok(run(L, s, { right: true }, 60).includes('hurt')); assert.equal(s.hero.hp, 1);
  const B = yard((p) => { p.boots(5, 4.7); p.bramble(8, 4); }), b = begin(B); b.hero.safe = 0; assert.ok(!run(B, b, { right: true }, 90).includes('hurt'));
  const C = yard((p) => { p.cell(5, 4.7); p.cell(6, 4.7); }), c = begin(C); run(C, c, { right: true }, 60); assert.equal(c.hero.hp, FULL);
});
test('the pole or a landing beats a snarl; walking into it hurts', () => {
  const L = yard((p) => p.snarl(8, 7.9, 8.1)), hit = begin(L); hit.hero.safe = 0;
  let seen = []; for (let i = 0; i < 90; i++) { step(L, hit, press({ right: true, swing: i % 10 === 0 })); seen.push(...hit.events.map((e) => e.k)); }
  assert.ok(seen.includes('beat') && !seen.includes('hurt'));
  const walk = begin(L); walk.hero.safe = 0; assert.ok(run(L, walk, { right: true }, 90).includes('hurt'));
});
test('going out sends her to the last pole passed, with the lamp at two bars', () => {
  const L = yard((p) => { p.post(12, 4); p.bramble(16, 20); }), s = begin(L);
  const seen = run(L, s, { right: true }, 900); assert.ok(seen.includes('post') && seen.includes('back'));
  run(L, s, {}, 1); assert.equal(s.post, 1);
});
test('what is kept is enough to carry on', () => {
  const L = yard((p) => { p.post(12, 4); p.row(6, 4.8, 3); }), s = begin(L); run(L, s, { right: true }, 200);
  const again = begin(L, JSON.parse(JSON.stringify(keep(s))));
  assert.equal(again.hero.x, 12 * T); assert.deepEqual([...again.lit], [1, 1, 1]); assert.equal(again.time, s.time);
});
test('a copy of a moment shares nothing with it', () => {
  const L = yard((p) => { p.row(6, 4.8, 3); p.snarl(20, 18, 22); }), s = begin(L), c = clone(s); run(L, s, { right: true }, 60);
  assert.equal(c.hero.x, 3 * T); assert.deepEqual([...c.lit], [0, 0, 0]);
});
