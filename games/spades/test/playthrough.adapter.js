// Spades for the seeded playthrough harness (packages/playthrough). Bots: the engine's own computer, mixed with
// random legal bids and plays on some seeds.
import { newGame, apply, legalMoves, legalPlays, botMove, publicView, InvalidMove, SEATS, HAND, TARGET, LOSE_AT } from '../public/js/engine.js';
import { deckProblem, refuses, pickOne, wildness, leaks } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'spades',
  stepCap: 6000,
  create: (seed) => newGame({ names: ['A', 'B', 'C', 'D'], seed }),
  isOver: (s) => s.phase === 'game-over',
  legal: legalMoves,
  apply,
  pick: (s, rng) => (rng() < wildness(s.seed) ? pickOne(legalMoves(s), rng) : botMove(s)),
  result: (s) => (s.winner === null ? null : { winner: s.winner, scores: s.scores }),
  check(s, { prev, move }) {
    // Cards still in hand plus every card played this hand (the trick included) make one deck.
    const deck = deckProblem([...s.hands.flat(), ...s.played], 52);
    if (deck) return deck;
    if (s.trick.some((p) => !s.played.includes(p.card.id))) return 'a card on the table is missing from the played list';
    if (s.taken.reduce((a, b) => a + b, 0) !== s.trickNo) return `tricks taken ${s.taken} do not add up to ${s.trickNo} tricks`;
    if (s.hands.some((h) => h.length !== HAND - s.trickNo - (s.trick.some((p) => h === s.hands[p.seat]) ? 1 : 0))) return 'hand sizes are uneven';
    if (s.scores.some((n) => !Number.isInteger(n)) || s.bags.some((b) => !Number.isInteger(b) || b < 0 || b >= 10)) return `bad scores ${s.scores} or bags ${s.bags}`;
    if (s.phase === 'game-over') {
      const [a, b] = s.scores;
      if (Math.max(a, b) < TARGET && Math.min(a, b) > LOSE_AT) return `the game ended at ${s.scores} with no one past a limit`;
    }
    if (prev && move.type === 'play' && s.trick.length === 0) {
      const t = s.lastTrick;
      if (!t || t.cards.length !== SEATS || new Set(t.cards.map((p) => p.seat)).size !== SEATS) return 'a trick did not take one card from each seat';
    }
    const leak = leaks(publicView(s), s.hands.flat().map((c) => c.id));
    if (leak) return `the shared screen shows ${leak} from a hand`;
    if (s.phase === 'play') {
      const legal = new Set(legalPlays(s).map((c) => c.id));
      const illegal = s.hands[s.turn].find((c) => !legal.has(c.id));
      if (illegal) return refuses(apply, s, { type: 'play', id: illegal.id }, InvalidMove);
    }
    if (s.phase === 'bid') return refuses(apply, s, { type: 'bid', bid: HAND + 1 }, InvalidMove);
    return null;
  },
};
