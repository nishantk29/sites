// Gather for the seeded playthrough harness (packages/playthrough). Each seed builds a puzzle from the bank; the checks
// prove it splits into its four sets exactly one way, and a bot plays it: whole sets, part links added to later, and
// mixed guesses, until it wins or runs out of misses.
import { buildPuzzle, countSolutions, newGame, link, isOver, isWon, hashString, MAX_MISTAKES, TOTAL_WORDS } from '../public/js/engine.js';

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
    const r = link(s.puzzle, s.game, m.ids);
    if (r.kind === 'invalid' || r.kind === 'repeat') throw new Error(`link refused: ${r.kind}`);
    return { ...s, game: r.game, last: r.kind };
  },
  pick(s, rng) {
    const { order, held, solved, tried } = s.game;
    const tier = [0, 1, 2, 3].find((t) => !solved.includes(t));
    const loose = order.filter((id) => s.puzzle.tiles[id].tier === tier);
    const want = [...held[tier], ...loose];
    if (rng() < 0.3) return { ids: want };
    if (rng() < 0.4 && loose.length > 2) return { ids: [...held[tier], ...loose.slice(0, held[tier].length ? 1 : 2)] };
    for (let tries = 0; tries < 50; tries++) {
      const a = order[Math.floor(rng() * order.length)];
      const b = order[Math.floor(rng() * order.length)];
      if (s.puzzle.tiles[a].tier !== s.puzzle.tiles[b].tier && !tried.includes(keyOf([a, b]))) return { ids: [a, b] };
    }
    return { ids: want };
  },
  result: (s) => ({ won: isWon(s.game), links: s.game.links, misses: s.game.misses }),
  check(s, { prev }) {
    const { puzzle, game } = s;
    if (!prev) {
      if (puzzle.tiles.length !== TOTAL_WORDS || new Set(puzzle.tiles.map((t) => t.text)).size !== TOTAL_WORDS) return 'the board does not hold eighteen different words';
      const ways = countSolutions(puzzle);
      if (ways !== 1) return `the words split into sets ${ways} ways`;
    }
    if (game.misses > MAX_MISTAKES) return `${game.misses} misses`;
    if (new Set(game.solved).size !== game.solved.length) return 'a set was named twice';
    const named = game.solved.reduce((n, t) => n + puzzle.groups[t].words.length, 0);
    if (game.order.length + game.held.flat().length + named !== TOTAL_WORDS) return 'a word was lost or doubled';
    if (game.held.some((bunch, t) => bunch.some((id) => puzzle.tiles[id].tier !== t))) return 'a bunch holds a stranger';
    return null;
  },
};
