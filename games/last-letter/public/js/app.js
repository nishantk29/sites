// Last Letter screens. Game rules live in engine.js; this file only draws and wires them.
// Keep: sentence-case labels, one primary button per screen, primary action at the bottom.
import * as E from './engine.js';
import { online } from './online.js';
import { guardLeave } from './play.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';

const app = document.getElementById('app');
const TICK_MS = 100;
const SPEECH_OK = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const WAKE_OK = 'wakeLock' in navigator;

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};

// Names and settings are a convenience for the next trip. Storage can be blocked, so every access is guarded.
const KEY_NAMES = 'last-letter:names';
const KEY_SETTINGS = 'last-letter:settings';
const remember = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window: fine without it */ }
  },
};

const saved = remember.get(KEY_SETTINGS, {});
const savedNames = remember.get(KEY_NAMES, null);
const setup = {
  names: Array.isArray(savedNames) && savedNames.length >= E.MIN_PLAYERS && savedNames.length <= E.MAX_PLAYERS
    ? savedNames.map(String) : ['', ''],
  category: E.normaliseCategory(saved.category),
  timer: E.normaliseTimer(saved.timer),
  readAloud: SPEECH_OK && saved.readAloud === true,
  error: '',
};

let screen = 'home';   // home | how | play | over | online (a room, drawn by online.js)
let game = null;       // engine state while a game is on
let step = 'listen';   // listen: timer running; pick: referee picks the last letter
let clock = null;      // { elapsed, runningSince } for the current turn
let ticker = null;
let wakeLock = null;
let shownLetter = null; // to animate the letter only when it changes
let notice = '';        // one line about the last thing that happened
let view = {};          // live nodes the timer paints every tick

const plural = (n) => (n === 1 ? '' : 's');

// ---- timer: counts only while listening, so the referee can judge without losing time ----
const elapsedNow = () => clock.elapsed + (clock.runningSince == null ? 0 : performance.now() - clock.runningSince);

function startTurnClock() {
  clock = { elapsed: 0, runningSince: performance.now() };
  if (!ticker) ticker = setInterval(tick, TICK_MS);
}
const pauseClock = () => {
  if (clock.runningSince != null) { clock.elapsed = elapsedNow(); clock.runningSince = null; }
};
const resumeClock = () => { if (clock.runningSince == null) clock.runningSince = performance.now(); };

function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
}

function tick() {
  if (!game || game.status !== 'playing' || screen !== 'play') return stopTicker();
  const left = E.turnTimeLeft(game.timer, elapsedNow());
  if (clock.runningSince != null && left === 0) return lifeLost('timeout');
  paintTimer(left);
}

function paintTimer(leftMs) {
  if (!view.fill) return;
  view.fill.style.transform = `scaleX(${Math.max(0, leftMs / (game.timer * 1000))})`;
  const secs = Math.ceil(leftMs / 1000);
  view.num.textContent = String(secs);
  view.bar.setAttribute('aria-valuenow', String(secs));
}

// ---- actions ----
function judgeGood() {
  pauseClock();
  step = 'pick';
  render('.pad .f-btn');
}

function backToListen() {
  step = 'listen';
  resumeClock();
  render('.turn-line');
}

function pickLetter(letter) {
  game = E.acceptWord(game, letter);
  afterTurn();
}

function lifeLost(reason) {
  game = E.loseLife(game, reason);
  afterTurn();
}

function afterTurn() {
  step = 'listen';
  notice = eventText(game.last);
  if (game.status === 'over') {
    stopTicker();
    releaseWakeLock();
    cancelSpeech();
    screen = 'over';
    return render('[data-focus]');
  }
  startTurnClock();
  speak(E.speechLine(game));
  render('.turn-line');
}

function eventText(last) {
  if (!last) return '';
  if (last.type === 'accepted') return `Good word. The next letter is ${last.letter}.`;
  const why = { timeout: "Time's up", 'not-a-word': 'Not a word', 'already-said': 'Already said' }[last.type];
  return `${why}. ${last.eliminated ? `${last.player} is out.` : `${last.player} loses a life.`}`;
}

