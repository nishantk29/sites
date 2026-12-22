// Whodunit grid: home, a guided first puzzle, setup (difficulty), the daily puzzle, unlimited practice, and a local streak.
// The puzzle is built from the seed by engine.js; clue state, explanations and hints come from clues.js.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { generate, utcDay, isSolved, shareText, LEVELS } from './engine.js';
import { makeCtx, summary, conflicts, clueTargets, hint as makeHint } from './clues.js';
import { avatar, TONES } from './avatars.js';
import { TUTORIAL, STEPS } from './tutorial.js';
import { h, svgHtml } from './ui.js';

const app = document.getElementById('app');
const store = safeStorage() || { getItem: () => null, setItem: () => {} };
const saved = savedGame({ key: 'whodunit-grid', version: 2 });
const STATS_KEY = 'whodunit-grid-stats', LEVEL_KEY = 'whodunit-grid-level', TOUR_KEY = 'whodunit-grid-tour';
let state = null; // { mode, level, seed, date, marks[n*n], notes{}, pick, notesMode, history[], checks, hints, elapsed, lastTick, solved, feedback, ... }
let puzzle = null, ctx = null, pending = null, prevStates = null, prevMarks = null;

const readStats = () => { try { return JSON.parse(store.getItem(STATS_KEY)) || {}; } catch (e) { return {}; } };
const writeStats = (s) => { try { store.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };
const dayBefore = (d) => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
const getLevel = () => { const l = store.getItem(LEVEL_KEY); return LEVELS.includes(l) ? l : 'hard'; };
const LEVEL_INFO = {
  easy: ['Easy', 'Two suspects are already placed for you, and every clue is about one suspect.'],
  medium: ['Medium', 'Clues can compare two suspects. Nothing is placed for you.'],
  hard: ['Hard', 'Every kind of clue, including room counts. Nothing is placed for you.'],
};

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => state !== null && !state.solved && !state.tutorial });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New practice puzzle' } };
const N = () => puzzle.n || 5;
const S = () => puzzle.names.length;
const givenCells = () => puzzle.clues.filter((c) => c.t === 'at').map((c) => c.v);
const freshMarks = () => { const m = Array(N() * N()).fill(null); puzzle.clues.filter((c) => c.t === 'at').forEach((c) => { m[c.v] = c.a; }); return m; };
const cellsOf = () => { const out = Array(S()).fill(null); state.marks.forEach((m, i) => { if (typeof m === 'number') out[m] = i; }); return out; };
const tourSeen = () => !!store.getItem(TOUR_KEY);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function setPuzzle(p) { puzzle = p; ctx = makeCtx(p); prevStates = null; prevMarks = null; }

function startPuzzle(mode, level) {
  const stats = readStats();
  let seed, date = utcDay();
  if (mode === 'daily') seed = `daily:${date}`;
  else {
    stats.practice = (stats.practice || 0) + 1;
    writeStats(stats);
    seed = `practice:${stats.practice}`;
  }
  store.setItem(LEVEL_KEY, level);
  setPuzzle(generate(seed, level));
  state = { mode, level, seed, date, marks: freshMarks(), notes: {}, pick: null, notesMode: false, history: [], checks: 0, hints: 0, elapsed: 0, lastTick: Date.now(), solved: false, feedback: '', activeClue: null, hint: null };
  saved.save(state);
  go('play');
}

function startTour(after) {
  setPuzzle(TUTORIAL);
  state = { tutorial: true, after, mode: 'tour', level: 'tutorial', marks: freshMarks(), notes: {}, pick: null, notesMode: false, history: [], checks: 0, hints: 0, elapsed: 0, lastTick: Date.now(), solved: false, feedback: '', activeClue: null, hint: null, tstep: 0, clueTapped: false };
  go('play');
}

function loadSaved() {
  state = saved.load();
  if (!state) return false;
  setPuzzle(generate(state.seed, state.level || 'hard'));
  return true;
}

