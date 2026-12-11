// Table Questions in a room: every phone at the table shows the same card. Anyone can tap Next question, Pass or
// Pick someone; the Host changes the level. Keep saves to this phone only. The room screens (host, join, lobby,
// room bar, phone settings) come from ../rooms; this file draws the cards and sends taps.
import { codeFromLink, roomClient } from '../rooms/client.js';
import { h, lobbyScreen, playerList, roomBar, roomMenu, roomsScreen, settingsPanel } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { CROWDS, CROWD_LABELS, LEVEL_LABELS, LEVEL_OPTIONS, keepCard, readFavorites, unkeepCard } from './engine.js';

// No timer here, so no sound setting.
const SETTINGS = ['fx', 'buzz', 'awake'];

let showing = false;
let linkCode = null;
let sheet = null; // null, 'level' or 'room'
let shownKey = '';
let shownCard = null;
let lastPick = null; // the pick count last drawn; null until the first card arrives
let note = '';
let hooks = { show() {}, redraw() {}, home() {}, saved() {}, how() {} };
let storage = null;

const client = roomClient({ key: 'table-questions', onChange: () => hooks.redraw() });

const btn = (label, act, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, 'data-act': act, ...extra }, label);

function frame(lead, side, play = false) {
  // The room screens' own styles (.rm) apply on the join and lobby pages; the card page keeps the game's buttons.
  const rm = play ? '' : ' rm';
  return h('main', { id: 'main', class: `f-wrap${play ? ' f-wrap--play' : ''}` },
    h('div', { class: `f-pane f-pane--lead${rm}` }, lead),
    h('div', { class: `f-pane f-pane--side${rm}` }, side));
}

function close() {
  showing = false;
  linkCode = null;
  sheet = null;
  shownKey = '';
  device.awake(false);
  hooks.home();
}

function entry() {
  const s = client.S;
  const back = () => { client.pause(); close(); };
  if (!s.view && s.net !== 'idle' && client.saved()?.playerId) {
    return frame(
      h('section', { class: 'f-hero hero' },
        h('h1', { class: 'screen-title', tabindex: '-1' }, `Getting back into room ${s.code}`),
        h('p', { class: 'lede' }, 'Hold on while this phone reconnects.')),
      [h('div', { class: 'spacer' }), h('div', { class: 'row' }, btn('Back', 'on-back'))]);
  }
  return frame(
    h('section', { class: 'f-hero hero' },
      h('h1', { class: 'screen-title', tabindex: '-1' }, linkCode ? 'Join a game' : 'Play on everyone’s phones'),
      h('p', { class: 'lede' }, linkCode
        ? 'Type your name to join. The questions show on your phone.'
        : 'Host a game, then everyone joins with the room code. The same question shows on every phone, so nobody has to pass one around.')),
    roomsScreen(client, { code: linkCode, onBack: back, hostNote: 'You sit at the table too. Everyone needs an internet connection.' }));
}

function choices(title, name, options, selected, onPick) {
  return h('fieldset', { class: 'choice' },
    h('legend', { class: 'note' }, title),
    h('div', { class: 'choices' }, options.map((value) =>
      h('label', { class: 'f-btn f-btn--secondary opt' },
        h('input', { type: 'radio', name, value, checked: value === selected, onchange: () => onPick(value) }),
        name === 'rm-crowd' ? CROWD_LABELS[value] : LEVEL_LABELS[value]))));
}

function lobby(v) {
  const s = v.lobby.settings;
  const pickers = h('div', { class: 'stack' },
    choices('Crowd', 'rm-crowd', CROWDS, s.crowd, (crowd) => client.send({ type: 'settings', settings: { crowd } })),
    choices('Level', 'rm-level', LEVEL_OPTIONS, s.level, (level) => client.send({ type: 'settings', settings: { level } })),
    h('p', { class: 'note' }, 'Mix draws from all four levels. You can change the level during the game.'));
  const screen = lobbyScreen(client, {
    settings: pickers,
    startLabel: 'Start game',
    blurb: `${CROWD_LABELS[s.crowd]} questions, starting at ${LEVEL_LABELS[s.level]}. People can join at any time.`,
    onLeave: close,
  });
  return frame(screen.querySelector('.rm-lead'), [screen.querySelector('.rm-side'), settingsPanel({ only: SETTINGS })]);
}

