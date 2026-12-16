import { newGame, apply, legalMoves, randomMove } from '../public/js/engine.js';
import { chooseMove } from '../public/js/ai.js';

// One deal of gin is a "game" for the arena: the winner of the hand wins (a drawn hand is half).
export const handAdapter = {
  initial: (seed) => newGame({ seed: `arena-${seed}`, dealer: seed % 2 }),
  currentSeat: (g) => g.turn,
  isTerminal: (g) => g.phase === 'hand-over' || !!g.final,
  legalMoves: (g) => legalMoves(g),
  apply: (g, m) => apply(g, m),
  reward: (g, seat) => (g.summary.kind === 'draw' ? 0.5 : g.summary.winner === seat ? 1 : 0),
};
export const strat = (level, scale = 1) => (g, seat, rng) => chooseMove(g, level, { rng, scale, timed: false });
export const random = (g, seat, rng) => randomMove(g, rng);
