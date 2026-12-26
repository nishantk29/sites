// Table Questions screens. The rules live in engine.js; this file only draws them.
// One primary button per screen. Labels are sentence case. The question text is the biggest thing on the play screen.
import { levelArt } from './art.js';
import {
  CROWDS, LEVEL_OPTIONS, CROWD_LABELS, LEVEL_LABELS, MIN_PEOPLE, MAX_PEOPLE,
  createSession, setLevel, setCrowd, currentCard, nextQuestion, passQuestion, reshuffle, cardById,
  readFavorites, keepCard, unkeepCard, readNames, writeNames, parseNames,
  pickPlayer, clampPeople, sessionToJSON, sessionFromJSON,
} from './engine.js';
import { online } from './online.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';

const app = document.getElementById('app');
// Each screen starts at its top: the browser must not restore an old scroll position when Back rewinds the history.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

// Storage can be blocked (private windows, disabled site data). Null means "remember nothing".
function usableStorage() {
  try {
    const s = window.localStorage;
    s.setItem('table-questions.check', '1');
    s.removeItem('table-questions.check');
    return s;
  } catch {
    return null;
  }
}

const storage = usableStorage();
const state = {
  session: null,      // the game in progress: audience, level and the deck position (null on the start screen)
  crowd: 'family',    // the start form's defaults
  level: 'warmup',
  people: 4,
  names: readNames(storage),
  picked: null,       // the last person Pick someone chose: the next pick never repeats them
};
const els = {};

// The game saves after every move, so a reload or an accidental close loses nothing, and home offers Resume.
const saved = savedGame({ key: 'table-questions', version: 1 });
function persist() {
  if (!state.session) return;
  saved.save({ session: sessionToJSON(state.session), people: state.people, names: state.names, picked: state.picked });
}

// Back steps back through the screens (start, play, Saved questions, How to play) and closes a sheet first.
// It never drops a game: depth 0 is the start screen, which offers Resume.
let current = 'start';
const stack = backStack({ onBack: (depth, screen) => backTo(depth === 0 ? 'start' : screen) });
// The logo and the Game Night link ask before leaving a game in progress (it is saved, so Resume brings it back).
guardLeave({ inProgress: () => (!!state.session && current !== 'start' && current !== 'setup') || online.inPlay });

// The Host menu. Game home and End game confirm; Settings opens a sheet, never the start form.
const MENU = {
  items: ['home', 'settings', 'newRound', 'help', 'end'],
  labels: { newRound: 'New round' },
  hints: { settings: 'Audience, level and names. Applies straight away', newRound: 'Same players, a fresh deck' },
  confirm: { end: { title: 'End this game?', body: 'The place in the deck is cleared. Saved questions stay.', ok: 'End game', cancel: 'Keep playing' } },
};

function choiceGroup(title, name, options, selected, onpick) {
  return h('fieldset', { class: 'choice' },
    h('legend', { class: 'note' }, title),
    h('div', { class: 'choices' }, options.map(([value, label]) =>
      h('label', { class: 'f-btn f-btn--secondary opt' },
        h('input', { type: 'radio', name, value, checked: value === selected, onchange: onpick ? () => onpick(value) : undefined }),
        label))));
}

const levelOptions = () => LEVEL_OPTIONS.map((l) => [l, LEVEL_LABELS[l]]);

