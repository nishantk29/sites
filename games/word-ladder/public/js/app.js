// Word ladder UI. The rules and puzzles live in engine.js; this file draws the ladder and keeps the saved game.
// Screens: home (kit template), play (the word to reach, the current word as four tiles, a letter pad, the ladder so far).
// A step is two taps: the letter to change, then its new letter. No phone keyboard ever opens.
// The daily puzzle comes first; practice is unlimited.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { LEN, generate, dailySeed, dateKey, dayDiff, checkStep, isSolved, shareText, nextStreak, hintStep, changedAt } from './engine.js';

const LAUNCH = '2026-12-13'; // puzzle #1
const app = document.getElementById('app');
const saved = savedGame({ key: 'word-ladder', version: 1 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let game = null; // { mode, seed, date, puzzle, path, solved, hints }
let message = '';
let picked = null; // which of the four letters is about to change
let shake = false; // one-shot: the last try was refused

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
  saved.save({ mode: game.mode, seed: game.seed, date: game.date, path: game.path, solved: game.solved, hints: game.hints });
}

function startGame(mode, seedValue, date = null) {
  const puzzle = generate(seedValue);
  game = { mode, seed: seedValue, date, puzzle, path: [puzzle.start], solved: false, hints: 0 };
  message = '';
  picked = null;
  persist();
}

function loadSaved() {
  const s = saved.load();
  if (!s) return false;
  game = { mode: s.mode, seed: s.seed, date: s.date, puzzle: generate(s.seed), path: s.path || [], solved: !!s.solved, hints: s.hints || 0 };
  message = '';
  picked = null;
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
    game.hints = done.hints || 0;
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
  writeJson('wordladder.daily', { date: today, steps, par: game.puzzle.par, path: game.path.slice(), hints: game.hints });
  writeJson('wordladder.streak', nextStreak(readJson('wordladder.streak', null), today));
}

function submit(w) {
  const r = checkStep(game.path, w);
  if (!r.ok) {
    message = r.reason === 'repeat' ? `${w.toUpperCase()} is already on your ladder.` : `${w.toUpperCase()} is not in the word list.`;
    shake = true;
    show('play');
    shake = false;
    return;
  }
  game.path.push(w);
  message = '';
  picked = null;
  if (isSolved(game.puzzle, game.path)) {
    game.solved = true;
    saved.clear();
    recordSolve();
    show('play');
    window.scrollTo(0, 0);
    return;
  }
  persist();
  show('play');
}

const current = () => game.path[game.path.length - 1];

function pick(i) {
  if (game.solved) return;
  picked = i;
  message = '';
  show('play');
}

// A letter from the pad or the keyboard: it replaces the picked letter and, if that makes a word, takes the step.
function type(letter) {
  if (game.solved) return;
  if (picked === null) {
    message = 'First tap the letter you want to change.';
    show('play');
    return;
  }
  const cur = current();
  if (cur[picked] === letter) return;
  submit(cur.slice(0, picked) + letter + cur.slice(picked + 1));
}

// Hint works in two presses: first it points at the letter to change, then it takes the step. Each press counts.
function hint() {
  if (game.solved) return;
  const next = hintStep(game.path, game.puzzle.end);
  if (!next) {
    message = 'No way through from here. Undo a step or two.';
    show('play');
    return;
  }
  const at = changedAt(current(), next);
  game.hints += 1;
  if (picked === at && game.pointed === current()) { submit(next); return; }
  game.pointed = current();
  picked = at;
  message = 'Change this letter. Hint again takes the step.';
  persist();
  show('play');
}

function undo() {
  if (game.solved || game.path.length < 2) return;
  game.path.pop();
  message = '';
  picked = null;
  persist();
  show('play');
}

function restart() {
  if (game.solved) return;
  game.path = [game.puzzle.start];
  message = '';
  picked = null;
  persist();
  show('play');
}

addEventListener('keydown', (e) => {
  if (!game || game.solved || !document.querySelector('.wl-pad') || document.querySelector('dialog[open], :popover-open') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); type(e.key.toLowerCase()); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    pick(picked === null ? 0 : (picked + (e.key === 'ArrowRight' ? 1 : LEN - 1)) % LEN);
  } else if (e.key === 'Backspace') { e.preventDefault(); undo(); }
});

// A word as four letters. `changed` is the position picked out; letters already matching the target are marked too.
function letters(w, changed = -1) {
  return [...w].map((L, i) => h('span', { class: i === changed ? 'wl-letter is-changed' : 'wl-letter' }, L.toUpperCase()));
}

