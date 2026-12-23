// Screens for Two Truths. The rules live in engine.js; this file only draws them and runs the clock.
// Steps inside a round: prompt -> discuss -> vote -> count -> names -> result, then final.
import {
  MIN_PLAYERS, MAX_PLAYERS, NAME_MAX, SECONDS_OPTIONS, DEFAULT_SETTINGS,
  checkNames, createGame, nextPrompt, currentRound, scoreRound, isFinished, standings,
  winnerLine, checkCount, timeLeft, formatClock,
} from './engine.js';
import { online } from './online.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';

const app = document.getElementById('app');

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

const state = {
  view: 'home',
  setup: { names: ['', '', ''], seconds: DEFAULT_SETTINGS.seconds, rotations: DEFAULT_SETTINGS.rotations, error: '' },
  game: null,
  step: 'prompt',
  animate: false,   // the prompt card only slides in once per round
  count: 0,
  picked: [],
  summary: null,    // { number, storyteller, gained } for the round just scored
  deadline: 0,
  focus: null,      // selector to focus after the next render
  back: 'home',     // where How to play's Back button returns to
};

let clock = null;

// The game saves after every move, so a reload or an accidental close loses nothing and home offers Resume.
const saved = savedGame({ key: 'two-truths', version: 1 });
const persist = () => {
  if (!state.game) return;
  const { game, step, count, picked, summary, deadline } = state;
  saved.save({ game, step, count, picked, summary, deadline });
};
// Back steps back through the screens (home, setup, the game, How to play) and closes the menu first; it never drops a game.
const stack = backStack({ onBack: (depth, screen) => backTo(depth === 0 ? 'home' : screen) });
// The logo goes to the home screen and, with the Game Night link, asks first while a game is in progress (it is saved, so
// Resume brings it back). Online, the Host ends the game for everyone; a player only leaves the room screen (seat kept).
const gameOn = () => (state.view === 'online' ? online.inPlay : !!state.game && state.view !== 'home' && state.step !== 'final' && !isFinished(state.game));
guardLeave({
  inProgress: gameOn,
  isHost: () => state.view === 'online' && online.isHost,
  endForAll: () => online.endForAll(),
  goHome: async () => {
    if (state.view === 'online') online.back();
    await stack.reset();
    show('home');
  },
});

const MENU = {
  items: ['home', 'settings', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { settings: 'Applies from the next game', newRound: 'Same players' },
};

const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const secondsLabel = (s) => (s === 60 ? '1 minute' : s === 120 ? '2 minutes' : `${s} seconds`);
// Every screen is a lead pane (the title, the prompt or the hero) and a side pane (the form, list and buttons). They
// stack on a phone and sit side by side from 60rem wide and on a phone held sideways (the kit's .f-wrap, as on Last
// Letter). `top` is the play bar (round and End game), which spans both panes.
function screen(lead, side, { play = false, top = null, h1 = true } = {}) {
  return h('main', { id: 'main', class: `f-wrap${play ? ' f-wrap--play' : ''}` },
    top,
    h('div', { class: 'f-pane f-pane--lead' }, h1 ? h('h1', { class: 'f-sr-only' }, 'Two Truths') : null, lead),
    h('div', { class: 'f-pane f-pane--side' }, side));
}
const bottom = (...kids) => h('div', { class: 'bottom' }, ...kids);
const primary = (label, onclick, disabled = false) =>
  h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick, disabled }, label);
const secondary = (label, onclick) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick }, label);
const danger = (label, onclick, extra = {}) => h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick, ...extra }, label);
const title = (text) => h('h2', { class: 'screen-title', tabindex: '-1', 'data-title': '' }, text);

function stopClock() {
  if (clock) clearInterval(clock);
  clock = null;
}

function startClock() {
  tick();
  clock = setInterval(tick, 250);
}

