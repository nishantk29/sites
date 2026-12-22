// Four Groups for the seeded playthrough harness (packages/playthrough). Each seed builds a puzzle from the bank; the
// checks prove it splits into its four groups exactly one way, and a bot plays it: often a right group, otherwise four
// random words it has not tried, until it wins or runs out of mistakes.
import { buildPuzzle, countSolutions, newGame, guess, isOver, isWon, hashString, MAX_MISTAKES } from '../public/js/engine.js';

const pickFour = (list, rng) => {
  const pool = list.slice();
  const out = [];
  while (out.length < 4) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
};
const keyOf = (ids) => ids.slice().sort((a, b) => a - b).join(',');

export default {
  name: 'four-groups',
  stepCap: 200,
  create(seed) {
    const n = Number(seed.split('-').pop());
    const puzzle = buildPuzzle(n, hashString(seed));
    return { puzzle, game: newGame(puzzle) };
  },
  isOver: (s) => isOver(s.game),
  apply(s, m) {
    const r = guess(s.puzzle, s.game, m.ids);
    if (r.kind === 'invalid' || r.kind === 'repeat') throw new Error(`guess refused: ${r.kind}`);
    return { ...s, game: r.game, last: r.kind };
  },
  pick(s, rng) {
    const left = s.game.order;
    if (rng() < 0.55) {
      const tier = [0, 1, 2, 3].find((t) => !s.game.solved.includes(t));
      return { ids: left.filter((id) => s.puzzle.tiles[id].tier === tier) };
    }
    for (;;) {
      const ids = pickFour(left, rng);
      if (!s.game.tried.includes(keyOf(ids))) return { ids };
    }
  },
  result: (s) => ({ won: isWon(s.game), mistakes: s.game.mistakes }),
  check(s, { prev, move }) {
    const { puzzle, game } = s;
    if (!prev) {
      if (puzzle.tiles.length !== 16 || new Set(puzzle.tiles.map((t) => t.text)).size !== 16) return 'the board does not hold sixteen different words';
      if ([0, 1, 2, 3].some((t) => puzzle.tiles.filter((x) => x.tier === t).length !== 4)) return 'a group does not have four words';
      const ways = countSolutions(puzzle);
      if (ways !== 1) return `the words split into groups ${ways} ways`;
    }
    if (game.mistakes > MAX_MISTAKES) return `${game.mistakes} mistakes`;
    if (new Set(game.solved).size !== game.solved.length) return 'a group was solved twice';
    if (game.order.length !== (game.solved.length === 4 ? 0 : 16 - 4 * game.solved.length)) return 'the board does not match the solved groups';
    if (prev && move.ids.every((id) => puzzle.tiles[id].tier === puzzle.tiles[move.ids[0]].tier) && s.last !== 'solved') return 'a right group was not accepted';
    if (prev && s.last === 'away' && Math.max(...[0, 1, 2, 3].map((t) => move.ids.filter((id) => puzzle.tiles[id].tier === t).length)) !== 3) return '"one away" was shown for a guess not one away';
    return null;
  },
};
