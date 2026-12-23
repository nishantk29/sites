// The Odd Card, Phones mode client: join flow, the live WebSocket, and every phone screen. The server (room.js) decides
// who may do what; each message here is a request and the next "view" it sends back is the truth. app.js owns the page
// shell, settings and sheets; while a room is open this module supplies #app's HTML and handles its own [data-pa] clicks.
import * as E from './engine.js';
import { esc, oddIcon, icons, GRID_NOTE, oddRoleLine, confetti } from './art.js';
import { holdCard, buzz, ODD_TEXT } from './holdcard.js';
import { joinUrl } from './qr.js';
import { MIN_PLAYERS } from './room.js';
import { helpHTML, stepLaps, lapsWord, seatMoveButton } from './controls.js';
import { hostStep, joinStep, lobbyView, MSG, h, btn } from '../rooms/views.js';
import { confirmSheet } from './play.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* blocked */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
const K = { name: 'oddcard.name', last: 'oddcard.lastroom', player: c => `oddcard.player.${c}`, host: c => `oddcard.host.${c}` };
const CODE_RE = /^[A-Za-z]{6}$/;
const plural = (n, one, many) => (n === 1 ? one : many);

let deps = { render() {}, haptics: () => true, stack: null, faq() {}, phoneSheet() {}, onLeft() {} };
let P = null; // the open room, or null
let ws = null;

export const init = d => { deps = { ...deps, ...d }; };
export const active = () => !!P;
export const lastRoom = () => { const c = store.get(K.last); return c && store.get(K.player(c)) ? c : null; };
// Keep the screen on from the first deal to the winner screen (not in the lobby, not after the end).
export const wantsWake = () => !!(P?.view?.game && !['lobby', 'over', 'ended'].includes(P.view.phase));
// A card is showing under a finger: hold the next screen update until it is let go.
export const busy = () => !!document.querySelector('.holdcard.shown');
// What app.js asks about the room: the screen it is on, and whether a game is in progress (to confirm before leaving).
export const view = () => P?.view || null;
export const inGame = () => !!P?.view && !['lobby', 'ended'].includes(P.view.phase);
export const isHostNow = () => !!P?.view?.me?.host;
export const formKey = () => (P && ['host', 'entry', 'join'].includes(P.step) ? `${P.step}|${P.wait}|${P.err}|${P.link}` : '');
export const sendMsg = msg => send(msg);
// The URL names the room, so a reload comes back to it. The history state is kept (backStack lives in it).
const setUrl = (q) => { try { history.replaceState(history.state, '', q); } catch { /* sandboxed */ } };

// ---- opening, joining, leaving -------------------------------------------
const fresh = (extra = {}) => ({ code: null, step: 'entry', view: null, conn: false, err: '', name: store.get(K.name) || '', codeInput: '', revealed: false, revealedLocal: false, guess: '', wait: false, prev: null, gone: false, sent: {}, ...extra });
// Host a game: the shared name step, then the room is made and the lobby opens.
export function openHost() { P = fresh({ step: 'host' }); deps.render(); }
// Join a game: the shared code and name step. A code from a link or a QR code skips the code field.
export function open(code = null) {
  P = fresh({ code, link: code, step: code ? 'join' : 'entry' });
  if (code) {
    if (store.get(K.player(code))) { P.step = 'room'; connect(); } else checkRoom();
  }
  deps.render();
}

// GET /api/room/:code answers { exists } with 200; a non-ok response or bad JSON counts as no room.
const roomExists = async (res) => res.ok && (await res.json().catch(() => ({}))).exists === true;

async function checkRoom() {
  const code = P?.code;
  try {
    const res = await fetch(`/api/room/${code}`);
    if (P?.code !== code) return;
    if (!(await roomExists(res))) { P.gone = true; P.err = MSG.notFound(code); P.codeInput = ''; P.code = null; P.step = 'entry'; }
  } catch { if (P?.code === code) { P.err = MSG.offline; P.code = null; P.step = 'entry'; } }
  deps.render();
}

export function leave() {
  if (P?.code) { store.del(K.player(P.code)); store.del(K.host(P.code)); if (store.get(K.last) === P.code) store.del(K.last); }
  exit();
}
// Back to the home screen. The seat is kept (home offers Rejoin) unless leave() cleared it.
export function exit() {
  closeSocket();
  P = null;
  setUrl(location.pathname);
  deps.onLeft();
  deps.render();
}

// A message under the form or in the lobby stays until the next try (it is not on a timer: a timer would repaint the page and wipe a half-typed code).
const flash = msg => { if (!P) return; P.err = msg; deps.render(); };

