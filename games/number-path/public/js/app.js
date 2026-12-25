// Threestep UI. The rules and puzzles live in engine.js; this file draws the ground and keeps the saved game.
// Screens: home (kit template) and play. Draw by dragging from the start, tap square by square, or use the arrow keys.
// The board is built once per puzzle and then only updated, so a drag is never interrupted.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { calm } from './motion.js';
import { LEVELS, LEVEL_NAMES, DAILY_LEVEL, SHAPES, generate, dailySeed, dateKey, dayDiff, checkMove, isSolved, hint, formatTime, shareText, nextStreak } from './engine.js';

const LAUNCH = '2026-12-13'; // puzzle #1
const app = document.getElementById('app');
const saved = savedGame({ key: 'number-path', version: 2 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let game = null; // { mode, level, seed, date, puzzle, path, elapsed, startedAt, solved, hints }
let tick = null;
let message = '';

let view = null; // the play screen's live parts, updated in place
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'polyline', 'circle', 'rect', 'path', 'line', 'g']);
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
  saved.save({ mode: game.mode, level: game.level, hints: game.hints, seed: game.seed, date: game.date, path: game.path, elapsed: elapsedNow(), solved: game.solved });
  game.startedAt = Date.now();
  game.elapsed = elapsedNow();
}

const lastLevel = () => (LEVELS[store.getItem('numberpath.level')] ? store.getItem('numberpath.level') : DAILY_LEVEL);
const fresh = (mode, level, seed, date) => {
  const puzzle = generate(seed, level);
  return { mode, level, seed, date, puzzle, path: [puzzle.start], elapsed: 0, startedAt: Date.now(), solved: false, hints: 0 };
};

function startGame(mode, level, seed, date = null) {
  game = fresh(mode, level, seed, date);
  message = '';
  persist();
}

function loadSaved() {
  const s = saved.load();
  if (!s) return false;
  game = { ...fresh(s.mode, s.level, s.seed, s.date), elapsed: s.elapsed || 0, solved: !!s.solved, hints: s.hints || 0 };
  if (s.path?.length) game.path = s.path;
  return true;
}

function newPractice(level = lastLevel(), push = true) {
  saved.clear();
  store.setItem('numberpath.level', level);
  startGame('practice', level, Math.floor(Math.random() * 4294967296));
  if (push) go('play');
  else show('play');
}

function todayGame() {
  const done = readJson('numberpath.daily', null);
  saved.clear();
  startGame('daily', DAILY_LEVEL, dailySeed(todayKey()), todayKey());
  if (done?.date === todayKey()) {
    // Solved today: show the finished board, so the share text is there.
    Object.assign(game, { path: game.puzzle.solution.slice(), elapsed: done.seconds, hints: done.hints || 0, solved: true });
    saved.clear();
  }
  go('play');
}

function recordSolve() {
  const today = todayKey();
  if (game.mode !== 'daily' || game.date !== today || readJson('numberpath.daily', {}).date === today) return;
  writeJson('numberpath.daily', { date: today, seconds: Math.round(game.elapsed), hints: game.hints });
  writeJson('numberpath.streak', nextStreak(readJson('numberpath.streak', null), today));
}

const WHY = {
  wall: 'A wall is in the way.',
  early: 'The flag comes last.',
  'not-adjacent': 'Move to a square beside your last one.',
  used: 'That square is already on your path. Tap it to go back to it.',
};
const nextShape = () => SHAPES[(game.puzzle.shapes[game.path[game.path.length - 1]] + 1) % 3];

// Everything that changes the path ends here: save, finish if the board is full, and redraw.
function changed() {
  if (game.path.length === game.puzzle.solution.length && isSolved(game.puzzle, game.path)) {
    game.elapsed = elapsedNow();
    game.solved = true;
    message = '';
    saved.clear();
    recordSolve();
    show('play');
    return runAlong();
  }
  persist();
  update();
}

