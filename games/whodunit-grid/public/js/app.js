// Whodunit grid: home, the daily puzzle, unlimited practice, and a local streak. The puzzle is built from the seed by engine.js.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { generate, utcDay, isSolved, shareText, ROOM_LETTERS, DIFFICULTY_LABEL } from './engine.js';

const app = document.getElementById('app');
const store = safeStorage() || { getItem: () => null, setItem: () => {} };
const saved = savedGame({ key: 'whodunit-grid', version: 1 });
const STATS_KEY = 'whodunit-grid-stats';
let state = null; // { mode, seed, date, marks[25], pick, checks, elapsed, lastTick, solved, feedback }
let puzzle = null;

const readStats = () => { try { return JSON.parse(store.getItem(STATS_KEY)) || {}; } catch (e) { return {}; } };
const writeStats = (s) => { try { store.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };
const dayBefore = (d) => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);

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
guardLeave({ inProgress: () => state !== null && !state.solved });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New practice puzzle' } };

function startPuzzle(mode) {
  const stats = readStats();
  let seed, date = utcDay();
  if (mode === 'daily') seed = `daily:${date}`;
  else {
    stats.practice = (stats.practice || 0) + 1;
    writeStats(stats);
    seed = `practice:${stats.practice}`;
  }
  state = { mode, seed, date, marks: Array(25).fill(null), pick: 0, checks: 0, elapsed: 0, lastTick: Date.now(), solved: false, feedback: '' };
  saved.save(state);
  puzzle = generate(seed);
  go('play');
}

function loadSaved() {
  state = saved.load();
  if (!state) return false;
  puzzle = generate(state.seed);
  return true;
}

function tick() {
  if (!state || state.solved) return;
  const now = Date.now();
  state.elapsed += now - state.lastTick;
  state.lastTick = now;
}

function persist() { tick(); saved.save(state); }

// Cell tap cycles: empty, then cross (no suspect here), then the picked suspect, then empty.
function tapCell(cell) {
  if (state.solved) return;
  const m = state.marks[cell];
  state.history = state.marks.slice();
  if (m == null) state.marks[cell] = 'x';
  else if (m === 'x') state.marks[cell] = state.pick;
  else state.marks[cell] = null;
  state.feedback = '';
  persist();
  show('play');
}

function check() {
  if (state.solved) return;
  const marks = state.marks.map((m) => (typeof m === 'number' ? m : null));
  state.checks++;
  if (isSolved(puzzle, marks)) {
    tick();
    state.solved = true;
    state.feedback = 'Correct.';
    if (state.mode === 'daily') {
      const stats = readStats();
      if (stats.last !== state.date) stats.streak = stats.last === dayBefore(state.date) ? (stats.streak || 0) + 1 : 1;
      stats.last = state.date;
      stats.best = Math.max(stats.best || 0, stats.streak);
      stats.solved = (stats.solved || 0) + 1;
      writeStats(stats);
    }
  } else {
    state.feedback = 'Incorrect.';
  }
  persist();
  show('play');
}

function share() {
  const stats = readStats();
  const text = shareText({ date: state.date, mode: state.mode, difficulty: puzzle.difficulty, seconds: Math.round(state.elapsed / 1000), checks: state.checks, streak: stats.streak || 0 });
  // Native share if the device has it; otherwise copy; if copy is blocked, show the text on screen so it can be selected.
  const shown = (msg) => { state.feedback = msg; state.shareText = text; show('play'); };
  if (navigator.share) navigator.share({ text }).catch(() => shown('Share cancelled. The text is below.'));
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => { state.feedback = 'Copied to the clipboard.'; state.shareText = null; show('play'); }, () => shown('Copy blocked. The text is below.'));
  else shown('The text is below.');
}

function undo() {
  // The undo history is kept as the marks before the last change (one step).
  if (!state.history || state.solved) return;
  state.marks = state.history;
  state.history = null;
  state.feedback = '';
  persist();
  show('play');
}

function restart() {
  if (state.solved) return; // a solved puzzle stays solved; New practice puzzle is in the menu
  state.marks = Array(25).fill(null);
  state.history = null;
  state.checks = 0;
  state.solved = false;
  state.feedback = '';
  state.elapsed = 0;
  state.lastTick = Date.now();
  persist();
  show('play');
}

