// How to play, the rules and the FAQ: short grouped lists. Level numbers are read from the engine so they can never drift.
import { DIFFICULTIES, DIFFICULTY_ORDER, MAX_HINTS, RECENT_WINDOW_MS, SYMBOLS } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Button names are written **like this** in the text below and shown in bold.
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const hours = RECENT_WINDOW_MS / 3600000;

export const difficultyLine = (c) => `${c.slots} slots, ${c.symbols} kinds of peg, ${c.duplicates ? 'repeats allowed' : 'no repeats'}, ${c.guesses} guesses`;

// Read out loud before the first case: the goal, who plays, one round in steps, an example.
export const HOW_TO_PLAY = {
  goal: 'Work out the secret code before you run out of guesses.',
  steps: [
    'You play alone, on one phone.',
    'Pick a rank and tap **Start new case**. The game hides a code of 4 pegs (5 on Mastermind).',
    'Tap a peg to put it in the next empty slot. To change a slot, tap it, then tap a peg.',
    'When every slot is full, tap **Check guess**.',
    'Read the dots beside your row. A solid dot means one peg is right and in the right slot. A ring means one peg is in the code but in the wrong slot.',
    'Use the dots to make a better guess. Stuck? Tap **Hint**.',
    'Get every slot right to win. If you use up your guesses, the game shows you the code.',
  ],
  example: 'For example, the code is R G B Y and you guess R B P P. You get one solid dot for R and one ring for B. The two faint dots mean P is not in the code.',
};

export const FAQ_GROUPS = [
  { title: 'Reading the dots', items: [
    'Solid dot: one of your pegs is right and in the right slot.',
    'Ring: one of your pegs is in the code, but in the wrong slot.',
    'Faint dot: one of your pegs does not match.',
    'The dots never say which peg they belong to. Working that out is the puzzle.',
    'Each peg in the code matches only once. If the code has one R and you guess R three times, R earns one dot at most.',
  ] },
  { title: 'Telling pegs apart', items: [
    `Each peg has its own color, letter and shape: ${SYMBOLS.map((s) => `${s.letter} ${s.name.toLowerCase()} ${s.shape}`).join(', ')}.`,
    'So you can play by letter or shape if the colors are hard to tell apart.',
    'On a keyboard, press 1 to 8 or a peg\'s letter to place it. Backspace removes the last peg and Enter checks your guess.',
  ] },
  { title: 'Hints', items: [
    `You get up to ${MAX_HINTS} hints in each case. You don't have to use them.`,
    'A hint either tells you one peg that is not in the code, or fills in one slot for you.',
    'Hints show up in the case file, but they never count against you.',
    'A slot filled by a hint is locked, so you can focus on the rest.',
  ] },
  { title: 'New cases', items: [
    'Play as many cases as you like. Each one has a new random code.',
    `A code you played in the last ${hours} hours won't come up again.`,
    'Each case starts with a new vault and a short story.',
    'Your case in progress stays on this device. Going home never loses it.',
  ] },
  { title: 'Case file', items: [
    'The case file lists every guess and hint, with what each one tells you.',
    'It also shows how many codes still fit your clues.',
  ] },
];

// The ranks table: one row per rank, read from the engine.
export const RANK_HEAD = ['Rank', 'Slots', 'Kinds of peg', 'Repeats', 'Guesses'];
export const RANK_ROWS = DIFFICULTY_ORDER.map((id) => {
  const c = DIFFICULTIES[id];
  return [`${c.name} (${c.label.toLowerCase()})`, String(c.slots), String(c.symbols), c.duplicates ? 'Yes' : 'No', String(c.guesses)];
});

export const FAQ_QA = [
  ['Can the code use the same peg twice?', 'Yes on Detective, Inspector and Mastermind. Never on Rookie.'],
  ['Why did my guess get fewer dots than I expected?', 'Each peg in the code matches only once. If you guess R three times and the code has one R, you get one dot for it.'],
  ['Is my case saved?', 'Yes. The case you are on stays on this device until you finish it or start a new one.'],
  ['Can I change rank in the middle of a case?', 'Tap Code Breaker at the top to go home. Pick another rank and tap **Start new case**. You get a new code.'],
];

// The How to play page (public/help.html). scripts/build-help.mjs writes it into the page, and test/help.test.js
// fails when that file is stale.
export function renderHelpPage() {
  const head = `    <tr>${RANK_HEAD.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr>`;
  const rows = RANK_ROWS.map((r) => `    <tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('\n');
  const groups = FAQ_GROUPS.map((g) => `  <section class="f-textpage__section">
    <h2>${esc(g.title)}</h2>
    <ul class="f-rules">
${g.items.map((i) => `      <li>${fmt(i)}</li>`).join('\n')}
    </ul>
  </section>`);
  const qa = FAQ_QA.map(([q, a]) => `        <details><summary>${esc(q)}</summary><p>${fmt(a)}</p></details>`).join('\n');
  return `  <h1>How to play</h1>
  <p class="f-textpage__lede">${fmt(HOW_TO_PLAY.goal)}</p>
  <section class="f-textpage__section">
    <h2>Steps</h2>
    <ol class="f-rules">
${HOW_TO_PLAY.steps.map((s) => `      <li>${fmt(s)}</li>`).join('\n')}
    </ol>
    <p>${fmt(HOW_TO_PLAY.example)}</p>
  </section>
  <section class="f-textpage__section">
    <h2>Ranks</h2>
    <div class="f-table-wrap"><table class="f-table">
      <thead>
${head}
      </thead>
      <tbody>
${rows}
      </tbody>
    </table></div>
  </section>
${groups.join('\n')}
  <section class="f-textpage__section">
    <h2>Questions</h2>
    <div class="f-faq">
${qa}
    </div>
  </section>

  <p><a class="f-btn f-btn--primary" href="/">Back to the game</a></p>`;
}
