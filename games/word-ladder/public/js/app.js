// Word ladder UI. The rules and puzzles live in engine.js; this file draws the ladder and keeps the saved game.
// Screens: home (kit template), play (start and end words, the ladder so far, a word box, undo, restart, share).
// The daily puzzle comes first; practice is unlimited.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { LEN, generate, dailySeed, dateKey, dayDiff, checkStep, isSolved, shareText, nextStreak } from './engine.js';

const LAUNCH = '2026-12-13'; // puzzle #1
const app = document.getElementById('app');
const saved = savedGame({ key: 'word-ladder', version: 1 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let game = null; // { mode, seed, date, puzzle, path, solved }
let message = '';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => game !== null && !game.solved });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New practice puzzle', end: 'End puzzle' } };

const todayKey = () => dateKey();
const puzzleNo = (date) => dayDiff(LAUNCH, date) + 1;
const doneToday = () => readJson('wordladder.daily', {}).date === todayKey();

function persist() {
  if (!game) return;
  saved.save({ mode: game.mode, seed: game.seed, date: game.date, path: game.path, solved: game.solved });
}

function startGame(mode, seedValue, date = null) {
  const puzzle = generate(seedValue);
  game = { mode, seed: seedValue, date, puzzle, path: [puzzle.start], solved: false };
  message = '';
  persist();
}

function loadSaved() {
  const s = saved.load();
  if (!s) return false;
  game = { mode: s.mode, seed: s.seed, date: s.date, puzzle: generate(s.seed), path: s.path || [], solved: !!s.solved };
  if (!game.path.length) game.path = [game.puzzle.start];
  return true;
}

function newPractice() {
  saved.clear();
  startGame('practice', Math.floor(Math.random() * 4294967296));
  go('play');
}

function todayGame() {
  const done = readJson('wordladder.daily', null);
  saved.clear();
  if (done?.date === todayKey()) {
    // Solved today: show the player's own finished ladder, so the steps and share text are theirs.
    // Saves from before this kept no path; those fall back to the built-in ladder.
    startGame('daily', dailySeed(todayKey()), todayKey());
    const own = Array.isArray(done.path) && isSolved(game.puzzle, done.path) ? done.path : null;
    game.path = own ? done.path.slice() : game.puzzle.solution.slice();
    game.solved = true;
    saved.clear();
  } else {
    startGame('daily', dailySeed(todayKey()), todayKey());
  }
  go('play');
}

function recordSolve() {
  const today = todayKey();
  if (game.mode !== 'daily' || readJson('wordladder.daily', {}).date === today) return;
  const steps = game.path.length - 1;
  writeJson('wordladder.daily', { date: today, steps, par: game.puzzle.par, path: game.path.slice() });
  writeJson('wordladder.streak', nextStreak(readJson('wordladder.streak', null), today));
}

function submit(word) {
  if (game.solved) return;
  const w = (word || '').replace(/\s+/g, '').toLowerCase();
  const r = checkStep(game.path, w);
  if (!r.ok) {
    const cur = game.path[game.path.length - 1];
    message = {
      length: `Words have ${LEN} letters.`,
      'not-a-word': `“${w}” is not in the word list.`,
      repeat: `“${w}” is already on the ladder.`,
      'not-one-letter': `Change exactly one letter from ${cur.toUpperCase()}.`,
    }[r.reason];
    show('play', { keepInput: w });
    return;
  }
  game.path.push(w);
  message = '';
  if (isSolved(game.puzzle, game.path)) {
    game.solved = true;
    saved.clear();
    recordSolve();
    message = '';
  } else persist();
  show('play');
}

function undo() {
  if (game.solved || game.path.length < 2) return;
  game.path.pop();
  message = '';
  persist();
  show('play');
}

function restart() {
  if (game.solved) return;
  game.path = [game.puzzle.start];
  message = '';
  persist();
  show('play');
}

// The ladder so far: one row per word, with the letter that changed in each step picked out.
function ladder() {
  const path = game.path;
  const rows = path.map((w, k) => {
    let changed = -1;
    if (k > 0) for (let i = 0; i < LEN; i++) if (w[i] !== path[k - 1][i]) changed = i;
    const letters = [...w].map((L, i) => h('span', { class: i === changed ? 'wl-letter is-changed' : 'wl-letter' }, L.toUpperCase()));
    return h('li', { class: 'wl-rung' + (k === path.length - 1 ? ' is-current' : '') }, h('span', { class: 'wl-step', 'aria-hidden': 'true' }, k), h('span', { class: 'wl-word', 'aria-label': `${w}` }, letters));
  });
  return h('ol', { class: 'wl-ladder', 'aria-label': 'Your ladder' }, rows);
}

