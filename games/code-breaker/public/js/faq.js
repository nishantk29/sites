// How to play and the FAQ. Level numbers are read from the engine so they can never drift.
import { LEVELS, LEVEL_ORDER, MAX_HINTS, CARS } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Button names are written **like this** in the text below and shown in bold.
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

export const HOW_TO_PLAY = {
  goal: 'Put the freight cars in their secret order before the yard runs out of trains.',
  steps: [
    'You play alone, on one phone.',
    'Tap **Start game**. Your cars are waiting behind the engine in a jumbled order.',
    'Tap a car, then tap another, to swap them. On a keyboard, the left and right arrows move the car you are on.',
    'Tap **Send the train**. The signal box counts three things and tells you.',
    'In place: how many cars are exactly where they belong.',
    'Move forward: how many cars belong nearer the engine. Move back: how many belong nearer the tail.',
    'The counts never say which car is which. Change the order and send again to find out.',
    'Get every car in place to win.',
  ],
  example: 'For example, the secret order is Coal, Milk, Post, Logs and you send Coal, Post, Logs, Milk. Coal is in place. Post and Logs both belong one place further back, so two move back. Milk belongs nearer the engine, so one moves forward.',
};

export const FAQ_GROUPS = [
  { title: 'Working it out', items: [
    'Swap just two cars and send again. How the counts change tells you about those two.',
    'If nothing is in place, no car belongs where you put it.',
    'Under each sent train you can see how many orders still fit everything you have learned.',
    'You cannot send the same order twice, so no train is ever wasted on a repeat.',
  ] },
  { title: 'Tips', items: [
    `You get up to ${MAX_HINTS} tips in each game. You don't have to use them.`,
    'A tip couples one car into its right place and pins it there.',
  ] },
  { title: 'The cars', items: [
    `Each car has its own name, letter, shape and color: ${CARS.map((c) => `${c.letter} ${c.name}`).join(', ')}.`,
    'So you can play by name, letter or shape if colors are hard to tell apart.',
  ] },
];

FAQ_GROUPS.push({ title: 'Playing', items: [
  'Play as many games as you like. Each one has a new secret order.',
  'Your game stays on this device. Going home never loses it.',
] });

export const LEVEL_HEAD = ['Level', 'Cars', 'Trains'];
export const LEVEL_ROWS = LEVEL_ORDER.map((id) => [LEVELS[id].name, String(LEVELS[id].cars), String(LEVELS[id].sends)]);

export const FAQ_QA = [
  ['Is my game saved?', 'Yes. It stays on this device until you finish it or start a new one.'],
  ['Can I change the level?', 'Yes. Pick a level under the buttons before your first train, or after a game ends.'],
  ['Is there a new puzzle each day?', 'No. Play as many as you like, whenever you like.'],
];

// The How to play page (public/help.html). scripts/build-help.mjs writes it into the page, and test/help.test.js
// fails when that file is stale.
export function renderHelpPage() {
  const head = `    <tr>${LEVEL_HEAD.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr>`;
  const rows = LEVEL_ROWS.map((r) => `    <tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('\n');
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
    <h2>Levels</h2>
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
