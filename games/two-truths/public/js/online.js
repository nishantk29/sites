// Two Truths in a room: everyone plays on their own phone. The storyteller marks the lie (and may type the three
// statements), the clock runs on every phone, and each guesser votes on their own phone, so nobody has to count
// hands. The room screens (host, join, lobby, room bar, phone settings) come from ../rooms; this file draws the
// rounds and sends moves. The server checks every move with the same rules (room.js).
import { cubes, podium } from './art.js';
import { codeFromLink, roomClient } from '../rooms/client.js';
import { againRow, h, lobbyScreen, playerList, roomBar, roomMenu, roomsScreen, settingsPanel } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { mountMenu, settingsSheet } from './play.js';
import { SECONDS_OPTIONS, formatClock } from './engine.js';
import { STATEMENT_MAX } from './room.js';

const SETTINGS = ['fx', 'buzz', 'sound', 'awake'];

let showing = false;
let linkCode = null;
let joinOnly = false; // the Join a game button opens the join form alone
let menu = false;
let shownKey = '';
let draft = { round: 0, statements: ['', '', ''], lie: null };
let clock = null;
let rang = 0; // the round whose time-up has already buzzed
let wasTeller = 0; // the round whose "your turn" has already buzzed
let dealt = 0; // the round whose prompt card has already slid in
let primed = false; // the first game state this phone sees sets the marks above without buzzing
let hooks = { show() {}, redraw() {}, home() {}, how() {}, stack: null };
let sheet = null; // the open Settings sheet, refilled when the room sends new settings

const client = roomClient({ key: 'two-truths', onChange: () => hooks.redraw() });

const secondsLabel = (s) => (s === 60 ? '1 minute' : s === 120 ? '2 minutes' : `${s} seconds`);
const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const btn = (label, act, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, 'data-act': act, ...extra }, label);
const title = (text) => h('h2', { class: 'screen-title', tabindex: '-1', 'data-title': '' }, text);
const nameOf = (g, id) => g.players.find((p) => p.id === id)?.name || 'Someone';
const label = (g, i) => (g.statements?.[i] ? `${i + 1}. ${g.statements[i]}` : `Statement ${i + 1}`);

// Time left on this phone's clock: the server's deadline, less the time since the server sent it.
function left(v) {
  const g = v.game;
  if (!g?.deadline) return 0;
  return Math.max(0, g.deadline - v.now - (Date.now() - client.S.received));
}

// The same two panes as the one-phone screens (the kit's .f-wrap): they stack on a phone and sit side by side on a
// laptop and on a phone held sideways. The room screens' own styles (.rm) apply on the join and lobby pages.
function frame(lead, side, { play = false, top = null } = {}) {
  const rm = play ? '' : ' rm';
  return h('main', { id: 'main', class: `f-wrap${play ? ' f-wrap--play' : ''}` },
    top,
    h('div', { class: `f-pane f-pane--lead${rm}` }, h('h1', { class: 'f-sr-only' }, 'Two Truths'), lead),
    h('div', { class: `f-pane f-pane--side${rm}` }, side));
}

const bottom = (...kids) => h('div', { class: 'bottom' }, kids);

function close() {
  showing = false;
  linkCode = null;
  joinOnly = false;
  menu = false;
  shownKey = '';
  stopClock();
  device.awake(false);
  hooks.home();
}

function entry() {
  const s = client.S;
  if (!s.view && s.net !== 'idle' && client.saved()?.playerId) {
    return frame([
      title(`Getting back into room ${s.code}`),
      h('p', { class: 'lede' }, 'Hold on while this phone reconnects.'),
    ], [
      h('div', { class: 'spacer' }),
      bottom(btn('Back', 'on-back')),
    ]);
  }
  return frame(
    h('section', { class: 'f-hero hero' },
      h('h2', { class: 'wordmark', tabindex: '-1', 'data-title': '' }, linkCode || joinOnly ? 'Join the table' : 'Play on everyone’s phones'),
      h('p', { class: 'lede' }, linkCode
        ? 'Type your name to join. You vote on your own phone.'
        : joinOnly ? 'Type the room code from the Host’s screen, then your name.' : 'Share the room code with everyone. Each guesser votes on their own phone, and the phone keeps score.')),
    roomsScreen(client, { code: linkCode, mode: joinOnly ? 'join' : 'host', onBack: () => { client.pause(); close(); }, hostNote: 'You play too. Everyone needs an internet connection.' }));
}