function startGame() {
  const cleaned = E.cleanNames(setup.names);
  if (cleaned.error) {
    setup.error = cleaned.error;
    return render('.error');
  }
  setup.error = '';
  setup.names = cleaned.names;
  remember.set(KEY_NAMES, cleaned.names);
  game = E.newGame({ names: cleaned.names, category: setup.category, timer: setup.timer });
  screen = 'play';
  step = 'listen';
  notice = '';
  shownLetter = null;
  startTurnClock();
  acquireWakeLock();
  speak(E.speechLine(game));
  render('.turn-line');
}

function playAgain() {
  game = E.playAgain(game);
  screen = 'play';
  step = 'listen';
  notice = '';
  shownLetter = null;
  startTurnClock();
  acquireWakeLock();
  speak(E.speechLine(game));
  render('.turn-line');
}

function quit() {
  if (!confirm('End this game? The lives and letters so far will be lost.')) return;
  stopTicker();
  releaseWakeLock();
  cancelSpeech();
  game = null;
  go('home');
}

function go(name) {
  screen = name;
  render();
  window.scrollTo(0, 0);
}

// ---- speech and screen wake lock: both optional, both guarded ----
function speak(text) {
  if (!SPEECH_OK || !setup.readAloud) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 1;
    speechSynthesis.speak(u);
  } catch { /* speech can fail quietly; the screen still shows the letter */ }
}

function cancelSpeech() {
  try { if (SPEECH_OK) speechSynthesis.cancel(); } catch { /* nothing to cancel */ }
}

async function acquireWakeLock() {
  if (!WAKE_OK || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { wakeLock = null; }
}

function releaseWakeLock() {
  try { if (wakeLock) wakeLock.release(); } catch { /* already gone */ }
  wakeLock = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && screen === 'play' && game && game.status === 'playing') acquireWakeLock();
});

// ---- screens ----
function setName(i, value) { setup.names[i] = value; }

function addName() {
  if (setup.names.length >= E.MAX_PLAYERS) return;
  setup.names.push('');
  render(`#p${setup.names.length - 1}`);
}

function removeName(i) {
  if (setup.names.length <= E.MIN_PLAYERS) return;
  setup.names.splice(i, 1);
  render(`#p${Math.max(0, i - 1)}`);
}

function saveSettings() {
  remember.set(KEY_SETTINGS, { category: setup.category, timer: setup.timer, readAloud: setup.readAloud });
}

function homePage() {
  // The kit's home template (packages/game-kit/home.js), with the setup form in the panel. Start game sits with the
  // other actions and submits the form (form="ll-setup"). How to play lives behind the top bar's help icon.
  const form = h('form', { id: 'll-setup', class: 'll-setup', novalidate: true, onsubmit: (e) => { e.preventDefault(); startGame(); } },
      h('div', { class: 'stack' },
        h('p', { class: 'field-label' }, `Players (${E.MIN_PLAYERS} to ${E.MAX_PLAYERS})`),
        setup.names.map((name, i) => h('div', { class: 'name-row' },
          h('label', { class: 'sr-only', for: `p${i}` }, `Player ${i + 1} name`),
          h('input', {
            id: `p${i}`, class: 'field', value: name, placeholder: `Player ${i + 1}`,
            maxlength: E.NAME_MAX, autocomplete: 'off', autocapitalize: 'words',
            oninput: (e) => setName(i, e.target.value),
          }),
          setup.names.length > E.MIN_PLAYERS
            ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => removeName(i) }, 'Remove')
            : null)),
        setup.names.length < E.MAX_PLAYERS
          ? h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: addName }, 'Add player')
          : null),
      h('div', { class: 'setting' },
        h('label', { class: 'field-label', for: 'category' }, 'Category'),
        h('select', {
          id: 'category', class: 'field', onchange: (e) => { setup.category = e.target.value; saveSettings(); },
        }, E.CATEGORIES.map((c) => h('option', { value: c, selected: c === setup.category }, c)))),
      h('div', { class: 'setting' },
        h('label', { class: 'field-label', for: 'timer' }, 'Seconds per turn'),
        h('select', {
          id: 'timer', class: 'field', onchange: (e) => { setup.timer = E.normaliseTimer(e.target.value); saveSettings(); },
        }, E.TIMER_CHOICES.map((t) => h('option', { value: t, selected: t === setup.timer }, `${t} seconds`)))),
      SPEECH_OK
        ? h('label', { class: 'check-row' },
          h('input', {
            type: 'checkbox', checked: setup.readAloud,
            onchange: (e) => { setup.readAloud = e.target.checked; saveSettings(); },
          }),
          h('span', {}, 'Read aloud'))
        : null,
      setup.error ? h('p', { class: 'error', role: 'alert' }, setup.error) : null);
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Last Letter',
    tagline: 'A word game for the car. Each word starts with the last letter of the one before.',
    players: `For ${E.MIN_PLAYERS} to ${E.MAX_PLAYERS} players`,
    mascot: MASCOT,
    setup: '<div data-slot="setup"></div>',
    primary: { label: 'Start game', attrs: 'type="submit" form="ll-setup"' },
    secondary: [{ label: 'Play on everyone’s phones', act: 'online', note: 'Everyone types their word on their own phone.' }],
  }), 'text/html').body.firstElementChild);
  main.querySelector('[data-slot="setup"]').replaceWith(form);
  main.querySelector('[data-act="online"]').addEventListener('click', () => online.open());
  return main;
}

