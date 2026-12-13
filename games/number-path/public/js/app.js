// Number path UI. The rules and puzzles live in engine.js; this file draws the board and keeps the saved game.
// Screens: home (kit template), play (board, status, undo, restart, share). Daily puzzle first; practice is unlimited.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { SIZE, generate, dailySeed, dateKey, dayDiff, checkMove, isSolved, formatTime, shareText, nextStreak, neighbors } from './engine.js';

const LAUNCH = '2026-12-13'; // puzzle #1
const app = document.getElementById('app');
const saved = savedGame({ key: 'number-path', version: 1 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let game = null; // { mode, seed, date, puzzle, path, elapsed, startedAt, solved }
let tick = null;
let message = '';

const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'polyline']);
const h = (tag, attrs = {}, ...kids) => {
  const el = SVG_TAGS.has(tag) ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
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

const elapsedNow = () => game.elapsed + (game.solved ? 0 : (Date.now() - game.startedAt) / 1000);
const todayKey = () => dateKey();
const puzzleNo = (date) => dayDiff(LAUNCH, date) + 1;
const doneToday = () => readJson('numberpath.daily', {}).date === todayKey();

function persist() {
  if (!game) return;
  saved.save({ mode: game.mode, seed: game.seed, date: game.date, path: game.path, elapsed: elapsedNow(), solved: game.solved });
  game.startedAt = Date.now();
  game.elapsed = elapsedNow();
}

function startGame(mode, seedValue, date = null) {
  const puzzle = generate(seedValue);
  game = { mode, seed: seedValue, date, puzzle, path: [], elapsed: 0, startedAt: Date.now(), solved: false };
  message = '';
  persist();
}

function loadSaved() {
  const s = saved.load();
  if (!s) return false;
  game = { mode: s.mode, seed: s.seed, date: s.date, puzzle: generate(s.seed), path: s.path || [], elapsed: s.elapsed || 0, startedAt: Date.now(), solved: !!s.solved };
  return true;
}

function newPractice() {
  saved.clear();
  startGame('practice', Math.floor(Math.random() * 4294967296));
  go('play');
}

function todayGame() {
  const done = readJson('numberpath.daily', null);
  if (done?.date === todayKey()) {
    // Solved today: show the finished board, so the share text is there.
    startGame('daily', dailySeed(todayKey()), todayKey());
    game.path = game.puzzle.solution.slice();
    game.elapsed = done.seconds;
    game.solved = true;
    saved.clear();
  } else {
    saved.clear();
    startGame('daily', dailySeed(todayKey()), todayKey());
  }
  go('play');
}

function recordSolve() {
  const today = todayKey();
  if (game.mode !== 'daily' || readJson('numberpath.daily', {}).date === today) return;
  const seconds = Math.round(elapsedNow());
  writeJson('numberpath.daily', { date: today, seconds });
  writeJson('numberpath.streak', nextStreak(readJson('numberpath.streak', null), today));
}

function move(cell) {
  if (game.solved) return;
  const path = game.path;
  // Tapping the last cell steps back one move.
  if (path.length && path[path.length - 1] === cell) {
    path.pop();
    message = '';
    persist();
    return show('play');
  }
  const r = checkMove(game.puzzle, path, cell);
  if (!r.ok) {
    const clue = game.puzzle.clues[cell];
    message = {
      'not-adjacent': 'Step to a cell next to the last number.',
      used: 'That cell is already on the path. Tap the last cell to step back.',
      'wrong-number': `That cell is number ${clue}. Your next number is ${path.length + 1}.`,
      start: 'Start on number 1.',
    }[r.reason];
  } else {
    path.push(cell);
    message = '';
    if (path.length === game.puzzle.solution.length && isSolved(game.puzzle, path)) {
      game.solved = true;
      game.elapsed = elapsedNow();
      saved.clear();
      recordSolve();
      message = 'Solved.';
    } else persist();
  }
  show('play');
}

function undo() {
  if (game.solved || !game.path.length) return;
  game.path.pop();
  message = '';
  persist();
  show('play');
}

function restart() {
  if (game.solved) return;
  game.path = [];
  message = '';
  persist();
  show('play');
}

// The board: cells as buttons (44px+ tap targets), the path as a line, and step numbers on visited cells.
function board() {
  const { puzzle, path } = game;
  const size = puzzle.size;
  const step = new Map(path.map((c, k) => [c, k + 1]));
  const cells = [];
  for (let i = 0; i < size * size; i++) {
    const clue = puzzle.clues[i];
    const s = step.get(i);
    const shown = clue || s || '';
    const label = clue ? `number ${clue}` : s ? `step ${s}` : 'empty';
    cells.push(h('button', {
      type: 'button', class: `np-cell${clue ? ' is-clue' : ''}${s ? ' is-on' : ''}`,
      'aria-label': `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}, ${label}`,
      'data-cell': i, disabled: game.solved,
      onclick: () => move(i),
    }, h('span', { class: 'np-num' }, shown)));
  }
  // The path line through the centres of the visited cells.
  const pts = path.map((c) => `${(c % size) + 0.5},${Math.floor(c / size) + 0.5}`).join(' ');
  const svg = h('svg', { class: 'np-line', viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true', focusable: 'false' },
    path.length > 1 ? h('polyline', { points: pts }) : null);
  return h('div', { class: 'np-board', style: `--np-size:${size}` }, ...cells, svg);
}

function timerText() { return formatTime(elapsedNow()); }

function startTick() {
  clearInterval(tick);
  tick = setInterval(() => {
    const el = document.querySelector('[data-timer]');
    if (el && game && !game.solved) el.textContent = timerText();
    else if (!game) clearInterval(tick);
  }, 1000);
}

function shareButton() {
  const streak = readJson('numberpath.streak', null)?.count || 0;
  const text = shareText({ puzzleNo: puzzleNo(game.date), difficulty: game.puzzle.difficulty, seconds: game.elapsed, streak });
  return h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
      message = 'Copied. It shows your time, not the path.';
    } catch { message = 'Could not share. Copy the time by hand.'; }
    show('play');
  } }, 'Share result');
}

