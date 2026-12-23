// Last Letter in a room: everyone plays on their own phone. On your turn you type your word; the room checks
// the letter and remembers every word, and anyone else can challenge a word that is not real or does not fit.
// The room screens (make, join, lobby, room bar, phone settings) come from ../rooms; this file draws the turns
// and sends moves. The server checks every move with the same rules (room.js).
import { codeFromLink, roomClient } from '../rooms/client.js';
import { againRow, h, lobbyScreen, playerList, roomBar, roomMenu, roomsScreen, settingsPanel } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { CATEGORIES, LIVES } from './engine.js';
import { CLOCK_SLACK, ROOM_TIMERS, WORD_MAX, letters } from './room.js';
import { confirmSheet, mountMenu, settingsSheet } from './play.js';

const SETTINGS = ['fx', 'buzz', 'sound', 'awake'];
const TICK_MS = 100;

let showing = false;
let linkCode = null;
let joinOnly = false; // the Join a game button opens the join form alone
let sheet = false; // the Room sheet in place of the turn controls
let shownKey = '';
let shownLetter = null;
let draft = { seq: -1, word: '' };
let errSeq = -1; // the turn in which this phone last sent a word, pass or challenge; its refusal shows only then
let ticker = null;
let timeoutSent = { seq: -1, at: 0 };
let marks = null; // { turnSeq, rangSeq }: what this phone has already buzzed for; null until the first game state
let view = {};
let hooks = { show() {}, redraw() {}, home() {}, how() {}, stack: null };
let settingsOpen = null; // the open Settings sheet, refilled when the room sends new settings

const client = roomClient({ key: 'last-letter', onChange: () => hooks.redraw() });