async function createRoom(name) {
  if (!name || P.wait) return;
  P.name = name; P.wait = true; P.err = ''; deps.render();
  try {
    const res = await fetch('/api/create', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    store.set(K.host(data.code), data.hostKey);
    P.code = data.code; P.wait = false; P.step = 'room';
    sendJoin();
  } catch { P.wait = false; P.err = navigator.onLine === false ? MSG.offline : MSG.noRoom; deps.render(); }
}

async function joinRoom(c, name) {
  if (P.wait) return;
  P.name = name; P.codeInput = c; P.wait = true; P.err = ''; deps.render();
  try {
    const res = await fetch(`/api/room/${c}`);
    if (!(await roomExists(res))) { P.wait = false; P.code = null; P.err = MSG.notFound(c); return deps.render(); }
  } catch { P.wait = false; P.err = MSG.offline; return deps.render(); }
  P.wait = false; P.code = c;
  sendJoin();
}

function sendJoin() {
  store.set(K.name, P.name.trim());
  P.pending = { join: P.name.trim(), hostKey: store.get(K.host(P.code)) || undefined };
  P.step = 'room';
  if (ws && ws.readyState === 1) { ws.send(JSON.stringify({ type: 'hello', ...P.pending })); P.pending = null; } else connect();
}

// ---- transport -------------------------------------------------------------
let timer; let tries = 0;
function closeSocket() { clearTimeout(timer); if (ws) { ws.onclose = null; ws.close(); ws = null; } }
function connect() {
  closeSocket();
  const code = P.code;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
  const me = ws;
  ws.onopen = () => {
    tries = 0; P.conn = true;
    const c = (() => { try { return JSON.parse(store.get(K.player(code)) || 'null'); } catch { return null; } })();
    if (c) me.send(JSON.stringify({ type: 'hello', ...c }));
    else if (P.pending) { me.send(JSON.stringify({ type: 'hello', ...P.pending })); P.pending = null; }
    deps.render();
  };
  ws.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (!P) return;
    if (m.type === 'view') onView(m.view);
    else if (m.type === 'joined') { store.set(K.player(code), JSON.stringify({ playerId: m.playerId, token: m.token })); store.set(K.last, code); P.step = 'room'; setUrl(`?room=${code}`); }
    else if (m.type === 'error') {
      if (!P.view) { // refused before getting in (name taken, room full, already started): back to the form, with the words from the kit
        closeSocket(); P.step = P.link ? 'join' : 'entry'; if (!P.link) P.code = null; P.wait = false; P.err = m.error; deps.render(); return;
      }
      flash(m.error);
    }
    else if (m.type === 'fatal') { if (m.clear) { store.del(K.player(code)); store.del(K.host(code)); } closeSocket(); P.step = P.link ? 'join' : 'entry'; P.view = null; P.conn = false; if (!P.link) P.code = null; P.err = /closed/.test(m.error) ? MSG.notFound(code) : m.error; deps.render(); }
  };
  ws.onclose = () => { if (ws !== me || !P) return; P.conn = false; deps.render(); timer = setTimeout(connect, Math.min(8000, 400 * 2 ** tries++)); };
}
const send = msg => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); else flash(MSG.lost); };

function onView(v) {
  const old = P.prev; P.prev = v; P.view = v; P.step = 'room';
  // This phone made the room (it holds the host key) but its seat is not the Host: take the Host back, once per room.
  const hk = store.get(K.host(v.code));
  if (hk && !v.me.host && v.phase !== 'ended' && P.claimed !== v.code && ws?.readyState === 1) { P.claimed = v.code; ws.send(JSON.stringify({ type: 'claimHost', hostKey: hk })); }
  const key = `${v.phase}:${v.game?.round}`;
  const moved = P.key !== key;
  if (moved) { P.key = key; P.revealed = false; P.guess = ''; }
  if (P.localKey !== v.localPass?.id) { P.localKey = v.localPass?.id; P.revealedLocal = false; }
  // a nudge when it becomes my turn to do something
  const g = v.game, id = v.me.id;
  if (old && g) {
    const was = old.game || {};
    if ((v.phase === 'clues' && g.speaker === id && (was.speaker !== id || old.phase !== 'clues')) || (v.phase === 'vote' && old.phase !== 'vote') || (v.phase === 'tievote' && g.dealer === id && old.phase !== 'tievote') || (v.phase === 'guess' && g.accused === id && old.phase !== 'guess')) buzz();
  }
  deps.render();
  // A new step starts at the top, or the bar can sit over the card the player has to hold.
  if (moved) window.scrollTo(0, 0);
}