function wordForm(initial = '') {
  const input = h('input', {
    class: 'wl-input', id: 'wl-word', name: 'word', type: 'text', autocomplete: 'off',
    autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', inputmode: 'text', value: initial,
    placeholder: 'Next word', 'aria-label': 'Next word, four letters', required: true,
  });
  // Strip spaces (a pasted " LOOP ") first, then cap the length, so a pasted word is never cut short by its own spaces.
  input.addEventListener('input', () => {
    const v = input.value.replace(/\s+/g, '').slice(0, LEN);
    if (v !== input.value) input.value = v;
  });
  const form = h('form', { class: 'wl-form', id: 'wl-form', onsubmit: (e) => { e.preventDefault(); submit(input.value); } },
    input,
    h('button', { type: 'submit', class: 'f-btn f-btn--primary wl-submit' }, 'Next word'));
  return form;
}

function shareButton() {
  const streak = readJson('wordladder.streak', null)?.count || 0;
  const text = shareText({ puzzleNo: puzzleNo(game.date), steps: game.path.length - 1, parSteps: game.puzzle.par, streak });
  return h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
      message = 'Copied. Your share text has no words in it.';
    } catch { message = 'Could not share. Copy the score by hand.'; }
    show('play');
  } }, 'Share result');
}

const screens = {
  home: () => {
    const resume = resumeAction(saved, { label: 'Resume ladder', note: 'Pick up where you left off.' });
    const done = doneToday();
    const streak = readJson('wordladder.streak', null)?.count || 0;
    const primary = resume || { label: done ? 'View today’s result' : 'Today’s ladder', act: 'today' };
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Word ladder',
      tagline: 'Change one letter at a time, from one word to another. Every step must be a real word.',
      players: streak ? `Daily ladder, ${streak}-day streak` : 'Daily ladder, and practice',
      primary,
      secondary: [{ label: 'Practice ladder', act: 'practice' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="today"]')?.addEventListener('click', todayGame);
    main.querySelector('[data-act="practice"]')?.addEventListener('click', newPractice);
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    return main;
  },
  play: (opts = {}) => {
    const p = game.puzzle;
    const steps = game.path.length - 1;
    const modeLabel = game.mode === 'daily' ? `Ladder #${puzzleNo(game.date)}` : 'Practice';
    const bar = h('div', { class: 'f-playbar wl-bar' }, h('p', { class: 'f-text' }, `${modeLabel} · ${p.difficulty}`), h('p', { class: 'f-text wl-par' }, `Par ${p.par}`));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !game.solved, roundOver: game.solved }),
      on: {
        home: () => { show('home'); stack.reset(); },
        newRound: newPractice,
        end: () => { saved.clear(); game = null; show('home'); stack.reset(); },
      },
    });
    const ends = h('p', { class: 'f-text wl-ends' },
      h('span', { class: 'f-sr-only' }, 'From '),
      h('strong', { class: 'wl-end-word' }, p.start.toUpperCase()),
      h('span', { class: 'wl-arrow', 'aria-hidden': 'true' }, '\u2192'),
      h('span', { class: 'f-sr-only' }, ' to '),
      h('strong', { class: 'wl-end-word' }, p.end.toUpperCase()));
    const solvedLine = `Solved in ${steps} step${steps === 1 ? '' : 's'} (par ${p.par}${steps > p.par ? `, +${steps - p.par}` : ''}).`;
    const status = game.solved
      ? h('p', { class: 'f-text wl-status', role: 'status' }, message ? `${solvedLine} ${message}` : solvedLine)
      : h('p', { class: 'f-text wl-status', role: 'status' }, message || `Change one letter. ${steps} step${steps === 1 ? '' : 's'} so far.`);
    const controls = game.solved
      ? h('div', { class: 'f-btn-row' }, shareButton(),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: newPractice }, 'Practice ladder'))
      : h('div', { class: 'f-btn-row' },
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: undo, disabled: steps === 0 }, 'Undo'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: restart, disabled: steps === 0 }, 'Restart'));
    const side = h('div', { class: 'f-pane f-pane--side stack' },
      ends, status,
      game.solved ? null : wordForm(opts.keepInput || ''),
      controls,
      h('p', { class: 'f-help' }, game.solved ? 'Your ladder is saved on this device. Share text has no words in it.' : 'No hints. Undo takes back the last word.'));
    const lead = h('div', { class: 'f-pane f-pane--lead' }, bar, ladder());
    queueMicrotask(() => { if (!game.solved) document.getElementById('wl-word')?.focus({ preventScroll: true }); });
    return h('main', { class: 'screen f-wrap--play wl-play', id: 'main' },
      h('div', { class: 'f-wrap f-wrap--play wl-layout' }, lead, side));
  },
};

function show(name, opts) {
  if (name === 'home') game = null;
  app.replaceChildren(screens[name](opts));
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
