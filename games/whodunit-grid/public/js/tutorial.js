// The guided first puzzle: 3 x 3 plan, two suspects, four clues. One answer (checked in test/clues.test.js).
import { clueText } from './engine.js';

export const TUTORIAL = (() => {
  const names = ['Ada', 'Bram'], roomNames = ['Library', 'Kitchen', 'Cellar'];
  const clues = [{ t: 'in', a: 0, v: 1 }, { t: 'wall', a: 0 }, { t: 'col', a: 1, v: 2 }, { t: 'above', a: 1, b: 0 }];
  return { n: 3, rooms: [0, 0, 0, 1, 1, 1, 2, 2, 2], roomNames, names, clues, solution: [3, 2], level: 'tutorial', text: clues.map((c) => clueText(c, names, roomNames)) };
})();

// Each step: the prompt, and when it is done (the placed cells, what the player has tapped, whether all clues hold, solved).
export const STEPS = [
  { text: 'Place every suspect so that every clue holds. Start with clue 1: tap a square in the Kitchen, then choose Ada.', done: (c) => c[0] != null && TUTORIAL.rooms[c[0]] === 1 },
  { text: 'Clue 1 now shows a tick, so it holds. Clue 2 puts Ada on an outside wall. Move her to an edge square of the Kitchen. The centre square breaks the clue; try it and read why.', done: (c) => c[0] === 3 || c[0] === 5 },
  { text: 'Tap clue 3 to light up the part of the plan it talks about.', done: (c, t) => !!t.clueTapped },
  { text: 'Now place Bram: column 3, and above Ada. No two suspects may share a row or a column, which decides where Ada has to stand.', done: (c, t, ok) => c[0] != null && c[1] != null && ok },
  { text: 'All four clues show a tick. Press Check.', done: (c, t, ok, solved) => solved },
];