function tick() {
  if (!state || state.solved || state.tutorial) return;
  const now = Date.now();
  state.elapsed += now - state.lastTick;
  state.lastTick = now;
}
function persist() { tick(); if (!state.tutorial) saved.save(state); }
function rf(sel) { state.refocus = sel; }

// ---- moves. Every change goes through change(), which keeps one undo step per move. ----
function change(fn, said) {
  if (state.solved) return;
  state.history.push({ marks: state.marks.slice(), notes: JSON.parse(JSON.stringify(state.notes)) });
  if (state.history.length > 200) state.history.shift();
  fn();
  state.feedback = '';
  state.hint = null;
  state.said = said || '';
  persist();
  show('play');
}
const where = (cell) => `row ${((cell / N()) | 0) + 1}, column ${(cell % N()) + 1}, ${puzzle.roomNames[puzzle.rooms[cell]]}`;
function place(cell, s) {
  if (givenCells().includes(cell)) return;
  rf(`[data-i="${cell}"]`);
  change(() => {
    const old = state.marks.indexOf(s);
    if (old >= 0 && !givenCells().includes(old)) state.marks[old] = null;
    state.marks[cell] = s;
    delete state.notes[cell];
  }, `${puzzle.names[s]} placed at ${where(cell)}.`);
}
function clear(cell) {
  if (givenCells().includes(cell) || (state.marks[cell] == null && !state.notes[cell])) return;
  rf(`[data-i="${cell}"]`);
  change(() => { state.marks[cell] = null; delete state.notes[cell]; }, `Cleared ${where(cell)}.`);
}
function cross(cell) {
  if (givenCells().includes(cell)) return;
  rf(`[data-i="${cell}"]`);
  change(() => { state.marks[cell] = state.marks[cell] === 'x' ? null : 'x'; delete state.notes[cell]; }, `Marked ${where(cell)} as no suspect.`);
}
function note(cell, s) {
  if (typeof state.marks[cell] === 'number') return;
  rf(`[data-i="${cell}"]`);
  change(() => {
    const cur = state.notes[cell] || [];
    const next = cur.includes(s) ? cur.filter((x) => x !== s) : cur.concat(s).sort();
    if (next.length) state.notes[cell] = next; else delete state.notes[cell];
    if (state.marks[cell] === 'x') state.marks[cell] = null;
  }, `Note for ${puzzle.names[s]} at ${where(cell)}.`);
}

function tapCell(cell) {
  if (state.solved || givenCells().includes(cell)) return;
  if (state.pick != null) {
    if (state.notesMode) note(cell, state.pick);
    else if (state.marks[cell] === state.pick) clear(cell);
    else place(cell, state.pick);
    return;
  }
  state.pop = state.pop === cell ? null : cell;
  rf(`[data-i="${cell}"]`);
  show('play');
}

function check() {
  if (state.solved) return;
  const marks = state.marks.map((m) => (typeof m === 'number' ? m : null));
  state.checks++;
  const cells = cellsOf();
  const ok = state.tutorial ? summary(puzzle.clues, cells, ctx).ok === puzzle.clues.length && cells.every((x) => x != null) && !conflicts(cells, ctx).cells.size : isSolved(puzzle, marks);
  state.pop = null;
  if (ok) {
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
    const s = summary(puzzle.clues, cells, ctx);
    state.feedback = cells.some((x) => x == null) ? 'Not yet: some suspects are still unplaced.' : s.broken ? 'Not yet: a clue is broken. The red clue says why.' : 'Not yet: every clue holds but the placement is not complete.';
  }
  persist();
  show('play');
}

function share() {
  const stats = readStats();
  const text = shareText({ date: state.date, mode: state.mode, difficulty: puzzle.difficulty, seconds: Math.round(state.elapsed / 1000), checks: state.checks, streak: stats.streak || 0, hints: state.hints });
  const shown = (msg) => { state.feedback = msg; state.shareText = text; show('play'); };
  if (navigator.share) navigator.share({ text }).catch(() => shown('Share cancelled. The text is below.'));
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => { state.feedback = 'Copied to the clipboard.'; state.shareText = null; show('play'); }, () => shown('Copy blocked. The text is below.'));
  else shown('The text is below.');
}