// Home is the short template: the hero, Start game, and the other ways to play. The audience, level, people and names
// are the next step (setupScreen), so the front page never holds a form.
function startScreen() {
  const resuming = saved.has();
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Table Questions',
    tagline: 'Questions to get everyone talking over dinner. Put one phone in the middle of the table and take turns answering.',
    players: `For ${MIN_PEOPLE} to ${MAX_PEOPLE} people`,
    mascot: MASCOT,
    primary: resumeAction(saved) || { label: 'Start game', act: 'new' },
    secondary: [
      ...(resuming ? [{ label: 'Start new game', act: 'new', note: 'Starts over. The game in progress is lost.' }] : []),
      { label: 'Play on everyone’s phones', act: 'online', note: 'Everyone joins with a room code and answers on their own phone.' },
      { label: 'Join a game', act: 'online-join' },
      { label: 'Saved questions', act: 'saved' },
    ],
  }), 'text/html').body.firstElementChild);
  main.querySelectorAll('[data-act="new"]').forEach((b) => b.addEventListener('click', () => visit('setup')));
  main.querySelector('[data-act="resume"]')?.addEventListener('click', resume);
  main.querySelector('[data-act="online"]').addEventListener('click', () => online.open());
  main.querySelector('[data-act="online-join"]').addEventListener('click', () => online.open({ join: true }));
  main.querySelector('[data-act="saved"]').addEventListener('click', () => visit('saved'));
  return [main];
}

// The setup step: audience, level, people and names.
function setupScreen() {
  const form = h('form', { class: 'stack', id: 'tq-setup', onsubmit: onStart },
    choiceGroup('Crowd', 'crowd', CROWDS.map((c) => [c, CROWD_LABELS[c]]), state.crowd),
    choiceGroup('Level', 'level', levelOptions(), state.level),
    h('details', { class: 'who f-more' },
      h('summary', {}, 'Names for Pick someone (optional)'),
      h('label', { class: 'field' },
        h('span', {}, 'Names'),
        h('textarea', { class: 'field-input', name: 'names', rows: '4' }, state.names.join('\n')),
        h('span', { class: 'note' }, 'One name per line.')),
      h('label', { class: 'field' },
        h('span', {}, 'Or just how many people'),
        h('input', { class: 'field-input', type: 'number', name: 'people', inputmode: 'numeric', min: MIN_PEOPLE, max: MAX_PEOPLE, value: state.people }),
        h('span', { class: 'note' }, `${MIN_PEOPLE} to ${MAX_PEOPLE}.`))),
    h('div', { class: 'stack' },
      h('button', { class: 'f-btn f-btn--primary', type: 'submit' }, 'Start game'),
      h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => goBack('start') }, 'Back')));
  return [
    h('main', { id: 'main', class: 'f-page f-page--narrow' },
      h('h1', { class: 'screen-title', tabindex: '-1' }, 'Who is at the table?'),
      form),
  ];
}

// New game: clears any saved game, then starts a fresh one from the start form.
function onStart(e) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  state.crowd = String(data.get('crowd') || 'family');
  state.level = String(data.get('level') || 'warmup');
  state.people = clampPeople(data.get('people'));
  state.names = parseNames(data.get('names') || '');
  writeNames(storage, state.names);
  saved.clear();
  state.session = createSession({ crowd: state.crowd });
  setLevel(state.session, state.level);
  state.picked = null;
  stack.reset().then(() => visit('play'));
}

// Resume brings back the audience, the level, the deck position and the card on screen.
function resume() {
  const rec = saved.load();
  const session = rec && sessionFromJSON(rec.session);
  if (!session) {
    saved.clear();
    return show('start');
  }
  state.session = session;
  state.people = clampPeople(rec.people);
  state.names = Array.isArray(rec.names) ? rec.names : state.names;
  state.picked = typeof rec.picked === 'string' ? rec.picked : null;
  visit('play');
}

// The Host menu at the end of the play bar, on every in-game screen.
function playBar() {
  els.meta = h('p', { class: 'round-count' }, state.session ? metaText() : '');
  const bar = h('div', { class: 'play-bar f-playbar' }, els.meta);
  mountMenu({
    mount: bar, config: MENU, stack,
    ctx: () => ({ inProgress: true, roundOver: true }),
    on: {
      home: gameHome,
      settings: openSettings,
      newRound: newRound,
      help: openHelp,
      end: endGame,
    },
  });
  return bar;
}

const metaText = () => `${CROWD_LABELS[state.session.crowd]} questions`;

