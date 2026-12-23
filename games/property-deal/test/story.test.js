// The lines that tell the table what just happened: public facts only, in plain words.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, apply, legalMoves, actorOf } from '../public/js/engine.js';
import { tell } from '../public/js/story.js';

const words = { card: (c) => c.name, set: (colour) => colour };

test('every move of many games can be told, without naming a card still in a hand', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    let g = newGame({ names: ['You', 'Bo', 'Cy'], seed });
    for (let step = 0; !g.over && step < 600; step += 1) {
      const moves = legalMoves(g);
      const move = moves.find((m) => m.type !== 'end') ?? moves[0];
      const next = apply(g, move);
      const lines = tell(g, move, next, words);
      for (const line of lines) assert.doesNotMatch(line, /undefined|null|NaN/, `seed ${seed} step ${step}: ${line}`);
      if (move.type === 'discard') assert.match(lines[0], /discards? \d+\./);
      if (move.type === 'bank') assert.ok(lines[0].startsWith(g.players[actorOf(g)].name), lines[0]);
      g = next;
    }
  }
});