function undo() {
  if (!state.history.length || state.solved) return;
  const prev = state.history.pop();
  state.marks = prev.marks;
  state.notes = prev.notes;
  state.feedback = ''; state.hint = null; state.pop = null;
  state.said = 'Undid the last move.';
  rf('[data-act="undo"]');
  persist();
  show('play');
}

function restart() {
  if (state.solved) return; // a solved puzzle stays solved; New practice puzzle is in the menu
  state.marks = freshMarks();
  state.notes = {};
  state.history = [];
  state.checks = 0;
  state.hints = 0;
  state.hint = null;
  state.pop = null;
  state.solved = false;
  state.feedback = '';
  state.elapsed = 0;
  state.lastTick = Date.now();
  persist();
  show('play');
}

function giveHint() {
  if (state.solved) return;
  state.hint = makeHint(puzzle.clues, cellsOf(), ctx);
  state.hints++;
  state.pop = null;
  state.said = state.hint.text;
  rf('[data-act="hint"]');
  persist();
  show('play');
}

function finishTour(how) {
  store.setItem(TOUR_KEY, how);
  const after = state.after;
  state = null;
  if (after) go('setup', after); else { stack.reset(); show('home'); }
}

// ---- drawing ----
const chip = (i) => h('span', { class: 'wd-chip' }, svgHtml(avatar(i, 22)));
function clueNode(text) {
  const names = [...puzzle.names].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  const kids = text.split(re).map((part) => {
    const i = puzzle.names.indexOf(part);
    return i >= 0 ? h('span', { class: 'wd-nm' }, svgHtml(avatar(i, 22), 'wd-avwrap wd-avwrap--s'), part) : part;
  });
  return h('span', { class: 'wd-cluetext' }, kids);
}
const ICON = {
  open: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5" stroke-dasharray="3 3.2"/></svg>',
  ok: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path class="wd-tick" pathLength="1" d="M7.5 12.4l3.2 3.2 5.8-6.4"/></svg>',
  broken: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg>',
};
const STATE_WORD = { open: 'not decided yet', ok: 'holds', broken: 'broken' };

// Longest straight run of each room, where its name is printed.
function roomLabels() {
  const n = N(), out = [];
  for (let r = 0; r < n; r++) {
    const cells = [...Array(n * n).keys()].filter((c) => puzzle.rooms[c] === r);
    let best = null;
    for (const c of cells) {
      for (const dir of ['h', 'v']) {
        const prev = dir === 'h' ? (c % n > 0 ? c - 1 : -1) : (c >= n ? c - n : -1);
        if (prev >= 0 && puzzle.rooms[prev] === r) continue;
        let len = 1, x = c;
        for (;;) { const nx = dir === 'h' ? ((x % n) < n - 1 ? x + 1 : -1) : (x + n < n * n ? x + n : -1); if (nx < 0 || puzzle.rooms[nx] !== r) break; len++; x = nx; }
        const score = len * 10 + (dir === 'h' ? 1 : 0) - ((c / n) | 0) * 0.01;
        if (!best || score > best.score) best = { r, c, dir, len, score };
      }
    }
    out.push(best);
  }
  return out;
}

function popover(cell) {
  const n = N(), r = (cell / n) | 0, c = cell % n;
  const close = () => { state.pop = null; rf(`[data-i="${cell}"]`); show('play'); };
  const btn = (label, kids, fn, extra = {}) => h('button', { type: 'button', class: 'wd-pop-btn', onclick: fn, ...extra }, kids, label);
  const items = puzzle.names.map((name, s) => {
    const noted = (state.notes[cell] || []).includes(s);
    return btn(name, [svgHtml(avatar(s, 28))], () => { if (state.notesMode) note(cell, s); else { state.pop = null; place(cell, s); } }, state.notesMode ? { 'aria-pressed': noted ? 'true' : 'false' } : {});
  });
  items.push(btn('Not here', [h('span', { class: 'wd-pop-x', 'aria-hidden': 'true' }, '×')], () => { state.pop = null; cross(cell); }));
  items.push(btn('Clear', [h('span', { class: 'wd-pop-x', 'aria-hidden': 'true' }, '⌫')], () => { state.pop = null; clear(cell); }));
  const below = r < n / 2;
  const pop = h('div', { class: 'wd-pop', role: 'group', 'aria-label': `${state.notesMode ? 'Pencil note' : 'Place a suspect'} at row ${r + 1}, column ${c + 1}`, style: `--c:${c};--r:${r};--n:${n}`, 'data-side': below ? 'below' : 'above', onkeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } } }, items);
  setTimeout(() => pop.querySelector('button')?.focus(), 0);
  return pop;
}