const screens = {
  home: () => {
    const stats = readStats();
    // A finished puzzle is saved too (so Back and reload show it), but there is nothing to resume.
    const resume = saved.load()?.solved ? null : resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const today = utcDay();
    const solvedToday = stats.last === today;
    const streakNote = stats.streak ? `Streak: ${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}` : 'Solve today to start a streak';
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Whodunit grid',
      tagline: 'Place the suspects in the mansion. Every clue must hold.',
      players: 'Solo · one daily puzzle',
      primary: resume || { label: solvedToday ? 'Practice puzzle' : "Today's puzzle", act: solvedToday ? 'practice' : 'daily' },
      secondary: solvedToday ? (resume ? [{ label: 'Practice puzzle', act: 'practice' }] : []) : (resume ? [{ label: "Today's puzzle", act: 'daily' }] : []).concat([{ label: 'Practice puzzle', act: 'practice' }]),
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="daily"]')?.addEventListener('click', () => startPuzzle('daily'));
    main.querySelector('[data-act="practice"]')?.addEventListener('click', () => startPuzzle('practice'));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    main.append(h('p', { class: 'f-text', role: 'status' }, streakNote));
    return main;
  },
  play: () => {
    const bar = h('div', { class: 'f-playbar' }, h('p', { class: 'f-text' }, `${state.mode === 'daily' ? 'Daily' : 'Practice'} · ${DIFFICULTY_LABEL[puzzle.difficulty]}`));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !state.solved, roundOver: state.solved }),
      on: {
        home: () => { state = null; show('home'); stack.reset(); },
        newRound: () => startPuzzle('practice'),
        end: () => { saved.clear(); state = null; stack.reset(); show('home'); },
      },
    });
    const grid = h('div', { class: 'wd-grid', role: 'group', 'aria-label': 'Mansion plan' });
    for (let cell = 0; cell < 25; cell++) {
      const r = (cell / 5) | 0, c = cell % 5, room = puzzle.rooms[cell];
      const m = state.marks[cell];
      const label = m === 'x' ? 'no suspect' : m == null ? 'empty' : `${puzzle.names[m]}`;
      grid.append(h('button', {
        type: 'button', class: 'wd-cell', 'data-room': room, 'aria-label': `Row ${r + 1}, column ${c + 1}, ${puzzle.roomNames[room]} (${ROOM_LETTERS[room]}), ${label}`,
        disabled: state.solved || null,
        onclick: () => tapCell(cell),
      },
      h('span', { class: 'wd-letter', 'aria-hidden': 'true' }, ROOM_LETTERS[room]),
      h('span', { class: 'wd-mark', 'aria-hidden': 'true' }, m === 'x' ? '×' : m == null ? '' : puzzle.names[m][0]),
      ));
    }
    const picks = h('div', { class: 'wd-picks', role: 'radiogroup', 'aria-label': 'Suspect to place' });
    puzzle.names.forEach((n, i) => picks.append(h('button', {
      type: 'button', class: 'f-btn f-btn--secondary wd-pick', role: 'radio', 'aria-checked': state.pick === i ? 'true' : 'false',
      onclick: () => { state.pick = i; persist(); show('play'); },
    }, `${n[0]} · ${n}`)));
    const legend = h('ul', { class: 'wd-rooms', 'aria-label': 'Rooms' }, puzzle.roomNames.map((name, i) => h('li', { 'data-room': i }, h('span', { class: 'wd-letter', 'aria-hidden': 'true' }, ROOM_LETTERS[i]), ` ${name}`)));
    const clues = h('ol', { class: 'wd-clues' }, puzzle.text.map((t) => h('li', {}, t)));
    const actions = h('div', { class: 'wd-actions' },
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: check, disabled: state.solved || null }, 'Check'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: undo, disabled: !state.history || state.solved || null }, 'Undo'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: restart, disabled: state.solved || null }, 'Restart'));
    const shareBox = state.shareText ? h('pre', { class: 'wd-share', tabindex: '0' }, state.shareText) : null;
    // Solved: the result and Share sit at the top of the screen, above the board, so they are in view without scrolling.
    const done = state.solved
      ? h('div', { class: 'wd-done' }, h('p', { class: 'f-text wd-result', role: 'status' }, `Correct. Solved in ${fmt(state.elapsed)}.`), h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: share }, 'Share result'), state.feedback && state.feedback !== 'Correct.' ? h('p', { class: 'f-text', role: 'status' }, state.feedback) : null, shareBox)
      : null;
    const feedback = state.solved ? null : h('p', { class: 'f-text', role: 'status' }, state.feedback);
    return h('main', { class: 'screen', id: 'main' }, bar, done,
      h('div', { class: 'wd-board' },
        h('div', { class: 'wd-left' }, grid, legend, picks),
        h('div', { class: 'wd-right' }, h('h2', { class: 'wd-h' }, 'Clues'), clues, actions, feedback, state.solved ? null : shareBox)));
  },
};

const fmt = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function show(name) {
  if (name === 'home') state = null;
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
