import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, apply, winners } from '../public/js/engine.js';
import { computerMove } from '../public/js/ai.js';

// A small seeded generator, so these games are the same on every run.
const rng = (n) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };

function play(levels, seed) {
  let s = newGame({ names: levels.map((_, i) => `p${i}`), seed });
  const r = rng(seed.length * 7 + 11);
  let turns = 0;
  while (s.phase === 'play' && turns++ < 200) s = apply(s, computerMove(s, levels[s.turn], r));
  return s;
}

test('every level finishes games for two, three and four with legal moves only', () => {
  for (const n of [2, 3, 4]) assert.equal(play(['easy', 'medium', 'hard', 'easy'].slice(0, n), `game-${n}`).phase, 'over');
});

test('a hard computer beats an easy one far more often than not, from either seat', () => {
  let wins = 0;
  const games = 20;
  for (let i = 0; i < games; i += 1) {
    const hard = i % 2;
    const levels = hard ? ['easy', 'hard'] : ['hard', 'easy'];
    if (winners(play(levels, `s${i}`)).includes(hard)) wins += 1;
  }
  assert.ok(wins >= games * 0.8, `hard won ${wins} of ${games}`);
});
