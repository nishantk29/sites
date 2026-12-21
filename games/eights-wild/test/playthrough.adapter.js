// Eights Wild for the seeded playthrough harness (packages/playthrough). Two to six players by seed; bots are the
// engine's own computer, mixed with random legal moves on some seeds.
import { newGame, apply, legalMoves, playable, botMove, publicView, handPoints, InvalidMove, MIN_PLAYERS, MAX_PLAYERS, TARGET } from '../public/js/engine.js';
import { deckProblem, refuses, pickOne, wildness, leaks } from '../../../packages/playthrough/index.mjs';

const players = (seed) => MIN_PLAYERS + (Number(seed.split('-').pop()) % (MAX_PLAYERS - MIN_PLAYERS + 1));

export default {
  name: 'eights-wild',
  stepCap: 20000,
  create: (seed) => newGame({ names: Array.from({ length: players(seed) }, (_, i) => `P${i}`), seed }),
  isOver: (s) => s.phase === 'game-over',
  legal: legalMoves,
  apply,
  pick: (s, rng) => (rng() < wildness(s.seed) ? pickOne(legalMoves(s), rng) : botMove(s)),
  result: (s) => (s.winner === null ? null : { winner: s.winner, scores: s.scores }),
  check(s, { prev, move }) {
    const deck = deckProblem([...s.hands.flat(), ...s.stock, ...s.discard], 52);
    if (deck) return deck;
    if (s.scores.some((n) => !Number.isInteger(n) || n < 0)) return `bad scores ${s.scores}`;
    if (prev && s.last && prev.phase === 'play') {
      // The round winner takes exactly the points left in everyone else's hand.
      const left = s.hands.reduce((t, h, seat) => t + (seat === s.last.winner ? 0 : handPoints(h)), 0);
      if (left !== s.last.gain) return `round winner gained ${s.last.gain}, but ${left} points were left`;
      if (s.scores.reduce((a, b) => a + b, 0) !== prev.scores.reduce((a, b) => a + b, 0) + s.last.gain) return 'scores moved by more than the round gain';
    }
    if (s.phase === 'game-over' && (s.scores[s.winner] < TARGET || s.scores[s.winner] !== Math.max(...s.scores))) return 'the winner is not the top score past the target';
    const leak = leaks(publicView(s), [...s.hands.flat(), ...s.stock].map((c) => c.id));
    if (leak) return `the shared screen shows ${leak} from a hand or the stock`;
    if (s.phase === 'play') {
      const bad = s.hands[s.turn].find((c) => !playable(c, s));
      if (bad) { const r = refuses(apply, s, { type: 'play', id: bad.id }, InvalidMove); if (r) return r; }
      if (s.hands[s.turn].some((c) => playable(c, s))) return refuses(apply, s, { type: 'draw' }, InvalidMove);
    }
    return null;
  },
};
