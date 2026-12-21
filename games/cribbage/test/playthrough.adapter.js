// Cribbage for the seeded playthrough harness (packages/playthrough). Bots: the engine's own computer, mixed with its
// seeded random player on some seeds.
import { newGame, apply, legalPlays, botMove, randomMove, pips, InvalidMove, TARGET, LIMIT } from '../public/js/engine.js';
import { deckProblem, refuses, wildness } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'cribbage',
  stepCap: 3000,
  create: (seed) => newGame({ names: ['A', 'B'], seed }),
  isOver: (s) => s.phase === 'game-over',
  apply,
  pick(s, rng) {
    if (s.phase === 'show') return { type: 'next' };
    return rng() < wildness(s.seed) ? randomMove(s, rng) : botMove(s);
  },
  result: (s) => (s.winner === null ? null : { winner: s.winner, scores: s.scores }),
  check(s, { prev }) {
    const deck = deckProblem([...s.hands.flat(), ...s.crib, ...s.laid.map((l) => l.card), ...s.stock], 52);
    if (deck) return deck;
    if (s.starter && !s.stock.some((c) => c.id === s.starter.id)) return 'the starter is not from the stock';
    if (s.phase === 'play' || s.phase === 'show') {
      if (s.crib.length !== 4 || s.kept.some((k) => k.length !== 4)) return 'the crib or a kept hand is not four cards';
    }
    if (s.count < 0 || s.count > LIMIT) return `the count is ${s.count}`;
    if (s.count !== s.seq.reduce((n, c) => n + pips(c), 0)) return 'the count does not match the cards in the run of play';
    if (s.scores.some((n) => !Number.isInteger(n) || n < 0 || n > TARGET)) return `bad scores ${s.scores}`;
    if (prev && s.round === prev.round && s.scores.some((n, i) => n < prev.scores[i])) return 'a score went backwards';
    if (prev && s.round === prev.round && s.scores.some((n, i) => n - prev.scores[i] !== s.events.filter((e) => e.seat === i).reduce((t, e) => t + e.points, 0) && n < TARGET)) {
      return `pegged ${s.scores} from ${prev.scores}, but the events add up differently`;
    }
    if (s.show && s.show.result.total !== s.show.result.items.reduce((n, it) => n + it.points, 0)) return 'a show total does not match its items';
    if (s.phase === 'game-over' && s.scores[s.winner] !== TARGET) return 'the game ended without a winner at 121';
    if (s.phase === 'play') {
      const ok = legalPlays(s, s.turn);
      if (!ok.length) return `seat ${s.turn} is to play but holds no card that fits under ${LIMIT}`;
      const over = s.hands[s.turn].find((c) => !ok.includes(c));
      if (over) return refuses(apply, s, { type: 'play', id: over.id }, InvalidMove);
    }
    return null;
  },
};