function radios(legend, name, options, current, onPick) {
  return h('fieldset', { class: 'choices' },
    h('legend', { class: 'field-label' }, legend),
    options.map(([value, text]) => h('label', { class: 'choice' },
      h('input', { type: 'radio', name, value: String(value), checked: current === value, onchange: () => onPick(value) }),
      h('span', { class: 'mark', 'aria-hidden': 'true' }),
      h('span', {}, text))));
}

function lobby(v) {
  const s = v.lobby.settings;
  const pickers = h('div', { class: 'stack' },
    radios('Time for questions', 'rm-seconds', SECONDS_OPTIONS.map((x) => [x, secondsLabel(x)]), s.seconds, (seconds) => client.send({ type: 'settings', settings: { seconds } })),
    radios('Turns each', 'rm-rotations', [[1, 'Everyone tells once'], [2, 'Everyone tells twice']], s.rotations, (rotations) => client.send({ type: 'settings', settings: { rotations } })));
  const room = lobbyScreen(client, {
    settings: pickers,
    startLabel: 'Start game',
    blurb: `Turns go in the order people joined. ${secondsLabel(s.seconds)} to talk, and everyone tells ${s.rotations === 2 ? 'twice' : 'once'}.`,
    onLeave: close,
  });
  return frame(room.querySelector('.rm-lead'), [room.querySelector('.rm-side'), settingsPanel({ only: SETTINGS })]);
}

// The Host menu (js/play.js). Settings change the room's settings from the next game; the room, its code and every seat stay.
const MENU = {
  room: true,
  items: ['home', 'settings', 'newRound', 'help', 'end'],
  labels: { newRound: 'Play again' },
  hints: { home: 'Leave the room screen. Your seat is kept', settings: 'Applies from the next game', newRound: 'Same room, same players' },
  confirm: { home: { title: 'Leave the room screen?', body: 'Your seat is kept. Open the game again to come back to it.', ok: 'Leave', cancel: 'Keep playing' },
    end: { title: 'End this game?', body: 'The scores are lost and everyone goes back to the lobby.', ok: 'End game', cancel: 'Keep playing' } },
  extra: [{ id: 'room', label: 'Room and players', hint: 'Who is here, sound and vibration', all: true }],
};

function openSettings() {
  const body = () => {
    const s = client.S.view?.lobby.settings || {};
    return [
      radios('Time for questions', 'rm-seconds', SECONDS_OPTIONS.map((x) => [x, secondsLabel(x)]), s.seconds, (seconds) => client.send({ type: 'settings', settings: { seconds } })),
      radios('Turns each', 'rm-rotations', [[1, 'Everyone tells once'], [2, 'Everyone tells twice']], s.rotations, (rotations) => client.send({ type: 'settings', settings: { rotations } })),
    ];
  };
  sheet = settingsSheet({ title: 'Settings', note: 'These apply from the next game. The game you are playing keeps its time. Everyone’s phone gets them at once.', body, stack: hooks.stack });
  sheet.then(() => { sheet = null; });
}

// The play bar under the top bar: which round it is, and the Host menu.
function playBar(v, g) {
  const bar = h('div', { class: 'play-bar f-playbar' },
    h('p', { class: 'round-count' }, g.phase === 'done' ? 'Final standings' : `Round ${g.round} of ${g.total}`));
  mountMenu({
    mount: bar, config: MENU, stack: hooks.stack,
    ctx: () => {
      const cur = client.S.view;
      return { host: !!cur?.me?.host, inProgress: cur?.game?.phase !== 'done', roundOver: cur?.game?.phase === 'done' };
    },
    on: {
      home: () => { client.pause(); close(); },
      settings: openSettings,
      newRound: () => client.send({ type: 'start' }),
      help: () => hooks.how(),
      end: () => client.send({ type: 'lobby' }),
      room: () => { menu = true; hooks.redraw(); },
    },
  });
  return bar;
}

function promptCard(g) {
  const deal = g.round !== dealt;
  dealt = g.round;
  return h('section', { class: `prompt-card${deal ? ' deal' : ''}`, 'aria-label': 'Prompt' },
    h('p', { class: 'card-kicker' }, g.prompt.category),
    h('p', { class: 'card-text' }, g.prompt.text),
    cubes());
}

