// The rules in RULES.md, one test each, on a small level made for the purpose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { level, T, wireY } from '../public/js/core/build.js';
import { begin, clone, current, FULL, HERO, keep, press, step } from '../public/js/core/step.js';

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

// ---- the Gorge
const until = (L, s, input, ok, most = 600) => { let n = 0; while (!ok(s) && n++ < most) step(L, s, press(typeof input === 'function' ? input(s) : input)); return ok(s); };
test('the pole catches a ferry hook, and it carries her', () => {
  const L = yard((p) => p.ferry(6, 20, 8.4, 300), [[8, 4], [12], [20, 4]]), s = begin(L);
  assert.ok(until(L, s, (q) => ({ jump: q.t % 40 < 25, right: q.hero.x < 6 * T }), (q) => q.hero.hang === 0)); const falls = s.falls;
  assert.ok(until(L, s, {}, (q) => q.hero.x > 18 * T)); assert.equal(s.falls, falls);
  step(L, s, press({ down: true })); assert.equal(s.hero.hang, -1);
});
test('holding one arrow works a rope up, and a jump lets go with the speed', () => {
  const L = yard((p) => p.rope(4, 13, 4.6)), s = begin(L);
  assert.ok(until(L, s, (q) => ({ jump: q.t % 40 < 25, right: q.hero.x < 4 * T }), (q) => q.hero.hang === 0));
  let far = 0; for (let i = 0; i < 700; i++) { step(L, s, press({ right: true })); far = Math.max(far, s.ropes[0].a); }
  assert.ok(far > 0.75, String(far)); assert.ok(until(L, s, { right: true }, (q) => q.hero.vx > 4));
  assert.ok(run(L, s, { jump: true }, 1).includes('jump')); assert.ok(s.hero.vx > 3.5 && s.hero.vy < 0);
});
test('a cable car sinks under her and climbs back when she leaves', () => {
  const L = yard((p) => p.car(2, 12, 3, 2)), s = begin(L); s.hero.y = L.movers[0].y; s.hero.on = 0;
  run(L, s, {}, 120); assert.equal(s.sink[0], 2 * T); assert.ok(s.hero.ground);
  s.hero.x = 12 * T; s.hero.ground = false; s.hero.on = -1; run(L, s, {}, 120); assert.equal(s.sink[0], 0);
});
test('the kite slows a fall, and rises where the air rises', () => {
  const fall = (kite, lift) => { const L = yard((p) => { if (lift) p.wind(0, 60, 4, 30, 0, 3.8); }), s = begin(L); Object.assign(s.hero, { y: -14 * T, ground: false, kite }); run(L, s, { jump: true }, 60); return -s.hero.y / T; };
  assert.ok(fall(1) > fall(0) + 3); assert.ok(fall(1, true) > 14);
});
test('wind pushes her in the air and comes in gusts', () => {
  const L = yard((p) => p.wind(0, 60, 0, 40, -2, 0, 100, 50)), s = begin(L); s.hero.x = 30 * T; s.hero.y = -30 * T; s.hero.ground = false;
  run(L, s, {}, 45); const x = s.hero.x; assert.ok(x < 29 * T); run(L, s, {}, 40); assert.ok(Math.abs(s.hero.vx) < 0.3, String(s.hero.vx));
});
test('the river sends her back to the last pole', () => {
  const L = yard((p) => p.water(0), [[8, 4], [30]]), s = begin(L), seen = []; while (!s.falls && s.t < 400) run(L, s, { right: true }, 1, seen);
  assert.ok(seen.includes('splash')); assert.equal(s.hero.x, 3 * T);
});
test('the heron can only be hurt while it swallows', () => {
  const L = yard((p) => { p.toll(6, 30, 4); p.rope(22, 14, 5); }), s = begin(L), b = s.boss; let at = null;
  const knock = (mode) => { Object.assign(b, { mode, n: 5, fx: b.x, fy: b.y }); b.x = b.bx - 80; b.y = L.arena.y - 4.6 * T; Object.assign(s.hero, { hang: 0, x: b.x, safe: 60 }); s.ropes[0] = { a: 0.5, v: 0.02 }; const p = L.ropes[0]; b.x = p.x + Math.sin(0.5) * p.len + 10; b.bx = b.x + 80; b.y = p.y + Math.cos(0.5) * p.len + HERO.reach - 26; const hp = b.hp; step(L, s, press({ right: true })); at = b.mode; return hp - b.hp; };
  assert.equal(knock('watch'), 0); assert.equal(knock('gulp'), 1); assert.equal(at, 'cross');
});