// ---- helpers ---------------------------------------------------------------
const nm = (v, id) => esc(v.players.find(p => p.id === id)?.name || '?');
const isHost = v => v.me.host;
const stage = (cls, inner) => `<div class="stack3"><section class="stage ${cls}">${inner}</section></div>`;
const gridOf = (g, tap = false) => `<ul class="wgrid" aria-label="16 words">${g.grid.map(w => `<li>${tap ? `<button class="gw" data-pa="gridguess" data-word="${esc(w)}">${esc(w)}</button>` : `<span class="gw">${esc(w)}</span>`}</li>`).join('')}</ul>`;
const gridBox = (g, open) => (g.grid ? `<details class="gridbox"${open ? ' open' : ''}><summary>Word grid</summary>${gridOf(g)}</details>` : '');
// The same card for everyone: category on top, the word or "You’re the Odd Card" below.
const myCard = () => holdCard('me');
// What a card shows while it is held. Looked up here in memory; the page itself never holds it.
export function secretFor(key) {
  const s = key === 'me' ? P?.view?.secret : key === 'local' ? P?.view?.localPass?.secret : null;
  return s ? { small: `Category: ${s.category}`, title: s.odd ? ODD_TEXT : s.word } : null;
}
const localCard = lp => `<div class="cardslot"><p class="cardfor">Pass the phone to <b>${esc(lp.name)}</b>${lp.left > 1 ? ` (${lp.left} left)` : ''}</p>${holdCard('local', `${lp.name}’s card. Press and hold to reveal.`)}</div>`;
const cardSlot = (v, label = 'Your card') => `<div class="cardslot"><p class="cardfor">${label}</p>${myCard()}</div>`;
const next = (label, act, { cls = '', dis = false, extra = '' } = {}) => `<button class="next ${cls}" data-pa="${act}" ${extra} ${dis ? 'disabled' : ''}>${label}</button>`;

// ---- screens ---------------------------------------------------------------
// Host, join and the lobby are the shared kit views (rooms/views.js), the same as every room game. They are DOM nodes: app.js
// puts them in the page, and keeps a form as it is (what is typed stays) until something that changes it happens.
const askFn = o => confirmSheet({ ...o, stack: deps.stack });
const entryMain = (...kids) => h('main', { id: 'main', class: 'f-wrap rm-entrypage' }, h('div', { class: 'f-pane f-pane--lead' }, h('h1', { class: 'f-sr-only' }, 'The Odd Card'), ...kids));
const onBack = () => { if (deps.stack?.depth > 0) history.back(); else exit(); };

function hostScreen() {
  return entryMain(hostStep({ name: P.name, busy: P.wait, error: P.err, note: 'You run the game and play too. Everyone else joins on their own phone with the room code.', onSubmit: createRoom, onBack }));
}
function joinScreen() {
  return entryMain(joinStep({ code: P.link || null, codeValue: P.codeInput, name: P.name, busy: P.wait, error: P.err, onSubmit: joinRoom, onBack }));
}

// The fields a form keeps while the room redraws around it.
const nodes = html => { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.childNodes]; };

// The Host's settings, on the lobby page (kit buttons, steppers and help). Each control sends its change; the next view is the truth.
function settingsNodes(v) {
  const st = v.settings, deal = st.play === 'deal';
  const opt = (act, key, val, label, on) => `<button type="button" class="f-btn f-btn--secondary" data-pa="${act}" data-${key}="${val}" aria-pressed="${on}">${label}</button>`;
  const step = (id, label, dec, inc, value, unit, minus, plus) => `<p class="grp" id="${id}-h">${label}</p><div class="f-stepper" role="group" aria-labelledby="${id}-h" aria-describedby="${id}-help"><button type="button" class="f-stepper__btn" data-pa="${dec}" aria-label="${minus.label}" ${minus.off ? 'disabled' : ''}>−</button><output class="f-stepper__value" aria-live="polite">${value} ${unit}</output><button type="button" class="f-stepper__btn" data-pa="${inc}" aria-label="${plus.label}" ${plus.off ? 'disabled' : ''}>+</button></div>`;
  return nodes(`<p class="grp" id="pl-play-h">How you play</p><div class="f-btn-row" role="group" aria-labelledby="pl-play-h" aria-describedby="pl-help-play">${opt('play', 'play', 'full', 'Full game', st.play === 'full')}${opt('play', 'play', 'deal', 'Deal only', deal)}</div>
    ${helpHTML('pl-help-play', deal ? 'The app deals the cards. You give clues and vote at the table, and the app keeps no score.' : 'The app runs the clues, the vote and the score.', 'Deal only works in Classic and Grid, on one phone or on many. The app deals the secret word, picks the Odd Card and shows the grid, then you give clues, vote and keep score the way you like.', 'how you play')}
    <p class="grp" id="pl-mode-h">Mode</p><div class="f-btn-row" role="group" aria-labelledby="pl-mode-h" aria-describedby="pl-help-mode">${opt('mode', 'mode', 'classic', 'Classic', st.mode === 'classic')}${opt('mode', 'mode', 'grid', 'Grid', st.mode === 'grid')}</div>
    ${helpHTML('pl-help-mode', st.mode === 'grid' ? 'Everyone sees the same 16 words, and the secret word is one of them.' : 'The Odd Card sees only the category. Everyone else sees the word.', 'In Grid, the accused Odd Card taps one of the 16 words to guess. In Classic, the Host says whether the guess was right.', 'mode')}
    ${deal ? '' : `${step('pl-laps', 'Clue laps', 'lminus', 'lplus', st.laps, lapsWord(st.laps), { label: 'Fewer laps', off: st.laps <= E.MIN_LAPS }, { label: 'More laps', off: st.laps >= E.MAX_LAPS })}
    ${helpHTML('pl-laps-help', 'How many times the clues go round the table.', 'A lap is one clue from every player. More laps give everyone more to go on, and make the round longer. Pick as many as you like. Two is the default. During the clues you can also add a lap or go to the vote early.', 'clue laps')}
    ${step('pl-target', 'Play to', 'tminus', 'tplus', st.target, 'points', { label: 'Lower target', off: st.target <= E.MIN_TARGET }, { label: 'Raise target', off: st.target >= E.MAX_TARGET })}
    ${helpHTML('pl-target-help', 'The first player to reach this score wins the game.', `The range is ${E.MIN_TARGET} to ${E.MAX_TARGET} points. If two players reach it together, the game goes on with a tiebreak round.`, 'the target score')}`}
    <form class="rm-addlocal" data-pa-form="addlocal"><label class="grp" for="rm-local-name">Someone sharing your phone</label><div class="f-btn-row"><input class="f-input" id="rm-local-name" maxlength="20" placeholder="Name" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button class="f-btn f-btn--secondary" type="submit" ${v.players.length >= E.MAX_PLAYERS ? 'disabled' : ''}>Add player</button></div>${P.localErr ? `<p class="rm-error" role="alert">${esc(P.localErr)}</p>` : ''}</form>`);
}