// One square: back up if it is already on the path, otherwise step onto it if the rules allow.
// `dragging` passes over squares quietly, so a finger sliding about does not nag.
function touch(cell, dragging = false) {
  if (!game || game.solved) return;
  const at = game.path.indexOf(cell);
  if (at !== -1) {
    if (at === game.path.length - 1 || (dragging && at !== game.path.length - 2)) return;
    game.path.length = at + 1;
    message = '';
    return changed();
  }
  const r = checkMove(game.puzzle, game.path, cell);
  if (!r.ok) {
    if (dragging && r.reason !== 'wall' && r.reason !== 'early') return;
    message = r.reason === 'shape' ? `Next comes a ${nextShape()}.` : WHY[r.reason];
    return update();
  }
  game.path.push(cell);
  message = '';
  navigator.vibrate?.(8);
  changed();
}

function undo() {
  if (game.solved || game.path.length < 2) return;
  game.path.pop();
  message = '';
  changed();
}

function restart() {
  if (game.solved) return;
  game.path = [game.puzzle.start];
  message = '';
  changed();
}

function takeHint() {
  if (game.solved) return;
  const h2 = hint(game.puzzle, game.path);
  game.hints += 1;
  game.path = h2.path;
  message = h2.cut ? `Went back ${h2.cut} ${h2.cut === 1 ? 'square' : 'squares'}, then one right step.` : 'One right step.';
  changed();
}

const shapeArt = (kind) => h('svg', { class: `np-shape np-shape--${kind}`, viewBox: '0 0 20 20', 'aria-hidden': 'true', focusable: 'false' },
  kind === 'circle' ? h('circle', { cx: 10, cy: 10, r: 7 })
    : kind === 'square' ? h('rect', { x: 3.5, y: 3.5, width: 13, height: 13, rx: 2 })
      : h('path', { d: 'M10 2.5 18 16.5H2Z', 'stroke-linejoin': 'round' }));
const flagArt = () => h('svg', { class: 'np-flag', viewBox: '0 0 20 20', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: 'M5 18V2.5l11 4-11 4' }));

