// Hearts for the seeded playthrough harness (packages/playthrough). Bots: the engine's own computer, mixed with
// random legal plays on some seeds so odd lines get played too.
import { newGame, apply, legalMoves, legalPlays, botMove, publicView, sumPoints, InvalidMove, MOON, PLAYERS } from '../public/js/engine.js';
import { deckProblem, refuses, pickOne, wildness, leaks } from '../../../packages/playthrough/index.mjs';

const cards = (s) => [...s.hands.flat(), ...s.taken.flat(), ...s.trick.map((p) => p.card)];

export default {
  name: 'hearts',
  stepCap: 4000,
  create: (seed) => newGame({ names: ['A', 'B', 'C', 'D'], seed }),
  isOver: (s) => s.phase === 'game-over',
  legal: legalMoves,
  apply,
  pick(s, rng) {
    if (rng() >= wildness(s.seed)) return botMove(s);
    if (s.phase === 'pass') {
      const hand = s.hands[s.turn].slice();
      const ids = [];
      while (ids.length < 3) ids.push(hand.splice(Math.floor(rng() * hand.length), 1)[0].id);
      return { type: 'passCards', ids };
    }
    return pickOne(legalMoves(s), rng);
  },
  result: (s) => (s.winner === null ? null : { winner: s.winner, scores: s.scores }),
  check(s, { prev, move }) {
    const deck = deckProblem(cards(s), 52);
    if (deck) return deck;
    if (s.scores.some((n) => !Number.isInteger(n) || n < 0)) return `bad scores ${s.scores}`;
    // Every hand hands out 26 points (or 78 when someone shoots the moon), so the total is a multiple of 26.
    if (s.scores.reduce((a, b) => a + b, 0) % MOON) return `scores ${s.scores} are not a whole number of hands`;
    if (s.last && s.last.raw.reduce((a, b) => a + b, 0) !== MOON) return `a hand dealt ${s.last.raw} points, not 26`;
    if (s.phase === 'game-over' && s.scores[s.winner] !== Math.min(...s.scores)) return 'the winner does not hold the lowest score';
    if (prev && move.type === 'play' && s.trick.length === 0) {
      const t = s.lastTrick;
      if (!t || t.plays.length !== PLAYERS || new Set(t.plays.map((p) => p.seat)).size !== PLAYERS) return 'a trick did not take one card from each seat';
      if (sumPoints(t.plays.map((p) => p.card)) !== t.points) return 'trick points do not match its cards';
    }
    const leak = leaks(publicView(s), s.hands.flat().map((c) => c.id));
    if (leak) return `the shared screen shows ${leak} from a hand`;
    if (s.phase === 'play') {
      const legal = new Set(legalPlays(s).map((c) => c.id));
      const illegal = s.hands[s.turn].find((c) => !legal.has(c.id));
      if (illegal) return refuses(apply, s, { type: 'play', id: illegal.id }, InvalidMove);
    }
    return null;
  },
};