function render() {
  const n = N(), cells = cellsOf(), sum = summary(puzzle.clues, cells, ctx), conf = conflicts(cells, ctx);
  const given = givenCells();
  const newly = new Set();
  if (prevMarks) state.marks.forEach((m, i) => { if (typeof m === 'number' && prevMarks[i] !== m) newly.add(i); });
  const states = sum.states.map((x) => x.state);
  const turnedOk = new Set(), turnedBad = new Set();
  if (prevStates) states.forEach((s, i) => { if (s === 'ok' && prevStates[i] !== 'ok') turnedOk.add(i); if (s === 'broken' && prevStates[i] !== 'broken') turnedBad.add(i); });
  prevStates = states; prevMarks = state.marks.slice();
  const label = state.tutorial ? 'Guided puzzle' : `${state.mode === 'daily' ? 'Daily' : 'Practice'} · ${LEVEL_INFO[state.level]?.[0] || ''}`;

  const bar = h('div', { class: 'f-playbar' }, h('p', { class: 'f-text' }, label));
  if (state.tutorial) bar.append(h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => finishTour('skipped') }, 'Skip tutorial'));
  else mountMenu({
    mount: bar, config: MENU, stack,
    ctx: () => ({ inProgress: !state.solved, roundOver: state.solved }),
    on: {
      home: () => { state = null; show('home'); stack.reset(); },
      newRound: () => go('setup', 'practice'),
      end: () => { saved.clear(); state = null; stack.reset(); show('home'); },
    },
  });

  // Plan: column and row numbers, cells, room names printed in the rooms, and a layer for connecting lines.
  const grid = h('div', { class: `wd-grid${state.solved ? ' wd-won' : ''}`, role: 'group', 'aria-label': 'Mansion plan', style: `--n:${n}` });
  const hintCells = state.hint?.cells || [];
  const hintOn = state.hint && ['cell', 'narrow'].includes(state.hint.kind);
  for (let cell = 0; cell < n * n; cell++) {
    const r = (cell / n) | 0, c = cell % n, room = puzzle.rooms[cell], m = state.marks[cell];
    const notes = state.notes[cell] || [];
    const nm = typeof m === 'number' ? puzzle.names[m] : null;
    const desc = m === 'x' ? 'no suspect' : nm ? nm + (given.includes(cell) ? ', placed for you' : '') : notes.length ? `empty, notes: ${notes.map((s) => puzzle.names[s]).join(', ')}` : 'empty';
    const cls = ['wd-cell'];
    if (conf.cells.has(cell)) cls.push('wd-conf');
    if (given.includes(cell)) cls.push('wd-given');
    if (hintOn) cls.push(hintCells.includes(cell) ? 'wd-force' : typeof m === 'number' ? '' : 'wd-ruled');
    if (state.hint?.kind === 'wrong' && hintCells.includes(cell)) cls.push('wd-force', 'wd-force--bad');
    if (state.solved) cls.push('wd-row-' + r);
    const kids = [];
    if (nm) kids.push(h('span', { class: `wd-mark wd-mark--who${newly.has(cell) ? ' is-new' : ''}`, 'aria-hidden': 'true' }, svgHtml(avatar(m, n === 3 ? 46 : 38))));
    else if (m === 'x') kids.push(h('span', { class: 'wd-mark wd-mark--x', 'aria-hidden': 'true' }, '×'));
    else if (notes.length) kids.push(h('span', { class: 'wd-notes', 'aria-hidden': 'true' }, notes.map((s) => h('i', { style: `background:${TONES[s % 5]}` }))));
    grid.append(h('button', {
      type: 'button', class: cls.filter(Boolean).join(' '), 'data-room': room, 'data-i': cell, 'data-r': r, 'data-c': c,
      'aria-label': `Row ${r + 1}, column ${c + 1}, ${puzzle.roomNames[room]}, ${desc}`,
      disabled: state.solved || null,
      onclick: (e) => { if (state.suppress) { state.suppress = false; return; } tapCell(cell); },
      onpointerdown: (e) => {
        if (e.pointerType === 'mouse' || given.includes(cell)) return;
        clearTimeout(state.lp);
        state.lp = setTimeout(() => { state.suppress = true; clear(cell); }, 520);
      },
      onpointerup: () => clearTimeout(state.lp), onpointerleave: () => clearTimeout(state.lp), onpointercancel: () => clearTimeout(state.lp),
      oncontextmenu: (e) => { e.preventDefault(); clear(cell); },
      onkeydown: (e) => cellKey(e, cell),
    }, kids));
  }
  for (const L of roomLabels()) {
    const v = L.dir === 'v';
    grid.append(h('span', { class: `wd-room${v ? ' wd-room--v' : ''}`, 'aria-hidden': 'true', style: `left:${(L.c % n) * 100 / n}%;top:${((L.c / n) | 0) * 100 / n}%;width:${(v ? 1 : L.len) * 100 / n}%;height:${(v ? L.len : 1) * 100 / n}%` }, puzzle.roomNames[L.r]));
  }
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.setAttribute('class', 'wd-lines'); lines.setAttribute('viewBox', `0 0 ${n} ${n}`); lines.setAttribute('aria-hidden', 'true'); lines.setAttribute('preserveAspectRatio', 'none');
  const colHead = h('div', { class: 'wd-cols', 'aria-hidden': 'true', style: `--n:${n}` }, [...Array(n).keys()].map((i) => h('span', { 'data-col': i }, `${i + 1}`)));
  const rowHead = h('div', { class: 'wd-rownums', 'aria-hidden': 'true', style: `--n:${n}` }, [...Array(n).keys()].map((i) => h('span', { 'data-row': i }, `${i + 1}`)));
  const wrap = h('div', { class: 'wd-gridwrap' }, grid, lines, state.pop != null && !state.solved ? popover(state.pop) : null);
  const plan = h('div', { class: 'wd-plan' }, h('span', { class: 'wd-corner' }), colHead, rowHead, wrap);

  // Suspects: tap one to put it "in hand", then tap squares. Tap it again to put it down.
  const picks = h('div', { class: 'wd-picks', role: 'radiogroup', 'aria-label': 'Suspect in hand (optional)' });
  puzzle.names.forEach((nme, i) => picks.append(h('button', {
    type: 'button', class: 'f-btn f-btn--secondary wd-pick', role: 'radio', 'aria-checked': state.pick === i ? 'true' : 'false', 'data-placed': cells[i] != null ? 'true' : 'false',
    onclick: () => { state.pick = state.pick === i ? null : i; state.pop = null; rf(`[data-pick="${i}"]`); persist(); show('play'); }, 'data-pick': i,
  }, svgHtml(avatar(i, 28), 'wd-avwrap wd-avwrap--p'), nme, cells[i] != null ? h('span', { class: 'wd-sr' }, ', placed') : null)));
  const pickNote = h('p', { class: 'wd-sub' }, state.pick != null ? `${puzzle.names[state.pick]} in hand: tap squares to place. Tap again on a square to lift.` : 'Tap a square to choose who stands there, or pick a suspect first and tap squares.');

  // Clues, with a live state icon, and the reason under a broken one.
  const clueEls = puzzle.text.map((t, i) => {
    const st = sum.states[i];
    const isGiven = puzzle.clues[i].t === 'at';
    return h('li', { class: `wd-clue-li` }, h('button', {
      type: 'button', class: `wd-clue${turnedBad.has(i) ? ' is-pulse' : ''}${turnedOk.has(i) ? ' is-ticked' : ''}`, 'data-clue': i, 'data-state': st.state, 'aria-pressed': state.activeClue === i ? 'true' : 'false',
      'aria-label': `Clue ${i + 1}, ${STATE_WORD[st.state]}. ${t}${st.why ? ' ' + st.why : ''} Press to show it on the plan.`,
      onclick: () => { state.activeClue = state.activeClue === i ? null : i; if (state.activeClue === i) state.clueTapped = true; rf(`[data-clue="${i}"]`); show('play'); },
      onmouseenter: () => { state.hover = i; paint(); }, onmouseleave: () => { state.hover = null; paint(); },
      onfocus: () => { state.hover = i; paint(); }, onblur: () => { state.hover = null; paint(); },
    }, h('span', { class: `wd-ico wd-ico--${st.state}`, 'aria-hidden': 'true' }, svgHtml(ICON[st.state], 'wd-icowrap')),
    h('span', { class: 'wd-cluebody' }, h('span', { class: 'wd-num' }, `${i + 1}`), clueNode(t), isGiven ? h('span', { class: 'wd-tag' }, 'given') : null, st.state === 'broken' ? h('span', { class: 'wd-why' }, st.why) : null)));
  });
  const clues = h('ol', { class: 'wd-clues' }, clueEls);
  const total = puzzle.clues.length;
  const summaryLine = h('p', { class: 'wd-summary', role: 'status' }, `${sum.ok} of ${total} clues hold${sum.broken ? ` · ${sum.broken} broken` : ''}`, ...(conf.notes.length ? [h('span', { class: 'wd-conflict' }, conf.notes[0])] : []));

  const used = state.hints ? ` (${state.hints})` : '';
  const actions = h('div', { class: 'wd-actions' },
    h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: check, disabled: state.solved || null }, 'Check'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-act': 'hint', onclick: giveHint, disabled: state.solved || null }, `Hint${used}`),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-act': 'undo', onclick: undo, disabled: !state.history.length || state.solved || null }, 'Undo'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': state.notesMode ? 'true' : 'false', onclick: () => { state.notesMode = !state.notesMode; rf('[data-act="notes"]'); persist(); show('play'); }, 'data-act': 'notes' }, state.notesMode ? 'Notes: on' : 'Notes'),
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: restart, disabled: state.solved || null }, 'Restart'));
  const hintBox = state.hint && !state.solved ? h('div', { class: `wd-hint wd-hint--${state.hint.kind}`, role: 'status' }, h('strong', {}, 'Hint. '), state.hint.text) : null;
  const feedback = state.solved ? null : h('p', { class: 'f-text wd-feedback', role: 'status' }, state.feedback);
  const said = h('p', { class: 'wd-sr', role: 'status', 'aria-live': 'polite' }, state.said || '');
  const shareBox = state.shareText ? h('pre', { class: 'wd-share', tabindex: '0' }, state.shareText) : null;

  let coach = null;
  if (state.tutorial) {
    while (state.tstep < STEPS.length && STEPS[state.tstep].done(cells, state, sum.ok === total, state.solved)) state.tstep++;
    coach = state.solved
      ? h('div', { class: 'wd-coach wd-coach--done' }, h('p', { class: 'wd-coach-h' }, 'That is the whole game'),
        h('p', { class: 'f-text' }, 'Real puzzles have five suspects on a five by five plan, and more kinds of clue. Hints are free, and Notes let you pencil in where someone might be.'),
        h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => finishTour('done') }, state.after ? 'Choose a puzzle' : 'Done'))
      : h('div', { class: 'wd-coach', role: 'status' }, h('p', { class: 'wd-coach-h' }, `Step ${Math.min(state.tstep + 1, STEPS.length)} of ${STEPS.length}`), h('p', { class: 'f-text' }, STEPS[Math.min(state.tstep, STEPS.length - 1)].text));
  }

  const done = state.solved && !state.tutorial
    ? h('div', { class: 'wd-done' }, h('p', { class: 'f-text wd-result', role: 'status' }, `Correct. Solved in ${fmt(state.elapsed)}${state.hints ? ` with ${state.hints} ${state.hints === 1 ? 'hint' : 'hints'}` : ''}.`), h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: share }, 'Share result'), state.feedback && state.feedback !== 'Correct.' ? h('p', { class: 'f-text', role: 'status' }, state.feedback) : null, shareBox)
    : null;
  return h('main', { class: 'screen', id: 'main' }, bar, coach, done,
    h('div', { class: 'wd-board' },
      h('div', { class: 'wd-left' }, plan, pickNote, picks),
      h('div', { class: 'wd-right' }, h('h2', { class: 'wd-h' }, 'Clues'), summaryLine, hintBox, clues, actions, feedback, said, state.solved ? null : shareBox)));
}

