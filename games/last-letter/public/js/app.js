// Screens for Last Letter. Game rules live in engine.js; this file only draws and wires them.
// Keep: sentence-case labels, one primary button per screen, primary action at the bottom.
import * as E from './engine.js';
import { online } from './online.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';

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

const savedSettings = remember.get(KEY_SETTINGS, {});
const savedNames = remember.get(KEY_NAMES, null);
const setup = {
  names: Array.isArray(savedNames) && savedNames.length >= E.MIN_PLAYERS && savedNames.length <= E.MAX_PLAYERS
    ? savedNames.map(String) : ['', ''],
  category: E.normaliseCategory(savedSettings.category),
  timer: E.normaliseTimer(savedSettings.timer),
  readAloud: SPEECH_OK && savedSettings.readAloud === true,
  error: '',
};

let screen = 'home';   // home | setup | how | play | over | online (a room, drawn by online.js)
let game = null;       // engine state while a game is on
let before = null;     // the game as it stood before the last ruling, for Undo
let clock = null;      // { elapsed, runningSince } for the current turn
let ticker = null;
let wakeLock = null;
let shownLetter = null; // to animate the letter only when it changes
let notice = '';        // one line about the last thing that happened
let view = {};          // live nodes the timer paints every tick
let helpBack = 'home';  // where How to play's Back button returns to

// The game saves after every move, so a reload or an accidental close loses nothing and home offers Resume.
// A finished game has nothing to resume, so its save is dropped.
const saved = savedGame({ key: 'last-letter', version: 1 });
const persist = () => {
  if (!game) return;
  if (game.status !== 'playing') return saved.clear();
  saved.save({ game, notice, elapsed: clock ? elapsedNow() : 0 });
};
window.addEventListener('pagehide', persist);

// Back steps back through the screens (home, How to play, the game) and closes an open sheet first; it never drops a game.
const stack = backStack({ onBack: (depth, name) => backTo(depth === 0 ? 'home' : name) });
// The logo and the Game Night link ask before leaving a game in progress (it is saved, so Resume brings it back).
guardLeave({ inProgress: () => !!game && game.status === 'playing' && screen !== 'home' });