// Reads the timestamp deadline, so a phone that sleeps still shows the right time on wake.
function tick() {
  if (state.step !== 'discuss') return stopClock();
  const total = state.game.seconds * 1000;
  const ms = timeLeft(state.deadline, Date.now());
  document.getElementById('clock')?.replaceChildren(formatClock(ms));
  const fill = document.getElementById('fill');
  if (fill) fill.style.transform = `scaleX(${ms / total})`;
  if (ms <= 0) {
    stopClock();
    setStep('vote');
  }
}

// One render path: rebuilds the screen, restarts the clock if the round is timing, and restores focus.
function render({ focus = '[data-title]' } = {}) {
  stopClock();
  if (state.view === 'online') {
    online.draw(app, { fresh: true });
    window.scrollTo(0, 0);
    return;
  }
  const inPlay = state.view === 'play';
  persist();
  app.replaceChildren(inPlay ? playView() : views[state.view]());
  if (inPlay && state.step === 'discuss') startClock();
  const target = focus && app.querySelector(focus);
  if (target) target.focus({ preventScroll: true });
  state.focus = null;
  window.scrollTo(0, 0);
}

// Help in the top bar opens How to play in place; Back returns to the screen it came from, game and all.
function openHelp() {
  if (state.view === 'how') return;
  state.back = state.view;
  stack.push('how');
  show('how');
}

// Where Back (the browser's, or a Back button) lands: the screen the history entry names.
function backTo(screen) {
  if (state.view === 'online') {
    if (online.inPlay) { stack.push('online'); document.querySelector('.f-nav-btn, .f-menu-btn')?.click(); } else online.back();
    return;
  }
  if (screen === 'online') return show('online');
  if (screen === 'how') return show('how');
  if (screen === 'setup') return show('setup');
  if (screen === 'play' && state.game) return show('play');
  show('home');
}
// An on-screen Back button is the browser's Back, so history and screens stay in step.
const goBack = (fallback) => (stack.depth > 0 ? history.back() : show(fallback));

function show(view, opts) {
  state.view = view;
  render(opts);
}

function setStep(step, opts) {
  state.step = step;
  render(opts);
}

// ---- screens outside a game ----