function lobbyScreen(v) {
  const host = isHost(v), link = joinUrl(location.origin, v.code);
  // The rows are the seat order: the Host moves people up or down with the arrows on each row.
  const move = (p, i) => (host && v.players.length > 1 ? h('span', { class: 'rm-move' }, ...nodes(seatMoveButton(p, i, v.players.length, -1, 'data-pa="seatmove"') + seatMoveButton(p, i, v.players.length, 1, 'data-pa="seatmove"'))) : null);
  const players = v.players.map((p, i) => ({ id: p.id, name: p.name, host: p.host, me: p.id === v.me.id, away: !p.online && !p.local, tag: p.local ? 'Sharing the Host’s phone' : null, node: move(p, i) }));
  const st = v.settings, line = st.play === 'deal' ? 'deal only' : `first to ${st.target} points, ${E.lapsLabel(st.laps)} of clues`;
  const view = lobbyView({
    code: v.code, url: link, gameName: 'The Odd Card', players, min: MIN_PLAYERS, max: E.MAX_PLAYERS, isHost: host, countLabel: `Players (${v.players.length} of ${E.MAX_PLAYERS})`,
    settings: host ? settingsNodes(v) : null, blurb: host ? 'Clue turns go round the table in the order below. Use the arrows to match how everyone is sitting.' : `${st.mode === 'grid' ? 'Grid' : 'Classic'} mode, ${line}. Clue turns go round the table in the order below. The game starts when the Host taps Start game.`,
    bar: P.conn ? null : h('p', { class: 'rm-bar rm-offline', role: 'status' }, MSG.lost), error: P.err,
    startLabel: 'Start game', onStart: () => send({ type: 'start' }), onRemove: p => send({ type: 'kick', id: p.id }), onLeave: leave, askFn,
    after: [btn('How to play', () => deps.faq(), 'secondary'), btn('This phone’s settings', () => deps.phoneSheet(), 'secondary')],
  });
  const kids = [...view.children];
  return h('main', { id: 'main', class: 'f-wrap' }, h('div', { class: 'f-pane f-pane--lead rm' }, h('h1', { class: 'f-sr-only' }, `The Odd Card, room ${v.code}`), kids[0] || null), h('div', { class: 'f-pane f-pane--side rm rm-lobby-side' }, kids[1] || null));
}

const err = () => (P.err ? `<p class="perr" role="alert">${esc(P.err)}</p>` : '');

function passBody(v) {
  const g = v.game, readyN = g.ready.length, me = g.ready.includes(v.me.id);
  return (v.localPass ? localCard(v.localPass) : '') + cardSlot(v, v.localPass ? 'Your own card' : 'Your card')
    + stage('spy', `<span class="eyebrow">Round ${g.round}, ${g.mode === 'grid' ? 'grid' : 'classic'} mode</span><p class="note">Press and hold the card to see it. Let go to hide it, then tap the button below. ${g.oddCount} Odd ${plural(g.oddCount, 'Card', 'Cards')} this round. ${readyN} of ${g.total} ready.</p>`) + (g.grid ? stage('felt', `<span class="eyebrow">${esc(g.category)}</span>${gridOf(g)}<p class="note">${GRID_NOTE}</p>`) : '');
}