const btn = (label, act, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look} f-btn--block`, 'data-act': act, ...extra }, label);

// Time left on this phone, from the server's deadline less the time since the server sent it.
function left(v) {
  const g = v?.game;
  if (!g?.deadline) return 0;
  return Math.max(0, g.deadline - v.now - (Date.now() - client.S.received));
}

function frame(lead, side, play = false) {
  // The room screens' own styles (.rm) apply on the join and lobby pages; the turn page keeps the game's look.
  const rm = play ? '' : ' rm';
  return h('main', { class: `f-wrap${play ? ' f-wrap--play' : ''}` },
    h('div', { class: `f-pane f-pane--lead${rm}` }, lead),
    h('div', { class: `f-pane f-pane--side${rm}` }, side));
}

function header(extra = null) {
  return h('header', { class: 'f-header' },
    h('p', { class: 'f-header-title' }, 'Last Letter'),
    extra && h('div', { class: 'f-header-actions' }, extra));
}

function close() {
  showing = false;
  linkCode = null;
  joinOnly = false;
  sheet = false;
  shownKey = '';
  stopTicker();
  device.awake(false);
  hooks.home();
}

function entry() {
  const s = client.S;
  if (!s.view && s.net !== 'idle' && client.saved()?.playerId) {
    return frame(
      h('header', { class: 'f-hero' },
        h('h1', { class: 'wordmark', tabindex: '-1', 'data-focus': '' }, `Getting back into room ${s.code}`),
        h('p', { class: 'lede' }, 'Hold on while this phone reconnects.')),
      [h('div', { class: 'spacer' }), h('div', { class: 'actions' }, btn('Back', 'on-back'))]);
  }
  return frame(
    h('header', { class: 'f-hero' },
      h('h1', { class: 'wordmark', tabindex: '-1', 'data-focus': '' }, linkCode || joinOnly ? 'Join the table' : 'Play on everyone’s phones'),
      h('p', { class: 'lede' }, linkCode
        ? 'Type your name to join. You type your words on your own phone.'
        : joinOnly ? 'Type the room code from the Host’s screen, then your name.' : 'Share the room code with everyone. Each player types their words on their own phone, and the room keeps the lives.')),
    roomsScreen(client, { code: linkCode, mode: joinOnly ? 'join' : 'host', onBack: () => { client.pause(); close(); }, hostNote: 'You play too. Everyone needs an internet connection.' }));
}

// The room's category and turn length, for the lobby and the Settings sheet. Each change goes to the room.
function pickers(s) {
  return h('div', { class: 'stack' },
    h('div', { class: 'setting' },
      h('label', { class: 'field-label', for: 'rm-category' }, 'Category'),
      h('select', { id: 'rm-category', class: 'field', onchange: (e) => client.send({ type: 'settings', settings: { category: e.target.value } }) },
        CATEGORIES.map((c) => h('option', { value: c, selected: c === s.category }, c)))),
    h('div', { class: 'setting' },
      h('label', { class: 'field-label', for: 'rm-timer' }, 'Seconds per turn'),
      h('select', { id: 'rm-timer', class: 'field', onchange: (e) => client.send({ type: 'settings', settings: { timer: Number(e.target.value) } }) },
        ROOM_TIMERS.map((t) => h('option', { value: t, selected: t === s.timer }, `${t} seconds`)))),
    h('p', { class: 'note' }, 'Turns are longer than on one phone, because everyone types.'));
}

function lobby(v) {
  const s = v.lobby.settings;
  const screen = lobbyScreen(client, {
    settings: pickers(s),
    startLabel: 'Start game',
    blurb: `${s.category}, ${s.timer} seconds a turn. Turns go in the order people joined.`,
    onLeave: close,
  });
  return frame(screen.querySelector('.rm-lead'), [screen.querySelector('.rm-side'), settingsPanel({ only: SETTINGS })]);
}

function livesList(g, me) {
  return h('ul', { class: 'lives', 'aria-label': 'Lives' },
    g.players.map((p) => {
      const out = p.lives === 0;
      return h('li', { class: `life-row${out ? ' is-out' : ''}${p.id === g.turn ? ' is-turn' : ''}` },
        h('span', { class: 'life-name' }, p.id === me ? `${p.name} (you)` : p.name),
        out
          ? h('span', { class: 'note' }, 'Out')
          : h('span', { class: 'pips' },
            h('span', { class: 'sr-only' }, `${p.lives} of ${LIVES} lives`),
            Array.from({ length: LIVES }, (_, k) => h('span', { class: `pip${k < p.lives ? ' on' : ''}`, 'aria-hidden': 'true' }))));
    }));
}

function eventText(last) {
  if (!last) return '';
  if (last.type === 'accepted') return `${last.player} said “${last.word}”. The next letter is ${last.letter}.`;
  const what = last.eliminated ? `${last.player} is out.` : `${last.player} loses a life.`;
  if (last.type === 'challenged') return `“${last.word}” was challenged. ${what}`;
  if (last.type === 'passed') return `${last.player} passed. ${what}`;
  return `Time’s up. ${what}`;
}

function wordsLine(g) {
  if (!g.words.length) return null;
  return h('p', { class: 'note' }, 'Words so far: ', h('span', { class: 'chain words' }, g.words.map((w) => w.word).join(', ')));
}

function timerBlock(v) {
  const g = v.game;
  const ms = left(v);
  const secs = Math.ceil(ms / 1000);
  view.fill = h('div', { class: 'timer-fill', style: `transform:scaleX(${ms / (g.timer * 1000)})` });
  view.bar = h('div', {
    class: 'timer', role: 'progressbar', 'aria-label': 'Time left in this turn',
    'aria-valuemin': '0', 'aria-valuemax': String(g.timer), 'aria-valuenow': String(secs),
  }, view.fill);
  view.num = h('p', { class: 'timer-num', 'aria-hidden': 'true' }, String(secs));
  return h('div', { class: 'timer-wrap' }, view.bar, view.num);
}

function myTurn(v, g) {
  if (draft.seq !== g.seq) draft = { seq: g.seq, word: '' };
  const err = errorLine(g);
  return h('form', { class: 'actions', novalidate: true, 'data-form': 'word' },
    h('label', { class: 'field-label', for: 'll-word' }, `Your word, starting with ${g.letter}`),
    h('input', {
      id: 'll-word', class: 'field', value: draft.word, maxlength: WORD_MAX, autocomplete: 'off', autocapitalize: 'none',
      spellcheck: 'false', enterkeyhint: 'send', 'aria-describedby': err ? 'll-error' : null,
      oninput: (e) => { draft.word = e.target.value; },
    }),
    err,
    h('button', { type: 'submit', class: 'f-btn f-btn--primary f-btn--block' }, 'Play word'),
    btn('Pass and lose a life', 'on-pass'));
}

function errorLine(g) {
  if (errSeq !== g.seq || !client.S.error) return null;
  return h('p', { class: 'error', role: 'alert', id: 'll-error' }, client.S.error);
}

function challengeBlock(g) {
  if (!g.challenge) return null;
  return h('div', { class: 'actions' },
    h('p', { class: 'note' }, `Not a word, or not ${g.category === 'Anything' ? 'allowed' : `in ${g.category}`}? Challenge it and ${g.challenge.name} loses a life.`),
    h('button', { type: 'button', class: 'f-btn f-btn--danger f-btn--block', 'data-act': 'on-challenge', 'data-word': g.challenge.key }, `Challenge “${g.challenge.word}”`));
}

// The Host menu (js/play.js). Settings change the room's settings from the next game; the room, its code and every seat stay.
const MENU = {
  room: true,
  items: ['home', 'settings', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { home: 'Leave the room screen. Your seat is kept', settings: 'Applies from the next game', newRound: 'Same room, same players' },
  confirm: {
    home: { title: 'Leave the room screen?', body: 'Your seat is kept. Open the game again to come back to it.', ok: 'Leave', cancel: 'Keep playing' },
    end: { title: 'End this game?', body: 'The lives and words so far are lost and everyone goes back to the lobby.', ok: 'End game', cancel: 'Keep playing' },
  },
  extra: [{ id: 'room', label: 'Room and players', hint: 'Who is here, sound and vibration', all: true }],
};

function openSettings() {
  const body = () => pickers(client.S.view?.lobby.settings || {});
  settingsOpen = settingsSheet({
    title: 'Settings', note: 'These apply from the next game. The game you are playing keeps its time. Everyone’s phone gets them at once.',
    body, stack: hooks.stack,
  });
  settingsOpen.then(() => { settingsOpen = null; });
}

// The play bar under the page: how many are left, and the Host menu (Menu is on every phone; a player who is not the Host
// sees Leave the screen, How to play and Room and players).
function playBar(v) {
  const g = v.game;
  const bar = h('div', { class: 'play-bar f-playbar' },
    h('p', { class: 'round-count' }, g.status === 'over' ? 'Final result' : `${g.players.filter((p) => p.lives > 0).length} players left`));
  mountMenu({
    mount: bar, config: MENU, stack: hooks.stack,
    ctx: () => {
      const cur = client.S.view?.game;
      return { host: !!client.S.view?.me?.host, inProgress: cur?.status === 'playing', roundOver: cur?.status === 'over' };
    },
    on: {
      home: () => { client.pause(); close(); },
      settings: openSettings,
      newRound: () => client.send({ type: 'start' }),
      help: () => hooks.how(),
      end: () => client.send({ type: 'lobby' }),
      room: () => { sheet = true; hooks.redraw(); },
    },
  });
  return bar;
}

function roomSheet(v) {
  return [
    h('h2', { class: 'screen-title', tabindex: '-1', 'data-focus': '' }, 'Room'),
    h('div', { class: 'rm' }, roomBar(client), playerList(client, { scores: true }), roomMenu(client, { onLeave: close }), settingsPanel({ only: SETTINGS })),
    h('div', { class: 'spacer' }),
    h('div', { class: 'actions' }, btn(v.game.status === 'over' ? 'Back to the results' : 'Back to the game', 'on-sheet', 'primary')),
  ];
}

function play(v) {
  const g = v.game;
  const me = v.me?.id;
  const mine = g.turn === me;
  const meP = g.players.find((p) => p.id === me);
  view = {};
  const bar = playBar(v);

  if (g.status === 'over') {
    const lead = h('header', { class: 'f-hero' },
      h('h2', { class: 'wordmark', tabindex: '-1', 'data-focus': sheet ? null : '' }, g.winner ? `${g.winner} wins` : 'No one wins'),
      h('p', { class: 'lede' }, g.winner ? 'The last player with lives left. Wins count up in the room.' : 'Everyone is out.'));
    const side = sheet ? roomSheet(v) : [
      roomBar(client),
      h('p', { class: 'note', role: 'status' }, eventText(g.last)),
      wordsLine(g),
      livesList(g, me),
      h('div', { class: 'spacer' }),
      h('div', { class: 'rm' }, againRow(client, { againLabel: 'Play again' })),
    ];
    return [bar, frame(lead, side, true)];
  }

  const changed = shownLetter !== null && shownLetter !== g.letter;
  shownLetter = g.letter;
  const lead = [
    h('p', { class: 'note' }, `${g.category}, ${g.timer} seconds a turn`),
    // With the Room sheet open, its own heading takes focus instead.
    h('h2', { class: 'turn-line', tabindex: '-1', 'data-focus': sheet ? null : '' }, mine ? 'Your turn' : `${g.turnName}'s turn`),
    h('div', { class: mine ? 'letter-stage mine' : 'letter-stage' }, h('p', { class: `big-letter${changed ? ' letter-in' : ''}` }, h('span', { class: 'sr-only' }, 'Letter '), g.letter)),
  ];
  let side;
  if (sheet) side = roomSheet(v);
  else {
    let lede;
    if (mine) lede = `Type a word that starts with ${g.letter}.`;
    else if (!v.me || v.me.waiting) lede = `You join in at the next game. ${g.turnName} needs a word that starts with ${g.letter}.`;
    else if (meP && meP.lives === 0) lede = `You are out, so you cannot challenge. ${g.turnName} needs a word that starts with ${g.letter}.`;
    else lede = `${g.turnName} is typing a word that starts with ${g.letter}.`;
    side = [
      roomBar(client),
      h('p', { class: 'lede' }, lede),
      timerBlock(v),
      // the word box comes straight after the clock, where it can be reached before time runs out
      mine ? myTurn(v, g) : null,
      h('p', { class: 'note', role: 'status', 'aria-live': 'polite' }, eventText(g.last)),
      challengeBlock(g),
      mine ? null : errorLine(g),
      wordsLine(g),
      livesList(g, me),
    ];
  }
  return [bar, frame(lead, side, true)];
}