const views = {
  home: () => {
    // Parsed from the kit's template with fixed text only, never something a player typed.
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Two Truths',
      tagline: 'Tell two truths and a lie about yourself, and try to spot everyone else’s lie.',
      players: `For ${MIN_PLAYERS} to ${MAX_PLAYERS} players`,
      mascot: MASCOT,
      primary: resumeAction(saved) || { label: 'New game', act: 'new', note: 'Pass one phone around the table. It deals prompts, runs the timer and keeps score.' },
      secondary: [
        ...(saved.has() ? [{ label: 'New game', act: 'new' }] : []),
        { label: 'Play on everyone’s phones', act: 'online', note: 'Everyone joins with a room code and votes on their own phone.' },
        { label: 'Join a game', act: 'online-join' },
      ],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="new"]').addEventListener('click', newGame);
    main.querySelector('[data-act="resume"]')?.addEventListener('click', resume);
    main.querySelector('[data-act="online"]').addEventListener('click', () => { stack.push('online'); online.open(); });
    main.querySelector('[data-act="online-join"]').addEventListener('click', () => { stack.push('online'); online.open({ join: true }); });
    return main;
  },

  how: () => screen([
    title('How to play'),
    h('p', { class: 'lede goal' }, 'Spot the lies and fool the others to score the most points.'),
    h('p', { class: 'lede' }, 'One phone sits on the table and anyone can tap it. You take turns being the storyteller.'),
  ], [
    h('ol', { class: 'steps' },
      h('li', {}, 'Add 3 to 10 names in the order you will take turns, then tap ', h('strong', {}, 'Start game'), '.'),
      h('li', {}, 'The storyteller reads the prompt and says three things about themselves out loud. Two are true and one is a lie. Tap ', h('strong', {}, 'Skip prompt'), ' for a different one.'),
      h('li', {}, 'The storyteller taps ', h('strong', {}, 'Start the timer'), '. Everyone else asks them questions.'),
      h('li', {}, 'When time runs out, or someone taps ', h('strong', {}, 'Ready to vote'), ', everyone else says which statement they think is the lie.'),
      h('li', {}, 'The storyteller says which one was the lie. Tap ', h('strong', {}, 'Count the guesses'), '.'),
      h('li', {}, 'Tap the plus button once for each person who guessed right, then pick their names and tap ', h('strong', {}, 'Score the round'), '.'),
      h('li', {}, 'Each right guess earns the guesser 1 point. The storyteller gets 1 point for each wrong guess.'),
      h('li', {}, 'To play on everyone’s phones, tap ', h('strong', {}, 'Play on everyone’s phones'), ' and then ', h('strong', {}, 'Host a game'), '. The storyteller marks the lie on their own phone, and everyone votes on theirs.'),
    ),
    h('p', { class: 'note example' }, 'For example, the prompt is \u201cA place you got lost\u201d. Ana says: I got lost in Rome, in a cave and in IKEA. Ben guesses the cave and Cy guesses IKEA. The lie was the cave, so Ben gets 1 point, and Ana gets 1 point for fooling Cy.'),
    h('p', { class: 'note' }, 'The game ends when everyone has been the storyteller once, or twice if you chose that. The final standings show who won.'),
    h('div', { class: 'spacer' }),
    bottom(primary('Back', () => goBack(state.back))),
  ]),

  setup: () => {
    const s = state.setup;
    const rows = s.names.map((name, i) => h('div', { class: 'name-row' },
      h('label', { class: 'field-label', for: `name-${i}` }, `Player ${i + 1}`),
      h('div', { class: 'name-field' },
        h('input', {
          id: `name-${i}`, class: 'field', type: 'text', maxlength: NAME_MAX, autocomplete: 'off',
          autocapitalize: 'words', value: name,
          oninput: (e) => { s.names[i] = e.target.value; },
        }),
        s.names.length > MIN_PLAYERS
          ? danger('Remove', () => { s.names.splice(i, 1); s.error = ''; show('setup', { focus: null }); }, { 'aria-label': `Remove player ${i + 1}` })
          : null,
      ),
    ));

    const choices = (legend, name, options, current, pick) => h('fieldset', { class: 'choices' },
      h('legend', { class: 'field-label' }, legend),
      options.map(([value, label]) => h('label', { class: 'choice' },
        h('input', { type: 'radio', name, value: String(value), checked: current === value, onchange: () => pick(value) }),
        h('span', { class: 'mark', 'aria-hidden': 'true' }),
        h('span', {}, label),
      )),
    );

    return screen([
      title('Who is playing?'),
      h('p', { class: 'lede' }, `${MIN_PLAYERS} to ${MAX_PLAYERS} people can play. Add names in the order you will take turns.`),
    ], [
      h('div', { class: 'stack' }, rows),
      s.names.length < MAX_PLAYERS ? secondary('Add player', () => {
        s.names.push('');
        s.error = '';
        show('setup', { focus: null });
        document.getElementById(`name-${s.names.length - 1}`)?.focus();
      }) : null,
      choices('Time for questions', 'seconds', SECONDS_OPTIONS.map((v) => [v, secondsLabel(v)]), s.seconds, (v) => { s.seconds = v; }),
      choices('Turns each', 'rotations', [[1, 'Everyone tells once'], [2, 'Everyone tells twice']], s.rotations, (v) => { s.rotations = v; }),
      s.error ? h('p', { class: 'error', role: 'alert' }, s.error) : null,
      h('div', { class: 'spacer' }),
      bottom(
        primary('Start game', startGame),
        secondary('Back', () => goBack('home')),
      ),
    ]);
  },
};