// ---- the Pass
const snow = (look) => (place, land = [[60, 4, 4, look]]) => yard(place, land);
test('ice lets her slide on, and boots grip it', () => {
  const glide = (look, boots) => { const L = snow(look)(), s = begin(L); s.hero.boots = boots; run(L, s, { right: true }, 60); const x = s.hero.x; run(L, s, {}, 60); return s.hero.x - x; };
  assert.ok(glide('ice', 0) > glide(undefined, 0) + 2 * T); assert.ok(glide('ice', 900) < T);
});
test('deep snow slows her until the pole clears it', () => {
  const L = yard((p) => p.drift(4, 10, 4)), wade = begin(L), dig = begin(L); run(L, wade, { right: true }, 120);
  const seen = []; for (let i = 0; i < 120; i++) { step(L, dig, press({ right: true, swing: i % 24 === 0 })); seen.push(...dig.events.map((e) => e.k)); }
  assert.ok(seen.includes('dig')); assert.ok(dig.hero.x > wade.hero.x + 2 * T);
});
test('the cold takes a bar when it runs out, and a stove warms her', () => {
  const L = yard((p) => { p.cold(3); p.stove(30, 4); }), s = begin(L); s.hero.hp = 3;
  assert.ok(!run(L, s, {}, 170).includes('chill')); assert.ok(run(L, s, {}, 20).includes('chill')); assert.equal(s.hero.hp, 2);
  s.hero.x = L.stoves[0].x; run(L, s, {}, 60); assert.equal(s.hero.heat, 1);
});
test('an icicle creaks before it falls, breaks on the ground, and grows back', () => {
  const L = yard((p) => p.icicle(6, 12)), s = begin(L); s.hero.x = L.icicles[0].x - 24;
  assert.ok(run(L, s, {}, 1).includes('crack')); const y = s.ice[0].y; run(L, s, {}, 20); assert.equal(s.ice[0].y, y);
  assert.ok(run(L, s, { left: true }, 90).includes('shatter')); s.hero.x = 40 * T; run(L, s, {}, 220); assert.equal(s.ice[0].n, 0);
});
test('a stoat stirs the snow before it leaps', () => {
  const L = yard((p) => p.stoat(8, 4)), s = begin(L); s.hero.x = L.mobs[0].x - 3 * T; let at = -1;
  for (let i = 0; i < 120 && at < 0; i++) { step(L, s, press({})); if (s.mobs[0].mode === 1 && !s.stir) s.stir = i + 1; if (s.events.some((e) => e.k === 'leap')) at = i; }
  assert.ok(at - s.stir >= 20, `${s.stir} ${at}`);
});
test('the owl goes for what moves while it looks, and leaves what is still', () => {
  const look = (input) => { const L = yard((p) => p.audit(2, 30, 4, [8, 16, 24])), s = begin(L); s.hero.x = 10 * T; s.hero.safe = 0; Object.assign(s.boss, { mode: 'look', n: 0 }); run(L, s, input, 20); return s.boss.mode; };
  assert.equal(look({}), 'look'); assert.equal(look({ right: true }), 'swoop');
});
test('each lamp counts once against the owl, and the third sends it off', () => {
  const L = yard((p) => p.audit(2, 30, 4, [8, 16, 24])), s = begin(L); let seen = [];
  for (const [i, x] of L.arena.posts.entries()) for (const again of [0, 1]) { Object.assign(s.hero, { x: x - 20, y: L.arena.y, vx: 0, face: 1, ground: true, cool: 0, swing: 0 }); if (s.boss.mode !== 'gone') Object.assign(s.boss, { mode: 'away', n: 2 }); seen = run(L, s, { swing: true }, 12); run(L, s, {}, 20); assert.equal(s.boss.hp, 2 - i, `lamp ${i} ${again}`); }
  assert.equal(s.boss.mode, 'gone');
});

