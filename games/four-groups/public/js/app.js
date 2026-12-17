// Four groups UI. The rules and puzzles live in engine.js; this file draws the board and keeps the saved game.
// Screens: home (kit template) and play (sixteen words, the groups found so far, mistakes left, submit, shuffle, share).
// The daily puzzle comes first; practice is unlimited. Everything is saved on this device after every move.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import {
  TIERS, MAX_MISTAKES, buildPuzzle, dailyPuzzle, dailyIndex, dailySeed, puzzleNo, dateKey, newGame, guess, revealRest,
  isWon, isLost, isOver, shuffled, shareText, nextStreak,
} from './engine.js';
import { PUZZLES } from './puzzles.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'four-groups', version: 1 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let play = null; // { mode, index, seed, date, puzzle, game, picked: [tile ids] }
let message = '';
let shownShare = '';
let focusTile = null; // tile id that holds the grid's one tab stop

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};
const svg = (inner, cls = 'fg-shape') => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  s.innerHTML = inner;
  return s;
};
// One shape per tier, so a group is told apart by shape and name as well as colour.
const SHAPES = {
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  square: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/>',
  triangle: '<path d="M12 3.5 21.5 20.5H2.5z" stroke-linejoin="round"/>',
  diamond: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z" stroke-linejoin="round"/>',
};
const shapeOf = (tier) => svg(SHAPES[TIERS[tier].shape]);

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
guardLeave({ inProgress: () => play !== null && !isOver(play.game) });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New practice puzzle', end: 'End puzzle' } };

const todayKey = () => dateKey();
const dailyRecord = () => readJson('fourgroups.daily', null);
const doneToday = () => dailyRecord()?.date === todayKey();
const streakCount = () => readJson('fourgroups.streak', null)?.count || 0;

function persist() {
  if (!play) return;
  saved.save({ mode: play.mode, index: play.index, seed: play.seed, date: play.date, game: play.game });
}

function begin(mode, index, seed, date = null, game = null) {
  const puzzle = buildPuzzle(index, seed);
  play = { mode, index, seed, date, puzzle, game: game || newGame(puzzle), picked: [] };
  message = '';
  shownShare = '';
  focusTile = play.game.order[0] ?? null;
}

function loadSaved() {
  const s = saved.load();
  if (!s || !s.game) return false;
  begin(s.mode, s.index, s.seed, s.date, s.game);
  return true;
}

function newPractice() {
  saved.clear();
  begin('practice', Math.floor(Math.random() * PUZZLES.length), Math.floor(Math.random() * 4294967296));
  persist();
  go('play');
}

function todayGame() {
  const day = todayKey();
  saved.clear();
  const rec = dailyRecord();
  const index = dailyIndex(day);
  begin('daily', index, dailySeed(day), day, rec?.date === day ? rec.game : null);
  if (rec?.date !== day) persist();
  go('play');
}

function finish() {
  saved.clear();
  if (play.mode !== 'daily') return;
  if (dailyRecord()?.date === play.date) return;
  writeJson('fourgroups.daily', { date: play.date, game: play.game });
  // A streak counts days with a solved daily; a lost daily does not extend it.
  if (isWon(play.game)) writeJson('fourgroups.streak', nextStreak(readJson('fourgroups.streak', null), play.date));
}

function toggle(id) {
  if (isOver(play.game)) return;
  const at = play.picked.indexOf(id);
  if (at >= 0) play.picked.splice(at, 1);
  else if (play.picked.length < 4) play.picked.push(id);
  focusTile = id;
  show('play');
}

function submit() {
  if (play.picked.length !== 4 || isOver(play.game)) return;
  const picked = play.picked.slice();
  const r = guess(play.puzzle, play.game, picked);
  if (r.kind === 'repeat') { message = 'You already tried those four. Pick a different set.'; show('play'); return; }
  play.game = r.game;
  if (r.kind === 'solved') {
    play.picked = [];
    message = `Yes, ${TIERS[r.tier].name.toLowerCase()} group: ${play.puzzle.groups[r.tier].title}.`;
  } else {
    const left = MAX_MISTAKES - play.game.mistakes;
    message = r.kind === 'away' ? 'One away. Three of those four belong together.' : 'Not a group.';
    message += left > 0 ? ` ${left} mistake${left === 1 ? '' : 's'} left.` : '';
    play.wrong = picked; // for the one-shot shake
  }
  if (isLost(play.game)) {
    play.game = revealRest(play.puzzle, play.game);
    play.picked = [];
    message = 'Out of mistakes. Here are the groups you missed.';
  } else if (isWon(play.game)) {
    play.picked = [];
    message = `Solved with ${play.game.mistakes} mistake${play.game.mistakes === 1 ? '' : 's'}.`;
  }
  focusTile = play.game.order[0] ?? null;
  if (isOver(play.game)) finish(); else persist();
  show('play');
  play.wrong = null;
}