// The current word, big: four buttons. A letter that already matches the word to reach is filled in.
function currentWord() {
  const cur = current();
  const end = game.puzzle.end;
  const tiles = [...cur].map((L, i) => h('button', {
    type: 'button', 'data-focus': `tile-${i}`,
    class: 'wl-tile' + (L === end[i] ? ' is-home' : '') + (picked === i ? ' is-picked' : ''),
    'aria-pressed': picked === i ? 'true' : 'false',
    'aria-label': `Letter ${i + 1}, ${L.toUpperCase()}${L === end[i] ? ', in place' : ''}`,
    disabled: game.solved,
    onclick: () => pick(i),
  }, L.toUpperCase()));
  return h('div', { class: 'wl-current' + (shake ? ' is-wrong' : ''), role: 'group', 'aria-label': `Your word is ${cur.toUpperCase()}` }, tiles);
}

function pad() {
  return h('div', { class: 'wl-keys', role: 'group', 'aria-label': 'Letters' },
    [...'abcdefghijklmnopqrstuvwxyz'].map((L) => h('button', { type: 'button', class: 'wl-key', 'data-focus': `key-${L}`, onclick: () => type(L) }, L.toUpperCase())));
}

// The words already on the ladder, newest at the top and the start word at the foot, like rungs climbed.
function ladder() {
  const path = game.path;
  const upto = game.solved ? path.length : path.length - 1;
  if (upto < 1) return null;
  const rows = path.slice(0, upto).map((w, k) => h('li', { class: 'wl-rung' },
    h('span', { class: 'wl-step', 'aria-hidden': 'true' }, k === 0 ? 'Start' : k),
    h('span', { class: 'wl-word', 'aria-label': w }, letters(w, k > 0 ? changedAt(path[k - 1], w) : -1)))).reverse();
  return h('ol', { class: 'wl-ladder', reversed: true, 'aria-label': 'Your ladder' }, rows);
}

function shareButton() {
  const streak = readJson('wordladder.streak', null)?.count || 0;
  const text = shareText({ puzzleNo: puzzleNo(game.date), steps: game.path.length - 1, parSteps: game.puzzle.par, streak, hints: game.hints });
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
  play: () => {
    const p = game.puzzle;
    const steps = game.path.length - 1;
    const modeLabel = game.mode === 'daily' ? `Ladder #${puzzleNo(game.date)}` : 'Practice';
    const bar = h('div', { class: 'f-playbar wl-bar' }, h('p', { class: 'f-text' }, `${modeLabel}, ${p.difficulty.toLowerCase()}`), h('p', { class: 'f-text wl-par' }, `Par ${p.par}`));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !game.solved, roundOver: game.solved }),
      on: {
        home: () => { show('home'); stack.reset(); },
        newRound: newPractice,
        end: () => { saved.clear(); game = null; show('home'); stack.reset(); },
      },
    });
    const goal = h('p', { class: 'wl-goal' },
      h('span', { class: 'wl-goal__label' }, game.solved ? 'You reached' : 'Reach'),
      h('strong', { class: 'wl-end-word', 'aria-label': p.end.toUpperCase() }, [...p.end].map((L) => h('span', { 'aria-hidden': 'true' }, L.toUpperCase()))));
    const solvedLine = `Solved in ${steps} step${steps === 1 ? '' : 's'} (par ${p.par}${steps > p.par ? `, +${steps - p.par}` : ''}).`;
    const used = game.hints ? ` ${game.hints} hint${game.hints === 1 ? '' : 's'} used.` : '';
    const status = h('p', { class: 'f-text wl-status', role: 'status', 'aria-live': 'polite' },
      game.solved ? `${solvedLine}${used}${message ? ` ${message}` : ''}`
        : message || (picked !== null ? 'Now choose its new letter.' : steps ? `${steps} step${steps === 1 ? '' : 's'} so far.` : 'Tap the letter you want to change.'));
    const board = h('div', { class: 'wl-board' }, goal, status, currentWord());
    const controls = game.solved
      ? h('div', { class: 'wl-pad' },
        h('div', { class: 'wl-actions' }, shareButton(), h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: newPractice }, 'Practice ladder')),
        steps > p.par ? h('p', { class: 'f-text wl-best' }, `One way in ${p.par}: ${p.solution.map((w) => w.toUpperCase()).join(', ')}.`) : null)
      : h('div', { class: 'wl-pad' }, pad(),
        h('div', { class: 'wl-actions' },
          h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: undo, disabled: steps === 0, 'data-focus': 'undo' }, 'Undo'),
          h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: hint, 'data-focus': 'hint' }, 'Hint'),
          h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: restart, disabled: steps === 0 }, 'Restart')));
    return h('main', { class: 'screen f-wrap--play wl-play', id: 'main' },
      h('div', { class: 'f-wrap wl-layout' }, bar, h('div', { class: 'wl-table' + (game.solved ? ' is-solved' : '') }, board, controls, ladder())));
  },
};

// Redraw, keeping keyboard focus on the same control and the scroll where it was.
function show(name) {
  if (name === 'home') game = null;
  const keep = document.activeElement?.dataset?.focus;
  app.replaceChildren(screens[name]());
  if (keep) document.querySelector(`[data-focus="${keep}"]:not(:disabled)`)?.focus({ preventScroll: true });
}
function go(name) {
  show(name);
  window.scrollTo(0, 0);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