function pickLine(v, g) {
  if (!g.picked) return '';
  return g.picked.id === v.me?.id ? 'You’re up.' : `${g.picked.name}, you’re up.`;
}

function levelSheet(g, host) {
  return [
    h('h2', { class: 'screen-title', tabindex: '-1' }, 'Change level'),
    h('p', { class: 'note' }, host ? 'Every phone switches. Each level picks up where you left off.' : 'Only the Host can change the level.'),
    host ? h('div', { class: 'stack' }, LEVEL_OPTIONS.map((l) => btn(LEVEL_LABELS[l], 'on-level', 'secondary', { 'data-level': l, 'aria-pressed': String(l === g.level) }))) : null,
    h('div', { class: 'spacer' }),
    btn('Back to questions', 'on-cards', 'primary'),
  ];
}

function roomSheet() {
  return [
    h('h2', { class: 'screen-title', tabindex: '-1' }, 'Room'),
    h('div', { class: 'rm' },
      roomBar(client),
      playerList(client),
      roomMenu(client, { onLeave: close }),
      settingsPanel({ only: SETTINGS })),
    h('div', { class: 'spacer' }),
    btn('Back to questions', 'on-cards', 'primary'),
  ];
}

function play(v) {
  const g = v.game;
  const host = !!v.me?.host;
  const kept = g.card && readFavorites(storage).includes(g.card.id);
  const saved = readFavorites(storage).length;
  const question = h('p', { class: 'question', id: 'question', 'aria-live': 'polite', 'data-size': (g.card?.text.length || 0) > 70 ? 'long' : 'short' }, g.card?.text || '');
  if (g.card && g.card.id !== shownCard) {
    if (shownCard !== null) question.classList.add('enter');
    shownCard = g.card.id;
    note = '';
  }
  const lead = [
    // A sheet (Change level, Room) brings its own heading, so the page heading is only there for the cards.
    sheet ? null : h('h1', { class: 'f-sr-only', tabindex: '-1' }, 'Table Questions'),
    h('p', { class: 'note' }, `${CROWD_LABELS[g.crowd]} / ${LEVEL_LABELS[g.level]}`),
    h('article', { class: 'f-box qcard' }, question),
  ];
  let side;
  if (sheet === 'level') side = levelSheet(g, host);
  else if (sheet === 'room') side = roomSheet();
  else {
    side = [
      roomBar(client),
      h('p', { class: 'pick', role: 'status' }, pickLine(v, g)),
      h('div', { class: 'pair' },
        btn(kept ? 'Kept' : 'Keep', 'on-keep', 'secondary', { 'aria-pressed': String(!!kept) }),
        btn('Pick someone', 'on-pick')),
      h('p', { class: 'note', role: 'status' }, note),
      h('div', { class: 'spacer' }),
      h('div', { class: 'pair' },
        btn('Pass', 'on-pass'),
        btn('Next question', 'on-next', 'primary')),
      h('div', { class: 'row quiet' },
        host ? btn('Change level', 'on-sheet', 'secondary', { 'data-sheet': 'level' }) : null,
        btn(`Saved (${saved})`, 'on-saved'),
        btn('Room', 'on-sheet', 'secondary', { 'data-sheet': 'room' })),
    ];
  }
  return [
    frame(lead, side, true),
  ];
}