function howPage() {
  return h('main', { class: 'f-wrap' },
    h('div', { class: 'f-pane f-pane--lead' },
      h('h2', { class: 'screen-title' }, 'How to play')),
    h('div', { class: 'f-pane f-pane--side' },
      h('p', { class: 'lede goal' }, 'Be the last player with a life left.'),
      h('ol', { class: 'steps' },
        h('li', {}, 'Add two to eight players and pick a category. Everyone starts with three lives.'),
        h('li', {}, 'Whoever holds the phone is the referee. They can play too.'),
        h('li', {}, 'The phone shows a letter. On your turn, say a word out loud that fits the category and starts with that letter, before time runs out.'),
        h('li', {}, 'If the word counts, the referee taps ', h('strong', {}, 'Good word'), ', then taps its last letter. That is the next player\'s letter.'),
        h('li', {}, 'If time runs out, or the referee taps ', h('strong', {}, 'Not a word'), ' or ', h('strong', {}, 'Already said'), ', you lose a life. The next player gets the same letter.'),
        h('li', {}, 'Lose all three lives and you are out.'),
        h('li', {}, 'To play on everyone’s phones, tap ', h('strong', {}, 'Play on everyone’s phones'), ' and tap ', h('strong', {}, 'Host a game'), '. Each player types their word on their own phone, and anyone can challenge a word that does not count.')),
      h('p', { class: 'note example' }, 'For example, the category is Animals and the letter is T. You say \u201ctiger\u201d, so the next player needs an animal that starts with R.'),
      h('div', { class: 'spacer' }),
      h('button', { class: 'f-btn f-btn--primary f-btn--block', onclick: () => go('home') }, 'Back')));
}

function livesList() {
  return h('ul', { class: 'lives f-box', 'aria-label': 'Lives' },
    game.players.map((p, i) => {
      const out = p.lives === 0;
      return h('li', { class: `life-row${out ? ' is-out' : ''}${i === game.turn && !out ? ' is-turn' : ''}` },
        h('span', { class: 'life-name' }, p.name),
        out
          ? h('span', { class: 'note' }, 'Out')
          : h('span', { class: 'pips' },
            h('span', { class: 'sr-only' }, `${p.lives} of ${E.LIVES} lives`),
            Array.from({ length: E.LIVES }, (_, k) => h('span', { class: `pip${k < p.lives ? ' on' : ''}`, 'aria-hidden': 'true' }))));
    }));
}

