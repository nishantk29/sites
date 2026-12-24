// Threestep for the seeded playthrough harness (packages/playthrough). Each seed makes a puzzle; the checks prove it has
// exactly one solution, and a bot then plays it through checkMove: mostly the right square, sometimes a wrong but
// allowed one, backing up when stuck.
import { generate, solve, neighbors, checkMove, isSolved, hashString, LEVELS } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

const onTrack = (s) => s.path.every((cell, k) => cell === s.puzzle.solution[k]);
const levels = Object.keys(LEVELS);

export default {
  name: 'number-path',
  stepCap: 20000,
  create: (seed) => {
    const puzzle = generate(hashString(seed), levels[hashString(`${seed}-level`) % levels.length]);
    return { puzzle, path: [puzzle.start] };
  },
  isOver: (s) => isSolved(s.puzzle, s.path),
  apply(s, m) {
    if (m.type === 'undo') return { ...s, path: s.path.slice(0, -1) };
    const r = checkMove(s.puzzle, s.path, m.cell);
    if (!r.ok) throw new Error(`checkMove refused cell ${m.cell}: ${r.reason}`);
    return { ...s, path: [...s.path, m.cell] };
  },
  pick(s, rng) {
    if (!onTrack(s) && rng() < 0.7) return { type: 'undo' }; // wander a little, then come back
    const n = s.puzzle.size * s.puzzle.size;
    const ok = [...Array(n).keys()].filter((c) => checkMove(s.puzzle, s.path, c).ok);
    if (!ok.length) return { type: 'undo' };
    const right = s.puzzle.solution[s.path.length];
    if (onTrack(s) && ok.includes(right) && rng() < 0.8) return { type: 'place', cell: right };
    return { type: 'place', cell: pickOne(ok, rng) };
  },
  result: (s) => ({ solved: true, difficulty: s.puzzle.difficulty }),
  check(s, { prev }) {
    const { size, solution, shapes } = s.puzzle;
    const n = size * size;
    if (!prev) {
      if (new Set(solution).size !== n) return 'the solution does not visit every square once';
      for (let k = 1; k < n; k += 1) if (!neighbors(solution[k - 1], size).includes(solution[k])) return `the solution jumps at ${k + 1}`;
      if (solution.some((cell, k) => shapes[cell] !== k % 3)) return 'a shape is out of order';
      const { count, limited } = solve(s.puzzle, 2, 5_000_000);
      if (limited) return 'the uniqueness search ran out of budget';
      if (count !== 1) return `the puzzle has ${count} solutions`;
    }
    if (s.path.length === n && !isSolved(s.puzzle, s.path)) return 'checkMove accepted a full path that is not the solution';
    return null;
  },
};