// New game clears the save and opens setup; Resume brings the saved game back at the step it was on.
function newGame() {
  saved.clear();
  state.game = null;
  stack.push('setup');
  show('setup');
}
function resume() {
  const s = saved.load();
  if (!s) return newGame();
  Object.assign(state, { game: s.game, step: s.step, count: s.count, picked: s.picked, summary: s.summary, deadline: s.deadline, animate: false });
  state.setup.seconds = s.game.seconds;
  state.setup.rotations = s.game.rotations;
  stack.push('play');
  show('play');
}

function startGame() {
  const checked = checkNames(state.setup.names);
  if (checked.error) {
    state.setup.error = checked.error;
    return show('setup', { focus: null });
  }
  const { seconds, rotations } = state.setup;
  state.game = nextPrompt(createGame({ names: checked.names, seconds, rotations }));
  state.animate = true;
  state.setup.error = '';
  state.step = 'prompt';
  saved.clear();
  // setup's history entry goes: Back from a game returns to home (with Resume), not to a setup screen with no game behind it
  stack.reset().then(() => { stack.push('play'); show('play'); });
}

// End game (from the menu, after its confirm step): the scores are gone, and so is the save.
async function endGame() {
  saved.clear();
  state.game = null;
  await stack.reset();
  show('home');
}

// Settings: the same two choices as setup, in a sheet, from anywhere in the game. They apply from the next game
// (Play again), so the round in progress and its clock are untouched.
function openSettings() {
  const s = state.setup;
  const choose = (legend, name, options, current, pick) => h('fieldset', { class: 'choices' },
    h('legend', { class: 'field-label' }, legend),
    options.map(([value, label]) => h('label', { class: 'choice' },
      h('input', { type: 'radio', name, value: String(value), checked: current === value, onchange: () => pick(value) }),
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('span', {}, label))));
  settingsSheet({
    title: 'Settings', note: 'These apply from the next game. The round you are playing keeps its time.', stack,
    body: [
      choose('Time for questions', 'set-seconds', SECONDS_OPTIONS.map((v) => [v, secondsLabel(v)]), s.seconds, (v) => { s.seconds = v; }),
      choose('Turns each', 'set-rotations', [[1, 'Everyone tells once'], [2, 'Everyone tells twice']], s.rotations, (v) => { s.rotations = v; }),
    ],
  });
}

// The Host menu at the end of the play bar. Play again is offered when the game is over.
function mountPlayMenu(mount, { over = false } = {}) {
  mountMenu({
    mount, config: MENU, stack,
    ctx: () => ({ inProgress: !over, roundOver: over }),
    on: {
      home: async () => { await stack.reset(); show('home'); },
      settings: openSettings,
      newRound: playAgain,
      help: openHelp,
      end: endGame,
    },
  });
}

// ---- play ----

// The play bar under the top bar: which round it is, and End game.
function playBar({ over = false } = {}) {
  const round = currentRound(state.game);
  const bar = h('div', { class: 'play-bar f-playbar' },
    h('p', { class: 'round-count' }, over ? 'Final standings' : `Round ${round.number} of ${round.total}`));
  mountPlayMenu(bar, { over });
  return bar;
}

const playScreen = (lead, side) => screen(lead, side, { play: true, top: playBar() });

function playView() {
  const round = currentRound(state.game);
  // After the last round is scored there is no round left, but its summary still shows before the final standings.
  if (!round) return state.step === 'result' && state.summary ? resultStep() : finalView();
  switch (state.step) {
    case 'prompt': return promptStep(round);
    case 'discuss': return discussStep(round);
    case 'vote': return voteStep(round);
    case 'count': return countStep(round);
    case 'names': return namesStep(round);
    case 'result': return resultStep();
    default: return promptStep(round);
  }
}

function promptCard(prompt, animate) {
  return h('section', { class: `prompt-card${animate ? ' deal' : ''}`, 'aria-label': 'Prompt' },
    h('p', { class: 'card-kicker' }, prompt.category),
    h('p', { class: 'card-text' }, prompt.text),
  );
}

