// False Alibi: home, the daily puzzle, practice in three levels, and a local streak. The puzzle is built from its seed by
// engine.js. (The folder, address and saved-data keys keep the game's first name, Whodunit grid.)
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import { LEVELS, LEVEL_NAMES, DAILY_LEVEL, generate, utcDay, truth, isSolved, hint, shareText } from './engine.js';
import { avatar } from './avatars.js';
import { roomArt, roofSvg, nightSvg } from './rooms.js';
import { snapshot, play as glide } from './motion.js';
import { h, svgHtml } from './ui.js';

const app = document.getElementById('app');
const store = safeStorage() || { getItem: () => null, setItem: () => {} };
const saved = savedGame({ key: 'whodunit-grid', version: 3 });
const STATS_KEY = 'whodunit-grid-stats', LEVEL_KEY = 'whodunit-grid-level';
let state = null; // { mode, level, seed, date, where[], hand, elapsed, lastTick, solved, wrong, hints, message }
let puzzle = null;
let clock = null;
let lit = -1; // one-shot: the room someone just walked into, so its light comes on
let refused = false; // one-shot: the last accusation was wrong

const readStats = () => { try { return JSON.parse(store.getItem(STATS_KEY)) || {}; } catch (e) { return {}; } };
const writeStats = (s) => { try { store.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };
const dayBefore = (d) => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
const lastLevel = () => { const l = store.getItem(LEVEL_KEY); return LEVELS.includes(l) ? l : DAILY_LEVEL; };
const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => state !== null && !state.solved });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New practice puzzle', end: 'End puzzle' } };

const fresh = (mode, level, seed, date) => ({ mode, level, seed, date, where: Array(puzzle.names.length).fill(null), hand: 0, elapsed: 0, lastTick: Date.now(), solved: false, wrong: 0, hints: 0, message: '' });

function start(mode, level = DAILY_LEVEL) {
  const date = utcDay();
  let seed = `daily:${date}`;
  if (mode === 'practice') {
    const stats = readStats();
    stats.practice = (stats.practice || 0) + 1;
    writeStats(stats);
    seed = `practice:${stats.practice}`;
    store.setItem(LEVEL_KEY, level);
  }
  puzzle = generate(seed, level);
  state = fresh(mode, level, seed, date);
  const done = readStats();
  if (mode === 'daily' && done.last === date) {
    // Solved today: show the finished house, so the share text is there.
    Object.assign(state, { where: puzzle.solution.where.slice(), hand: null, solved: true, elapsed: done.seconds * 1000 || 0 });
    saved.clear();
  } else saved.save(state);
}
function play(mode, level) { start(mode, level); go('play'); }
function newPractice(level = lastLevel()) { saved.clear(); start('practice', level); show('play'); }

function loadSaved() {
  const s = saved.load();
  if (!s) return false;
  puzzle = generate(s.seed, s.level);
  state = { ...s, lastTick: Date.now(), message: '' };
  return true;
}

function tick() {
  if (!state || state.solved) return;
  const now = Date.now();
  state.elapsed += now - state.lastTick;
  state.lastTick = now;
}

// Every change ends here: keep the time, save, redraw, and put focus back where it was. People walk to where they now are.
function changed(focus) {
  tick();
  if (!state.solved) saved.save(state);
  redraw();
  if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
}
function redraw() {
  const snap = snapshot(app);
  show('play');
  lit = -1;
  refused = false;
  glide(app, snap, {});
}

const nextFree = (from) => {
  const n = puzzle.names.length;
  for (let k = 0; k < n; k++) { const s = (from + k) % n; if (state.where[s] == null) return s; }
  return null;
};
const roomName = (r) => puzzle.roomNames[r];

// Tapping a room puts the suspect in hand there; an occupied room with an empty hand picks its suspect up.
function tapRoom(r) {
  if (state.solved) return;
  const here = state.where.indexOf(r);
  if (here !== -1 && (state.hand == null || state.hand === here)) {
    state.where[here] = null;
    state.hand = here;
    state.message = `${puzzle.names[here]} is out of the ${roomName(r)}. Tap a room.`;
  } else if (state.hand != null) {
    const s = state.hand;
    const from = state.where[s];
    state.where[s] = r;
    if (here === -1) lit = r;
    if (here !== -1) state.where[here] = from; // swap, or send the other back to the tray
    state.message = `${puzzle.names[s]} is in the ${roomName(r)}.`;
    state.hand = nextFree(s);
    // Everyone is in: the screen says what to do next, not where the last one went.
    if (state.hand == null) state.message = '';
  } else state.message = 'Pick a person first, then tap a room.';
  changed(`[data-room="${r}"]`);
}

function pick(s) {
  if (state.solved) return;
  // Tapping the person already picked keeps them picked: the first one is picked for you, and tapping them must not undo it.
  state.hand = s;
  state.message = `Tap the room where ${puzzle.names[s]} was.`;
  changed(`[data-pick="${s}"]`);
}