// The board: a square button per cell, with the path and the walls drawn over them.
function board() {
  const { puzzle } = game;
  const size = puzzle.size;
  const cells = puzzle.shapes.map((shape, i) => h('button', {
    type: 'button', class: `np-cell${i === puzzle.start ? ' is-start' : ''}${i === puzzle.end ? ' is-end' : ''}`,
    'data-cell': i, tabindex: i === puzzle.start ? 0 : -1,
    onclick: (e) => { if (e.detail === 0) touch(i); },
  }, shapeArt(SHAPES[shape]), i === puzzle.end ? flagArt() : null));
  const line = h('polyline', { points: '' });
  const step = h('polyline', { points: '', pathLength: 1 }); // the newest step, drawn on after the rest
  const gleam = h('polyline', { class: 'np-gleam', points: '', pathLength: 1 });
  const walls = puzzle.walls.map((w) => {
    const [a, b] = w.split('-').map(Number);
    const x = b % size;
    const y = Math.floor(b / size);
    return b - a === 1 ? h('line', { class: 'np-wall', x1: x, y1: y + 0.1, x2: x, y2: y + 0.9 }) : h('line', { class: 'np-wall', x1: x + 0.1, y1: y, x2: x + 0.9, y2: y });
  });
  const art = (cls, ...kids) => h('svg', { class: cls, viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true', focusable: 'false' }, ...kids);
  const cellAt = (e) => {
    const box = el.getBoundingClientRect();
    const fx = ((e.clientX - box.left) / box.width) * size;
    const fy = ((e.clientY - box.top) / box.height) * size;
    if (fx < 0 || fy < 0 || fx >= size || fy >= size) return null;
    // Near a corner the finger is between two squares: wait until it is clearly in one.
    if (e.type === 'pointermove' && Math.hypot(fx % 1 - 0.5, fy % 1 - 0.5) > 0.48) return null;
    return Math.floor(fy) * size + Math.floor(fx);
  };
  let drawing = false;
  const stop = () => { drawing = false; };
  const el = h('div', {
    class: 'np-board', role: 'group', 'aria-label': `Board, ${size} by ${size}. Arrow keys draw, Backspace steps back.`, style: `--np-size:${size}`,
    onpointerdown: (e) => {
      const cell = cellAt(e);
      if (cell == null || e.button > 0) return;
      drawing = true;
      el.setPointerCapture?.(e.pointerId);
      touch(cell);
    },
    onpointermove: (e) => { const cell = drawing ? cellAt(e) : null; if (cell != null) touch(cell, true); },
    onpointerup: stop, onpointercancel: stop,
    onkeydown: (e) => {
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (e.key === 'Backspace') { e.preventDefault(); return undo(); }
      if (!dir) return;
      e.preventDefault();
      const head = game.path[game.path.length - 1];
      const x = (head % size) + dir[0];
      const y = Math.floor(head / size) + dir[1];
      if (x >= 0 && y >= 0 && x < size && y < size) touch(y * size + x);
      cells[game.path[game.path.length - 1]]?.focus();
    },
  }, ...cells, art('np-line', line, step, gleam), art('np-walls', ...walls));
  return { el, cells, line, step, gleam };
}

// Draws the current path, the next shape and the status line onto the screen already built.
function update() {
  if (!view) return;
  const { puzzle, path, solved } = game;
  const size = puzzle.size;
  const step = new Map(path.map((c, k) => [c, k + 1]));
  view.cells.forEach((cell, i) => {
    const on = step.get(i);
    cell.classList.toggle('is-on', !!on);
    cell.classList.toggle('is-head', !solved && i === path[path.length - 1]);
    cell.disabled = solved;
    const what = [SHAPES[puzzle.shapes[i]], i === puzzle.start ? 'start' : '', i === puzzle.end ? 'flag' : '', on ? `step ${on}` : ''].filter(Boolean).join(', ');
    cell.setAttribute('aria-label', `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}, ${what}`);
  });
  const pts = path.map((c) => `${(c % size) + 0.5},${Math.floor(c / size) + 0.5}`);
  const grew = path.length === view.drawn + 1 && !solved && !calm();
  const cut = grew ? pts.slice(0, -1) : pts;
  view.line.setAttribute('points', (cut.length > 1 ? cut : [cut[0], cut[0]]).join(' '));
  view.step.setAttribute('points', grew ? pts.slice(-2).join(' ') : '');
  if (grew) view.step.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 110, easing: 'ease-out' });
  view.drawn = path.length;
  const left = puzzle.solution.length - path.length;
  view.status.textContent = solved ? message || (game.hints ? `With ${game.hints} ${game.hints === 1 ? 'hint' : 'hints'}. Every square is covered.` : 'Every square is covered.')
    : message || (path.length === 1 ? `Drag from the ring to a ${nextShape()}.` : `${left} ${left === 1 ? 'square' : 'squares'} to go.`);
  if (!solved) {
    view.key.querySelectorAll('[data-shape]').forEach((el) => el.classList.toggle('is-next', el.dataset.shape === nextShape()));
    view.key.setAttribute('aria-label', `The order is circle, triangle, square. Next: ${nextShape()}.`);
    view.undo.disabled = path.length < 2;
    view.restart.disabled = path.length < 2;
  }
}

// The one celebration: a light runs along the finished path, and each shape jumps as it passes.
const RUN = 900;
function runAlong() {
  if (calm()) return;
  const { path, puzzle } = game;
  const size = puzzle.size;
  view.gleam.setAttribute('points', path.map((c) => `${(c % size) + 0.5},${Math.floor(c / size) + 0.5}`).join(' '));
  view.gleam.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.8 }, { strokeDashoffset: 0, opacity: 0 }], { duration: RUN / 0.8, fill: 'both' });
  path.forEach((c, k) => view.cells[c].querySelector('.np-shape').animate(
    [{ transform: 'none' }, { transform: 'scale(1.5)' }, { transform: 'none' }],
    { duration: 260, delay: (k / path.length) * RUN, easing: 'ease-out' },
  ));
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
  const daily = game.mode === 'daily';
  const text = daily
    ? shareText({ puzzleNo: puzzleNo(game.date), difficulty: game.puzzle.difficulty, seconds: game.elapsed, streak, hints: game.hints })
    : `Threestep (${game.puzzle.difficulty} practice): solved in ${formatTime(game.elapsed)}\nnumberpath.hatethespurs.com`;
  return h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
      message = 'Copied. It shows your time, not the path.';
    } catch { message = 'Could not share. Copy the time by hand.'; }
    view.status.textContent = message;
  } }, 'Share result');
}