function writeStep(v, g) {
  if (g.teller !== v.me?.id) {
    return [[
      title(`${g.tellerName} is thinking of three statements`),
      h('p', { class: 'lede' }, `One of them is a lie. When ${g.tellerName} starts the timer, ask them anything.`),
      promptCard(g),
    ], []];
  }
  if (draft.round !== g.round) draft = { round: g.round, statements: ['', '', ''], lie: null };
  const fields = [0, 1, 2].map((i) => h('div', { class: 'name-row' },
    h('label', { class: 'field-label', for: `tt-s${i}` }, `Statement ${i + 1}`),
    h('input', { id: `tt-s${i}`, class: 'field', type: 'text', maxlength: STATEMENT_MAX, autocomplete: 'off', value: draft.statements[i], oninput: (e) => { draft.statements[i] = e.target.value; } })));
  return [[
    title('Your turn'),
    h('p', { class: 'lede' }, 'Think of three statements, one of them a lie. Type them so everyone can read them, or just say them out loud.'),
    promptCard(g),
  ], [
    h('div', { class: 'stack' }, fields),
    radios('Which one is the lie? Only your phone knows.', 'tt-lie', [[0, 'Statement 1'], [1, 'Statement 2'], [2, 'Statement 3']], draft.lie, (lie) => { draft.lie = lie; hooks.redraw(); }),
    h('div', { class: 'spacer' }),
    bottom(
      btn('Start the timer', 'on-tell', 'primary', { disabled: draft.lie === null }),
      btn('Skip prompt', 'on-skip')),
  ]];
}

function statementList(g, { mark = false } = {}) {
  if (!g.statements?.some(Boolean) && !mark) return null;
  return h('ol', { class: 'list statements' }, [0, 1, 2].map((i) => h('li', {},
    h('span', { class: 'place' }, String(i + 1)),
    h('span', { class: 'name' }, g.statements?.[i] || `Statement ${i + 1}`),
    mark && i === g.lie ? h('span', { class: 'gain' }, 'The lie') : null)));
}

function askStep(v, g) {
  const teller = g.teller === v.me?.id;
  const ms = left(v);
  return [[
    title(teller ? 'Answer their questions' : 'Time to ask questions'),
    h('p', { class: 'lede' }, teller ? 'Keep a straight face. Only your phone knows the lie.' : `Ask ${g.tellerName} anything. Only ${g.tellerName} knows the lie.`),
    statementList(g),
    h('div', { class: 'prompt-card timer' },
      h('p', { class: 'card-kicker' }, g.prompt.text),
      h('p', { id: 'clock', class: 'clock', role: 'timer', 'aria-label': 'Time left' }, formatClock(ms)),
      h('div', { class: 'track' }, h('div', { id: 'fill', class: 'fill', style: `transform:scaleX(${ms / (g.seconds * 1000)})` }))),
  ], [
    h('p', { class: 'note' }, `${secondsLabel(g.seconds)} on the clock. Anyone can tap `, h('strong', {}, 'Ready to vote'), ' to end it early.'),
    h('div', { class: 'spacer' }),
    bottom(btn('Ready to vote', 'on-ready', 'primary')),
  ]];
}

function voteStep(v, g) {
  const me = v.me?.id;
  const host = !!v.me?.host;
  const count = `${g.voted.length} of ${g.guessers.length} have voted.`;
  const waiting = g.guessers.filter((id) => !g.voted.includes(id)).map((id) => nameOf(g, id));
  const waitLine = waiting.length ? `Waiting for ${waiting.join(', ')}.` : '';
  if (g.teller === me) {
    return [[
      title('Votes coming in'),
      h('p', { class: 'lede' }, 'The answer shows by itself once everyone has voted.'),
      statementList(g),
    ], [
      h('p', { class: 'note', role: 'status' }, `${count} ${waitLine}`),
      h('div', { class: 'spacer' }),
      bottom(btn('Show the answer now', 'on-reveal', 'primary')),
    ]];
  }
  if (me && !g.guessers.includes(me)) {
    return [[title('Votes coming in'), statementList(g)], [
      h('p', { class: 'note', role: 'status' }, `You joined during this vote, so you vote from the next round. ${count}`),
      h('div', { class: 'spacer' }),
    ]];
  }
  const lead = [
    title('Which one is the lie?'),
    h('p', { class: 'lede' }, g.myVote === null ? `Pick the statement you think ${g.tellerName} made up. You can change your vote until the answer shows.` : 'Your vote is in. You can change it until the answer shows.'),
  ];
  const side = [
    radios('Your vote', 'tt-vote', [0, 1, 2].map((i) => [i, label(g, i)]), g.myVote, (pick) => client.send({ type: 'vote', pick })),
    h('p', { class: 'note', role: 'status' }, `${count} ${waitLine}`),
    h('div', { class: 'spacer' }),
  ];
  // The Host can show the answer when a phone has gone quiet.
  if (host) side.push(bottom(btn('Show the answer now', 'on-reveal')));
  return [lead, side];
}