// The liar's words are all false here and nobody else's are: the only way to be right.
function accuse(s) {
  tick();
  if (isSolved(puzzle, state.where, s)) {
    state.solved = true;
    state.hand = null;
    state.message = '';
    saved.clear();
    if (state.mode === 'daily') {
      const stats = readStats();
      if (stats.last !== state.date) stats.streak = stats.last === dayBefore(state.date) ? (stats.streak || 0) + 1 : 1;
      stats.last = state.date;
      stats.seconds = Math.round(state.elapsed / 1000);
      stats.best = Math.max(stats.best || 0, stats.streak);
      stats.solved = (stats.solved || 0) + 1;
      writeStats(stats);
    }
    redraw();
    window.scrollTo(0, 0);
    return;
  }
  state.wrong++;
  refused = true;
  const clash = puzzle.statements.some((st) => truth(st, state.where, puzzle.cols) === (st.by === s));
  state.message = clash ? `Not yet. With ${puzzle.names[s]} lying, the ticks and crosses still do not fit.` : 'Not quite. Try moving people.';
  changed('.fa-status');
}

function giveHint() {
  const h2 = hint(puzzle, state.where);
  if (!h2) { state.message = 'Everyone is in the right room. Now name the liar.'; return changed('[data-act="hint"]'); }
  const there = state.where.indexOf(h2.room);
  if (there !== -1) state.where[there] = null;
  state.where[h2.suspect] = h2.room;
  lit = h2.room;
  state.hints++;
  state.hand = nextFree(0);
  state.message = `Hint: ${puzzle.names[h2.suspect]} was in the ${roomName(h2.room)}.`;
  changed('[data-act="hint"]');
}

function restart() {
  state.where = state.where.map(() => null);
  state.hand = 0;
  state.message = '';
  changed();
}

async function share() {
  const text = shareText({ date: state.date, mode: state.mode, level: state.level, seconds: Math.round(state.elapsed / 1000), wrong: state.wrong, hints: state.hints, streak: readStats().streak || 0 });
  try {
    if (navigator.share) await navigator.share({ text });
    else await navigator.clipboard.writeText(text);
    state.message = 'Copied. It never says who lied.';
  } catch (e) { state.message = 'Could not share from this browser.'; }
  show('play');
}