const button = (label, act, cls = 'secondary') => h('button', { type: 'button', class: `f-btn f-btn--${cls}`, onclick: act }, label);

const screens = {
  home: () => {
    const resume = resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const done = doneToday();
    const streak = readJson('numberpath.streak', null)?.count || 0;
    const primary = resume || { label: done ? 'View today’s result' : 'Today’s puzzle', act: 'today' };
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Threestep',
      tagline: 'Draw one path over every square: circle, triangle, square, and round again.',
      players: streak ? `Daily puzzle, ${streak}-day streak` : 'Daily puzzle, and practice',
      primary,
      secondary: [{ label: 'Practice puzzle', act: 'practice' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="today"]')?.addEventListener('click', todayGame);
    main.querySelector('[data-act="practice"]')?.addEventListener('click', () => newPractice());
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    return main;
  },
  play: () => {
    const modeLabel = game.mode === 'daily' ? `Puzzle #${puzzleNo(game.date)}` : 'Practice';
    const timer = h('span', { class: 'f-text np-timer', 'data-timer': '' }, game.solved ? formatTime(game.elapsed) : timerText());
    const bar = h('div', { class: 'f-playbar np-bar' }, h('p', { class: 'f-text' }, `${modeLabel} · ${game.puzzle.difficulty}`), timer);
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !game.solved, roundOver: game.solved }),
      on: {
        home: () => { show('home'); stack.reset(); },
        newRound: () => newPractice(lastLevel(), false),
        end: () => { saved.clear(); game = null; show('home'); stack.reset(); },
      },
    });
    const b = board();
    const status = h('p', { class: 'f-text np-status', role: 'status' });
    const key = h('div', { class: 'np-key', role: 'img' }, SHAPES.map((s) => h('span', { 'data-shape': s }, shapeArt(s))));
    const undoBtn = button('Undo', undo);
    const restartBtn = button('Restart', restart);
    const sizes = game.mode === 'practice' ? h('div', { class: 'np-sizes', role: 'group', 'aria-label': 'New practice puzzle size' },
      Object.keys(LEVELS).map((l) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': l === game.level ? 'true' : 'false',
        onclick: () => { if (l !== game.level) newPractice(l, false); } }, LEVEL_NAMES[l]))) : null;
    const actions = game.solved
      ? h('div', { class: 'np-actions' }, shareButton(), button(game.mode === 'daily' ? 'Practice puzzle' : 'Next puzzle', () => newPractice(lastLevel(), false)))
      : h('div', { class: 'np-actions' }, undoBtn, button('Hint', takeHint), restartBtn);
    view = { ...b, status, key, undo: undoBtn, restart: restartBtn, drawn: game.path.length };
    startTick();
    const note = game.solved ? null : h('p', { class: 'f-help np-note' }, 'Drag along the squares, or tap them one by one. Tap your path to go back.');
    return h('main', { class: `screen f-wrap--play np-play${game.solved ? ' is-solved' : ''}`, id: 'main' },
      h('div', { class: 'np-stage' }, bar,
        h('div', { class: 'np-now' }, game.solved ? h('h1', { class: 'np-end' }, `Solved in ${formatTime(game.elapsed)}`) : key, status), b.el),
      h('div', { class: 'np-side' }, actions, sizes, note));
  },
};

function show(name) {
  view = null;
  if (name === 'home') { game = null; clearInterval(tick); }
  app.replaceChildren(screens[name]());
  if (name === 'play') update();
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