function shuffle() {
  if (isOver(play.game)) return;
  play.game = { ...play.game, order: shuffled(play.game.order) };
  persist();
  message = 'Shuffled.';
  show('play');
}

function clearPicks() {
  play.picked = [];
  message = '';
  show('play');
}

// A solved or revealed group: shape, tier name and the category, then its four words.
function groupRow(tier) {
  const g = play.puzzle.groups[tier];
  return h('section', { class: `fg-group fg-t${tier}`, 'aria-label': `${TIERS[tier].name} group: ${g.title}` },
    h('p', { class: 'fg-group__head' }, shapeOf(tier), h('span', { class: 'fg-group__tier' }, TIERS[tier].name), h('span', { class: 'fg-group__title' }, g.title)),
    h('p', { class: 'fg-group__words' }, g.words.join(', ')));
}

function colsNow() {
  const grid = document.querySelector('.fg-grid');
  return grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 4;
}

// A word of seven or more letters (or a long phrase) takes the smaller text size, so it fits a tile on a 4x4 board.
const longWord = (text) => text.length > 12 || text.split(/\s+/).some((w) => w.length >= 7);

// On a phone a 4x4 tile is about 70px wide. A word that is still wider than its tile at the CSS size is shrunk to fit
// on one line (down to MIN_FIT px, owner ask 2026-12-15: "auto-shrink long words") instead of breaking mid-word.
const MIN_FIT = 12;
function fitTiles() {
  for (const tile of document.querySelectorAll('.fg-tile')) {
    tile.style.fontSize = '';
    const cs = getComputedStyle(tile);
    const room = tile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit';
    tile.append(probe);
    let widest = 0;
    for (const w of tile.firstChild.textContent.split(/\s+/)) { probe.textContent = w; widest = Math.max(widest, probe.getBoundingClientRect().width); }
    probe.remove();
    const base = parseFloat(cs.fontSize);
    if (widest > room) tile.style.fontSize = `${Math.max(MIN_FIT, Math.floor(base * (room - 2) / widest * 0.97 * 10) / 10)}px`;
  }
}
addEventListener('resize', () => requestAnimationFrame(fitTiles));

function board() {
  const { game, puzzle, picked } = play;
  const tileBtn = (id) => {
    const t = puzzle.tiles[id];
    const on = picked.includes(id);
    return h('button', {
      type: 'button', class: 'fg-tile' + (longWord(t.text) ? ' is-long' : '') + (on ? ' is-on' : '') + (play.wrong?.includes(id) ? ' is-wrong' : ''),
      'aria-pressed': on ? 'true' : 'false', 'data-tile': id, tabindex: id === focusTile ? '0' : '-1',
      onclick: () => toggle(id),
      onkeydown: (e) => {
        const at = game.order.indexOf(id);
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colsNow(), ArrowUp: -colsNow() }[e.key];
        if (step == null) return;
        e.preventDefault();
        const next = game.order[Math.min(game.order.length - 1, Math.max(0, at + step))];
        focusTile = next;
        document.querySelectorAll('.fg-tile').forEach((b) => { b.tabIndex = Number(b.dataset.tile) === next ? 0 : -1; });
        document.querySelector(`.fg-tile[data-tile="${next}"]`)?.focus();
      },
    }, t.text);
  };
  // Each solved group sits in the row of its own rank (Easy first, Tricky last), whatever order they
  // were solved in. The words still in play fill the other rows, four to a row, in their current order.
  let at = 0;
  const slots = [0, 1, 2, 3].map((tier) => {
    if (game.solved.includes(tier)) return groupRow(tier);
    const ids = game.order.slice(at, at + 4);
    at += 4;
    return h('div', { class: 'fg-grid', role: 'group', 'aria-label': 'Words still in play' }, ids.map(tileBtn));
  });
  return h('div', { class: 'fg-board' }, slots);
}

