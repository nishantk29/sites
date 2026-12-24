// False Alibi for the seeded playthrough harness (packages/playthrough). Each seed makes a case; the checks prove it has
// exactly one answer, and a bot plays it by putting people in rooms (sometimes wrongly) and then accusing.
import { generate, solve, truth, isSolved, hashSeed, LEVELS } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'whodunit-grid',
  stepCap: 2000,
  create: (seed) => {
    const puzzle = generate(seed, LEVELS[hashSeed(`${seed}-level`) % LEVELS.length]);
    return { puzzle, where: puzzle.names.map(() => null), accused: null };
  },
  isOver: (s) => s.accused !== null && isSolved(s.puzzle, s.where, s.accused),
  apply(s, m) {
    if (m.type === 'accuse') return { ...s, accused: m.suspect };
    const where = s.where.slice();
    const there = where.indexOf(m.room);
    if (there !== -1) where[there] = null;
    where[m.suspect] = m.room;
    return { ...s, where, accused: null };
  },
  pick(s, rng) {
    const { solution, names, roomNames } = s.puzzle;
    const wrong = names.map((_, k) => k).filter((k) => s.where[k] !== solution.where[k]);
    if (!wrong.length) return { type: 'accuse', suspect: rng() < 0.7 ? solution.liar : Math.floor(rng() * names.length) };
    const k = pickOne(wrong, rng);
    return { type: 'place', suspect: k, room: rng() < 0.25 ? Math.floor(rng() * roomNames.length) : solution.where[k] };
  },
  result: (s) => ({ solved: true, difficulty: s.puzzle.level }),
  check(s, { prev }) {
    const { solution, statements, cols, names, roomNames, text } = s.puzzle;
    if (!prev) {
      if (statements.some((st) => truth(st, solution.where, cols) !== (st.by !== solution.liar))) return 'a statement disagrees with the answer';
      if (solve(s.puzzle, 3).length !== 1) return 'the statements do not give one answer';
      if (new Set(names).size !== names.length || new Set(roomNames).size !== roomNames.length) return 'names or rooms repeat';
      if (text.some((t) => !t)) return 'a statement has no text';
    }
    const filled = s.where.filter((r) => r !== null);
    if (new Set(filled).size !== filled.length) return 'two people share a room';
    return null;
  },
};