function revealStep(v, g) {
  const me = v.me?.id;
  const right = g.result.right;
  const said = right.length === 0 ? 'Nobody guessed it.' : right.length === g.guessers.length ? 'Everyone guessed it.' : `${right.map((id) => nameOf(g, id)).join(', ')} guessed it.`;
  const last = g.round >= g.total;
  return [[
    title(`Statement ${g.lie + 1} was the lie`),
    h('p', { class: 'lede' }, said),
    statementList(g, { mark: true }),
  ], [
    h('ul', { class: 'list' }, g.players.map((p) => h('li', {},
      h('span', { class: 'name' }, p.id === me ? `${p.name} (you)` : p.name),
      h('span', { class: 'gain' }, `+${g.result.gained[p.id] || 0}`),
      h('span', { class: 'note' }, `${g.scores[p.id] || 0} in total`)))),
    h('div', { class: 'spacer' }),
    bottom(btn(last ? 'See final standings' : 'Next round', 'on-next', 'primary')),
  ]];
}

function doneStep(v, g) {
  return [[
    title('Final standings'),
    h('p', { class: 'lede' }, g.winner || 'The game has ended.'),
    g.standings ? podium(g.standings) : null,
  ], [
    g.standings ? h('ol', { class: 'list' }, g.standings.map((row) => h('li', {},
      h('span', { class: 'place' }, String(row.place)),
      h('span', { class: 'name' }, row.name),
      h('span', { class: 'gain' }, points(row.score))))) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'rm' }, againRow(client, { againLabel: 'Play again' }), roomMenu(client, { onLeave: close })),
  ]];
}

function menuSheet() {
  return [[
    title('Room and players'),
    h('ol', { class: 'steps' },
      h('li', {}, 'The storyteller marks the lie on their phone, then starts the timer.'),
      h('li', {}, 'Ask questions until the time is up or someone taps ', h('strong', {}, 'Ready to vote'), '.'),
      h('li', {}, 'Vote on your own phone. A right guess gets 1 point. The storyteller gets 1 point for each wrong guess.')),
  ], [
    h('div', { class: 'rm' }, playerList(client), roomMenu(client, { onLeave: close }), settingsPanel({ only: SETTINGS })),
    h('div', { class: 'spacer' }),
    bottom(btn('Back to the game', 'on-menu', 'primary')),
  ]];
}

// Each step returns [lead, side]: the heading and what to look at lead, the room bar, choices and buttons follow.
function play(v) {
  const g = v.game;
  let step;
  if (menu) step = menuSheet();
  else if (g.phase === 'write') step = writeStep(v, g);
  else if (g.phase === 'ask' && !g.voting && left(v) > 0) step = askStep(v, g);
  else if (g.phase === 'ask') step = voteStep(v, g);
  else if (g.phase === 'reveal') step = revealStep(v, g);
  else step = doneStep(v, g);
  const [lead, side] = step;
  return [frame(lead, [roomBar(client), ...side], { play: true, top: playBar(v, g) })];
}

function stopClock() {
  if (clock) clearInterval(clock);
  clock = null;
}