// ---- drawing ----
const MARK = {
  true: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
  false: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>',
  null: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="12" r="3"/></svg>',
};
const MARK_WORD = { true: 'true so far', false: 'false so far', null: 'not known yet' };
const face = (s, size) => svgHtml(avatar(s, size));
const button = (label, act, cls = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${cls}`, onclick: act, ...extra }, label);

function house() {
  const { cols, names, solution } = puzzle;
  const floors = ['Upstairs', 'Downstairs'].map((label, f) => h('div', { class: 'fa-floor' },
    h('p', { class: 'fa-floorname' }, label),
    h('div', { class: 'fa-rooms', style: `--cols:${cols}` }, Array.from({ length: cols }, (_, c) => {
      const r = f * cols + c;
      const s = state.where.indexOf(r);
      return h('button', {
        type: 'button', class: `fa-room${s === -1 ? '' : ' is-full'}${lit === r ? ' is-new' : ''}${state.solved && s === solution.liar ? ' is-liar' : ''}`, 'data-room': r, disabled: state.solved,
        'aria-label': `${roomName(r)}, ${label.toLowerCase()}, ${s === -1 ? 'empty' : names[s]}`, onclick: () => tapRoom(r),
      }, h('span', { class: 'fa-roomname' }, roomName(r)), svgHtml(roomArt(roomName(r)), 'fa-art'),
      s === -1 ? null : h('span', { class: 'fa-who', 'data-id': `p${s}` }, face(s, 40)),
      s === -1 ? null : h('span', { class: 'fa-guest' }, names[s]));
    }))));
  return h('div', { class: 'fa-house' }, svgHtml(roofSvg, 'fa-roof'), h('div', { class: 'fa-walls' }, floors));
}

// In front of the house: the people still to place, then the same row asks who is lying, then the answer.
function lawn() {
  const { names, solution } = puzzle;
  if (state.solved) {
    const { liar } = solution;
    return h('div', { class: 'fa-lawn fa-result' }, face(liar, 64), h('p', { class: 'fa-verdict' }, `${names[liar]} lied.`));
  }
  const everyone = state.where.every((r) => r != null);
  const row = names.map((name, s) => {
    const placed = state.where[s] != null;
    return h('button', {
      type: 'button', class: `fa-pick${placed && !everyone ? ' is-placed' : ''}`, 'data-pick': s,
      ...(everyone ? { 'aria-label': `Accuse ${name} of lying`, onclick: () => accuse(s) } : { 'aria-pressed': state.hand === s ? 'true' : 'false', onclick: () => pick(s) }),
    }, h('span', placed ? {} : { 'data-id': `p${s}` }, face(s, 36)), h('span', {}, name));
  });
  return h('div', { class: `fa-lawn${everyone ? ' is-asking' : ''}${refused ? ' is-wrong' : ''}` },
    everyone ? h('p', { class: 'fa-ask' }, 'Who is lying? Tap to accuse.') : null,
    h('div', { class: 'fa-tray', role: 'group', 'aria-label': everyone ? 'Who is lying?' : 'People. Pick one, then tap a room.' }, row));
}

function testimony() {
  const { names, statements, text, cols, solution } = puzzle;
  return h('ol', { class: 'fa-said' }, names.map((name, s) => {
    const mine = statements.map((st, i) => [st, i]).filter(([st]) => st.by === s);
    const liar = state.solved && s === solution.liar;
    return h('li', { class: `fa-person${liar ? ' is-liar' : ''}` },
      face(s, 40),
      h('div', { class: 'fa-words' }, h('p', { class: 'fa-name' }, liar ? `${name} lied` : `${name} says`),
        h('ul', {}, mine.map(([st, i]) => {
          const t = truth(st, state.where, cols);
          return h('li', { class: `fa-line is-${t}` }, svgHtml(MARK[t], 'fa-mark'), h('span', {}, text[i]), h('span', { class: 'f-visually-hidden fa-sr' }, ` (${MARK_WORD[t]})`));
        }))));
  }));
}

function startClock() {
  clearInterval(clock);
  clock = setInterval(() => {
    if (!state) return clearInterval(clock);
    const el = document.querySelector('[data-timer]');
    if (el && !state.solved) el.textContent = fmt(state.elapsed + Date.now() - state.lastTick);
  }, 1000);
}

function playScreen() {
  const bar = h('div', { class: 'f-playbar fa-bar' },
    h('p', { class: 'f-text' }, `${state.mode === 'daily' ? 'Daily' : 'Practice'} · ${LEVEL_NAMES[state.level]}`),
    h('span', { class: 'f-text fa-timer', 'data-timer': '' }, fmt(state.elapsed)));
  mountMenu({
    mount: bar, config: MENU, stack,
    ctx: () => ({ inProgress: !state.solved, roundOver: state.solved }),
    on: {
      home: () => { show('home'); stack.reset(); },
      newRound: () => newPractice(),
      end: () => { saved.clear(); state = null; stack.reset(); show('home'); },
    },
  });
  const placed = state.where.filter((r) => r != null).length;
  const prompt = state.solved ? `Solved in ${fmt(state.elapsed)}.${state.message ? ` ${state.message}` : ''}`
    : state.message || (placed === 0 ? 'Put everyone in a room. One person is lying: every word of theirs is false.'
      : placed < puzzle.names.length ? 'Ticks and crosses show what fits so far.' : 'The liar has only crosses, everyone else only ticks.');
  const levels = state.mode === 'practice' ? h('div', { class: 'fa-levels', role: 'group', 'aria-label': 'New practice puzzle' },
    LEVELS.map((l) => button(LEVEL_NAMES[l], () => { if (l !== state.level) newPractice(l); }, 'secondary', { 'aria-pressed': l === state.level ? 'true' : 'false' }))) : null;
  const actions = state.solved
    ? h('div', { class: 'fa-actions' }, button('Share result', share, 'primary'), button(state.mode === 'daily' ? 'Practice puzzle' : 'Next puzzle', () => newPractice()))
    : h('div', { class: 'fa-actions' }, button('Hint', giveHint, 'secondary', { 'data-act': 'hint' }), button('Clear rooms', restart, 'secondary', { disabled: placed === 0 }));
  startClock();
  const status = h('p', { class: 'f-text fa-status', role: 'status', tabindex: '-1' }, prompt);
  const foot = h('div', { class: 'fa-foot' }, actions, levels);
  return h('main', { class: `screen f-wrap--play fa-play${state.solved ? ' is-solved' : ''}`, id: 'main' },
    h('div', { class: 'fa-layout' },
      h('div', { class: 'fa-stage' }, svgHtml(nightSvg(), 'fa-night'), bar, house(), lawn()),
      h('div', { class: 'fa-notes' }, status, ...(state.solved ? [foot, testimony()] : [testimony(), foot]))));
}

const screens = {
  home: () => {
    const stats = readStats();
    const resume = resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const done = stats.last === utcDay();
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'False Alibi',
      tagline: 'Everyone says where they were. One of them is lying. Put them in their rooms and name the liar.',
      players: stats.streak ? `Daily puzzle, ${stats.streak}-day streak` : 'Daily puzzle, and practice',
      primary: resume || { label: done ? 'View today’s result' : 'Today’s puzzle', act: 'daily' },
      secondary: [{ label: 'Practice puzzle', act: 'practice' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="daily"]')?.addEventListener('click', () => play('daily'));
    main.querySelector('[data-act="practice"]')?.addEventListener('click', () => { saved.clear(); play('practice', lastLevel()); });
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    return main;
  },
  play: playScreen,
};

function show(name) {
  const y = name === 'play' && document.querySelector('.fa-play') ? window.scrollY : 0;
  if (name === 'home') { state = null; clearInterval(clock); }
  app.replaceChildren(screens[name]());
  window.scrollTo(0, y);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
