// Running Order UI. The rules live in engine.js and the wagons in cars.js; this file draws the yard and keeps the saved game.
// Screens: home (kit template) and play. Tap two cars to swap them (or focus one and use the arrow keys), then send the train.
import { homeHtml, startMascot } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, safeStorage } from './play.js';
import {
  CARS, LEVELS, LEVEL_ORDER, DEFAULT_LEVEL, config, newGame, isOrder, swap, send, hint, hintsLeft, alreadySent, stillOpen, summary,
} from './engine.js';
import { carSvg, engineSvg, yardSvg, markSvg } from './cars.js';
import { snapshot, play as glide, calm, EASE } from './motion.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'code-breaker', version: 2 });
const store = safeStorage();

let game = null;
let picked = null; // the place of the car waiting to be swapped
let message = '';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};
const yard = () => { const s = h('div', { class: 'ro-sky', 'aria-hidden': 'true' }); s.innerHTML = yardSvg(); return s; };
const art = (html) => { const s = h('span', { class: 'ro-art' }); s.innerHTML = html; return s; };

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen || 'home') });
function goHome() {
  if (location.pathname !== '/' || location.search || location.hash) history.replaceState(null, '', '/');
  show('home');
  stack.reset();
}
guardLeave({ inProgress: () => app.querySelector('.ro-play.is-playing') !== null && game.sends.length > 0, goHome });

const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New train', end: 'End game' } };

const lastLevel = () => (LEVELS[store?.getItem('cb:difficulty')] ? store?.getItem('cb:difficulty') : DEFAULT_LEVEL);
const persist = () => { if (game?.status === 'playing') saved.save(game); else saved.clear(); };

function loadSaved() {
  const s = saved.load();
  if (!s || !LEVELS[s.level]) return false;
  const n = config(s.level).cars;
  if (!isOrder(s.secret, n) || !isOrder(s.order, n) || !Array.isArray(s.sends) || !Array.isArray(s.pins)) return false;
  game = s;
  return true;
}

function start(level = lastLevel()) {
  try { store?.setItem('cb:difficulty', level); } catch { /* storage full: only the choice is forgotten */ }
  game = newGame({ level, last: game?.secret ?? null });
  picked = null;
  message = '';
  persist();
}
const startOver = (level) => { start(level); show('play'); };

// Cars glide to their new places (motion.js, by data-id).
function update(next, note = '') {
  const snap = snapshot(app);
  game = next;
  picked = null;
  message = note;
  persist();
  show('play');
  glide(app, snap, {});
}

function tap(i) {
  if (game.status !== 'playing') return;
  if (game.pins.includes(i)) { message = 'The signalman pinned that car. It is in its place.'; return show('play', i); }
  if (picked === null || picked === i) {
    picked = picked === i ? null : i;
    message = '';
    return show('play', i);
  }
  update(swap(game, picked, i));
  focusCar(i);
}

function nudge(i, by) {
  const j = i + by;
  if (j < 0 || j >= game.order.length) return;
  const next = swap(game, i, j);
  if (next === game) return;
  update(next);
  focusCar(j);
}
const focusCar = (i) => app.querySelector(`[data-place="${i}"]`)?.focus();

function dispatch() {
  if (game.status !== 'playing' || alreadySent(game)) return;
  const next = send(game);
  const last = next.sends.at(-1);
  update(next, next.status === 'playing' ? `${summary(last)}.` : '');
  if (next.status !== 'playing') window.scrollTo(0, 0);
  if (next.status === 'playing') roundTrip();
}

// A sent train runs out of the yard engine first and comes back in from the far side.
function roundTrip() {
  const el = app.querySelector('.ro-train');
  if (calm() || !el?.animate) return;
  el.animate([
    { transform: 'none', easing: 'cubic-bezier(.5,0,.9,.5)' },
    { transform: 'translateX(-100vw)', offset: 0.45 },
    { transform: 'translateX(100vw)', offset: 0.451, easing: EASE },
    { transform: 'none' },
  ], { duration: 800 });
}

function car(id, i) {
  const playing = game.status === 'playing';
  const pinned = playing && game.pins.includes(i);
  const inner = [art(carSvg(id)), h('span', { class: 'ro-name' }, CARS[id].name)];
  if (!playing) return h('div', { class: 'ro-car', 'data-id': id }, inner);
  return h('button', {
    type: 'button', class: `ro-car${picked === i ? ' is-picked' : ''}${pinned ? ' is-pinned' : ''}`, 'data-place': i, 'data-id': id,
    'aria-pressed': picked === i ? 'true' : 'false',
    'aria-label': `Place ${i + 1}: ${CARS[id].name}${pinned ? ', pinned in its place' : ''}`,
    onclick: () => tap(i),
    onkeydown: (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (by) { e.preventDefault(); nudge(i, by); }
    },
  }, inner);
}

const train = (order) => h('div', { class: 'ro-train', style: `--ro-n:${order.length}`, role: 'group', 'aria-label': 'Your train, engine first' },
  h('div', { class: 'ro-loco', 'aria-hidden': 'true' }, art(engineSvg())), order.map((id, i) => car(id, i)));

const COUNTS = [['home', 'in place'], ['forward', 'move forward'], ['back', 'move back']];
const mark = (k) => { const s = h('span', { class: 'ro-mark' }); s.innerHTML = markSvg(k); return s; };
const counts = (s) => h('ul', { class: 'ro-counts', 'aria-label': summary(s) },
  COUNTS.map(([k, label]) => h('li', { class: `ro-count ro-count--${k}${s[k] ? '' : ' is-none'}` }, h('b', {}, String(s[k])), h('span', {}, mark(k), label))));

