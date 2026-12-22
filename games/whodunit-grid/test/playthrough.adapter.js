// Whodunit Grid for the seeded playthrough harness (packages/playthrough). Each seed generates a case; the checks prove
// the clues allow exactly one placement and that it is the stored answer, and a bot plays it by marking suspects
// (sometimes in the wrong cell, then clearing the mistakes) until isSolved says it is done.
import { generate, countSolutions, holds, adjacency, isSolved, rate, SIZE } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

const N = SIZE * SIZE;

export default {
  name: 'whodunit-grid',
  stepCap: 500,
  create: (seed) => ({ puzzle: generate(seed), marks: Array(N).fill(null) }),
  isOver: (s) => isSolved(s.puzzle, s.marks),
  apply(s, m) {
    const marks = s.marks.slice();
    if (m.type === 'clear') marks[m.cell] = null;
    else {
      if (marks[m.cell] !== null) throw new Error(`cell ${m.cell} is taken`);
      marks[m.cell] = m.suspect;
    }
    return { ...s, marks };
  },
  pick(s, rng) {
    const { solution } = s.puzzle;
    const placed = (k) => s.marks.indexOf(k);
    const todo = [0, 1, 2, 3, 4].filter((k) => placed(k) < 0);
    if (!todo.length || rng() < 0.1) {
      const wrong = [0, 1, 2, 3, 4].filter((k) => placed(k) >= 0 && placed(k) !== solution[k]);
      if (wrong.length) return { type: 'clear', cell: placed(pickOne(wrong, rng)) };
    }
    const k = todo.length ? todo[0] : 0;
    if (!todo.length) return { type: 'clear', cell: placed(k) };
    const free = [...Array(N).keys()].filter((c) => s.marks[c] === null);
    const cell = !free.includes(solution[k]) || rng() < 0.3 ? pickOne(free, rng) : solution[k];
    return { type: 'mark', cell, suspect: k };
  },
  result: (s) => ({ solved: true, difficulty: s.puzzle.difficulty }),
  check(s, { prev }) {
    const { rooms, clues, solution, names, roomNames, text, difficulty } = s.puzzle;
    if (!prev) {
      if (new Set(solution.map((c) => Math.floor(c / SIZE))).size !== SIZE || new Set(solution.map((c) => c % SIZE)).size !== SIZE) return 'the answer shares a row or a column';
      const adj = adjacency(rooms);
      const bad = clues.find((c) => !holds(c, solution, 0, rooms, adj));
      if (bad) return `clue ${JSON.stringify(bad)} is false for the answer`;
      const ways = countSolutions(rooms, clues, 3);
      if (ways !== 1) return `the clues allow ${ways} placements`;
      if (new Set(names).size !== 5 || new Set(roomNames).size !== 5) return 'names or rooms repeat';
      if (text.length !== clues.length || text.some((t) => !t)) return 'a clue has no text';
      if (rate(clues, rooms) !== difficulty) return 'the difficulty label is stale';
    }
    const filled = s.marks.filter((m) => m !== null);
    if (new Set(filled).size !== filled.length) return 'a suspect is marked twice';
    const right = [0, 1, 2, 3, 4].every((k) => s.marks[solution[k]] === k);
    if (right !== isSolved(s.puzzle, s.marks)) return `isSolved says ${!right} for a board that is ${right ? '' : 'not '}the answer`;
    return null;
  },
};