function cellKey(e, cell) {
  const n = N(), r = (cell / n) | 0, c = cell % n;
  const go2 = (rr, cc) => { if (rr < 0 || cc < 0 || rr >= n || cc >= n) return; e.preventDefault(); document.querySelector(`[data-i="${rr * n + cc}"]`)?.focus(); };
  if (e.key === 'ArrowRight') go2(r, c + 1);
  else if (e.key === 'ArrowLeft') go2(r, c - 1);
  else if (e.key === 'ArrowDown') go2(r + 1, c);
  else if (e.key === 'ArrowUp') go2(r - 1, c);
  else if (/^[1-9]$/.test(e.key) && +e.key <= S()) { e.preventDefault(); if (state.notesMode) note(cell, +e.key - 1); else place(cell, +e.key - 1); }
  else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); clear(cell); }
  else if (e.key === 'x' || e.key === 'X') { e.preventDefault(); cross(cell); }
}

// Paint what the hovered or chosen clue talks about, and draw a line between two suspects for a pair clue.
function paint() {
  if (!state || !puzzle) return;
  const idx = state.hover ?? state.activeClue;
  const root = document.querySelector('.wd-plan');
  if (!root) return;
  root.querySelectorAll('.wd-hl,.wd-sus').forEach((el) => el.classList.remove('wd-hl', 'wd-sus'));
  document.querySelectorAll('.wd-clue.is-on').forEach((el) => el.classList.remove('is-on'));
  const lines = root.querySelector('.wd-lines');
  lines.replaceChildren();
  if (idx == null) return;
  document.querySelector(`.wd-clue[data-clue="${idx}"]`)?.classList.add('is-on');
  const cells = cellsOf(), c = puzzle.clues[idx], T = clueTargets(c, cells, ctx), n = N();
  root.querySelectorAll('.wd-cell').forEach((el) => {
    const i = +el.dataset.i, r = +el.dataset.r, k = +el.dataset.c;
    if (T.cells.includes(i) || T.rows.includes(r) || T.cols.includes(k)) el.classList.add('wd-hl');
    if (T.suspects.some((s) => cells[s] === i)) el.classList.add('wd-sus');
  });
  T.rows.forEach((r) => root.querySelector(`[data-row="${r}"]`)?.classList.add('wd-hl'));
  T.cols.forEach((k) => root.querySelector(`[data-col="${k}"]`)?.classList.add('wd-hl'));
  if (c.b != null && cells[c.a] != null && cells[c.b] != null) {
    const p = (x) => [(x % n) + 0.5, ((x / n) | 0) + 0.5];
    const [x1, y1] = p(cells[c.a]), [x2, y2] = p(cells[c.b]);
    const ns = 'http://www.w3.org/2000/svg', l = document.createElementNS(ns, 'line');
    const arrow = c.t === 'left' || c.t === 'above';
    l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    l.setAttribute('class', 'wd-line'); l.setAttribute('pathLength', '1'); if (arrow) l.setAttribute('marker-end', 'url(#wd-arrow)');
    const defs = document.createElementNS(ns, 'defs');
    defs.innerHTML = '<marker id="wd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="0.5" markerHeight="0.5" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>';
    lines.append(defs, l);
  }
}

