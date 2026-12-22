// Waystone for the seeded playthrough harness (packages/playthrough). Three or four players by seed; bots are the
// computer's fast heuristic (ai.js), mixed with random legal moves on some seeds.
import { newGame, apply, legalMoves, cardCount, points, currentSeat, handSize, InvalidMove, RESOURCE_COUNTS, RESOURCES, MARKET_SIZE, CAPITALS, TARGET, TURN_CAP, POINTS, BANNER_POINTS } from '../public/js/engine.js';
import { heuristicMove } from '../public/js/ai.js';
import { refuses, pickOne, wildness } from '../../../packages/playthrough/index.mjs';

const players = (seed) => 3 + (Number(seed.split('-').pop()) % 2);

export default {
  name: 'waystone',
  stepCap: 30000,
  create: (seed) => newGame({ names: Array.from({ length: players(seed) }, (_, i) => `P${i}`), seed }),
  isOver: (s) => s.phase === 'over',
  legal: legalMoves,
  apply,
  pick(s, rng) {
    const moves = legalMoves(s);
    return rng() < wildness(s.seed) ? pickOne(moves, rng) : heuristicMove(s, moves, rng);
  },
  result: (s) => (s.winner === null ? null : { winner: s.winner, points: s.players.map((_, i) => points(s, i)) }),
  check(s) {
    const counts = cardCount(s);
    for (const r of RESOURCES) if (counts[r] !== RESOURCE_COUNTS[r]) return `${counts[r]} ${r} cards, expected ${RESOURCE_COUNTS[r]}`;
    for (const p of s.players) {
      if (RESOURCES.some((r) => !Number.isInteger(p.hand[r]) || p.hand[r] < 0)) return 'a hand holds a negative count';
      if (['trails', 'hamlets', 'towns', 'capitals', 'guards'].some((k) => p[k] < 0)) return 'a negative building count';
    }
    if (s.market.length > MARKET_SIZE) return `the market holds ${s.market.length}`;
    if (s.capitals + s.players.reduce((t, p) => t + p.capitals, 0) !== CAPITALS) return 'capitals are not conserved';
    for (let i = 0; i < s.players.length; i += 1) {
      const p = s.players[i];
      const want = p.hamlets * POINTS.hamlet + p.towns * POINTS.town + p.capitals * POINTS.capital
        + (s.trailBanner === i ? BANNER_POINTS : 0) + (s.guardBanner === i ? BANNER_POINTS : 0);
      if (points(s, i) !== want) return `seat ${i} shows ${points(s, i)} points, its buildings and banners make ${want}`;
    }
    if (s.turns > TURN_CAP) return `turn ${s.turns} is past the cap`;
    if (s.phase === 'over') {
      if (s.turns < TURN_CAP && points(s, s.winner) < TARGET) return `won with ${points(s, s.winner)} points`;
      return null;
    }
    if (!legalMoves(s).length) return `seat ${currentSeat(s)} has no legal move`;
    if (!s.pending.length && !s.offer) {
      const p = s.players[s.turn];
      if (p.towns === 0) return refuses(apply, s, { type: 'build', kind: 'capital' }, InvalidMove);
      if (handSize(p.hand) === 0) return refuses(apply, s, { type: 'build', kind: 'trail' }, InvalidMove);
    }
    return null;
  },
};
