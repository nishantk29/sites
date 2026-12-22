// Odd Card for the seeded playthrough harness (packages/playthrough). A host bot plays whole games (full play, classic
// and grid, 4 to 12 players): passes the phone, takes the clue turns, adds a lap or cuts to the vote now and then, votes
// (a seat, a tie or nobody), breaks ties, guesses, and sometimes reseats the table, changes settings or presses Undo.
import { createGame, apply, clueSeat, clueTurns, seatsOf, scoreRound, MIN_PLAYERS, MAX_PLAYERS, MAX_UNDO, spyCount } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

const num = (seed) => Number(seed.split('-').pop());
const ring = (n, rng) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default {
  name: 'odd-card',
  stepCap: 20000,
  create(seed) {
    const n = MIN_PLAYERS + (num(seed) % (MAX_PLAYERS - MIN_PLAYERS + 1));
    return createGame({ names: Array.from({ length: n }, (_, i) => `P${i}`), mode: num(seed) % 2 ? 'grid' : 'classic', target: 4 + (num(seed) % 3), laps: 1 + (num(seed) % 2), seed: num(seed) });
  },
  isOver: (s) => s.phase === 'over',
  apply,
  pick(s, rng) {
    const n = s.names.length;
    const r = s.round;
    const roll = rng();
    if (roll < 0.01 && s.undo.length) return { type: 'UNDO' };
    if (roll < 0.02) return { type: 'RESEAT', seats: ring(n, rng) };
    if (roll < 0.025) return { type: 'SETTINGS', laps: 1 + Math.floor(rng() * 3), target: 4 + Math.floor(rng() * 4) };
    switch (s.phase) {
      case 'clues': return rng() < 0.03 ? { type: 'MORE_LAP' } : rng() < 0.05 ? { type: 'TO_VOTE' } : { type: 'NEXT' };
      case 'vote': {
        const v = rng();
        if (v < 0.1) return { type: 'VOTE', seat: null };
        if (v < 0.25) return { type: 'VOTE', tied: [0, 1, 2].slice(0, 2 + Math.floor(rng() * 2)).map((k) => (k + Math.floor(rng() * n)) % n) };
        return { type: 'VOTE', seat: rng() < 0.5 ? pickOne(r.spies, rng) : Math.floor(rng() * n) };
      }
      case 'tievote': return { type: 'BREAK_TIE', seat: pickOne(r.tied, rng) };
      case 'guess': return r.mode === 'grid' ? { type: 'GUESS', word: rng() < 0.4 ? r.word : pickOne(r.grid, rng) } : { type: 'GUESS', right: rng() < 0.4 };
      default: return { type: 'NEXT' };
    }
  },
  result: (s) => ({ winner: s.win.leaders[0], scores: s.scores }),
  check(s, { prev, move }) {
    const n = s.names.length;
    const r = s.round;
    if (s.undo.length > MAX_UNDO) return `${s.undo.length} undo steps kept`;
    if (r.spies.length !== spyCount(n) || new Set(r.spies).size !== r.spies.length) return 'wrong number of Odd Cards';
    if (s.scores.some((x) => x < 0 || !Number.isInteger(x))) return `bad scores ${s.scores}`;
    const fromHistory = s.history.reduce((t, h) => t.map((x, i) => x + h.delta[i]), Array(n).fill(0));
    if (fromHistory.some((x, i) => x !== s.scores[i])) return `scores ${s.scores} do not match the round history`;
    for (const h of s.history) {
      const spies = h.spies.map((name) => s.names.indexOf(name));
      if (h.outcome !== 'spyRight' && h.outcome !== 'spyWrong' && scoreRound(n, spies, h.accused === null ? null : s.names.indexOf(h.accused), false).delta.join() !== h.delta.join()) return `round ${h.no} was scored wrongly`;
    }
    if (r.mode === 'grid' && (!r.grid.includes(r.word) || new Set(r.grid).size !== r.grid.length)) return 'the grid does not hold the word once';
    if (s.phase === 'clues') {
      const turns = Array.from({ length: clueTurns(s) }, (_, t) => clueSeat(r, n, t));
      for (let lap = 0; lap < turns.length / n; lap += 1) {
        if (new Set(turns.slice(lap * n, lap * n + n)).size !== n) return `clue lap ${lap + 1} does not give everyone one turn`;
      }
      if (prev && move.type === 'RESEAT' && prev.phase === 'clues' && clueSeat(prev.round, n, prev.round.turn) !== clueSeat(r, n, r.turn)) return 'a reseat changed who is giving the clue';
    }
    if (prev && move.type === 'RESEAT' && (prev.scores.join() !== s.scores.join() || prev.round.spies.join() !== r.spies.join())) return 'a reseat changed scores or roles';
    if (seatsOf(s).length !== n) return 'the seat ring lost a player';
    if (s.phase === 'over' && (s.win.status !== 'win' || s.scores[s.win.leaders[0]] < s.target)) return 'the game ended without a single winner at the target';
    return null;
  },
};