// ---- the Old Works
test('a chamber fills once she is inside, and the water sends her back', () => {
  const L = yard((p) => p.tank(6, 20, 3, 9, 1, 20, 4)), s = begin(L); run(L, s, {}, 200); assert.equal(s.tanks[0].m, 0);
  s.hero.x = 9 * T; let seen = []; while (!s.falls && s.t < 900) run(L, s, {}, 1, seen);
  assert.ok(seen.includes('flood') && seen.includes('splash')); assert.equal(s.hero.x, 3 * T); assert.equal(s.tanks[0].m, 0);
});
test('turning the valve empties the chamber and opens its gate', () => {
  const L = yard((p) => { p.tank(6, 14, 3, 9, 0.2, 12, 4); p.gate(19.3, 4, 10); }), s = begin(L); s.hero.x = 17 * T; run(L, s, { right: true }, 60); assert.ok(s.hero.x < 19.3 * T);
  s.hero.x = 12 * T - 20; s.hero.vx = 0; s.hero.face = 1; run(L, s, {}, 1); assert.ok(run(L, s, { swing: true }, 12).includes('valve'));
  run(L, s, { right: true }, 160); assert.ok(s.hero.x > 20 * T); assert.equal(s.tanks[0].y, L.tanks[0].y0);
});
test('belts carry her, one way or the other', () => {
  const ride = (look) => { const L = yard(null, [[60, 4, 4, look]]), s = begin(L); s.hero.x = 30 * T; run(L, s, {}, 60); return s.hero.x / T - 30; };
  assert.ok(ride('belt') > 2); assert.ok(ride('back') < -2);
});
test('blades hurt and the hub does not', () => {
  const L = yard((p) => p.rotor(10, 5, 3, 2, 200)), s = begin(L); s.hero.safe = 0; s.hero.x = 10 * T; assert.ok(!run(L, s, {}, 1).includes('hurt'));
  s.hero.x = 12 * T; assert.ok(run(L, s, {}, 110).includes('hurt'));
});
test('current spits before it comes on, and only then hurts', () => {
  const L = yard((p) => p.spark(6, 4, 5, 200, 60)), s = begin(L), d = L.sparks[0]; let warned = 0; s.hero.safe = 0; s.hero.x = d.x;
  for (let i = 0; i < 199; i++) { const seen = run(L, s, {}, 1), k = current(d, s.t); if (k === 1) warned++; if (seen.includes('hurt')) { assert.equal(k, 2); break; } }
  assert.equal(warned, 40); assert.equal(s.hero.hp, 1);
});
test('a live wire throws her off, a dead one does not', () => {
  const ride = (at) => { const L = yard((p) => { p.wire(5, 9, 50, 8, 1); p.live(400, 200, at); }), s = begin(L); Object.assign(s.hero, { x: 10 * T, y: -7 * T, ground: false, safe: 0 }); return run(L, s, {}, 40); };
  assert.ok(ride(0).includes('hook') && !ride(0).includes('hurt')); assert.ok(ride(220).includes('hurt'));
});
test('the Collector drops only in a live coil, and only then can be hurt', () => {
  const sweep = (hot) => { const L = yard((p) => p.hoard(2, 30, 4, [9, 23])), s = begin(L), b = s.boss; s.hero.x = 16 * T; s.hero.safe = 999; Object.assign(b, { mode: 'sweep', n: 0, fx: b.x, dir: -1, hot, coil: 0 }); const seen = run(L, s, {}, 91); return { L, s, seen }; };
  assert.ok(!sweep(0).seen.includes('zap')); const { L, s, seen } = sweep(110); assert.ok(seen.includes('zap')); assert.equal(s.boss.mode, 'down');
  Object.assign(s.hero, { x: s.boss.x - 24, vx: 0, face: 1, ground: true, swing: 0 }); run(L, s, {}, 1); assert.ok(run(L, s, { swing: true }, 12).includes('hit')); assert.equal(s.boss.hp, 2);
});
test('a knock on a breaker charges its own coil', () => {
  const L = yard((p) => p.hoard(2, 30, 4, [9, 23])), s = begin(L); Object.assign(s.hero, { x: L.arena.boxes[1] - 24, face: 1 }); Object.assign(s.boss, { mode: 'perch', n: 0 });
  assert.ok(run(L, s, { swing: true }, 12).includes('charge')); assert.equal(s.boss.coil, 1);
});
