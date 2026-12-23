// Gather UI. The rules and puzzles live in engine.js; this file draws the board and keeps the saved game.
// Screens: home (kit template) and play (the sets named so far, linked bunches, loose words, link, shuffle, share).
// The daily puzzle comes first; practice is unlimited. Everything is saved on this device after every move.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import {
  TIERS, MAX_MISTAKES, PAR_LINKS, buildPuzzle, buildLegacy, dailyIndex, dailySeed, puzzleNo, dateKey, newGame, link, revealRest,
  fromLegacy, tally, isWon, isLost, isOver, shuffled, shareText, nextStreak,
} from './engine.js';
import { PUZZLES } from './puzzles.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'four-groups', version: 1 });
const store = safeStorage();
const readJson = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

let play = null; // { mode, index, seed, date, puzzle, game, picked: [tile ids], bunch: tier or null }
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

// A game saved before the board changed has no held list: it opens with its old words and carries its score over.
function begin(mode, index, seed, date = null, game = null) {
  const old = game && (game.legacy || !game.held);
  const puzzle = old ? buildLegacy(index, seed) : buildPuzzle(index, seed);
  play = { mode, index, seed, date, puzzle, game: !game ? newGame(puzzle) : game.held ? game : fromLegacy(game), picked: [], bunch: null };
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

// Every tile id the next try would link: the picked words and the whole picked bunch.
const chosen = () => [...(play.bunch === null ? [] : play.game.held[play.bunch]), ...play.picked];
const canLink = () => play.picked.length >= (play.bunch === null ? 2 : 1);

function toggle(id) {
  if (isOver(play.game)) return;
  const at = play.picked.indexOf(id);
  if (at >= 0) play.picked.splice(at, 1);
  else play.picked.push(id);
  focusTile = id;
  message = '';
  show('play');
}

function toggleBunch(tier) {
  if (isOver(play.game)) return;
  play.bunch = play.bunch === tier ? null : tier;
  message = '';
  show('play');
}

function submit() {
  if (!canLink() || isOver(play.game)) return;
  const picked = chosen();
  const r = link(play.puzzle, play.game, picked);
  if (r.kind === 'repeat') { message = 'You already tried that. Change your pick.'; show('play'); return; }
  play.game = r.game;
  if (r.kind === 'set') {
    message = `A whole set: ${play.puzzle.groups[r.tier].title}.`;
  } else if (r.kind === 'link') {
    message = `Linked. ${play.game.held[r.tier].length} belong together, and there are more.`;
  } else {
    const left = MAX_MISTAKES - play.game.misses;
    message = r.kind === 'away' ? 'All but one of those belong together.' : 'Those do not belong together.';
    message += left > 0 ? ` ${left} miss${left === 1 ? '' : 'es'} left.` : '';
    play.wrong = picked; // for the one-shot shake
  }
  if (r.kind === 'set' || r.kind === 'link') { play.picked = []; play.bunch = null; }
  if (isLost(play.game)) {
    play.game = revealRest(play.puzzle, play.game);
    play.picked = [];
    play.bunch = null;
    message = 'Out of misses. Here are the sets you had left.';
  } else if (isWon(play.game)) {
    message = `All four: ${tally(play.game)}. Par is ${PAR_LINKS} links.`;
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
  play.bunch = null;
  message = '';
  show('play');
}

// A named set: its shape, its name and its words.
function groupRow(tier) {
  const g = play.puzzle.groups[tier];
  return h('section', { class: `fg-group fg-t${tier}`, 'aria-label': `Set of ${g.words.length}: ${g.title}` },
    h('p', { class: 'fg-group__head' }, shapeOf(tier), h('span', { class: 'fg-group__title' }, g.title)),
    h('p', { class: 'fg-group__words' }, g.words.join(', ')));
}

// Words linked so far that are not yet the whole set. Picking the bunch and one more word adds to it.
function bunchButton(tier) {
  const words = play.game.held[tier].map((id) => play.puzzle.tiles[id].text);
  const on = play.bunch === tier;
  return h('button', {
    type: 'button', class: `fg-bunch fg-t${tier}` + (on ? ' is-on' : '') + (play.wrong?.some((id) => play.game.held[tier].includes(id)) ? ' is-wrong' : ''),
    'aria-pressed': on ? 'true' : 'false', 'data-focus': `bunch-${tier}`, onclick: () => toggleBunch(tier),
  }, shapeOf(tier), h('span', { class: 'fg-bunch__words' }, words.join(', ')), h('span', { class: 'fg-bunch__more' }, 'and more'));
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
  const held = [0, 1, 2, 3].filter((t) => game.held[t].length);
  return h('div', { class: 'fg-board' },
    game.solved.map(groupRow),
    held.map(bunchButton),
    game.order.length ? h('div', { class: 'fg-grid', role: 'group', 'aria-label': 'Loose words' }, game.order.map(tileBtn)) : null);
}

function score() {
  const left = MAX_MISTAKES - play.game.misses;
  const dots = Array.from({ length: MAX_MISTAKES }, (_, i) => h('span', { class: 'fg-dot' + (i < left ? ' is-left' : ''), 'aria-hidden': 'true' }));
  return h('p', { class: 'fg-mistakes f-text' },
    h('span', { class: 'fg-links' }, `${play.game.links} link${play.game.links === 1 ? '' : 's'}, par ${PAR_LINKS}`),
    h('span', { class: 'fg-left' }, h('span', { class: 'fg-dots' }, dots), h('span', {}, `${left} miss${left === 1 ? '' : 'es'} left`)));
}

function shareControls() {
  const streak = streakCount();
  const text = shareText({ no: play.mode === 'daily' ? puzzleNo(play.date) : 0, game: play.game, streak });
  const label = play.mode === 'daily' ? text : text.replace('Gather #0', 'Gather, practice');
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
      title: 'Gather',
      tagline: 'Eighteen words hide four sets. You are not told how big each one is.',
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
    const picks = chosen().length;
    const status = h('p', { class: 'f-text fg-status', role: 'status', 'aria-live': 'polite' },
      message || (over ? '' : picks ? `${picks} picked.` : 'Pick words that belong together, two or more, then link them.'));
    const controls = over
      ? h('div', { class: 'f-btn-row' }, shareControls(), h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: newPractice }, 'Practice puzzle'))
      : h('div', { class: 'fg-actions' },
        h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: submit, disabled: !canLink(), 'data-focus': 'submit' }, 'Link them'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: shuffle, 'data-focus': 'shuffle' }, 'Shuffle'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: clearPicks, disabled: picks === 0 }, 'Clear'));
    const side = h('div', { class: 'f-pane f-pane--side fg-side' },
      score(), controls,
      shownShare ? h('pre', { class: 'fg-share' }, shownShare) : null,
      over ? h('p', { class: 'f-help' }, 'Your result is saved on this device. The share text has no words in it.') : null);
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