// The clock runs from the server's deadline, so a phone that sleeps shows the right time when it wakes.
function tick() {
  const v = client.S.view;
  const g = v?.game;
  if (!showing || !g || g.phase !== 'ask' || g.voting) return stopClock();
  const ms = left(v);
  document.getElementById('clock')?.replaceChildren(formatClock(ms));
  const fill = document.getElementById('fill');
  if (fill) fill.style.transform = `scaleX(${ms / (g.seconds * 1000)})`;
  if (ms <= 0) {
    stopClock();
    hooks.redraw();
  }
}

// Which page is showing, so focus moves to the heading only when the page really changes.
function pageKey(v) {
  if (!v) return `entry:${linkCode || ''}:${client.S.net}`;
  if (v.phase === 'lobby' || !v.game) return 'lobby';
  const g = v.game;
  const voting = g.phase === 'ask' && (g.voting || left(v) <= 0);
  return `play:${g.round}:${g.phase}:${voting}:${menu}`;
}

function focusKey(el) {
  if (el?.id) return `#${CSS.escape(el.id)}`;
  if (el?.dataset?.act) return `[data-act="${CSS.escape(el.dataset.act)}"]`;
  if (el?.name && el.type === 'radio') return `input[name="${CSS.escape(el.name)}"][value="${CSS.escape(el.value)}"]`;
  return '';
}

function draw(root, { fresh = false } = {}) {
  const v = client.S.view;
  if (fresh) shownKey = '';
  const key = pageKey(v);
  const focus = focusKey(document.activeElement);
  const g = v?.game;
  if (g && !primed) {
    primed = true;
    wasTeller = g.round;
    if (g.phase !== 'ask' || g.voting || left(v) <= 0) rang = g.round;
  }
  // Buzz the storyteller when their turn starts, and every phone when the time is up.
  if (g?.phase === 'write' && g.teller === v.me?.id && wasTeller !== g.round) { wasTeller = g.round; device.buzz([60, 40, 60]); }
  if (g?.phase === 'ask' && !g.voting && left(v) <= 0 && rang !== g.round) { rang = g.round; device.buzz(200); device.beep(); }
  let page;
  if (!v) page = [entry()];
  else if (v.phase === 'lobby' || !g) { menu = false; page = [lobby(v)]; }
  else page = play(v);
  root.replaceChildren(...page);
  sheet?.refill();
  device.awake(!!v && device.get('awake'));
  stopClock();
  if (g?.phase === 'ask' && !g.voting && left(v) > 0 && !menu) clock = setInterval(tick, 250);
  const changed = key !== shownKey;
  shownKey = key;
  const back = !changed && focus && root.querySelector(focus);
  if (back && !back.disabled) {
    back.focus({ preventScroll: true });
    if (back.type === 'text') back.setSelectionRange?.(back.value.length, back.value.length);
  } else if (changed) root.querySelector('[data-title]')?.focus({ preventScroll: true });
}

function onClick(event) {
  if (!showing) return;
  const b = event.target.closest('[data-act^="on-"]');
  if (!b || b.disabled) return;
  const g = client.S.view?.game;
  const act = b.dataset.act;
  if (act === 'on-back') { client.pause(); close(); return; }
  if (act === 'on-menu') { menu = false; hooks.redraw(); return; }
  if (act === 'on-skip') client.send({ type: 'skip' });
  else if (act === 'on-tell' && draft.lie !== null) client.send({ type: 'tell', lie: draft.lie, statements: draft.statements });
  else if (act === 'on-ready') client.send({ type: 'ready' });
  else if (act === 'on-reveal') { if (confirm('Show the answer now? Anyone who has not voted gets no point this round.')) client.send({ type: 'reveal' }); }
  else if (act === 'on-next' && g) client.send({ type: 'next', round: g.round });
}

export const online = {
  get showing() { return showing; },
  // Back (the browser's) in a game in progress opens the Host menu, so it never drops the room; elsewhere it leaves the screen.
  get inPlay() { const v = client.S.view; return !!v?.game && v.phase !== 'lobby'; },
  back() { client.pause(); close(); },
  get isHost() { return !!client.S.view?.me?.host; },
  endForAll() { client.send({ type: 'lobby' }); },
  // `show` opens the room page, `redraw` draws it again if it is on screen, `home` goes back to the home screen,
  // `how` opens How to play from the top bar's Help.
  init(rest) {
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
  open({ join = false } = {}) {
    showing = true;
    joinOnly = join;
    menu = false;
    hooks.show();
  },
  draw,
};
