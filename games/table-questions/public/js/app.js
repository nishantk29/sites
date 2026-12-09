// Table Questions screens. The rules live in engine.js; this file only draws them.
// One primary button per screen. Labels are sentence case. The question text is the biggest thing on the play screen.
import {
  CROWDS, LEVEL_OPTIONS, CROWD_LABELS, LEVEL_LABELS, MIN_PEOPLE, MAX_PEOPLE,
  createSession, setLevel, currentCard, nextQuestion, passQuestion, cardById,
  readFavorites, keepCard, unkeepCard, readNames, writeNames, parseNames,
  pickPlayer, clampPeople,
} from './engine.js';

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
    h('label', { class: 'field' },
      h('span', {}, 'How many people are at the table'),
      h('input', { class: 'field-input', type: 'number', name: 'people', inputmode: 'numeric', min: MIN_PEOPLE, max: MAX_PEOPLE, value: state.people })),
    h('label', { class: 'field' },
      h('span', {}, 'Names, one per line (optional, for Pick someone)'),
      h('textarea', { class: 'field-input', name: 'names', rows: '4' }, state.names.join('\n'))),
    h('button', { class: 'f-btn f-btn--primary', type: 'submit' }, 'Start'));
  return [
    h('main', { class: 'wrap' },
      h('header', { class: 'hero' },
        h('h1', { class: 'wordmark', tabindex: '-1' }, 'Table Questions'),
        h('p', { class: 'lede' }, 'Conversation cards for dinner. One phone in the middle of the table, and nobody scores.')),
      form,
      h('div', { class: 'row' },
        h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('saved', 'start') }, 'Saved questions'),
        h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('how', 'start') }, 'How to play'))),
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
  els.question = h('p', { class: 'question', id: 'question' });
  els.pick = h('p', { class: 'pick', role: 'status' });
  els.keep = h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onKeep }, 'Keep');
  return [
    h('header', { class: 'f-header' },
      h('h1', { class: 'f-header-title', tabindex: '-1' }, 'Table Questions'),
      h('span', { class: 'spacer' }),
      els.saved),
    h('main', { class: 'wrap play' },
      els.meta,
      h('article', { class: 'qcard' }, els.question),
      els.pick,
      h('div', { class: 'pair' },
        els.keep,
        h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onPass }, 'Pass'),
        h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: onPick }, 'Pick someone'),
        h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: () => go('level', 'play') }, 'Change level')),
      h('button', { class: 'f-btn f-btn--primary thumb', type: 'button', onclick: onNext }, 'Next question')),
  ];
}

function showCard() {
  const card = currentCard(state.session);
  els.question.textContent = card.text;
  els.question.dataset.size = card.text.length > 70 ? 'long' : 'short';
  els.meta.textContent = `${CROWD_LABELS[card.crowd]} / ${LEVEL_LABELS[state.session.level]}`;
  els.pick.textContent = '';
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
  els.pick.textContent = ok ? '' : 'This phone cannot save favorites right now.';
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
      h('h2', { class: 'screen-title', tabindex: '-1' }, 'Change level'),
      h('p', { class: 'lede' }, 'Each level keeps its own place in the deck, so switching back picks up where you left off.'),
      h('div', { class: 'stack' }, LEVEL_OPTIONS.map((l) =>
        h('button', {
          class: 'f-btn f-btn--secondary', type: 'button', 'aria-pressed': String(l === current),
          onclick: () => { setLevel(state.session, l); go('play'); },
        }, LEVEL_LABELS[l]))),
      h('div', { class: 'spacer' }),
      h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go('play') }, 'Back to cards')),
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
            onclick: () => go('saved', back, unkeepCard(storage, card.id) ? '' : 'This phone cannot change favorites right now.'),
          }, 'Remove', h('span', { class: 'sr' }, `: ${card.text}`))))))
    : h('p', { class: 'lede' }, 'Nothing saved yet. Tap Keep on a question you want to come back to.');
  return [
    h('main', { class: 'wrap' },
      h('h2', { class: 'screen-title', tabindex: '-1' }, 'Saved questions'),
      h('p', { class: 'note' }, 'Saved on this phone only.'),
      note ? h('p', { class: 'note', role: 'status' }, note) : null,
      list,
      h('div', { class: 'spacer' }),
      h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
        back === 'play' ? 'Back to cards' : 'Back to start')),
  ];
}

function howScreen(back) {
  return [
    h('main', { class: 'wrap' },
      h('h2', { class: 'screen-title', tabindex: '-1' }, 'How to play'),
      h('p', { class: 'lede' }, 'Put the phone in the middle of the table and pick a crowd and a level.'),
      h('p', { class: 'lede' }, 'Read the question out loud. Everyone answers, in any order.'),
      h('p', { class: 'lede' }, 'Next question shows the next card. Pass skips a card and puts it at the bottom of the deck.'),
      h('p', { class: 'lede' }, 'Keep saves a question to your list. Pick someone chooses a person at random.'),
      h('p', { class: 'lede' }, 'Nobody scores and nobody wins.'),
      h('div', { class: 'spacer' }),
      h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => go(back) },
        back === 'play' ? 'Back to cards' : 'Back to start')),
  ];
}

const screens = {
  start: startScreen,
  play: playScreen,
  level: levelScreen,
  saved: savedScreen,
  how: howScreen,
};

function go(name, back = 'start', note = '') {
  if (name === 'play' && !state.session) name = 'start';
  const nodes = name === 'saved' || name === 'how' ? screens[name](back, note) : screens[name]();
  app.replaceChildren(...nodes);
  if (name === 'play') showCard();
  window.scrollTo(0, 0);
  // Move focus to the screen's heading so keyboard and screen reader users land at the top.
  app.querySelector('h1, h2')?.focus({ preventScroll: true });
}

go('start');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
