// Rules and FAQ content: short grouped lists. Difficulty numbers are read from the engine so they can never drift.
import { DIFFICULTIES, DIFFICULTY_ORDER, MAX_HINTS, RECENT_WINDOW_MS, SYMBOLS } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hours = RECENT_WINDOW_MS / 3600000;

export const difficultyLine = (c) => `${c.slots} slots, ${c.symbols} symbols, ${c.duplicates ? 'repeats allowed' : 'no repeats'}, ${c.guesses} guesses`;

export const FAQ_GROUPS = [
  { title: 'How to play', items: [
    'A secret code is hiding in the vault. Crack it before you run out of guesses.',
    'Fill every slot with a peg, then tap Submit guess.',
    'Each guess earns feedback pegs. Use them to narrow the code down.',
    'Crack it and the case is closed. Run out of guesses and the code is revealed.',
  ] },
  { title: 'Reading the feedback', items: [
    'Gold disc: a peg is the right symbol in the right slot (exact).',
    'Ivory ring: a peg is a right symbol in the wrong slot (misplaced).',
    'Faint dot: nothing matched for that peg.',
    'Feedback pegs never say which of your pegs earned them. That is the puzzle.',
    'A symbol the code holds once can earn only one feedback peg, however often you guess it.',
  ] },
  { title: 'Difficulty', items: DIFFICULTY_ORDER.map((id) => { const c = DIFFICULTIES[id]; return `${c.label} (${c.name}): ${difficultyLine(c)}.`; }) },
  { title: 'Pegs for everyone', items: [
    `Every peg has its own colour, letter and shape: ${SYMBOLS.map((s) => `${s.letter} ${s.name.toLowerCase()} ${s.shape}`).join(', ')}.`,
    'You can play by letter or shape alone. Colour is never the only clue.',
    'On a keyboard, press 1 to 8 or a peg letter to place it. Backspace removes, Enter submits.',
  ] },
  { title: 'Hints', items: [
    `Optional. Up to ${MAX_HINTS} hints in each case.`,
    'A hint either rules out one symbol that is not in the code, or reveals one slot.',
    'Hints are counted in the case file and never held against you.',
    'Revealed slots lock into your row so you can focus on the rest.',
  ] },
  { title: 'Fresh cases', items: [
    'Play any time, as many cases as you like. Every case is a new random code.',
    `Codes you played in the last ${hours} hours are skipped, so cases do not repeat.`,
    'Each case opens with a new vault dossier.',
    'Your case in progress is kept on this device. Home never loses your place.',
  ] },
  { title: 'Case file', items: [
    'Every guess, hint and deduction is logged during play and again in the final reveal.',
    'The case file also counts how many codes still fit your clues.',
  ] },
];

export const FAQ_QA = [
  ['Can the code repeat a peg?', 'On Detective, Inspector and Mastermind, yes. On Rookie, never.'],
  ['Why does my guess score fewer pegs than I expected?', 'Matches are paired one for one. If you guess a symbol three times and the code holds it once, only one peg is earned.'],
  ['Does the game save my progress?', 'The case you are on stays on this device until you finish it or start a new one.'],
  ['Can I switch difficulty mid case?', 'Go Home, then start a new case on another level. A fresh code is dealt.'],
];

export function renderFaq() {
  const groups = FAQ_GROUPS.map((g) => `<section class="faq-group"><h3>${esc(g.title)}</h3><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('');
  const qa = `<section class="faq-group"><h3>Questions</h3>${FAQ_QA.map(([q, a]) => `<details class="faq-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
  return groups + qa;
}