// Which page is showing, so focus moves to the heading only when the page really changes. A new card is
// announced by the question's live region instead, so it does not steal focus from the button just tapped.
function pageKey(v) {
  if (!v) return `entry:${linkCode || ''}:${client.S.net}`;
  if (v.phase === 'lobby' || !v.game) return 'lobby';
  return `play:${sheet}`;
}

function focusKey(el) {
  const d = el?.dataset;
  if (d?.act) return `[data-act="${CSS.escape(d.act)}"]${d.sheet ? `[data-sheet="${d.sheet}"]` : ''}${d.level ? `[data-level="${d.level}"]` : ''}`;
  return el?.id ? `#${CSS.escape(el.id)}` : '';
}

function draw(root, { fresh = false } = {}) {
  const v = client.S.view;
  if (fresh) shownKey = '';
  const key = pageKey(v);
  const focus = focusKey(document.activeElement);
  const g = v?.game;
  if (g) {
    // Buzz the phone that was picked, but not when this phone reconnects to a pick it has already seen.
    const n = g.picked?.n || 0;
    if (lastPick !== null && n && n !== lastPick && g.picked.id === v.me?.id) device.buzz([60, 40, 60]);
    lastPick = n;
  }
  let page;
  if (!v) page = [entry()];
  else if (v.phase === 'lobby' || !g) { sheet = null; shownCard = null; page = [lobby(v)]; }
  else page = play(v);
  root.replaceChildren(...page);
  device.awake(!!v && device.get('awake'));
  const changed = key !== shownKey;
  shownKey = key;
  const back = !changed && focus && root.querySelector(focus);
  if (back && !back.disabled) back.focus({ preventScroll: true });
  else if (changed) root.querySelector('h1, h2')?.focus({ preventScroll: true });
}

function onClick(event) {
  if (!showing) return;
  const b = event.target.closest('[data-act^="on-"]');
  if (!b || b.disabled) return;
  const g = client.S.view?.game;
  const act = b.dataset.act;
  if (act === 'on-back') { client.pause(); close(); return; }
  if (act === 'on-saved') { hooks.saved(); return; }
  if (act === 'on-how') { hooks.how(); return; }
  if (act === 'on-sheet') sheet = b.dataset.sheet;
  else if (act === 'on-cards') sheet = null;
  else if (act === 'on-next' && g?.card) { client.send({ type: 'next', card: g.card.id }); return; }
  else if (act === 'on-pass' && g?.card) { client.send({ type: 'pass', card: g.card.id }); return; }
  else if (act === 'on-pick') { client.send({ type: 'pick' }); return; }
  else if (act === 'on-level') { sheet = null; client.send({ type: 'level', level: b.dataset.level }); }
  else if (act === 'on-keep' && g?.card) {
    const kept = readFavorites(storage).includes(g.card.id);
    const ok = kept ? unkeepCard(storage, g.card.id) : keepCard(storage, g.card.id);
    note = ok ? '' : 'This phone can’t save questions right now.';
  } else return;
  hooks.redraw();
}

export const online = {
  get showing() { return showing; },
  // A game is under way on this phone (not the lobby); leave() goes back to the home screen, seat kept.
  get inGame() { const v = client.S.view; return !!v?.game && v.phase !== 'lobby'; },
  leave() { client.pause(); close(); },
  // `show` opens the room page, `redraw` draws it again if it is on screen, `home` goes back to the start screen,
  // `saved` and `how` open those screens with a way back here. `store` is this phone's storage (or null).
  init({ store, ...rest }) {
    storage = store;
    hooks = { ...hooks, ...rest };
    device.apply();
    document.addEventListener('click', onClick);
    linkCode = codeFromLink();
    if (linkCode) {
      showing = true;
      const saved = client.saved();
      if (saved?.code === linkCode && saved.playerId) client.resume();
    } else {
      client.resume().then((back) => { if (back) { showing = true; hooks.show(); } });
    }
  },
  open() {
    showing = true;
    sheet = null;
    hooks.show();
  },
  draw,
};