// The Host menu at the end of the play bar. Play again is offered once the game is over.
const MENU = {
  items: ['home', 'settings', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { settings: 'Applies from the next game', newRound: 'Same players' },
  confirm: {
    end: { title: 'End this game?', body: 'The lives and letters so far will be lost. This can’t be undone.', ok: 'End game', cancel: 'Keep playing' },
  },
};

const plural = (n) => (n === 1 ? '' : 's');

// ---- timer: counts only while listening, so the referee can judge without losing time ----
const elapsedNow = () => clock.elapsed + (clock.runningSince == null ? 0 : performance.now() - clock.runningSince);

function startTurnClock(elapsed = 0, running = true) {
  clock = { elapsed, runningSince: running ? performance.now() : null };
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
  // The clock stops while a sheet (the Menu, Settings, a confirm) is open, so opening the menu never costs a life.
  if (document.querySelector('dialog[open]')) pauseClock();
  else resumeClock();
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
// One tap rules a turn: the word's last letter means it was good.
function pickLetter(letter) {
  before = { game, notice };
  game = E.acceptWord(game, letter);
  afterTurn();
}

function lifeLost(reason) {
  before = { game, notice };
  game = E.loseLife(game, reason);
  afterTurn();
}

// The referee slipped: the turn before comes back with a full clock.
function undoRuling() {
  if (!before) return;
  ({ game, notice } = before);
  before = null;
  shownLetter = null;
  screen = 'play';
  startTurnClock();
  acquireWakeLock();
  render('.turn-line');
}

function afterTurn() {
  notice = eventText(game.last);
  if (game.status === 'over') {
    stopTicker();
    releaseWakeLock();
    cancelSpeech();
    screen = 'over';
    render('[data-focus]');
    return window.scrollTo(0, 0);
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

// Starts a game from home, or from the Play again item. Back history is kept at one play entry per game.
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
  before = null;
  notice = '';
  shownLetter = null;
  // home's history entry goes first, so Back from a game lands on home (with Resume), never on a page with no game
  stack.reset().then(() => {
    stack.push('play');
    startTurnClock();
    acquireWakeLock();
    speak(E.speechLine(game));
    go('play');
  });
}

// Same players, with the settings as they stand now (the Settings sheet may have changed them since the game began).
function playAgain() {
  game = E.newGame({ names: game.players.map((p) => p.name), category: setup.category, timer: setup.timer });
  before = null;
  notice = '';
  shownLetter = null;
  startTurnClock();
  acquireWakeLock();
  speak(E.speechLine(game));
  go('play');
}

// Resume: the saved game comes back on the step it was on, with the turn's time already used.
function resume() {
  const s = saved.load();
  if (!s) return go('home');
  game = s.game;
  before = null;
  notice = s.notice || '';
  shownLetter = null;
  stack.push('play');
  startTurnClock(s.elapsed || 0, true);
  acquireWakeLock();
  go('play');
}

// End game (from the menu, after its confirm step): the lives and letters are gone, and so is the save.
async function endGame() {
  saved.clear();
  stopTicker();
  releaseWakeLock();
  cancelSpeech();
  game = null;
  await stack.reset();
  go('home');
}

// Game home from the menu: the game stays saved, so home offers Resume.
async function goHome() {
  await stack.reset();
  go('home');
}

// ---- Back and screens ----

// Where Back (the browser's, or a Back button) lands: the screen the history entry names.
function backTo(name) {
  if (screen === 'online') {
    if (online.inPlay) { stack.push('online'); document.querySelector('.f-nav-btn, .f-menu-btn')?.click(); } else online.back();
    return;
  }
  if (name === 'online') return go('online');
  if (name === 'how') return go('how');
  if (name === 'setup') return go('setup');
  if (name === 'play' && game) return go(game.status === 'over' ? 'over' : 'play');
  go('home');
}

// An on-screen Back button is the browser's Back, so history and screens stay in step.
const goBack = (fallback) => (stack.depth > 0 ? history.back() : go(fallback));

// Help in the top bar opens How to play in place; Back returns to the screen it came from, game and all.
function openHelp() {
  if (screen === 'how') return;
  helpBack = screen;
  stack.push('how');
  go('how');
}

function go(name, focus) {
  screen = name;
  render(focus);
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

// The category, turn length and (where speech works) read aloud. The home form and the Settings sheet both use these.
function settingRows() {
  return [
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
  ];
}

// Settings from the menu: the same controls in a sheet, so the game and its players stay. Category and turn length
// apply from the next game; read aloud applies at once.
function openSettings() {
  settingsSheet({
    title: 'Settings',
    note: 'Category and seconds per turn apply from the next game. The turn in progress keeps its time.',
    body: () => settingRows(),
    stack,
  });
}

// Home is the short template: the hero, Start game, and the other ways to play. The players and settings are the next
// step (setupPage), so the front page never holds a form.
function homePage() {
  const resumeAct = resumeAction(saved);
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Last Letter',
    tagline: 'A word game for the car. Each word starts with the last letter of the one before.',
    players: `For ${E.MIN_PLAYERS} to ${E.MAX_PLAYERS} players`,
    mascot: MASCOT,
    primary: resumeAct || { label: 'Start game', act: 'new' },
    secondary: [
      ...(resumeAct ? [{ label: 'New game', act: 'new', note: 'Starts over. The game in progress is lost.' }] : []),
      { label: 'Play on everyone’s phones', act: 'online', note: 'Everyone types their word on their own phone.' },
      { label: 'Join a game', act: 'online-join' },
    ],
  }), 'text/html').body.firstElementChild);
  main.querySelectorAll('[data-act="new"]').forEach((b) => b.addEventListener('click', newGame));
  main.querySelector('[data-act="resume"]')?.addEventListener('click', resume);
  main.querySelector('[data-act="online"]').addEventListener('click', () => { stack.push('online'); online.open(); });
  main.querySelector('[data-act="online-join"]').addEventListener('click', () => { stack.push('online'); online.open({ join: true }); });
  return main;
}

// New game: drops any saved game and opens the players and settings step.
function newGame() {
  saved.clear();
  game = null;
  stack.push('setup');
  go('setup');
}