function promptStep(round) {
  return playScreen([
    title(`${round.storyteller}, your turn`),
    h('p', { class: 'lede' }, 'Read the prompt, then say three things about yourself out loud. Two are true and one is a lie.'),
    promptCard(state.game.current, state.animate),
  ], [
    h('div', { class: 'spacer' }),
    bottom(
      primary('Start the timer', () => {
        state.deadline = Date.now() + state.game.seconds * 1000;
        setStep('discuss');
      }),
      h('button', {
        type: 'button', class: 'f-btn f-btn--secondary', 'data-refocus': 'skip',
        onclick: () => {
          state.game = nextPrompt(state.game);
          state.animate = false;
          render({ focus: '[data-refocus="skip"]' });
        },
      }, 'Skip prompt'),
    ),
  ]);
}

function discussStep(round) {
  return playScreen([
    title('Ask questions'),
    h('p', { class: 'lede' }, `Ask ${round.storyteller} anything to help you find the lie.`),
    h('div', { class: 'timer' },
      h('p', { id: 'clock', class: 'clock', role: 'timer', 'aria-label': 'Time left' }, formatClock(state.game.seconds * 1000)),
      h('div', { class: 'track' }, h('div', { id: 'fill', class: 'fill' })),
    ),
  ], [
    h('p', { class: 'note' }, 'Ready before time is up? Tap ', h('strong', {}, 'Ready to vote'), '.'),
    h('div', { class: 'spacer' }),
    bottom(primary('Ready to vote', () => setStep('vote'))),
  ]);
}

function voteStep(round) {
  return playScreen([
    title('Vote'),
    h('p', { class: 'lede' }, `Everyone except ${round.storyteller}, say out loud which statement you think is the lie. Then ${round.storyteller} tells you which one it was.`),
  ], [
    h('p', { class: 'note' }, `Guessing this round: ${round.guessers.join(', ')}.`),
    h('div', { class: 'spacer' }),
    bottom(primary('Count the guesses', () => {
      state.count = 0;
      setStep('count');
    })),
  ]);
}

function countStep(round) {
  const max = round.guessers.length;
  const out = h('output', { class: 'count', 'aria-live': 'polite' }, String(state.count));
  const minus = h('button', { type: 'button', class: 'f-btn f-btn--secondary step', 'aria-label': 'One fewer' }, '−');
  const plus = h('button', { type: 'button', class: 'f-btn f-btn--secondary step', 'aria-label': 'One more' }, '+');
  const next = primary(state.count === 0 ? 'Score the round' : 'Pick the names', onNext);

  function sync() {
    out.textContent = String(state.count);
    minus.disabled = state.count <= 0;
    plus.disabled = state.count >= max;
    next.textContent = state.count === 0 ? 'Score the round' : 'Pick the names';
  }
  minus.addEventListener('click', () => { state.count = Math.max(0, state.count - 1); sync(); });
  plus.addEventListener('click', () => { state.count = Math.min(max, state.count + 1); sync(); });

  function onNext() {
    if (state.count === 0) return scoreAndFinish([]);
    state.picked = [];
    setStep('names');
  }

  sync();
  return playScreen([
    title('How many guessed right?'),
    h('p', { class: 'lede' }, `Tap the plus button once for each person who picked the lie. ${max} people guessed.`),
  ], [
    h('div', { class: 'stepper' }, minus, out, plus),
    h('div', { class: 'spacer' }),
    bottom(next, secondary('Back', () => setStep('vote'))),
  ]);
}