function cluesBody(v) {
  const g = v.game, mine = g.speaker === v.me.id;
  return cardSlot(v) + stage('teal', `<span class="eyebrow">${g.laps === 1 ? 'Clues' : `Clues, lap ${g.lap} of ${g.laps}`}</span><div class="big">${mine ? 'You’re up' : nm(v, g.speaker)}</div>
    <div class="lines"><p class="line"><b>${mine ? 'Say one word that hints at the secret word. Don’t say the word itself.' : `${nm(v, g.speaker)}, your clue.`}</b></p></div>
    <p class="note">Clue ${g.turn + 1} of ${g.turns}, going ${g.dir} from ${nm(v, g.start)}${g.next ? `. Up next: ${nm(v, g.next)}` : '. This is the last clue, then the vote'}.</p>
    ${isHost(v) ? `<div class="row2"><button class="pbtn" data-pa="moreLap" ${g.laps >= E.MAX_LAPS ? 'disabled' : ''}>One more lap</button><button class="pbtn" data-pa="toVote">Go to the vote</button></div>` : ''}`)
    + gridBox(g, false);
}

// A tie for the most votes: the dealer (who gave the first clue) picks one of the tied players. The Host can pick for a
// dealer who plays on the Host's phone or isn't connected.
function tieVoteBody(v) {
  const g = v.game, mine = g.dealer === v.me.id, dealer = v.players.find(p => p.id === g.dealer);
  const forDealer = !mine && isHost(v) && (!!dealer?.local || !dealer?.online);
  const tally = Object.entries(g.tally || {}).sort((a, b) => b[1] - a[1]).map(([id, c]) => `${nm(v, id)} ${c}`).join(', ');
  const btns = `<div class="players">${g.tied.map(id => `<button class="pbtn" data-pa="breakTie" data-id="${id}">${nm(v, id)}</button>`).join('')}</div>`;
  const line = mine ? 'You gave the first clue, so you pick who is accused.' : `${nm(v, g.dealer)} gave the first clue, so they pick who is accused.`;
  return cardSlot(v) + stage('gold', `<span class="eyebrow">Tie vote</span><div class="big">${mine ? 'You pick' : nm(v, g.dealer)}</div><div class="lines"><p class="line"><b>${line}</b></p></div>
    ${tally ? `<p class="note"><b>Votes:</b> ${tally}.</p>` : ''}${mine ? btns : forDealer ? `<p class="note">${dealer?.local ? `Pass the phone to ${nm(v, g.dealer)}.` : `${nm(v, g.dealer)} isn’t connected, so you can pick for them.`}</p>${btns}` : `<p class="note">Waiting for ${nm(v, g.dealer)}.</p>`}`);
}

function tableBody(v) {
  const g = v.game;
  if (!g.tableRevealed) return cardSlot(v) + stage('felt', `<span class="eyebrow">Round ${g.round}, deal only</span><h1 class="mid">Play it out at the table</h1>
    <p class="note">The cards are dealt. Give clues and vote at the table. The app keeps no score. When you’re done, the Host taps <b>Reveal the cards</b>.</p>${g.grid ? `<p class="note">${GRID_NOTE}</p>${gridOf(g)}` : ''}`);
  const r = g.revealed;
  return stage('teal', `<span class="eyebrow">Round ${g.round}, deal only</span><h1 class="mid">The cards</h1><p class="note">${oddRoleLine(r.odd.length, r.odd.map(id => nm(v, id)).join(' and '), r.word, g.category)}</p>`);
}