// At most 5,040. (toLocaleString loads the number formats on first use, a visible stall on an old phone.)
const withComma = (n) => String(n).replace(/(\d)(\d{3})$/, '$1,$2');

function log() {
  const c = config(game.level);
  if (!game.sends.length) {
    return h('section', { class: 'ro-log ro-log--empty', 'aria-label': 'Sent trains' },
      h('p', {}, 'Each train you send comes back with three numbers:'),
      h('ul', { class: 'ro-explain' }, [['home', 'cars in place'], ['forward', 'cars that belong nearer the engine'], ['back', 'cars that belong nearer the tail']]
        .map(([k, text]) => h('li', {}, mark(k), text))));
  }
  const open = stillOpen(game);
  const rows = game.sends.map((s, k) => h('li', { class: 'ro-sent' },
    h('p', { class: 'ro-sent__head' }, h('b', {}, `Train ${k + 1}`), s.home === c.cars ? null : h('span', {}, open[k] === 1 ? 'only 1 order fits' : `${withComma(open[k])} orders still fit`)),
    h('p', { class: 'ro-chips', style: `--ro-n:${s.order.length}`, role: 'img', 'aria-label': s.order.map((id) => CARS[id].name).join(', ') },
      s.order.map((id) => art(carSvg(id)))),
    counts(s))).reverse();
  return h('section', { class: 'ro-log', 'aria-label': 'Sent trains' }, h('ol', { reversed: true }, rows));
}

const button = (label, act, cls = 'secondary', attrs = {}) => h('button', { type: 'button', class: `f-btn f-btn--${cls}`, onclick: act, ...attrs }, label);

const levelPicker = () => h('div', { class: 'ro-levels', role: 'group', 'aria-label': 'Start a new train' }, LEVEL_ORDER.map((l) => button(
  [h('b', {}, LEVELS[l].name), h('span', {}, `${LEVELS[l].cars} cars`)], () => startOver(l), 'secondary', { 'aria-pressed': l === game.level ? 'true' : 'false' })));

// What the yard says, then what there is to press.
function controls() {
  if (game.status !== 'playing') {
    const n = game.sends.length;
    const text = game.status === 'won'
      ? `Right order, in ${n} ${n === 1 ? 'train' : 'trains'}${game.pins.length ? ` with ${game.pins.length} ${game.pins.length === 1 ? 'tip' : 'tips'}` : ''}.`
      : 'Out of trains. This was the order.';
    return [text,
      h('div', { class: 'ro-actions' }, button('Play again', () => startOver(game.level), 'primary')),
      levelPicker()];
  }
  const sent = alreadySent(game);
  const left = hintsLeft(game);
  return [message || (picked === null ? 'Tap two cars to swap them.' : 'Now tap the car to swap it with.'),
    h('div', { class: 'ro-actions' },
      button(sent ? 'Sent: swap a car' : 'Send the train', dispatch, 'primary', { disabled: sent }),
      button(left ? `Get a tip (${left} left)` : 'No tips left', () => update(hint(game), 'One car is pinned in its place.'), 'secondary', { disabled: !left })),
    game.sends.length || game.pins.length ? null : levelPicker(),
  ];
}

// Trains left: a lamp for each, lit until it is spent, with the number beside them.
function lamps() {
  const total = config(game.level).sends;
  const left = total - game.sends.length;
  return h('p', { class: 'ro-lamps' }, h('span', { class: 'ro-dots', 'aria-hidden': 'true' },
    Array.from({ length: total }, (_, i) => h('span', { class: `ro-dot${i < left ? ' is-lit' : ''}` }))), h('span', { 'aria-label': `${left} of ${total} trains left` }, `${left} left`));
}

const screens = {
  home: () => {
    const resume = resumeAction(saved, { label: 'Resume game', note: 'Pick up where you left off.' });
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Running Order',
      tagline: 'Put the freight cars in their secret order before the yard runs out of trains.',
      players: '1 player',
      primary: resume || { label: 'Start game', act: 'new' },
      secondary: resume ? [{ label: 'New game', act: 'new' }] : [],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="new"]')?.addEventListener('click', () => { start(); go('play'); });
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => { if (loadSaved()) go('play'); });
    return main;
  },
  play: () => {
    const [said, ...buttons] = controls();
    const bar = h('div', { class: 'f-playbar ro-bar' }, h('h1', { class: 'ro-title' }, config(game.level).name), lamps());
    mountMenu({
      mount: bar, config: MENU, stack,
      ctx: () => ({ inProgress: game.status === 'playing', roundOver: game.status !== 'playing' }),
      on: {
        home: goHome,
        newRound: () => startOver(game.level),
        end: () => { saved.clear(); game = null; show('home'); stack.reset(); },
      },
    });
    return h('main', { class: `screen cb-main ro-play is-${game.status}`, id: 'main', tabindex: '-1' },
      h('div', { class: 'ro-scene' },
        h('div', { class: 'ro-view' }, yard(), h('div', { class: 'ro-in' }, bar, train(game.status === 'playing' ? game.order : game.secret))),
        h('p', { class: 'ro-status', role: 'status' }, said)),
      h('div', { class: 'ro-layout' }, h('div', { class: 'ro-yard' }, buttons), log()));
  },
};

function show(name, focusPlace = null) {
  const y = window.scrollY;
  app.replaceChildren(screens[name]());
  if (name === 'home') startMascot(app);
  else window.scrollTo(0, y);
  if (focusPlace !== null) focusCar(focusPlace);
}
function go(name) {
  stack.push(name);
  show(name);
  window.scrollTo(0, 0);
}

// Enter sends the train unless a button already has the key.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && game && app.querySelector('.ro-play') && !e.target.closest?.('button, a, dialog')) dispatch();
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

show('home');
