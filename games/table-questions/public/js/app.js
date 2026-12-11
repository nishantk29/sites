// Table Questions screens. The rules live in engine.js; this file only draws them.
// One primary button per screen. Labels are sentence case. The question text is the biggest thing on the play screen.
import {
  CROWDS, LEVEL_OPTIONS, CROWD_LABELS, LEVEL_LABELS, MIN_PEOPLE, MAX_PEOPLE,
  createSession, setLevel, currentCard, nextQuestion, passQuestion, cardById,
  readFavorites, keepCard, unkeepCard, readNames, writeNames, parseNames,
  pickPlayer, clampPeople,
} from './engine.js';
import { online } from './online.js';
import { guardLeave } from './play.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';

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
  session: null,
  crowd: 'family',
  level: 'warmup',
  people: 4,
  names: readNames(storage),
};
const els = {};

function choiceGroup(title, name, options, selected) {
  return h('fieldset', { class: 'choice' },
    h('legend', { class: 'note' }, title),
    h('div', { class: 'choices' }, options.map(([value, label]) =>
      h('label', { class: 'f-btn f-btn--secondary opt' },
        h('input', { type: 'radio', name, value, checked: value === selected }),
        label))));
}

function startScreen() {
  const form = h('form', { class: 'stack', onsubmit: onStart },
    choiceGroup('Crowd', 'crowd', CROWDS.map((c) => [c, CROWD_LABELS[c]]), state.crowd),
    choiceGroup('Level', 'level', LEVEL_OPTIONS.map((l) => [l, LEVEL_LABELS[l]]), state.level),
    h('p', { class: 'note' }, 'Mix takes questions from all four levels.'),
    h('label', { class: 'field' },
      h('span', {}, 'People at the table'),
      h('input', { class: 'field-input', type: 'number', name: 'people', inputmode: 'numeric', min: MIN_PEOPLE, max: MAX_PEOPLE, value: state.people }),
      h('span', { class: 'note' }, `${MIN_PEOPLE} to ${MAX_PEOPLE} people.`)),
    h('label', { class: 'field' },
      h('span', {}, 'Names (optional)'),
      h('textarea', { class: 'field-input', name: 'names', rows: '4' }, state.names.join('\n')),
      h('span', { class: 'note' }, 'One name per line. If you add names, the Pick someone button chooses from them.')),
    h('button', { class: 'f-btn f-btn--primary', type: 'submit' }, 'Start game'));
  // The kit's home template (packages/game-kit/home.js), with the short setup form in the panel, as on Last Letter.
  // Start game sits with the other actions and submits the form (form="tq-setup"). How to play lives on /help.
  form.id = 'tq-setup';
  form.lastElementChild.remove();
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Table Questions',
    tagline: 'Questions to get everyone talking over dinner. Put one phone in the middle of the table and take turns answering.',
    players: `For ${MIN_PEOPLE} to ${MAX_PEOPLE} people`,
    mascot: MASCOT,
    setup: '<div data-slot="setup"></div>',
    primary: { label: 'Start game', attrs: 'type="submit" form="tq-setup"' },
    secondary: [
      { label: 'Play on everyone’s phones', act: 'online', note: 'Everyone joins with a room code and answers on their own phone.' },
      { label: 'Saved questions', act: 'saved' },
    ],
  }), 'text/html').body.firstElementChild);
  main.querySelector('[data-slot="setup"]').replaceWith(form);
  main.querySelector('[data-act="online"]').addEventListener('click', () => online.open());
  main.querySelector('[data-act="saved"]').addEventListener('click', () => go('saved', 'start'));
  return [main];
}

function onStart(e) {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  state.crowd = String(data.get('crowd') || 'family');
  state.level = String(data.get('level') || 'warmup');
  state.people = clampPeople(data.get('people'));
  state.names = parseNames(data.get('names') || '');
  writeNames(storage, state.names);
  state.session = createSession({ crowd: state.crowd });
  setLevel(state.session, state.level);
  go('play');
}

function playScreen() {
  els.saved = h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('saved', 'play') }, 'Saved');
  els.meta = h('p', { class: 'note', id: 'meta' });
  els.question = h('p', { class: 'question', id: 'question', 'aria-live': 'polite' });
  els.pick = h('p', { class: 'pick', role: 'status' });
  els.status = h('p', { class: 'note', role: 'status' });
  els.keep = h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onKeep }, 'Keep');
  return [
    h('main', { id: 'main', class: 'f-wrap f-wrap--play' },
      h('div', { class: 'f-pane f-pane--lead' },
        h('h1', { class: 'f-sr-only', tabindex: '-1' }, 'Table Questions'),
        els.meta,
        h('article', { class: 'f-box qcard' }, els.question)),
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
        h('div', { class: 'row quiet' },
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('level', 'play') }, 'Change level'),
          els.saved,
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('start') }, 'New game')))),
  ];
}

function showCard() {
  const card = currentCard(state.session);
  els.question.textContent = card.text;
  els.question.dataset.size = card.text.length > 70 ? 'long' : 'short';
  els.meta.textContent = `${CROWD_LABELS[card.crowd]} / ${LEVEL_LABELS[state.session.level]}`;
  els.pick.textContent = '';
  els.status.textContent = '';
  paintKeep();
  paintSaved();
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

function onPick() {
  els.pick.textContent = `${pickPlayer(state.names, state.people, Math.random)}, you're up.`;
}

function levelScreen() {
  const current = state.session.level;
  return [
    h('main', { id: 'main', class: 'f-wrap' },
      h('div', { class: 'f-pane f-pane--lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'Change level'),
        h('p', { class: 'lede' }, 'Switch any time. Each level picks up where you left off.')),
      h('div', { class: 'f-pane f-pane--side' },
        h('div', { class: 'stack' }, LEVEL_OPTIONS.map((l) =>
          h('button', {
            class: 'f-btn f-btn--secondary', type: 'button', 'aria-pressed': String(l === current),
            onclick: () => { setLevel(state.session, l); go('play'); },
          }, LEVEL_LABELS[l]))),
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go('play') }, 'Back to questions'))),
  ];
}

