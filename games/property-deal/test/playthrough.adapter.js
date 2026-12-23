// Property Deal for the seeded playthrough harness (packages/playthrough). Two to five players by seed; bots are the
// engine's own computer, mixed with random legal moves on some seeds.
import { newGame, apply, legalMoves, botMove, actorOf, viewFor, roofsOf, InvalidMove, RULES } from '../public/js/engine.js';
import { buildDeck } from '../public/js/cards-data.js';
import { deckProblem, refuses, pickOne, wildness, leaks } from '../../../packages/playthrough/index.mjs';

const DECK = buildDeck().length;
const players = (seed) => 2 + (Number(seed.split('-').pop()) % 4);

export default {
  name: 'property-deal',
  stepCap: 20000,
  create: (seed) => newGame({ names: Array.from({ length: players(seed) }, (_, i) => `P${i}`), seed }),
  isOver: (s) => s.over,
  legal: legalMoves,
  apply,
  pick: (s, rng) => (rng() < wildness(s.seed) ? pickOne(legalMoves(s), rng) : botMove(s)),
  result: (s) => (s.winner === null ? null : { winner: s.winner, reason: s.endReason }),
  check(s, { prev }) {
    // Every card in exactly one zone: a hand, a bank, the table, the stock or the discard.
    const zones = [...s.stock, ...s.discard, ...s.players.flatMap((p) => [...p.hand, ...p.bank, ...p.pieces.map((x) => x.card)])];
    const deck = deckProblem(zones, DECK);
    if (deck) return deck;
    if (s.plays < 0 || s.plays > RULES.PLAYS_PER_TURN + (s.double ? 1 : 0) + 1) return `${s.plays} plays this turn`;
    if (s.turns > RULES.MAX_TURNS + 1) return `the game ran to turn ${s.turns}, past the cap`;
    if (prev && s.turns < prev.turns) return 'the turn counter went backwards';
    for (let v = 0; v < s.players.length; v += 1) {
      const hidden = [...s.stock, ...s.players.flatMap((p, i) => (i === v ? [] : p.hand))].map((c) => c.id);
      const leak = leaks(viewFor(s, v), hidden);
      if (leak) return `seat ${v} can see card ${leak} from another hand or the stock`;
    }
    if (!s.over && actorOf(s) === null) return 'nobody is to act, but the game is on';
    if (!s.over && !legalMoves(s).length) return `seat ${actorOf(s)} has no legal move in phase ${s.phase}`;
    if (s.over) {
      if (s.endReason === 'roofs' && roofsOf(s.players[s.winner]) < RULES.roofsToWin(s.players.length)) return 'won on roofs without enough of them';
      if (!['roofs', 'turn-cap'].includes(s.endReason)) return `ended for no reason (${s.endReason})`;
    }
    if (!s.over && s.phase === 'turn') {
      const p = s.players[s.turn];
      const notHeld = s.stock[0] || s.discard[0];
      if (notHeld && !p.hand.some((c) => c.id === notHeld.id)) return refuses(apply, s, { type: 'bank', id: notHeld.id }, InvalidMove);
    }
    return null;
  },
};