const screens = {
  home: () => {
    const resume = resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const done = doneToday();
    const streak = readJson('numberpath.streak', null)?.count || 0;
    const primary = resume || { label: done ? 'View today’s result' : 'Today’s puzzle', act: 'today' };
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Number path',
      tagline: 'Draw one path through every number, in order, from 1 to the end.',
      players: streak ? `Daily puzzle, ${streak}-day streak` : 'Daily puzzle, and practice',
      primary,
      secondary: [{ label: 'Practice puzzle', act: 'practice' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="today"]')?.addEventListener('click', todayGame);
    main.querySelector('[data-act="practice"]')?.addEventListener('click', newPractice);
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    return main;
  },
  play: () => {
    const modeLabel = game.mode === 'daily' ? `Puzzle #${puzzleNo(game.date)}` : 'Practice';
    const timer = h('span', { class: 'f-text np-timer', 'data-timer': '' }, timerText());
    const bar = h('div', { class: 'f-playbar np-bar' }, h('p', { class: 'f-text' }, `${modeLabel} · ${game.puzzle.difficulty}`), timer);
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !game.solved, roundOver: game.solved }),
      on: {
        home: () => { show('home'); stack.reset(); },
        newRound: newPractice,
        end: () => { saved.clear(); game = null; show('home'); stack.reset(); },
      },
    });
    const left = game.puzzle.solution.length - game.path.length;
    const status = game.solved
      ? h('p', { class: 'f-text np-status', role: 'status' }, `Solved in ${formatTime(game.elapsed)}.`)
      : h('p', { class: 'f-text np-status', role: 'status' }, message || `Next: number ${game.path.length + 1}. ${left} to go.`);
    const side = h('div', { class: 'f-pane f-pane--side stack' },
      status,
      game.solved ? h('div', { class: 'f-btn-row' }, shareButton(),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: newPractice }, 'Practice puzzle'))
        : h('div', { class: 'f-btn-row' },
          h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: undo, disabled: !game.path.length }, 'Undo'),
          h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: restart, disabled: !game.path.length }, 'Restart')),
      h('p', { class: 'f-help' }, game.solved ? 'Your path is saved on this device.' : 'Tap a cell to extend the path. Tap the last cell to step back.'));
    startTick();
    return h('main', { class: 'screen f-wrap--play np-play', id: 'main' },
      h('div', { class: 'f-wrap f-wrap--play np-layout' },
        h('div', { class: 'f-pane f-pane--lead' }, bar, board()),
        side));
  },
};

function show(name) {
  if (name === 'home') { game = null; clearInterval(tick); }
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