// The level changes right on the play screen: each level keeps its own deck and place.
function levelRow() {
  els.levels = LEVEL_OPTIONS.map((l) => h('button', { type: 'button', class: 'f-btn f-btn--secondary level', 'data-level': l, onclick: () => { setLevel(state.session, l); showCard(); } }, LEVEL_LABELS[l]));
  return h('div', { class: 'levels', role: 'group', 'aria-label': 'Level' }, els.levels);
}

function playScreen() {
  els.saved = h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => visit('saved') }, 'Saved');
  els.question = h('p', { class: 'question', id: 'question', 'aria-live': 'polite' });
  els.pick = h('p', { class: 'pick', role: 'status' });
  els.status = h('p', { class: 'note', role: 'status' });
  els.keep = h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onKeep }, 'Keep');
  const top = playBar();
  return [
    h('main', { id: 'main', class: 'f-wrap f-wrap--play' },
      top,
      h('div', { class: 'f-pane f-pane--lead' },
        h('h1', { class: 'f-sr-only', tabindex: '-1' }, 'Table Questions'),
        levelRow(),
        els.card = h('article', { class: 'f-box qcard' }, els.question)),
      h('div', { class: 'f-pane f-pane--side' },
        els.pick,
        h('div', { class: 'pair' },
          els.keep,
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onPick }, 'Pick someone')),
        els.status,
        h('div', { class: 'spacer' }),
        h('div', { class: 'pair' },
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onPass }, 'Pass'),
          h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: onNext }, 'Next question')),
        h('div', { class: 'row quiet' }, els.saved))),
  ];
}

function showCard() {
  const card = currentCard(state.session);
  els.question.textContent = card.text;
  if (els.card.dataset.level !== state.session.level) {
    els.card.dataset.level = state.session.level;
    els.card.querySelector('.qart')?.remove();
    els.card.append(levelArt(state.session.level));
  }
  els.question.dataset.size = card.text.length > 70 ? 'long' : 'short';
  els.meta.textContent = metaText();
  for (const b of els.levels) b.setAttribute('aria-pressed', String(b.dataset.level === state.session.level));
  els.pick.textContent = '';
  els.status.textContent = '';
  paintKeep();
  paintSaved();
  persist();
  // Restart the slide-in on the same element; reduced motion turns it off in CSS.
  els.question.classList.remove('enter');
  void els.question.offsetWidth;
  els.question.classList.add('enter');
}

function paintKeep() {
  const kept = readFavorites(storage).includes(currentCard(state.session).id);
  els.keep.textContent = kept ? 'Kept' : 'Keep';
  els.keep.setAttribute('aria-pressed', String(kept));
}

function paintSaved() {
  els.saved.textContent = `Saved (${readFavorites(storage).length})`;
}

function onNext() {
  nextQuestion(state.session);
  showCard();
}

function onPass() {
  passQuestion(state.session);
  showCard();
}

function onKeep() {
  const id = currentCard(state.session).id;
  const kept = readFavorites(storage).includes(id);
  const ok = kept ? unkeepCard(storage, id) : keepCard(storage, id);
  els.status.textContent = ok ? '' : 'This phone won\'t let the game save questions. Check that your browser allows site data.';
  paintKeep();
  paintSaved();
}

// Pick someone never names the same person twice running (pickPlayer, with the last pick avoided).
function onPick() {
  state.picked = pickPlayer(state.names, state.people, Math.random, state.picked);
  els.pick.textContent = `${state.picked}, you're up.`;
  persist();
}

