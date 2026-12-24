// Slack Tide for the seeded playthrough harness (packages/playthrough). Bots: the game's own computer, mixed with any
// legal move on some seeds so odd pools get played too.
import { newGame, apply, legalMoves, publicView, score, free, InvalidMove, CELLS, KINDS, SHOWN } from '../public/js/engine.js';
import { computerMove } from '../public/js/ai.js';
import { refuses, pickOne, wildness } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'slack-tide',
  stepCap: 100,
  create: (seed) => newGame({ names: ['A', 'B', 'C', 'D'].slice(0, 2 + (String(seed).length % 3)), seed }),
  isOver: (s) => s.phase === 'over',
  legal: legalMoves,
  apply,
  pick: (s, rng) => (rng() >= wildness(s.seed) ? computerMove(s, 'medium', rng) : pickOne(legalMoves(s), rng)),
  result: (s) => (s.phase === 'over' ? { scores: s.players.map((p) => score(p.pool).total) } : null),
  check(s) {
    if (s.currents.some((c) => c.length !== SHOWN || c.some((k) => !KINDS.includes(k)))) return 'a current is not full';
    // Nothing floats: a creature above an open space would not have sunk.
    for (const p of s.players) for (let i = 5; i < CELLS; i += 1) if (p.pool[i] && !p.pool[i - 5]) return `a creature floats in ${p.name}'s pool`;
    if (s.phase === 'play' && !free(s.players[s.turn].pool)) return 'a full pool is asked to take';
    if ('seed' in publicView(s) || 'stock' in publicView(s)) return 'the bag is on show';
    if (s.phase === 'play') return refuses(apply, s, { type: 'take', current: 0, cols: [0, 0, 0, 0] }, InvalidMove);
    return null;
  },
};
