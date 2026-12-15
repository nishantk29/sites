import { newGame, apply, randomMove, TARGET } from '../public/js/engine.js';
import { chooseMove } from '../public/js/ai.js';

// A full game to 121. The engine's show steps are stepped through with { type: 'next' } by whoever is "to move".
export const gameAdapter = {
  initial: (seed) => newGame({ seed: `arena-${seed}` }),
  currentSeat: (g) => (g.phase === 'show' ? 0 : g.turn),
  isTerminal: (g) => g.winner !== null,
  legalMoves: () => [],
  apply: (g, m) => apply(g, m),
  reward: (g, seat) => (g.winner === seat ? 1 : 0),
};
const wrap = (pick) => (g, seat, rng) => (g.phase === 'show' ? { type: 'next' } : pick(g, rng));
export const strat = (level, scale = 1) => wrap((g, rng) => chooseMove(g, level, { rng, scale, timed: false }));
export const random = wrap((g, rng) => randomMove(g, rng));
export { TARGET };