function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
}

// Paints the clock. When it reaches zero, this phone tells the room; the first phone to do so ends the turn,
// and the server ignores the others. It tries again every few seconds in case the message was lost.
function tick() {
  const v = client.S.view;
  const g = v?.game;
  if (!showing || !g || g.status !== 'playing') return stopTicker();
  const ms = left(v);
  if (view.fill) {
    view.fill.style.transform = `scaleX(${ms / (g.timer * 1000)})`;
    const secs = String(Math.ceil(ms / 1000));
    if (view.num.textContent !== secs) { view.num.textContent = secs; view.bar.setAttribute('aria-valuenow', secs); }
  }
  // Report Time's up only once the server's slack for a late word has passed too, or the server refuses it.
  if (ms <= -CLOCK_SLACK && v.me && !v.me.waiting && (timeoutSent.seq !== g.seq || Date.now() - timeoutSent.at > 3000)) {
    if (timeoutSent.seq !== g.seq && g.turn === v.me.id) { device.buzz(200); device.beep({ freq: 330, ms: 260 }); }
    timeoutSent = { seq: g.seq, at: Date.now() };
    errSeq = -1;
    client.send({ type: 'timeout', seq: g.seq });
  }
}

// Which page is showing, so focus moves to the heading only when the page really changes.
function pageKey(v) {
  if (!v) return `entry:${linkCode || ''}:${client.S.net}`;
  if (v.phase === 'lobby' || !v.game) return 'lobby';
  return `play:${v.game.status}:${v.game.seq}:${sheet}`;
}

