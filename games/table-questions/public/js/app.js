// Table Questions screens. The rules live in engine.js; this file only draws them.
// One primary button per screen. Labels are sentence case. The question text is the biggest thing on the play screen.
import {
  CROWDS, LEVEL_OPTIONS, CROWD_LABELS, LEVEL_LABELS, MIN_PEOPLE, MAX_PEOPLE,
  createSession, setLevel, currentCard, nextQuestion, passQuestion, cardById,
  readFavorites, keepCard, unkeepCard, readNames, writeNames, parseNames,
  pickPlayer, clampPeople,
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
    h('p', { class: 'note' }, 'Mix draws from all four levels.'),
    h('label', { class: 'field' },
      h('span', {}, 'People at the table'),
      h('input', { class: 'field-input', type: 'number', name: 'people', inputmode: 'numeric', min: MIN_PEOPLE, max: MAX_PEOPLE, value: state.people }),
      h('span', { class: 'note' }, `From ${MIN_PEOPLE} to ${MAX_PEOPLE}.`)),
    h('label', { class: 'field' },
      h('span', {}, 'Names (optional)'),
      h('textarea', { class: 'field-input', name: 'names', rows: '4' }, state.names.join('\n')),
      h('span', { class: 'note' }, 'One per line. Pick someone chooses from these.')),
    h('button', { class: 'f-btn f-btn--primary', type: 'submit' }, 'Start'));
  return [
    h('main', { class: 'wrap' },
      h('div', { class: 'pane lead' },
        h('header', { class: 'hero' },
          h('h1', { class: 'wordmark', tabindex: '-1' }, 'Table Questions'),
          h('p', { class: 'lede' }, 'Questions to talk about over dinner. Put one phone in the middle of the table. Nobody keeps score.'))),
      h('div', { class: 'pane side' },
        form,
        h('div', { class: 'row' },
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('saved', 'start') }, 'Saved questions'),
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('how', 'start') }, 'How to play')),
        h('div', { class: 'row' },
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => online.open() }, 'Play on everyone’s phones')))),
  ];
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
    h('header', { class: 'f-header' },
      h('h1', { class: 'f-header-title', tabindex: '-1' }, 'Table Questions'),
      h('span', { class: 'spacer' }),
      els.saved),
    h('main', { class: 'wrap play' },
      h('div', { class: 'pane lead' },
        els.meta,
        h('article', { class: 'qcard' }, els.question)),
      h('div', { class: 'pane side' },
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
          h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('how', 'play') }, 'How to play'),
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
  els.status.textContent = ok ? '' : 'This phone can\'t save questions right now.';
  paintKeep();
  paintSaved();
}

function onPick() {
  els.pick.textContent = `${pickPlayer(state.names, state.people, Math.random)}, you're up.`;
}

function levelScreen() {
  const current = state.session.level;
  return [
    h('main', { class: 'wrap' },
      h('div', { class: 'pane lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'Change level'),
        h('p', { class: 'lede' }, 'Switch any time. Each level picks up where you left off.')),
      h('div', { class: 'pane side' },
        h('div', { class: 'stack' }, LEVEL_OPTIONS.map((l) =>
          h('button', {
            class: 'f-btn f-btn--secondary', type: 'button', 'aria-pressed': String(l === current),
            onclick: () => { setLevel(state.session, l); go('play'); },
          }, LEVEL_LABELS[l]))),
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go('play') }, 'Back to cards'))),
  ];
}

function savedScreen(back, note = '') {
  const cards = readFavorites(storage).map(cardById).filter(Boolean);
  const list = cards.length
    ? h('ul', { class: 'saved-list' }, cards.map((card) =>
      h('li', { class: 'saved-item' },
        h('p', { class: 'saved-text' }, card.text),
        h('div', { class: 'saved-row' },
          h('p', { class: 'note' }, `${CROWD_LABELS[card.crowd]} / ${LEVEL_LABELS[card.level]}`),
          h('button', {
            class: 'f-btn f-btn--danger', type: 'button',
            onclick: () => go('saved', back, unkeepCard(storage, card.id) ? '' : 'This phone can\'t change saved questions right now.'),
          }, 'Remove', h('span', { class: 'sr' }, `: ${card.text}`))))))
    : h('p', { class: 'lede' }, 'Nothing saved yet. Tap Keep on a question you want to come back to.');
  return [
    h('main', { class: 'wrap' },
      h('div', { class: 'pane lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'Saved questions'),
        h('p', { class: 'note' }, 'Saved on this phone only.'),
        note ? h('p', { class: 'note', role: 'status' }, note) : null),
      h('div', { class: 'pane side' },
        list,
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
          back === 'start' ? 'Back to start' : 'Back to cards'))),
  ];
}

function howScreen(back) {
  return [
    h('main', { class: 'wrap' },
      h('div', { class: 'pane lead' },
        h('h2', { class: 'screen-title', tabindex: '-1' }, 'How to play'),
        h('p', { class: 'lede' }, 'Nobody scores and nobody wins.')),
      h('div', { class: 'pane side' },
        h('ol', { class: 'steps' },
          h('li', {}, 'Put one phone in the middle of the table. Pick a crowd and a level.'),
          h('li', {}, 'Read the question out loud. Everyone answers, in any order.'),
          h('li', {}, 'Next question shows the next card. Pass puts this card at the bottom of the deck.'),
          h('li', {}, 'Keep saves a question to your list. Pick someone chooses a person at random.'),
          h('li', {}, 'Play on everyone’s phones puts the same question on every phone. Anyone can tap Next question.')),
        h('div', { class: 'spacer' }),
        h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
          back === 'start' ? 'Back to start' : 'Back to cards'))),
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

function go(name, back = 'start', note = '') {
  if (name === 'play' && !state.session) name = 'start';
  if (name === 'online' && !online.showing) name = 'start';
  current = name;
  // The room page draws itself and keeps focus where the player was; only a fresh visit moves it to the heading.
  if (name === 'online') { online.draw(app, { fresh: true }); window.scrollTo(0, 0); return; }
  const nodes = name === 'saved' || name === 'how' ? screens[name](back, note) : screens[name]();
  app.replaceChildren(...nodes);
  if (name === 'play') showCard();
  window.scrollTo(0, 0);
  // Move focus to the screen's heading so keyboard and screen reader users land at the top.
  app.querySelector('h1, h2')?.focus({ preventScroll: true });
}

online.init({
  store: storage,
  show: () => go('online'),
  redraw: () => { if (current === 'online') online.draw(app); },
  home: () => go('start'),
  saved: () => go('saved', 'online'),
  how: () => go('how', 'online'),
});
go(online.showing ? 'online' : 'start');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
