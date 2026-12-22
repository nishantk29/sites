// Two Truths for the seeded playthrough harness (packages/playthrough). Every round: draw a prompt (sometimes skip it
// for another), then a random set of guessers find the lie. Randomness travels in the moves, so a save resumes exactly.
import { createGame, nextPrompt, scoreRound, currentRound, isFinished, standings, mulberry32, MIN_PLAYERS, MAX_PLAYERS } from '../public/js/engine.js';

const players = (seed) => MIN_PLAYERS + (Number(seed.split('-').pop()) % (MAX_PLAYERS - MIN_PLAYERS + 1));
const num = (seed) => Number(seed.split('-').pop());

export default {
  name: 'two-truths',
  stepCap: 200,
  create: (seed) => createGame({ names: Array.from({ length: players(seed) }, (_, i) => `Player ${i + 1}`), rotations: 1 + (num(seed) % 2), rng: mulberry32(num(seed)) }),
  isOver: isFinished,
  apply(g, m) {
    if (m.type === 'prompt') return nextPrompt(g, mulberry32(m.seed));
    return scoreRound(g, m.right).game;
  },
  pick(g, rng) {
    if (!g.current || rng() < 0.1) return { type: 'prompt', seed: Math.floor(rng() * 2 ** 31) };
    return { type: 'score', right: currentRound(g).guessers.filter(() => rng() < 0.5) };
  },
  result: (g) => standings(g),
  check(g, { prev, move }) {
    const n = g.names.length;
    const total = Object.values(g.scores).reduce((a, b) => a + b, 0);
    // Every round hands out exactly one point per guesser: to them if right, to the storyteller if not.
    if (total !== g.roundIndex * (n - 1)) return `${total} points after ${g.roundIndex} rounds of ${n - 1} guessers`;
    if (g.log.length !== g.roundIndex || g.roundIndex > g.total) return 'the round log is out of step';
    if (prev && move.type === 'prompt' && prev.current && g.current && g.current.id === prev.current.id) return 'a skipped prompt came straight back';
    if (g.deck.remaining.some((id) => !g.deck.all.includes(id))) return 'the deck holds an unknown prompt';
    if (prev && move.type === 'score' && g.log.at(-1).promptId === null) return 'a round was scored with no prompt';
    return null;
  },
};