function namesStep(round) {
  const need = state.count;
  const full = state.picked.length >= need;
  const chips = round.guessers.map((name, i) => {
    const on = state.picked.includes(name);
    const input = h('input', {
      type: 'checkbox', checked: on, disabled: !on && full,
      onchange: () => {
        state.picked = on ? state.picked.filter((n) => n !== name) : [...state.picked, name];
        render({ focus: `[data-refocus="chip-${i}"]` });
      },
    });
    return h('label', { class: 'chip' },
      input,
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('span', { class: 'chip-name' }, name),
    );
  });
  // Focus targets the input so keyboard users keep their place.
  chips.forEach((label, i) => label.querySelector('input').setAttribute('data-refocus', `chip-${i}`));

  const ready = checkCount(need, round.guessers.length) && state.picked.length === need;
  return playScreen([
    title('Who guessed right?'),
    h('p', { class: 'lede' }, need === 1 ? 'Tap the person who picked the lie.' : `Tap the ${need} people who picked the lie.`),
  ], [
    h('div', { class: 'chips' }, chips),
    h('p', { class: 'note', 'aria-live': 'polite' }, `Picked ${state.picked.length} of ${need}.`),
    h('div', { class: 'spacer' }),
    bottom(
      primary('Score the round', () => scoreAndFinish(state.picked), !ready),
      secondary('Back', () => setStep('count')),
    ),
  ]);
}

function scoreAndFinish(rightGuessers) {
  const round = currentRound(state.game);
  const { game, gained } = scoreRound(state.game, rightGuessers);
  state.game = game;
  state.summary = { number: round.number, storyteller: round.storyteller, gained };
  setStep('result');
}

function resultStep() {
  const { number, storyteller, gained } = state.summary;
  const last = isFinished(state.game);
  const lead = [
    title(`Scores after round ${number}`),
    h('p', { class: 'lede' }, `${storyteller} was the storyteller.`),
  ];
  const side = [
    h('ul', { class: 'list' }, state.game.names.map((name) => h('li', {},
      h('span', { class: 'name' }, name),
      h('span', { class: 'gain' }, `+${gained[name]}`),
      h('span', { class: 'note' }, `${state.game.scores[name]} in total`),
    ))),
    h('div', { class: 'spacer' }),
    bottom(primary(last ? 'See final standings' : 'Next round', () => {
      if (last) return setStep('final');
      state.game = nextPrompt(state.game);
      state.animate = true;
      setStep('prompt');
    })),
  ];
  // after the last round the bar says Final standings, and the menu offers Play again
  return last ? screen(lead, side, { play: true, top: playBar({ over: true }) }) : playScreen(lead, side);
}

function finalView() {
  const rows = standings(state.game);
  return screen([
    title('Final standings'),
    h('p', { class: 'lede' }, winnerLine(state.game)),
  ], [
    h('ol', { class: 'list' }, rows.map((row) => h('li', {},
      h('span', { class: 'place' }, String(row.place)),
      h('span', { class: 'name' }, row.name),
      h('span', { class: 'gain' }, points(row.score)),
    ))),
    h('div', { class: 'spacer' }),
    bottom(
      primary('Play again', playAgain),
      secondary('Change players', () => {
        state.setup.names = [...state.game.names];
        state.game = null;
        saved.clear();
        stack.push('setup');
        show('setup');
      }),
    ),
  ], { play: true, top: playBar({ over: true }) });
}

// Same players, and the settings as they stand now (the Settings sheet may have changed them since the game began).
function playAgain() {
  const { seconds, rotations } = state.setup;
  state.game = nextPrompt(createGame({ names: state.game.names, seconds, rotations }));
  state.animate = true;
  state.step = 'prompt';
  stack.reset().then(() => { stack.push('play'); show('play'); });
}

if (app) {
  online.init({
    show: () => show('online'),
    redraw: () => { if (state.view === 'online') online.draw(app); },
    home: async () => { await stack.reset(); show('home'); },
    how: () => { state.back = 'online'; stack.push('how'); show('how'); },
    stack,
  });
  state.view = online.showing ? 'online' : 'home';
  if (online.showing) stack.push('online');
  // The top bar is static (index.html, from the kit). Help opens How to play in place, so a game in progress isn't lost.
  document.querySelector('.f-header-help')?.addEventListener('click', (e) => { e.preventDefault(); openHelp(); });
  startMascot();
  render({ focus: null });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
