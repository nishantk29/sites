// Screens for Two Truths. The rules live in engine.js; this file only draws them and runs the clock.
// Steps inside a round: prompt -> discuss -> vote -> count -> names -> result, then final.
import {
  MIN_PLAYERS, MAX_PLAYERS, NAME_MAX, SECONDS_OPTIONS, DEFAULT_SETTINGS,
  checkNames, createGame, nextPrompt, currentRound, scoreRound, isFinished, standings,
  winnerLine, checkCount, timeLeft, formatClock,
} from './engine.js';
import { online } from './online.js';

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
};

let clock = null;

const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const secondsLabel = (s) => (s === 60 ? '1 minute' : s === 120 ? '2 minutes' : `${s} seconds`);
const screen = (...kids) => h('main', { class: 'wrap' }, ...kids);
const bottom = (...kids) => h('div', { class: 'bottom' }, ...kids);
const primary = (label, onclick, disabled = false) =>
  h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick, disabled }, label);
const secondary = (label, onclick) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick }, label);
const danger = (label, onclick, extra = {}) => h('button', { type: 'button', class: 'f-btn f-btn--danger', onclick, ...extra }, label);
const title = (text) => h('h2', { class: 'screen-title', tabindex: '-1', 'data-title': '' }, text);

// Flat mark: two solid bars (truths) and one outlined bar (the lie). Inline SVG, no emoji.
function mark() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('class', 'mark-art');
  svg.setAttribute('aria-hidden', 'true');
  [[6, true], [20, true], [34, false]].forEach(([y, solid]) => {
    const r = document.createElementNS(ns, 'rect');
    for (const [k, v] of Object.entries({ x: solid ? 3 : 4.5, y: solid ? y : y + 1.5, width: solid ? 42 : 39, height: solid ? 8 : 5, rx: 2 })) r.setAttribute(k, v);
    if (!solid) { r.setAttribute('fill', 'none'); r.setAttribute('stroke', 'currentColor'); r.setAttribute('stroke-width', '3'); }
    svg.append(r);
  });
  return svg;
}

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
  const body = inPlay ? playView() : views[state.view]();
  const nodes = inPlay && state.game && !isFinished(state.game) ? [header(), body] : [body];
  app.replaceChildren(...nodes);
  if (inPlay && state.step === 'discuss') startClock();
  const target = focus && app.querySelector(focus);
  if (target) target.focus({ preventScroll: true });
  state.focus = null;
  window.scrollTo(0, 0);
}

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
  home: () => screen(
    h('section', { class: 'hero' },
      mark(),
      h('h1', { class: 'wordmark', tabindex: '-1', 'data-title': '' }, 'Two Truths'),
      h('p', { class: 'lede' }, 'Two truths and a lie, run by the phone. One phone, 3 to 10 people, no score sheet.'),
    ),
    h('div', { class: 'spacer' }),
    bottom(
      primary('Start a game', () => show('setup')),
      secondary('Play on everyone’s phones', () => online.open()),
      secondary('How to play', () => show('how')),
      h('a', { class: 'f-btn f-btn--secondary', href: 'https://gamenight.hatethespurs.com/' }, 'All games'),
    ),
  ),

  how: () => screen(
    title('How to play'),
    h('ol', { class: 'steps' },
      h('li', {}, 'Add 3 to 10 names. Each round, one person is the storyteller.'),
      h('li', {}, 'The phone shows a prompt. The storyteller says three statements out loud, one of them a lie.'),
      h('li', {}, 'Start the timer. The table asks questions until time is up or someone taps Ready to vote.'),
      h('li', {}, 'Everyone else says out loud which statement they think is the lie.'),
      h('li', {}, 'Tap how many guessed right, then who. Each right guesser gets 1 point. The storyteller gets 1 point for each wrong guess.'),
      h('li', {}, 'Each person tells once per rotation. The final standings name the winner.'),
      h('li', {}, 'To play on everyone’s phones, make a room and share the code. The storyteller marks the lie on their phone, and everyone votes on their own.'),
    ),
    h('div', { class: 'spacer' }),
    bottom(primary('Back', () => show('home'))),
  ),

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

    return screen(
      title('Who is playing?'),
      h('p', { class: 'lede' }, `${MIN_PLAYERS} to ${MAX_PLAYERS} people. Enter names in the order you will take turns.`),
      h('div', { class: 'stack' }, rows),
      s.names.length < MAX_PLAYERS ? secondary('Add a player', () => {
        s.names.push('');
        s.error = '';
        show('setup', { focus: null });
        document.getElementById(`name-${s.names.length - 1}`)?.focus();
      }) : null,
      choices('Time to talk', 'seconds', SECONDS_OPTIONS.map((v) => [v, secondsLabel(v)]), s.seconds, (v) => { s.seconds = v; }),
      choices('Rotations', 'rotations', [[1, 'Everyone goes once'], [2, 'Everyone goes twice']], s.rotations, (v) => { s.rotations = v; }),
      s.error ? h('p', { class: 'error', role: 'alert' }, s.error) : null,
      h('div', { class: 'spacer' }),
      bottom(
        primary('Start the game', startGame),
        secondary('Back', () => show('home')),
      ),
    );
  },
};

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
  show('play');
}