function mistakeMeter() {
  const left = MAX_MISTAKES - play.game.mistakes;
  const dots = Array.from({ length: MAX_MISTAKES }, (_, i) => h('span', { class: 'fg-dot' + (i < left ? ' is-left' : ''), 'aria-hidden': 'true' }));
  return h('p', { class: 'fg-mistakes f-text' }, h('span', { class: 'fg-dots' }, dots), h('span', {}, `Mistakes left: ${left} of ${MAX_MISTAKES}`));
}

function shareControls() {
  const streak = streakCount();
  const text = shareText({ no: play.mode === 'daily' ? puzzleNo(play.date) : 0, game: play.game, streak });
  const label = play.mode === 'daily' ? text : text.replace('Four groups #0', 'Four groups, practice');
  return h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: async () => {
    try {
      if (navigator.share) await navigator.share({ text: label });
      else await navigator.clipboard.writeText(label);
      message = 'Copied. Your share text has no words in it.';
      shownShare = '';
    } catch { message = 'Could not copy. Copy the text below by hand.'; shownShare = label; }
    show('play');
  } }, 'Share result');
}

const screens = {
  home: () => {
    const resume = resumeAction(saved, { label: 'Resume puzzle', note: 'Pick up where you left off.' });
    const done = doneToday();
    const streak = streakCount();
    const primary = resume || { label: done ? 'View today’s result' : 'Today’s puzzle', act: 'today' };
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Four groups',
      tagline: 'Sixteen words hide four groups of four. Find them before you run out of mistakes.',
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
    const { game, mode } = play;
    const over = isOver(game);
    const label = mode === 'daily' ? `Puzzle #${puzzleNo(play.date)}` : 'Practice';
    const bar = h('div', { class: 'f-playbar fg-bar' }, h('p', { class: 'f-text fg-label' }, label));
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: !over, roundOver: over }),
      on: {
        home: () => { show('home'); stack.reset(); },
        newRound: newPractice,
        end: () => { saved.clear(); play = null; show('home'); stack.reset(); },
      },
    });
    const picks = play.picked.length;
    const status = h('p', { class: 'f-text fg-status', role: 'status', 'aria-live': 'polite' },
      message || (over ? '' : picks ? `${picks} of 4 picked.` : 'Pick four words that belong together.'));
    const controls = over
      ? h('div', { class: 'f-btn-row' }, shareControls(), h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: newPractice }, 'Practice puzzle'))
      : h('div', { class: 'f-btn-row' },
        h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: submit, disabled: picks !== 4, 'data-focus': 'submit' }, 'Try these four'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: shuffle }, 'Shuffle'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: clearPicks, disabled: picks === 0 }, 'Clear picks'));
    const side = h('div', { class: 'f-pane f-pane--side fg-side' },
      mistakeMeter(), controls,
      shownShare ? h('pre', { class: 'fg-share' }, shownShare) : null,
      h('p', { class: 'f-help' }, over ? 'Your result is saved on this device. The share text has no words in it.' : 'Colour is never the only clue: every group also has a shape and a name.'));
    const lead = h('div', { class: 'f-pane f-pane--lead fg-lead' }, bar, status, board());
    return h('main', { class: 'screen f-wrap--play fg-play', id: 'main' }, h('div', { class: 'f-wrap f-wrap--play fg-layout' }, lead, side));
  },
};

// Redraw, and keep keyboard focus on the same control, so playing with the keyboard never loses its place.
function show(name) {
  if (name === 'home') play = null;
  const was = document.activeElement;
  const keep = was?.dataset?.tile ? `[data-tile="${was.dataset.tile}"]` : was?.dataset?.focus ? `[data-focus="${was.dataset.focus}"]` : null;
  app.replaceChildren(screens[name]());
  if (name === 'play') fitTiles();
  if (name === 'home') window.scrollTo(0, 0);
  const again = keep && document.querySelector(keep);
  if (again && !again.disabled) again.focus({ preventScroll: true });
}
function go(name) {
  show(name);
  window.scrollTo(0, 0);
  if (name !== 'home') stack.push(name);
}

startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