function focusKey(el) {
  if (el?.id) return `#${CSS.escape(el.id)}`;
  const d = el?.dataset;
  if (d?.act) return `[data-act="${CSS.escape(d.act)}"]`;
  return '';
}

function draw(root, { fresh = false } = {}) {
  const v = client.S.view;
  if (fresh) shownKey = '';
  const key = pageKey(v);
  const focus = focusKey(document.activeElement);
  const g = v?.game;
  if (g && g.status === 'playing') {
    // Buzz this phone when its turn starts, but not for a turn it already saw before reconnecting.
    if (!marks) marks = { turnSeq: g.seq };
    else if (marks.turnSeq !== g.seq) {
      marks.turnSeq = g.seq;
      if (g.turn === v.me?.id) device.buzz([60, 40, 60]);
    }
  }
  let page;
  if (!v) page = [header(), entry()];
  else if (v.phase === 'lobby' || !g) { sheet = false; shownLetter = null; page = [header(), lobby(v)]; }
  else page = play(v);
  root.replaceChildren(...page);
  settingsOpen?.refill?.();
  device.awake(!!v && device.get('awake'));
  stopTicker();
  if (g?.status === 'playing') ticker = setInterval(tick, TICK_MS);
  const changed = key !== shownKey;
  shownKey = key;
  // On a new turn, the player whose turn it is goes straight to the word box; everyone else to the heading.
  const back = !changed && focus && root.querySelector(focus);
  if (back && !back.disabled) back.focus({ preventScroll: true });
  else if (changed) (g?.turn === v?.me?.id && !sheet && root.querySelector('#ll-word') || root.querySelector('[data-focus]'))?.focus({ preventScroll: true });
}