const fmt = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

document.addEventListener('pointerdown', (e) => {
  if (state?.pop != null && !e.target.closest('.wd-pop') && !e.target.closest('.wd-cell')) { state.pop = null; show('play'); }
});

const screens = {
  home: () => {
    const stats = readStats();
    const resume = saved.load()?.solved ? null : resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const today = utcDay();
    const solvedToday = stats.last === today;
    const streakNote = stats.streak ? `Streak: ${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}` : 'Solve today to start a streak';
    const sec = [];
    if (resume) sec.push({ label: solvedToday ? 'Practice puzzle' : "Today's puzzle", act: solvedToday ? 'practice' : 'daily' });
    if (!resume && !solvedToday) sec.push({ label: 'Practice puzzle', act: 'practice' });
    if (resume && !solvedToday) sec.push({ label: 'Practice puzzle', act: 'practice' });
    sec.push({ label: 'Guided tutorial', act: 'tour', note: 'A two-minute first case.' });
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Whodunit grid',
      tagline: 'Place the suspects in the mansion. Every clue must hold.',
      players: 'Solo · one daily puzzle',
      primary: resume || { label: solvedToday ? 'Practice puzzle' : "Today's puzzle", act: solvedToday ? 'practice' : 'daily' },
      secondary: sec,
    }), 'text/html').body.firstElementChild);
    const begin = (mode) => (tourSeen() ? go('setup', mode) : startTour(mode));
    main.querySelector('[data-act="daily"]')?.addEventListener('click', () => begin('daily'));
    main.querySelector('[data-act="practice"]')?.addEventListener('click', () => begin('practice'));
    main.querySelector('[data-act="tour"]')?.addEventListener('click', () => startTour(null));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    main.append(h('p', { class: 'f-text', role: 'status' }, streakNote));
    return main;
  },
  // Difficulty is chosen here, on the step before the puzzle, and remembered. It is never on the home screen.
  setup: () => {
    const mode = pending || 'daily';
    let level = getLevel();
    const form = h('form', { class: 'wd-setup', onsubmit: (e) => { e.preventDefault(); startPuzzle(mode, level); } });
    const group = h('div', { class: 'wd-levels', role: 'radiogroup', 'aria-label': 'Difficulty' });
    const paintLevels = () => group.querySelectorAll('[role=radio]').forEach((b) => b.setAttribute('aria-checked', b.dataset.level === level ? 'true' : 'false'));
    LEVELS.forEach((l) => group.append(h('button', { type: 'button', class: 'wd-level', role: 'radio', 'data-level': l, 'aria-checked': l === level ? 'true' : 'false', onclick: () => { level = l; paintLevels(); } }, h('span', { class: 'wd-level-n' }, LEVEL_INFO[l][0]), h('span', { class: 'wd-level-d' }, LEVEL_INFO[l][1]))));
    form.append(group, h('button', { type: 'submit', class: 'f-btn f-btn--primary' }, mode === 'daily' ? "Start today's puzzle" : 'Start practice puzzle'));
    return h('main', { class: 'screen wd-setupscreen', id: 'main' }, h('h1', { class: 'wd-h1' }, mode === 'daily' ? "Today's puzzle" : 'Practice puzzle'), h('p', { class: 'f-text' }, 'Choose how much help the clues give. Your choice is remembered.'), form);
  },
  play: () => render(),
};

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function show(name) {
  if (name === 'home') state = null;
  const rfSel = state?.refocus; if (state) state.refocus = null;
  const y = name === 'play' && app.firstChild ? window.scrollY : 0;
  app.replaceChildren(screens[name]());
  if (name === 'play') { window.scrollTo(0, y); paint(); if (rfSel) document.querySelector(rfSel)?.focus({ preventScroll: true }); }
  else window.scrollTo(0, 0);
}
function go(name, arg) {
  if (name === 'setup') pending = arg;
  show(name);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
