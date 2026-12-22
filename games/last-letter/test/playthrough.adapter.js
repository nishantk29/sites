// Last Letter for the seeded playthrough harness (packages/playthrough). The referee bot accepts words (any last letter)
// or takes a life for a timeout, a non-word or a repeat, at random, until one player is left.
import { newGame, acceptWord, loseLife, alivePlayers, LETTERS, LOSS_REASONS, LIVES, MIN_PLAYERS, MAX_PLAYERS, CHAIN_LENGTH } from '../public/js/engine.js';
import { rngFor, pickOne } from '../../../packages/playthrough/index.mjs';

const players = (seed) => MIN_PLAYERS + (Number(seed.split('-').pop()) % (MAX_PLAYERS - MIN_PLAYERS + 1));

export default {
  name: 'last-letter',
  stepCap: 2000,
  create: (seed) => newGame({ names: Array.from({ length: players(seed) }, (_, i) => `Player ${i + 1}`), random: rngFor(seed) }),
  isOver: (s) => s.status === 'over',
  apply: (s, m) => (m.type === 'accept' ? acceptWord(s, m.letter) : loseLife(s, m.reason)),
  pick: (s, rng) => (rng() < 0.75 ? { type: 'accept', letter: pickOne([...LETTERS], rng) } : { type: 'lose', reason: pickOne(LOSS_REASONS, rng) }),
  result: (s) => (s.winner === null ? null : { winner: s.winner }),
  check(s, { prev, move }) {
    if (s.players.some((p) => p.lives < 0 || p.lives > LIVES)) return 'lives out of range';
    if (s.chain.length > CHAIN_LENGTH) return 'the chain grew past its length';
    if (s.status === 'playing') {
      if (!(s.players[s.turn]?.lives > 0)) return 'the turn is with a player who is out';
      if (alivePlayers(s).length < 2) return 'the game is on with one player left';
    } else if (alivePlayers(s).length !== 1 || s.players[s.winner]?.lives <= 0) return 'the game ended without one player left as the winner';
    if (prev && move.type === 'lose') {
      const lost = prev.players.reduce((t, p) => t + p.lives, 0) - s.players.reduce((t, p) => t + p.lives, 0);
      if (lost !== 1) return `a lost life took ${lost} lives`;
      if (s.letter !== prev.letter) return 'a lost life changed the letter';
    }
    if (prev && move.type === 'accept' && (s.letter !== move.letter || s.chain[s.chain.length - 1] !== move.letter)) return 'an accepted word did not set the next letter';
    return null;
  },
};
