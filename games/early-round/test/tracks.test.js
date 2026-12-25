// Six computer drivers race on every track, and one drives each kind of cart round alone: everybody has to get home.
import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACKS } from '../public/js/tracks/index.js';
import { makeTrack } from '../public/js/core/track.js';
import { begin, step } from '../public/js/core/step.js';
import { makeBot, ease, PACES } from '../public/js/core/bot.js';
import { CARTS } from '../public/js/core/carts.js';

const race = (T, kinds, skill, laps = T.laps) => { const s = begin(T, { kinds, wait: 1, laps }), bots = kinds.map((_, n) => makeBot(T, n, { skill, seed: 7 + n * 13 })); while (s.done < kinds.length && s.t < 60 * 200) step(T, s, bots.map((b) => b(s))); return s; };

test('twelve tracks, each with its own name, line and hour', () => { assert.equal(TRACKS.length, 12); assert.equal(new Set(TRACKS.map((t) => t.id)).size, 12); assert.equal(new Set(TRACKS.map((t) => t.line)).size, 12); for (let i = 1; i < 12; i++) assert.ok(TRACKS[i].hour > TRACKS[i - 1].hour, 'the night only goes one way'); });
for (const spec of TRACKS) test(`${spec.name}: six carts get home, and the time to beat is fair`, () => {
  const T = makeTrack(spec), s = race(T, [0, 1, 2, 3, 4, 5], 0.8); assert.equal(s.done, 6); assert.ok(s.carts.every((c) => c.done < 60 * 125), s.carts.map((c) => c.done / 60).join()); assert.ok(Math.max(...s.carts.map((c) => c.falls)) <= 6);
  const best = Math.min(...[0, 4].map((k) => race(T, [k], 1).carts[0].done)) / 60; assert.ok(best <= spec.par, `best ${best.toFixed(1)}, to beat ${spec.par}`); assert.ok(best > spec.par * 0.8);
});
test('every cart can get round alone', () => { const T = makeTrack(TRACKS[5]); for (let k = 0; k < CARTS.length; k++) assert.equal(race(T, [k], 0.6, 1).done, 1, CARTS[k].name); });
test('somebody who only steers and uses their load comes home in the first three against gentle drivers', () => {
  let good = 0; const P = PACES.gentle, some = TRACKS.filter((_, i) => i % 2 === 0);
  for (const spec of some) { const T = makeTrack(spec), s = begin(T, { kinds: [1, 2, 3, 4, 5, 0], wait: 60 }), bots = s.carts.map((c) => makeBot(T, c.n, c.n === 5 ? { skill: 0.5, seed: 3 } : { skill: P.skill, seed: c.n * 31 + 4 })); while (!s.carts[5].done && s.t < 12000) { if (s.t % 30 === 0) ease(s, (n) => n === 5, P); const h = bots.map((b) => b(s)); h[5].slide = false; step(T, s, h); } if (s.order.indexOf(5) < 3) good++; }
  assert.ok(good >= some.length - 1, `${good} of ${some.length}`);
});
