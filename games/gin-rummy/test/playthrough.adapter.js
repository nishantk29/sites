// Gin Rummy for the seeded playthrough harness (packages/playthrough). Bots: the engine's own computer, mixed with
// random legal moves. Fully random play rarely knocks and can run for hundreds of drawn hands, so no seed is all random.
import { newGame, apply, legalMoves, discardChoices, botMove, sum, InvalidMove, KNOCK_MAX, TARGET, STOCK_STOP } from '../public/js/engine.js';
import { deckProblem, refuses, pickOne, wildness } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'gin-rummy',
  stepCap: 20000,
  create: (seed) => newGame({ names: ['A', 'B'], seed, dealer: Number(seed.split('-').pop()) % 2 }),
  isOver: (s) => Boolean(s.final),
  legal: legalMoves,
  apply,
  pick: (s, rng) => (rng() < Math.min(0.5, wildness(s.seed)) ? pickOne(legalMoves(s), rng) : botMove(s)),
  result: (s) => (s.final ? { winner: s.final.winner, totals: s.final.totals } : null),
  check(s, { prev, move }) {
    const zones = [...s.hands.flat(), ...s.stock, ...s.discard, ...(s.upcard ? [s.upcard] : [])];
    // A knock takes the knocker's last card out of play (face down), so a knocked hand holds 51.
    const knocked = s.layoff || (s.summary && s.summary.kind !== 'draw');
    const deck = deckProblem(zones, knocked ? 51 : 52);
    if (deck) return deck;
    if (s.stock.length < STOCK_STOP) return `the stock ran down to ${s.stock.length}`;
    if (['offer', 'draw'].includes(s.phase) && s.hands.some((h) => h.length !== 10)) return `hand sizes ${s.hands.map((h) => h.length)} before a draw`;
    if (s.scores.some((n) => !Number.isInteger(n) || n < 0)) return `bad scores ${s.scores}`;
    if (prev && s.summary && !prev.summary && s.summary.kind !== 'draw') {
      const { kind, kd, dd, gain, winner, knocker } = s.summary;
      if (prev.scores[winner] + gain !== s.scores[winner] || prev.scores[1 - winner] !== s.scores[1 - winner]) return 'the hand score was not added to the winner only';
      if (kd !== sum(s.summary.deadwood) || dd !== sum(s.summary.defDead)) return 'the deadwood totals do not match the cards';
      if (kd > KNOCK_MAX) return `a knock with ${kd} deadwood`;
      if (kind === 'gin' && (kd !== 0 || winner !== knocker)) return 'gin without zero deadwood';
      if (kind === 'knock' && !(kd < dd && winner === knocker)) return 'a knock was scored for the wrong side';
      if (kind === 'undercut' && !(kd >= dd && winner !== knocker)) return 'an undercut was scored for the wrong side';
    }
    if (s.final && Math.max(...s.scores) < TARGET) return 'the game ended before anyone reached the target';
    if (s.phase === 'discard') {
      const high = discardChoices(s).find((c) => c.deadwood > KNOCK_MAX);
      if (high) { const r = refuses(apply, s, { type: 'knock', id: high.card.id }, InvalidMove); if (r) return r; }
      if (s.from) return refuses(apply, s, { type: 'discard', id: s.from }, InvalidMove);
    }
    return null;
  },
};