function voteBody(v) {
  const g = v.game;
  const btns = v.players.filter(p => p.seat >= 0 && p.id !== v.me.id).map(p => `<button class="pbtn${g.myVote === p.id ? ' on' : ''}" data-pa="vote" data-id="${p.id}">${esc(p.name)}</button>`).join('');
  const lv = g.localVoter;
  const localVote = lv ? stage('teal', `<span class="eyebrow">Vote for ${esc(lv.name)}</span><p class="note">Pass the phone to ${esc(lv.name)}. They tap who they think is the Odd Card.</p><div class="players">${v.players.filter(p => p.seat >= 0 && p.id !== lv.id).map(p => `<button class="pbtn" data-pa="vote" data-as="${lv.id}" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>`) : '';
  return cardSlot(v) + localVote + stage('gold', `<span class="eyebrow">Vote</span><div class="lines"><p class="line"><b>Who is the Odd Card?</b></p></div>
    <p class="note">Tap a player. You can change your vote until everyone has voted. ${g.voted.length} of ${g.total} voted.${g.myVote ? ` You voted for ${nm(v, g.myVote)}.` : ''}</p><div class="players">${btns}</div>`)
    + gridBox(g, false);
}

function revealBody(v) {
  const g = v.game, tally = Object.entries(g.tally || {}).sort((a, b) => b[1] - a[1]).map(([id, c]) => `${nm(v, id)} ${c}`).join(', ');
  const votes = tally ? `<p class="note"><b>Votes:</b> ${tally}.</p>` : '';
  if (g.accused === null) return stage('teal', `<span class="eyebrow">Reveal</span><div class="big">No one</div><div class="lines"><p class="line"><b>No votes. No one is accused. Every Odd Card escapes.</b></p></div>${votes}`);
  const tie = g.tied ? `<p class="note">Tie vote. ${nm(v, g.dealer)} picked ${nm(v, g.accused)}.</p>` : '';
  return stage(g.accusedOdd ? 'felt' : 'red', `<span class="eyebrow">Reveal</span><div class="big">${nm(v, g.accused)}</div><p class="mid">${g.accusedOdd ? 'Odd Card' : 'Word Holder'}</p>${tie}${votes}`);
}

function guessBody(v) {
  const g = v.game, mine = g.accused === v.me.id;
  const forLocal = !mine && isHost(v) && !!v.players.find(p => p.id === g.accused && p.local);
  let inner;
  if (forLocal && g.grid) inner = `<div class="lines"><p class="line"><b>Pass the phone to ${nm(v, g.accused)}. They tap the secret word. One guess only.</b></p></div>${gridOf(g, true)}`;
  else if (mine && g.grid) inner = `<div class="lines"><p class="line"><b>Tap the secret word on the grid. You get one guess.</b></p></div>${gridOf(g, true)}<p class="note">You get one tap. The app checks it.</p>`;
  else if (mine) inner = `<div class="lines"><p class="line"><b>What is the secret word? You get one guess.</b></p></div>
    <label class="fld"><span>Your guess</span><input data-pin="guess" value="${esc(P.guess || g.guessText || '')}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <button class="addbtn" data-pa="guess">${g.guessText ? 'Change guess' : 'Send guess'}</button><p class="note">${g.guessText ? `You guessed <b>${esc(g.guessText)}</b>. The Host confirms it.` : 'The Host confirms it.'}</p>`;
  else inner = `<div class="lines"><p class="line"><b>${nm(v, g.accused)} is guessing the word.</b></p></div>${g.grid ? `${gridOf(g)}` : ''}<p class="note">${g.guessText ? `Guess: <b>${esc(g.guessText)}</b>. ${isHost(v) ? 'Tap <b>Right</b> or <b>Wrong</b>.' : 'The Host confirms it.'}` : isHost(v) ? (g.grid ? 'Waiting for the guess.' : 'Waiting for the guess. If they say it out loud instead, tap <b>Right</b> or <b>Wrong</b>.') : ''}</p>`;
  return stage('spy', `<span class="eyebrow">Guess</span><div class="big">${mine ? 'You' : nm(v, g.accused)}</div>${inner}`);
}

function flipBody(v) {
  const g = v.game, r = g.result;
  const odd = r.odd.map(id => nm(v, id)).join(' and ');
  const guess = r.guess ? ` ${nm(v, g.accused)} tapped <b>${esc(r.guess)}</b>.` : '';
  return stage('felt', `<span class="eyebrow">Round ${g.round} result</span><div class="lines"><p class="line"><b>${esc(r.text)}</b></p></div>
    <p class="note">${oddRoleLine(r.odd.length, odd, r.word, g.category)}${guess}</p>`);
}

function scoreBody(v) {
  const g = v.game, r = g.result;
  const top = Math.max(g.target, ...Object.values(g.scores));
  const order = v.players.filter(p => p.seat >= 0).sort((a, b) => g.scores[b.id] - g.scores[a.id] || a.seat - b.seat);
  const rows = order.map(p => `<div class="srow"><span class="nm"><span class="nt">${esc(p.name)}</span>${r.odd.includes(p.id) ? '<span>Odd Card</span>' : ''}</span>
    <span class="pts"><span class="cnt">${g.scores[p.id]}</span>${r.delta[p.id] ? `<span class="gain">+${r.delta[p.id]}</span>` : ''}</span>
    <span class="track"><span class="fill" style="transform:scaleX(${g.scores[p.id] / top})"></span></span></div>`).join('');
  const tb = g.tiebreak ? `<p class="note"><b>Tiebreak round.</b> ${g.tiebreak.map(id => nm(v, id)).join(' and ')} are tied on top. Everyone still plays.</p>` : '';
  return stage('felt', `<span class="eyebrow">Scores after round ${g.round}</span><p class="mid">${esc(r.text)}</p><p class="note">First to ${g.target} wins. The Odd ${plural(r.odd.length, 'Card is', 'Cards are')} <b>${r.odd.map(id => nm(v, id)).join(' and ')}</b>.</p>${tb}<div class="score">${rows}</div>`);
}

function endedBody() { return stage('spy', `<span class="eyebrow">Room closed</span><h1 class="mid">The Host ended the game</h1><p class="note">Thanks for playing. Tap <b>The Odd Card home</b> to leave.</p>`); }

const waitHost = '<p class="note">Waiting for the Host.</p>';
function dockFor(v) {
  const g = v.game, host = isHost(v), id = v.me.id;
  switch (v.phase) {
    case 'lobby': return host ? next('Start game', 'start', { dis: v.players.length < MIN_PLAYERS }) : '';
    case 'pass': {
      const ready = g.ready.includes(id);
      if (host && v.localPass) return next('Hide and pass on', 'localReady', { dis: !P.revealedLocal });
      if (host) return next(g.play === 'deal' ? 'Go to the table' : 'Start clues', 'begin', { dis: !P.revealed && !ready });
      return next(ready ? 'Waiting for others' : 'I’m ready', 'ready', { dis: ready || !P.revealed });
    }
    case 'table': return host ? next(g.tableRevealed ? `Next: Round ${g.round + 1}` : 'Reveal the cards', 'next') : waitHost;
    case 'clues': return g.speaker === id || host ? next(g.turn === g.turns - 1 ? 'Go to vote' : g.speaker === id ? 'I’m done' : 'Next', 'clueDone') : '';
    case 'vote': return host ? next('Close vote', 'closeVote', { cls: 'teal', dis: g.voted.length === 0 }) : '';
    case 'reveal': return host ? next(g.accusedOdd ? 'Next: Odd Card guess' : 'Show the result', 'next') : waitHost;
    case 'guess': return host ? (g.grid ? `<button class="next red" data-pa="judge" data-right="0">Skip the guess</button><p class="note">A skipped guess counts as wrong.</p>` : `<div class="row2"><button class="next teal" data-pa="judge" data-right="1">Right</button><button class="next red" data-pa="judge" data-right="0">Wrong</button></div>`) : '';
    case 'flip': return host ? next('Show scores', 'next') : waitHost;
    case 'score': return host ? next(g.win.status === 'win' ? 'Show the winner' : g.win.status === 'tie' ? 'Next: Tiebreak round' : `Next: Round ${g.round + 1}`, 'next') : waitHost;
    default: return '';
  }
}

export function html() {
  if (P.step === 'host') return hostScreen();
  if (P.step === 'entry' || P.step === 'join') return joinScreen();
  if (!P.view) return `<main id="main" class="wrap"><div class="screen">${stage('spy', `<span class="eyebrow">Room ${esc(P.code)}</span><h1 class="mid">${P.conn ? 'Joining the room…' : 'Connecting to the room…'}</h1>${err()}`)}</div><div class="dock"><button class="mbtn" data-pa="leave" style="justify-content:center">Leave game</button></div></main>`;
  const v = P.view, g = v.game;
  if (v.phase === 'lobby') return lobbyScreen(v);
  const body = { pass: passBody, clues: cluesBody, table: tableBody, vote: voteBody, tievote: tieVoteBody, reveal: revealBody, guess: guessBody, flip: flipBody, score: scoreBody, over: scoreBody, ended: endedBody }[v.phase]?.(v) || '';
  const dock = v.phase === 'ended' ? `<button class="next" data-pa="leave">The Odd Card home</button>` : dockFor(v);
  const bar = `<div class="bar">${g ? `<span class="pill gold">Round ${g.round}</span>${g.play === 'deal' ? '<span class="pill">Deal only</span>' : `<span class="pill">First to ${g.target}</span>`}` : `<span class="pill gold">Room ${esc(v.code)}</span>`}${P.conn ? '' : `<span class="pill">${MSG.lost}</span>`}</div>`;
  return `<main id="main" class="wrap" data-phase="${v.phase}">${bar}<div class="screen">${P.err ? err() : ''}${body}</div>${dock ? `<div class="dock">${dock}</div>` : ''}</main>`;
}

// The winner screen, shown over the page like the pass-the-phone one.
export function overHTML(isFlat) {
  const v = P?.view;
  if (!v || v.phase !== 'over') return '';
  const g = v.game, r = g.result, leaders = g.win.leaders;
  const oddWon = leaders.every(id => r.odd.includes(id));
  const names = leaders.map(id => nm(v, id)).join(' and ');
  const rows = v.players.filter(p => p.seat >= 0).map(p => { const odd = r.odd.includes(p.id);
    return `<div class="rv${leaders.includes(p.id) ? ' me' : ''}"><span class="nm">${esc(p.name)}</span><span class="tag ${odd ? 'black' : 'red'}">${odd ? 'Odd Card' : 'Word Holder'}${r.delta[p.id] ? ` +${r.delta[p.id]}` : ''}</span><span class="tot">${g.scores[p.id]}</span></div>`; }).join('');
  const paper = isFlat ? '' : confetti();
  return `<div class="win ${oddWon ? 'spy' : 'agent'}" role="dialog" aria-modal="true" aria-label="Game over">${paper}<div class="win-in">
    <span class="eyebrow">Game over after round ${g.round}</span><h1 class="headline">${names} win${leaders.length > 1 ? '' : 's'}!</h1>
    <p class="reason">${nm(v, leaders[0])} reached ${g.scores[leaders[0]]} points (target ${g.target}). ${esc(r.text)} The word was <b>${esc(r.word)}</b>.</p><div class="reveal">${rows}</div>
    ${isHost(v) ? '<button class="next" data-pa="again" style="margin-top:8px">Play again</button>' : '<p class="note">Waiting for the Host to start another game.</p>'}
    <button class="mbtn" data-pa="leave" style="justify-content:center">Leave game</button></div></div>`;
}

// ---- events ------------------------------------------------------------------
const A = {
  exit: () => exit(),
  leave: () => leave(),
  kick: el => send({ type: 'kick', id: el.dataset.id }),
  mode: el => send({ type: 'settings', mode: el.dataset.mode }),
  play: el => send({ type: 'settings', play: el.dataset.play }),
  seatmove: el => send({ type: 'moveSeat', id: el.dataset.seatId, dir: +el.dataset.dir }),
  lminus: () => send({ type: 'settings', laps: stepLaps(P.view.settings.laps, -1) }),
  lplus: () => send({ type: 'settings', laps: stepLaps(P.view.settings.laps, 1) }),
  tminus: () => send({ type: 'settings', target: P.view.settings.target - 1 }),
  tplus: () => send({ type: 'settings', target: P.view.settings.target + 1 }),
  start: () => send({ type: 'start' }),
  ready: () => send({ type: 'ready' }),
  begin: () => { send({ type: 'ready' }); send({ type: 'begin' }); },
  clueDone: () => send({ type: 'clueDone' }),
  vote: el => send({ type: 'vote', id: el.dataset.id, ...(el.dataset.as ? { as: el.dataset.as } : {}) }),
  localReady: () => send({ type: 'ready', for: P.view.localPass?.id }),
  closeVote: () => send({ type: 'closeVote' }),
  breakTie: el => send({ type: 'breakTie', id: el.dataset.id }),
  moreLap: () => send({ type: 'moreLap' }),
  toVote: () => send({ type: 'toVote' }),
  next: () => send({ type: 'next' }),
  guess: () => { const t = P.guess.trim(); if (!t) return flash('Type your guess first.'); send({ type: 'guess', text: t }); },
  gridguess: el => send({ type: 'guess', word: el.dataset.word }),
  judge: el => send({ type: 'judge', right: el.dataset.right === '1' }),
  again: () => send({ type: 'again' }),
};

document.addEventListener('click', e => {
  if (!P) return;
  const el = e.target.closest('[data-pa]');
  if (el && A[el.dataset.pa]) { e.preventDefault(); A[el.dataset.pa](el); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (P && t.matches?.('[data-pin]')) P[t.dataset.pin] = t.value;
});
// Enter in the guess field sends it. (Host, join and Add player are forms: Enter submits them, in Safari too.)
document.addEventListener('keydown', e => { if (P && e.key === 'Enter' && e.target.matches?.('[data-pin="guess"]')) A.guess(); });
// Add a player who shares the Host's phone: a form, so Enter works everywhere.
document.addEventListener('submit', e => {
  const f = e.target.closest?.('[data-pa-form="addlocal"]');
  if (!f || !P) return;
  e.preventDefault();
  const name = f.querySelector('input').value.trim().replace(/\s+/g, ' ');
  if (!name) { P.localErr = 'Type a name first.'; return deps.render(); }
  P.localErr = ''; f.querySelector('input').value = ''; send({ type: 'addLocal', name });
});
// A screen update that arrived while a card was held waits for the finger to lift.
['pointerup', 'pointercancel', 'keyup'].forEach(t => addEventListener(t, () => { if (P?.deferred) { P.deferred = false; setTimeout(deps.render, 0); } }));
export function markRevealed(key) {
  if (!P) return;
  if (key === 'local') { P.revealedLocal = true; document.querySelectorAll('.dock [data-pa="localReady"]').forEach(b => { b.disabled = false; }); return; }
  if (key !== 'me' || P.revealed) return;
  P.revealed = true;
  document.querySelectorAll('.dock [data-pa="ready"], .dock [data-pa="begin"]').forEach(b => { b.disabled = false; });
}
export const defer = () => { if (P) P.deferred = true; };
