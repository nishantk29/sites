// Waystone for the seeded playthrough harness (packages/playthrough). Two to four players by seed; bots are the
// computer's quick choice (ai.js), mixed with random legal moves on some seeds.
import { newGame, apply, legalMoves, allStones, currentSeat, totalWeight, InvalidMove, STONES, QUARRY, RAISE_TO_END } from '../public/js/engine.js';
import { computerMove } from '../public/js/ai.js';
import { refuses, pickOne, wildness } from '../../../packages/playthrough/index.mjs';

const players = (seed) => 2 + (Number(seed.split('-').pop()) % 3);

export default {
  name: 'waystone',
  stepCap: 2000,
  create: (seed) => newGame({ names: Array.from({ length: players(seed) }, (_, i) => `P${i}`), seed }),
  isOver: (s) => s.phase === 'over',
  legal: legalMoves,
  apply,
  pick(s, rng) {
    return rng() < wildness(s.seed) ? pickOne(legalMoves(s), rng) : computerMove(s, 'medium');
  },
  result: (s) => (s.phase === 'over' ? { winners: s.winners, scores: s.scores } : null),
  check(s) {
    if (allStones(s).length !== STONES) return `${allStones(s).length} stones, expected ${STONES}`;
    if (s.quarry.length !== QUARRY) return `the quarry holds ${s.quarry.length}`;
    if (s.raised.length > RAISE_TO_END) return `${s.raised.length} waystones raised`;
    if (s.road.some((w) => w && totalWeight(w) >= w.height)) return 'a full waystone is still standing';
    const gained = s.names.map((_, i) => s.raised.reduce((t, r) => t + r.gains[i], 0));
    if (gained.join() !== s.scores.join()) return `scores ${s.scores} but the waystones paid ${gained}`;
    if (s.phase === 'over') return s.raised.length === RAISE_TO_END ? null : `over after ${s.raised.length} waystones`;
    if (!legalMoves(s).length) return `seat ${currentSeat(s)} has no legal move`;
    if (!s.pocket[s.turn]) return refuses(apply, s, { type: 'lay', from: 'pocket', at: 0 }, InvalidMove);
    return refuses(apply, s, { type: 'keep', i: 0 }, InvalidMove);
  },
};