function onSubmit(event) {
  if (!showing || event.target.dataset?.form !== 'word') return;
  event.preventDefault();
  const g = client.S.view?.game;
  if (!g) return;
  if (letters(draft.word).length < 2) {
    client.S.error = 'Type a word.';
    errSeq = g.seq;
    hooks.redraw();
    return;
  }
  client.S.error = '';
  errSeq = g.seq;
  client.send({ type: 'word', word: draft.word, seq: g.seq });
}

function ask(opts, then) {
  confirmSheet({ ...opts, cancel: 'Keep playing', danger: true, stack: hooks.stack }).then((yes) => { if (yes) then(); });
}

function onClick(event) {
  if (!showing) return;
  const b = event.target.closest('[data-act^="on-"]');
  if (!b || b.disabled) return;
  const g = client.S.view?.game;
  const act = b.dataset.act;
  if (act === 'on-back') { client.pause(); close(); return; }
  if (act === 'on-sheet') { sheet = !sheet; hooks.redraw(); return; }
  if (!g) return;
  client.S.error = '';
  errSeq = g.seq;
  // The confirm step is a kit sheet, so Back cancels it and it never leaves the game.
  if (act === 'on-pass') ask({ title: 'Pass this turn?', body: 'You lose a life.', ok: 'Pass' }, () => client.send({ type: 'pass', seq: g.seq }));
  else if (act === 'on-challenge') {
    ask({ title: `Challenge “${g.challenge?.word}”?`, body: `${g.challenge?.name} loses a life, and the word comes off the list.`, ok: 'Challenge' },
      () => client.send({ type: 'challenge', word: b.dataset.word }));
  }
}

export const online = {
  get showing() { return showing; },
  // Back (the browser's) in a game in progress opens the Host menu, so it never drops the room.
  get inPlay() { const v = client.S.view; return !!v?.game && v.phase !== 'lobby'; },
  back() { client.pause(); close(); },
  // `show` opens the room page, `redraw` draws it again if it is on screen, `home` goes back to the home screen.
  init(rest) {
    hooks = { ...hooks, ...rest };
    device.apply();
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    linkCode = codeFromLink();
    if (linkCode) {
      showing = true;
      const saved = client.saved();
      if (saved?.code === linkCode && saved.playerId) client.resume();
    } else {
      client.resume().then((back) => { if (back) { showing = true; hooks.show(); } });
    }
  },
  open({ join = false } = {}) {
    showing = true;
    joinOnly = join;
    sheet = false;
    hooks.show();
  },
  draw,
};