// Settings sheet: audience, level, people and names. Audience and level apply at once (a new audience starts a fresh deck).
function openSettings() {
  const s = state.session;
  const before = `${s.crowd}/${s.level}/${currentCard(s).id}`;
  const body = () => [
    choiceGroup('Audience', 'set-crowd', CROWDS.map((c) => [c, CROWD_LABELS[c]]), s.crowd, (crowd) => { setCrowd(s, crowd); persist(); }),
    choiceGroup('Level', 'set-level', levelOptions(), s.level, (level) => { setLevel(s, level); persist(); }),
    h('label', { class: 'field' },
      h('span', {}, 'People at the table'),
      h('input', { class: 'field-input', type: 'number', inputmode: 'numeric', min: MIN_PEOPLE, max: MAX_PEOPLE, value: state.people,
        oninput: (e) => { state.people = clampPeople(e.target.value); persist(); } }),
      h('span', { class: 'note' }, `${MIN_PEOPLE} to ${MAX_PEOPLE} people. Used when there are no names.`)),
    h('label', { class: 'field' },
      h('span', {}, 'Names (optional)'),
      h('textarea', { class: 'field-input', rows: '4', oninput: (e) => { state.names = parseNames(e.target.value); writeNames(storage, state.names); persist(); } },
        state.names.join('\n')),
      h('span', { class: 'note' }, 'One name per line. Pick someone chooses from them.')),
  ];
  settingsSheet({
    title: 'Settings', note: 'Changes apply straight away. A new audience starts a fresh deck.', body, stack,
  }).then(() => {
    // Redraw the play screen only when the question may have changed, so it does not slide in for a name.
    if (state.session && current === 'play' && `${s.crowd}/${s.level}/${currentCard(s).id}` !== before) show('play');
    else if (state.session && current === 'play') els.meta.textContent = metaText();
  });
}

// New round: a fresh shuffle of the same deck, the same people and settings.
function newRound() {
  reshuffle(state.session);
  state.picked = null;
  if (current === 'play') show('play');
  else visit('play');
}

// Game home: back to the start screen, where Resume brings the game back.
async function gameHome() {
  await stack.reset();
  show('start');
}

// End game (after its confirm step): the place in the deck is cleared. Saved questions stay.
async function endGame() {
  saved.clear();
  state.session = null;
  state.picked = null;
  await stack.reset();
  show('start');
}

const screens = {
  start: startScreen,
  setup: setupScreen,
  play: playScreen,
  saved: (opts = {}) => savedScreen(opts.note),
  how: howScreen,
};

// Help in the top bar (and the Menu's How to play) opens How to play over whatever is showing; Back returns to it.
function openHelp(e) {
  e?.preventDefault();
  if (current !== 'how') visit('how');
}

// Where Back lands: the screen the history entry names. During an online game, Back opens the Host menu instead of
// leaving the game (the room keeps going).
function backTo(screen) {
  if (current === 'online' && online.inPlay) {
    stack.push('online');
    document.querySelector('.f-nav-btn, .f-menu-btn')?.click();
    return;
  }
  if (current === 'online') return online.back();
  show(screen);
}

// Opens a screen and adds a history entry, so Back returns to the screen it came from.
function visit(name, opts) {
  stack.push(name);
  show(name, opts);
}

// An on-screen Back button is the browser's Back, so history and screens stay in step.
const goBack = (fallback) => (stack.depth > 0 ? history.back() : show(fallback));

function show(name, opts = {}) {
  if (name === 'play' && !state.session) name = 'start';
  current = name;
  // The room page draws itself and keeps focus where the player was; only a fresh visit moves it to the heading.
  if (name === 'online') { online.draw(app, { fresh: true }); window.scrollTo(0, 0); return; }
  const nodes = screens[name](opts);
  app.replaceChildren(...nodes);
  if (name === 'play') showCard();
  window.scrollTo(0, 0);
  // Move focus to the screen's heading so keyboard and screen reader users land at the top.
  app.querySelector('h1, h2')?.focus({ preventScroll: true });
}

