// Word Ladder for the seeded playthrough harness (packages/playthrough). Each seed generates a ladder; the checks prove
// its par is the true shortest path and in range, and a bot climbs it through checkStep, sometimes wandering off and
// backing up.
import { generate, bfs, checkStep, isSolved, isWord, oneLetterApart, neighborsOf, hashString, PAR_MIN, PAR_MAX, DIFFICULTY } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

export default {
  name: 'word-ladder',
  stepCap: 2000,
  create(seed) {
    const puzzle = generate(hashString(seed));
    return { puzzle, path: [puzzle.start] };
  },
  isOver: (s) => isSolved(s.puzzle, s.path),
  apply(s, m) {
    if (m.type === 'undo') return { ...s, path: s.path.slice(0, -1) };
    const r = checkStep(s.path, m.word);
    if (!r.ok) throw new Error(`checkStep refused ${m.word}: ${r.reason}`);
    return { ...s, path: [...s.path, m.word] };
  },
  pick(s, rng) {
    const cur = s.path[s.path.length - 1];
    const ok = neighborsOf(cur).filter((w) => checkStep(s.path, w).ok);
    const route = bfs(cur, s.puzzle.end);
    const best = route && route[1];
    if (best && ok.includes(best) && rng() < 0.75) return { type: 'step', word: best };
    // Off the shortest route (its next word already used, or a long detour): back up more often than not.
    if (s.path.length > 1 && (!ok.length || !ok.includes(best) || s.path.length > 8) && rng() < 0.6) return { type: 'undo' };
    if (!ok.length) return { type: 'undo' };
    return { type: 'step', word: pickOne(ok, rng) };
  },
  result: (s) => ({ steps: s.path.length - 1, par: s.puzzle.par }),
  check(s, { prev }) {
    const { start, end, par, solution, difficulty } = s.puzzle;
    if (!prev) {
      if (!isWord(start) || !isWord(end) || start === end) return `bad ends ${start} to ${end}`;
      if (par < PAR_MIN || par > PAR_MAX || DIFFICULTY[par] !== difficulty) return `par ${par} is out of range or mislabelled`;
      if (solution[0] !== start || solution[solution.length - 1] !== end || solution.length - 1 !== par) return 'the stored solution does not match the par';
      if (solution.some((w, i) => !isWord(w) || (i && !oneLetterApart(solution[i - 1], w)))) return 'the stored solution is not a ladder';
      if (bfs(end, start).length - 1 !== par) return 'par differs read backwards, so it is not the shortest path';
    }
    if (s.path[0] !== start || new Set(s.path).size !== s.path.length) return 'the path lost its start or repeats a word';
    if (s.path.some((w, i) => !isWord(w) || (i && !oneLetterApart(s.path[i - 1], w)))) return 'the path holds a bad step';
    if (isSolved(s.puzzle, s.path) && s.path.length - 1 < par) return `solved in ${s.path.length - 1}, under par ${par}`;
    return null;
  },
};