function endGame() {
  if (!window.confirm('End the game? Scores are not saved.')) return;
  state.game = null;
  show('home');
}

// ---- play ----

function header() {
  const round = currentRound(state.game);
  return h('header', { class: 'f-header play-head' },
    h('p', { class: 'round-count' }, `Round ${round.number} of ${round.total}`),
    danger('End game', endGame),
  );
}

function playView() {
  const round = currentRound(state.game);
  if (!round) return finalView();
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
  return screen(
    title(`${round.storyteller}, your turn`),
    h('p', { class: 'lede' }, 'Say three statements out loud, one of them a lie. Then start the timer.'),
    promptCard(state.game.current, state.animate),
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
  );
}

function discussStep(round) {
  return screen(
    title('Time to ask questions'),
    h('p', { class: 'lede' }, `Ask ${round.storyteller} anything. Only ${round.storyteller} knows the lie.`),
    h('div', { class: 'timer' },
      h('p', { id: 'clock', class: 'clock', role: 'timer', 'aria-label': 'Time left' }, formatClock(state.game.seconds * 1000)),
      h('div', { class: 'track' }, h('div', { id: 'fill', class: 'fill' })),
    ),
    h('p', { class: 'note' }, `${secondsLabel(state.game.seconds)} on the clock. Ready to vote ends it early.`),
    h('div', { class: 'spacer' }),
    bottom(primary('Ready to vote', () => setStep('vote'))),
  );
}

function voteStep(round) {
  return screen(
    title('Time to vote'),
    h('p', { class: 'lede' }, `Everyone except ${round.storyteller}, say out loud which statement you think is the lie.`),
    h('p', { class: 'note' }, `Guessing: ${round.guessers.join(', ')}.`),
    h('div', { class: 'spacer' }),
    bottom(primary('Count the guesses', () => {
      state.count = 0;
      setStep('count');
    })),
  );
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
  return screen(
    title('How many guessed right?'),
    h('p', { class: 'lede' }, `Tap how many of the ${max} guessed the lie. Then tell the table which statement it was.`),
    h('div', { class: 'stepper' }, minus, out, plus),
    h('div', { class: 'spacer' }),
    bottom(next, secondary('Back', () => setStep('vote'))),
  );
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
  return screen(
    title('Who guessed right?'),
    h('p', { class: 'lede' }, `Tap the names of the people who guessed the lie. Pick exactly ${need}.`),
    h('div', { class: 'chips' }, chips),
    h('p', { class: 'note', 'aria-live': 'polite' }, `Picked ${state.picked.length} of ${need}.`),
    h('div', { class: 'spacer' }),
    bottom(
      primary('Score the round', () => scoreAndFinish(state.picked), !ready),
      secondary('Back', () => setStep('count')),
    ),
  );
}

function scoreAndFinish(rightGuessers) {
  const round = currentRound(state.game);
  const { game, gained } = scoreRound(state.game, rightGuessers);
  state.game = game;
  state.summary = { number: round.number, storyteller: round.storyteller, gained };
  setStep('result');
}

function resultStep() {
  const { number, gained } = state.summary;
  const last = isFinished(state.game);
  return screen(
    title(`Round ${number} scored`),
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
  );
}

function finalView() {
  const rows = standings(state.game);
  return screen(
    title('Final standings'),
    h('p', { class: 'lede' }, winnerLine(state.game)),
    h('ol', { class: 'list' }, rows.map((row) => h('li', {},
      h('span', { class: 'place' }, String(row.place)),
      h('span', { class: 'name' }, row.name),
      h('span', { class: 'gain' }, points(row.score)),
    ))),
    h('div', { class: 'spacer' }),
    bottom(
      primary('Play again', () => {
        state.game = nextPrompt(createGame({ names: state.game.names, seconds: state.game.seconds, rotations: state.game.rotations }));
        state.animate = true;
        state.step = 'prompt';
        show('play');
      }),
      secondary('Change players', () => {
        state.setup.names = [...state.game.names];
        state.setup.seconds = state.game.seconds;
        state.setup.rotations = state.game.rotations;
        state.game = null;
        show('setup');
      }),
    ),
  );
}

if (app) {
  online.init({
    show: () => show('online'),
    redraw: () => { if (state.view === 'online') online.draw(app); },
    home: () => show('home'),
  });
  state.view = online.showing ? 'online' : 'home';
  render({ focus: null });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