function playPage() {
  const p = E.currentPlayer(game);
  const changed = shownLetter !== null && shownLetter !== game.letter;
  shownLetter = game.letter;
  view = {};

  const letter = h('p', { class: `big-letter${changed ? ' letter-in' : ''}` },
    h('span', { class: 'sr-only' }, 'Letter '), game.letter);

  let timerBlock;
  if (step === 'listen') {
    view.fill = h('div', { class: 'timer-fill' });
    view.bar = h('div', {
      class: 'timer', role: 'progressbar', 'aria-label': 'Time left in this turn',
      'aria-valuemin': '0', 'aria-valuemax': String(game.timer), 'aria-valuenow': String(game.timer),
    }, view.fill);
    view.num = h('p', { class: 'timer-num', 'aria-hidden': 'true' }, String(game.timer));
    timerBlock = h('div', { class: 'timer-wrap' }, view.bar, view.num);
  } else {
    timerBlock = h('p', { class: 'note' }, 'Timer paused. Tap the last letter of their word.');
  }

  const actions = step === 'listen'
    ? h('div', { class: 'actions' },
      h('div', { class: 'f-btn-row' },
        h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick: () => lifeLost('not-a-word') }, 'Not a word'),
        h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick: () => lifeLost('already-said') }, 'Already said')),
      SPEECH_OK && setup.readAloud
        ? h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: () => speak(E.speechLine(game)) }, 'Say it again')
        : null,
      h('button', { type: 'button', class: 'f-btn f-btn--primary f-btn--block', onclick: judgeGood }, 'Good word'))
    : h('div', { class: 'actions' },
      h('div', { class: 'pad', role: 'group', 'aria-label': 'Last letter of the word' },
        E.LETTERS.split('').map((L) => h('button', {
          type: 'button', class: 'f-btn f-btn--secondary', 'aria-label': `Last letter ${L}`,
          onclick: () => pickLetter(L),
        }, L))),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: backToListen }, 'Back'));

  return h('div', { class: 'play-wrap' },
    // The game's own bar under the kit top bar: just End game (the name is already in the top bar).
    h('div', { class: 'play-bar' },
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: quit }, 'End game')),
    h('main', { class: 'f-wrap f-wrap--play' },
      h('div', { class: 'f-pane f-pane--lead' },
        h('p', { class: 'note' }, `${game.category}, ${game.timer} seconds a turn`),
        h('h2', { class: 'turn-line', tabindex: '-1', 'data-focus': '' }, `${p.name}'s turn`),
        h('div', { class: 'f-box letter-stage' }, letter)),
      h('div', { class: 'f-pane f-pane--side' },
        h('p', { class: 'lede' }, `${game.category}: say a word that starts with ${game.letter}.`),
        timerBlock,
        h('p', { class: 'note', role: 'status', 'aria-live': 'polite' }, notice),
        h('p', { class: 'note' }, 'Letters so far: ', h('span', { class: 'chain' }, game.chain.join(' '))),
        livesList(),
        h('div', { class: 'spacer' }),
        actions)));
}

function overPage() {
  const winner = E.winnerName(game);
  return h('main', { class: 'f-wrap' },
    h('div', { class: 'f-pane f-pane--lead' },
      h('header', { class: 'f-hero' },
        h('h2', { class: 'wordmark', tabindex: '-1', 'data-focus': '' }, winner ? `${winner} wins` : 'No one wins'),
        h('p', { class: 'lede' }, winner ? 'The last player with lives left.' : 'Everyone is out.'))),
    h('div', { class: 'f-pane f-pane--side' },
      livesList(),
      h('div', { class: 'spacer' }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: () => go('home') }, 'Change players'),
        h('button', { type: 'button', class: 'f-btn f-btn--primary f-btn--block', onclick: playAgain }, 'Play again'))));
}

function render(focus) {
  if (screen === 'online') {
    view = {};
    return online.draw(app, { fresh: focus === 'fresh' });
  }
  const page = screen === 'play' ? playPage()
    : screen === 'over' ? overPage()
      : screen === 'how' ? howPage()
        : homePage();
  if (screen !== 'play') view = {};
  app.replaceChildren(page);
  if (focus) app.querySelector(focus)?.focus();
}

// A room link (?room=CODE) or a room this phone was in opens the room screens instead of home.
online.init({
  show() { screen = 'online'; render('fresh'); window.scrollTo(0, 0); },
  redraw() { if (screen === 'online') render(); },
  home() { go('home'); },
});
if (online.showing) screen = 'online';
// The logo goes to the home screen; it and the Game Night link ask first while a game is on (a room keeps your seat).
guardLeave({
  inProgress: () => (screen === 'online' ? online.inGame : screen === 'play'),
  saves: false,
  goHome: () => {
    if (screen === 'online') return online.leave();
    stopTicker(); releaseWakeLock(); cancelSpeech();
    game = null;
    go('home');
  },
});
// The kit top bar is static (index.html). Its help icon opens How to play in place, so a game in progress isn't lost;
// in a room it goes to /help, and the room is picked up again on the way back.
document.querySelector('.f-header-help')?.addEventListener('click', (e) => { if (screen !== 'online') { e.preventDefault(); go('how'); } });
render(screen === 'online' ? 'fresh' : undefined);
startMascot();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