function savedScreen(note = '') {
  const cards = readFavorites(storage).map(cardById).filter(Boolean);
  const list = cards.length
    ? h('ul', { class: 'saved-list' }, cards.map((card) =>
      h('li', { class: 'f-box saved-item' },
        h('p', { class: 'saved-text' }, card.text),
        h('div', { class: 'saved-row' },
          h('p', { class: 'note' }, `${CROWD_LABELS[card.crowd]} / ${LEVEL_LABELS[card.level]}`),
          h('button', {
            class: 'f-btn f-btn--danger', type: 'button',
            onclick: () => show('saved', { note: unkeepCard(storage, card.id) ? '' : 'This phone won\'t let the game change saved questions. Check that your browser allows site data.' }),
          }, 'Remove', h('span', { class: 'f-sr-only' }, `: ${card.text}`))))))
    : h('p', { class: 'lede' }, 'No saved questions yet. While you play, tap ', h('strong', {}, 'Keep'), ' on a question to save it here.');
  const inGame = !!state.session || online.inPlay;
  return [
    h('main', { id: 'main', class: 'f-wrap' },
      state.session ? playBar() : null,
      h('div', { class: 'f-pane f-pane--lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'Saved questions'),
        h('p', { class: 'note' }, 'Saved on this phone only.'),
        note ? h('p', { class: 'note', role: 'status' }, note) : null),
      h('div', { class: 'f-pane f-pane--side' },
        list,
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => goBack(backScreen()) },
          inGame ? 'Back to questions' : 'Back to start'))),
  ];
}

// Where an on-screen Back goes when there is no history to step back through.
const backScreen = () => (online.showing ? 'online' : state.session ? 'play' : 'start');

function howScreen() {
  const inGame = !!state.session || online.inPlay;
  return [
    h('main', { id: 'main', class: 'f-wrap' },
      state.session ? playBar() : null,
      h('div', { class: 'f-pane f-pane--lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'How to play'),
        h('p', { class: 'lede goal' }, 'Get everyone at the table talking. Nobody keeps score.'),
        h('p', { class: 'lede' }, 'Put one phone in the middle of the table, where anyone can tap it. Or play on everyone’s phones with a room code.')),
      h('div', { class: 'f-pane f-pane--side' },
        h('ol', { class: 'steps' },
          h('li', {}, 'Pick Family or Friends and a level, then tap ', h('strong', {}, 'Start game'), '.'),
          h('li', {}, 'Read the question out loud. Everyone answers it, in any order.'),
          h('li', {}, 'Not sure who goes first? Tap ', h('strong', {}, 'Pick someone'), ' and the phone chooses. It never picks the same person twice running.'),
          h('li', {}, 'When you are ready for a new one, tap ', h('strong', {}, 'Next question'), '.'),
          h('li', {}, 'Don\'t like a question? Tap ', h('strong', {}, 'Pass'), '. It comes back after the rest of the deck.'),
          h('li', {}, 'Tap ', h('strong', {}, 'Keep'), ' to save a question you like. You can find it later under ', h('strong', {}, 'Saved questions'), '.'),
          h('li', {}, 'To change the audience, the level or the names, tap ', h('strong', {}, 'Menu'), ' and then ', h('strong', {}, 'Settings'), '.'),
          h('li', {}, 'To read along on your own phones, tap ', h('strong', {}, 'Play on everyone’s phones'), '. Everyone sees the same question, and anyone can tap ', h('strong', {}, 'Next question'), '.')),
        h('p', { class: 'note example' }, 'For example, the card says "Which sound do you find oddly calming?" Ana says rain on a tent, Ben says the dishwasher, and the table takes it from there.'),
        h('p', { class: 'note' }, 'Play as long as you like. Tap ', h('strong', {}, 'Menu'), ' and then ', h('strong', {}, 'New round'), ' for a fresh deck with the same people.'),
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => goBack(backScreen()) },
          inGame ? 'Back to questions' : 'Back to start'))),
  ];
}

online.init({
  store: storage,
  stack,
  show: () => visit('online'), // online.open() calls this, so it must not call online.open() again
  redraw: () => { if (current === 'online') online.draw(app); },
  home: () => { stack.reset().then(() => show('start')); },
  saved: () => visit('saved'),
  how: () => visit('how'),
});
document.querySelector('.f-header-help')?.addEventListener('click', openHelp);
startMascot();
// A room opened from its link gets a history entry too, so Back in the game opens the menu rather than leaving the page.
if (online.showing) visit('online');
else show('start');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