// The setup step: who is playing, then the category and turn length.
function setupPage() {
  const form = h('form', { id: 'll-setup', class: 'll-setup stack', novalidate: true, onsubmit: (e) => { e.preventDefault(); startGame(); } },
    h('div', { class: 'stack' },
      h('p', { class: 'field-label' }, `Players (${E.MIN_PLAYERS} to ${E.MAX_PLAYERS})`),
      setup.names.map((name, i) => h('div', { class: 'name-row' },
        h('label', { class: 'sr-only', for: `p${i}` }, `Player ${i + 1} name`),
        h('input', {
          id: `p${i}`, class: 'field', value: name, placeholder: 'Type a name',
          maxlength: E.NAME_MAX, autocomplete: 'off', autocapitalize: 'words',
          oninput: (e) => setName(i, e.target.value),
        }),
        setup.names.length > E.MIN_PLAYERS
          ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => removeName(i) }, 'Remove')
          : null)),
      setup.names.length < E.MAX_PLAYERS
        ? h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: addName }, 'Add player')
        : null),
    h('div', { class: 'll-settings' }, settingRows()),
    setup.error ? h('p', { class: 'error', role: 'alert' }, setup.error) : null,
    h('div', { class: 'actions' },
      h('button', { type: 'submit', class: 'f-btn f-btn--primary f-btn--block' }, 'Start game'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: () => goBack('home') }, 'Back')));
  return h('main', { id: 'main', class: 'f-page f-page--narrow' },
    h('h1', { class: 'screen-title', tabindex: '-1', 'data-focus': '' }, 'Who is playing?'),
    form);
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
        h('li', {}, 'If the word counts, the referee taps its last letter. That is the next player\'s letter. ', h('strong', {}, 'Undo'), ' takes back a slip.'),
        h('li', {}, 'If time runs out, or the referee taps ', h('strong', {}, 'Not a word'), ' or ', h('strong', {}, 'Already said'), ', you lose a life. The next player gets the same letter.'),
        h('li', {}, 'Lose all three lives and you are out.'),
        h('li', {}, 'To play on everyone’s phones, tap ', h('strong', {}, 'Play on everyone’s phones'), ' and tap ', h('strong', {}, 'Host a game'), '. Each player types their word on their own phone. Anyone still in the game can challenge a word that does not count. A player who is out cannot.')),
      h('p', { class: 'note example' }, 'For example, the category is Animals and the letter is T. You say “tiger”, so the next player needs an animal that starts with R.'),
      h('div', { class: 'spacer' }),
      h('button', { class: 'f-btn f-btn--primary f-btn--block', onclick: () => goBack(helpBack) }, 'Back')));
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

// The play bar above every in-game screen: how many are left, and the Host menu at its end.
function playBar() {
  const over = game.status === 'over';
  const bar = h('div', { class: 'play-bar f-playbar' },
    h('p', { class: 'round-count' }, over ? 'Final result' : `${game.players.filter((p) => p.lives > 0).length} players left`));
  mountMenu({
    mount: bar, config: MENU, stack,
    ctx: () => ({ inProgress: !!game && game.status === 'playing' && screen === 'play', roundOver: screen === 'over' }),
    on: {
      home: goHome,
      settings: openSettings,
      newRound: playAgain,
      help: openHelp,
      end: endGame,
    },
  });
  return bar;
}