function savedScreen(back, note = '') {
  const cards = readFavorites(storage).map(cardById).filter(Boolean);
  const list = cards.length
    ? h('ul', { class: 'saved-list' }, cards.map((card) =>
      h('li', { class: 'f-box saved-item' },
        h('p', { class: 'saved-text' }, card.text),
        h('div', { class: 'saved-row' },
          h('p', { class: 'note' }, `${CROWD_LABELS[card.crowd]} / ${LEVEL_LABELS[card.level]}`),
          h('button', {
            class: 'f-btn f-btn--danger', type: 'button',
            onclick: () => go('saved', back, unkeepCard(storage, card.id) ? '' : 'This phone won\'t let the game change saved questions. Check that your browser allows site data.'),
          }, 'Remove', h('span', { class: 'f-sr-only' }, `: ${card.text}`))))))
    : h('p', { class: 'lede' }, 'No saved questions yet. While you play, tap ', h('strong', {}, 'Keep'), ' on a question to save it here.');
  return [
    h('main', { id: 'main', class: 'f-wrap' },
      h('div', { class: 'f-pane f-pane--lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'Saved questions'),
        h('p', { class: 'note' }, 'Saved on this phone only.'),
        note ? h('p', { class: 'note', role: 'status' }, note) : null),
      h('div', { class: 'f-pane f-pane--side' },
        list,
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
          back === 'start' ? 'Back to start' : 'Back to questions'))),
  ];
}

function howScreen(back) {
  return [
    h('main', { id: 'main', class: 'f-wrap' },
      h('div', { class: 'f-pane f-pane--lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'How to play'),
        h('p', { class: 'lede goal' }, 'Get everyone at the table talking. Nobody keeps score.'),
        h('p', { class: 'lede' }, 'Put one phone in the middle of the table, where anyone can tap it. Or play on everyone’s phones with a room code.')),
      h('div', { class: 'f-pane f-pane--side' },
        h('ol', { class: 'steps' },
          h('li', {}, 'Pick Family or Friends and a level, then tap ', h('strong', {}, 'Start game'), '.'),
          h('li', {}, 'Read the question out loud. Everyone answers it, in any order.'),
          h('li', {}, 'Not sure who goes first? Tap ', h('strong', {}, 'Pick someone'), ' and the phone chooses.'),
          h('li', {}, 'When you are ready for a new one, tap ', h('strong', {}, 'Next question'), '.'),
          h('li', {}, 'Don\'t like a question? Tap ', h('strong', {}, 'Pass'), '. It comes back after the rest of the deck.'),
          h('li', {}, 'Tap ', h('strong', {}, 'Keep'), ' to save a question you like. You can find it later under ', h('strong', {}, 'Saved questions'), '.'),
          h('li', {}, 'To read along on your own phones, tap ', h('strong', {}, 'Play on everyone’s phones'), '. Everyone sees the same question, and anyone can tap ', h('strong', {}, 'Next question'), '.')),
        h('p', { class: 'note example' }, 'For example, the card says "Which sound do you find oddly calming?" Ana says rain on a tent, Ben says the dishwasher, and the table takes it from there.'),
        h('p', { class: 'note' }, 'Play as long as you like. Tap ', h('strong', {}, 'New game'), ' to pick a different crowd.'),
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
          back === 'start' ? 'Back to start' : 'Back to questions'))),
  ];
}

const screens = {
  start: startScreen,
  play: playScreen,
  level: levelScreen,
  saved: savedScreen,
  how: howScreen,
};

let current = null;
let back = 'start';

// The kit top bar is static (index.html). Its help icon opens How to play over whatever is showing, with a way back.
function openHelp(e) {
  e?.preventDefault();
  if (current === 'online') return go('how', 'online');
  if (current !== 'how') go('how', current === 'saved' ? back : current === 'level' ? 'play' : current || 'start');
}

function go(name, backTo = 'start', note = '') {
  if (name === 'play' && !state.session) name = 'start';
  if (name === 'online' && !online.showing) name = 'start';
  current = name;
  if (name === 'saved' || name === 'how') back = backTo;
  // The room page draws itself and keeps focus where the player was; only a fresh visit moves it to the heading.
  if (name === 'online') { online.draw(app, { fresh: true }); window.scrollTo(0, 0); return; }
  const nodes = name === 'saved' || name === 'how' ? screens[name](backTo, note) : screens[name]();
  app.replaceChildren(...nodes);
  if (name === 'play') showCard();
  window.scrollTo(0, 0);
  // Move focus to the screen's heading so keyboard and screen reader users land at the top.
  app.querySelector('h1, h2')?.focus({ preventScroll: true });
}

// The logo goes to the start screen; it and the Game Night link ask first while questions are being played.
guardLeave({
  inProgress: () => (current === 'online' ? online.inGame : current === 'play' || current === 'level'),
  saves: false,
  goHome: () => (current === 'online' ? online.leave() : go('start')),
});

online.init({
  store: storage,
  show: () => go('online'),
  redraw: () => { if (current === 'online') online.draw(app); },
  home: () => go('start'),
  saved: () => go('saved', 'online'),
  how: () => go('how', 'online'),
});
document.querySelector('.f-header-help')?.addEventListener('click', openHelp);
startMascot();
go(online.showing ? 'online' : 'start');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