function playPage() {
  const p = E.currentPlayer(game);
  const changed = shownLetter !== null && shownLetter !== game.letter;
  shownLetter = game.letter;
  view = {};

  view.fill = h('div', { class: 'timer-fill' });
  view.bar = h('div', {
    class: 'timer', role: 'progressbar', 'aria-label': 'Time left in this turn',
    'aria-valuemin': '0', 'aria-valuemax': String(game.timer), 'aria-valuenow': String(game.timer),
  }, view.fill);
  view.num = h('p', { class: 'timer-num', 'aria-hidden': 'true' }, String(game.timer));

  // One band holds everything the player needs: whose turn, the letter, the kind of word and the time.
  const stage = h('div', { class: 'f-box letter-stage' },
    h('h2', { class: 'turn-line', tabindex: '-1', 'data-focus': '' }, `${p.name}'s turn`),
    // Their lives, here too: the table with everyone's sits below the letters, off a phone's screen.
    h('p', { class: 'pips ll-mine' }, h('span', { class: 'sr-only' }, `${p.lives} of ${E.LIVES} lives`),
      Array.from({ length: E.LIVES }, (_, k) => h('span', { class: `pip${k < p.lives ? ' on' : ''}`, 'aria-hidden': 'true' }))),
    h('p', { class: `big-letter${changed ? ' letter-in' : ''}` }, h('span', { class: 'sr-only' }, 'Letter '), game.letter),
  h('p', { class: 'll-kind' }, `${game.category}, ${game.timer} seconds a turn`),
    h('div', { class: 'timer-wrap' }, view.bar, view.num));

  const actions = h('div', { class: 'actions' },
    // A lost life is said here, where the referee is looking. The status line under the letters still announces it.
    game.last && game.last.type !== 'accepted'
      ? h('p', { class: 'll-ask ll-ask--lost', 'aria-hidden': 'true' }, eventText(game.last))
      : h('p', { class: 'll-ask' }, 'Good word? Tap its last letter.'),
    h('div', { class: 'pad', role: 'group', 'aria-label': 'Last letter of the word' },
      E.LETTERS.split('').map((L) => h('button', {
        type: 'button', class: 'f-btn f-btn--secondary', 'aria-label': `Last letter ${L}`,
        onclick: () => pickLetter(L),
      }, L))),
    h('div', { class: 'f-btn-row ll-rulings' },
      h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick: () => lifeLost('not-a-word') }, 'Not a word'),
      h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick: () => lifeLost('already-said') }, 'Already said')),
    SPEECH_OK && setup.readAloud
      ? h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: () => speak(E.speechLine(game)) }, 'Say it again')
      : null);

  return h('div', { class: 'play-wrap' },
    playBar(),
    h('main', { class: 'f-wrap ll-play' },
      stage,
      actions,
      h('div', { class: 'll-table' },
        h('p', { class: 'note', role: 'status', 'aria-live': 'polite' }, notice),
        before ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: undoRuling }, 'Undo') : null,
        livesList(),
        game.chain.length > 1 ? h('p', { class: 'note' }, 'Letters so far: ', h('span', { class: 'chain' }, game.chain.join(' '))) : null)));
}

function overPage() {
  const winner = E.winnerName(game);
  return h('div', { class: 'play-wrap' },
    playBar(),
    h('main', { class: 'f-wrap ll-over' },
      h('header', { class: 'f-hero' },
        h('h2', { class: 'wordmark', tabindex: '-1', 'data-focus': '' }, winner ? `${winner} wins` : 'No one wins'),
        h('p', { class: 'lede' }, winner ? 'The last player with lives left.' : 'Everyone is out.')),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'f-btn f-btn--primary f-btn--block', onclick: playAgain }, 'Play again'),
        h('button', {
          type: 'button', class: 'f-btn f-btn--secondary f-btn--block',
          onclick: () => stack.reset().then(() => { saved.clear(); game = null; stack.push('setup'); go('setup'); }),
        }, 'Change players'),
        before ? h('button', { type: 'button', class: 'f-btn f-btn--secondary f-btn--block', onclick: undoRuling }, 'Undo the last ruling') : null),
      livesList()));
}

function render(focus) {
  if (screen === 'online') {
    view = {};
    return online.draw(app, { fresh: focus === 'fresh' });
  }
  persist();
  const page = screen === 'play' ? playPage()
    : screen === 'over' ? overPage()
      : screen === 'how' ? howPage()
        : screen === 'setup' ? setupPage()
          : homePage();
  if (screen !== 'play') view = {};
  app.replaceChildren(page);
  if (focus) app.querySelector(focus)?.focus();
}

// A room link (?room=CODE) or a room this phone was in opens the room screens instead of home.
online.init({
  show() { screen = 'online'; render('fresh'); window.scrollTo(0, 0); },
  redraw() { if (screen === 'online') render(); },
  home: async () => { await stack.reset(); go('home'); },
  how() { helpBack = 'online'; stack.push('how'); go('how'); },
  stack,
});
if (online.showing) { screen = 'online'; stack.push('online'); }
// The kit top bar is static (index.html). Its help icon opens How to play in place, so a game in progress isn't lost.
document.querySelector('.f-header-help')?.addEventListener('click', (e) => { e.preventDefault(); openHelp(); });
render(screen === 'online' ? 'fresh' : undefined);
startMascot();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
