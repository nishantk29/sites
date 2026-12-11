// The Odd Card, Phones mode client: join flow, the live WebSocket, and every phone screen. The server (room.js) decides
// who may do what; each message here is a request and the next "view" it sends back is the truth. app.js owns the page
// shell, settings and sheets; while a room is open this module supplies #app's HTML and handles its own [data-pa] clicks.
import * as E from './engine.js';
import { esc, oddIcon, icons, GRID_NOTE, oddRoleLine, confetti } from './art.js';
import { holdCard, buzz, ODD_TEXT } from './holdcard.js';
import { qrSvg, joinUrl } from './qr.js';
import { MIN_PLAYERS } from './room.js';
import { morePillHtml } from './more-pill.js';
import { helpHTML, stepLaps, lapsWord, seatingHTML } from './controls.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* blocked */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
const K = { name: 'oddcard.name', last: 'oddcard.lastroom', player: c => `oddcard.player.${c}`, host: c => `oddcard.host.${c}` };
const CODE_RE = /^[A-Za-z]{6}$/;
const plural = (n, one, many) => (n === 1 ? one : many);

let deps = { render() {}, haptics: () => true };
let P = null; // the open room, or null
let ws = null;
let setupFail = ''; // why the setup carousel has no room (offline, server down), shown on step 1

export const init = d => { deps = { ...deps, ...d }; };
export const active = () => !!P && !P.setup; // while the setup carousel owns the screen, the room runs in the background
// A deal is under way in the room this phone shows (not the lobby or the end); the Host can end it for everyone.
export const inGame = () => active() && !!P.view?.game && !['lobby', 'over', 'ended'].includes(P.view.phase);
export const iAmHost = () => !!P?.view?.me?.host;
export const endForAll = () => send({ type: 'end' });
export const lastRoom = () => { const c = store.get(K.last); return c && store.get(K.player(c)) ? c : null; };
// Keep the screen on from the first deal to the winner screen (not in the lobby, not after the end).
export const wantsWake = () => !!(P?.view?.game && !['lobby', 'over', 'ended'].includes(P.view.phase));
// A card is showing under a finger: hold the next screen update until it is let go.
export const busy = () => !!document.querySelector('.holdcard.shown');

// ---- opening, joining, leaving -------------------------------------------
const fresh = (extra = {}) => ({ code: null, step: 'entry', view: null, conn: false, err: '', name: store.get(K.name) || '', codeInput: '', revealed: false, revealedLocal: false, confirmEnd: false, guess: '', menu: false, wait: false, prev: null, gone: false, sent: {}, ...extra });
export function open(code = null) {
  P = fresh({ code, step: code ? 'join' : 'entry' });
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
    if (!(await roomExists(res))) { P.gone = true; P.err = 'Couldn’t find that room. Check the code and try again.'; }
  } catch { if (P?.code === code) P.err = 'Couldn’t reach the server. Check your connection and try again.'; }
  deps.render();
}

export function leave() {
  if (P?.code) { store.del(K.player(P.code)); store.del(K.host(P.code)); if (store.get(K.last) === P.code) store.del(K.last); }
  exit();
}
export function exit() {
  closeSocket();
  P = null;
  try { history.replaceState(null, '', location.pathname); } catch { /* sandboxed */ }
  document.getElementById('qrfs')?.remove();
  deps.render();
}

const flash = msg => { if (!P) return; P.err = msg; deps.render(); clearTimeout(flash.t); flash.t = setTimeout(() => { if (P && P.err === msg) { P.err = ''; deps.render(); } }, 5000); };

async function joinRoom() {
  const name = P.name.trim();
  if (!name) return flash('Type your name first.');
  if (!P.code) {
    const c = P.codeInput.trim().toUpperCase();
    if (!CODE_RE.test(c)) return flash('The room code is 6 letters.');
    P.code = c;
  }
  P.wait = true; deps.render();
  try {
    const res = await fetch(`/api/room/${P.code}`);
    if (!(await roomExists(res))) { P.wait = false; const c = P.code; P.code = null; return flash(`Couldn’t find room ${c}. Check the code and try again.`); }
  } catch { P.wait = false; return flash('Couldn’t reach the server. Check your connection and try again.'); }
  P.wait = false;
  sendJoin();
}

function sendJoin() {
  store.set(K.name, P.name.trim());
  P.pending = { join: P.name.trim(), hostKey: store.get(K.host(P.code)) || undefined };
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
    else if (m.type === 'joined') { store.set(K.player(code), JSON.stringify({ playerId: m.playerId, token: m.token })); store.set(K.last, code); P.step = 'room'; if (!P.setup) try { history.replaceState(null, '', `?room=${code}`); } catch { /* sandboxed */ } }
    else if (m.type === 'error') { if (P.starting) { P.starting = false; P.setup = true; } if (!(P.setup && /already has that name/.test(m.error))) flash(m.error); }
    else if (m.type === 'fatal') { if (P.setup) { if (m.clear) { store.del(K.player(code)); store.del(K.host(code)); } closeSocket(); P = null; setupFail = m.error; deps.render(); return; } if (m.clear) store.del(K.player(code)); closeSocket(); P.step = 'join'; P.view = null; P.conn = false; P.err = m.error; deps.render(); }
  };
  ws.onclose = () => { if (ws !== me || !P) return; P.conn = false; deps.render(); timer = setTimeout(connect, Math.min(8000, 400 * 2 ** tries++)); };
}
const send = msg => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); else flash('Not connected to the room yet. Wait a moment and try again.'); };

function onView(v) {
  const old = P.prev; P.prev = v; P.view = v; P.step = 'room';
  // This phone made the room (it holds the host key) but its seat is not the Host: take the Host back, once per room.
  const hk = store.get(K.host(v.code));
  if (hk && !v.me.host && v.phase !== 'ended' && P.claimed !== v.code && ws?.readyState === 1) { P.claimed = v.code; ws.send(JSON.stringify({ type: 'claimHost', hostKey: hk })); }
  const key = `${v.phase}:${v.game?.round}`;
  if (P.key !== key) { P.key = key; P.revealed = false; P.guess = ''; }
  if (P.localKey !== v.localPass?.id) { P.localKey = v.localPass?.id; P.revealedLocal = false; }
  if (v.phase !== 'lobby') { P.starting = false; if (P.setup) P.setup = false; } // the game is running: the room screens take over
  if (!P.setup && !P.starting && v.phase === 'lobby' && v.me.host) { P.setup = true; deps.hostLobby?.(); } // the Host's lobby is the setup carousel
  // a nudge when it becomes my turn to do something
  const g = v.game, id = v.me.id;
  if (old && g) {
    const was = old.game || {};
    if ((v.phase === 'clues' && g.speaker === id && (was.speaker !== id || old.phase !== 'clues')) || (v.phase === 'vote' && old.phase !== 'vote') || (v.phase === 'tievote' && g.dealer === id && old.phase !== 'tievote') || (v.phase === 'guess' && g.accused === id && old.phase !== 'guess')) buzz();
  }
  deps.render();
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
function entryHTML() {
  return `<main id="main" class="wrap"><div class="bar"><button class="iconbtn" data-pa="exit" aria-label="The Odd Card home">${icons.back()}</button><span class="grow"></span><button class="iconbtn" data-act="faq" aria-label="Rules and FAQ">?</button></div>
  <div class="screen">${stage('felt', `<span class="eyebrow">Join a game</span><h1 class="mid">Join on your own phone</h1>
    <label class="fld"><span>Your name</span><input data-pin="name" value="${esc(P.name)}" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Name"></label>
    <label class="fld"><span>Room code</span><input class="codein" data-pin="codeInput" value="${esc(P.codeInput)}" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDEF"></label>
    ${err()}<button class="next gold-btn" data-pa="join" ${P.wait ? 'disabled' : ''}>Join</button>
    <p class="note">Ask the Host for the code. It shows on their phone after they tap <b>Host a game</b>.</p>`)}</div></main>`;
}

function joinHTML() {
  if (P.gone) return `<main id="main" class="wrap"><div class="bar"><button class="iconbtn" data-pa="exit" aria-label="The Odd Card home">${icons.back()}</button></div><div class="screen">${stage('red', `<span class="eyebrow">Room ${esc(P.code)}</span><h1 class="mid">Room not found</h1>${err()}<p class="note">The Host may have ended the game, or the code is wrong.</p>`)}</div></main>`;
  return `<main id="main" class="wrap"><div class="bar"><button class="iconbtn" data-pa="exit" aria-label="The Odd Card home">${icons.back()}</button><span class="grow"></span><button class="iconbtn" data-act="faq" aria-label="Rules and FAQ">?</button></div>
  <div class="screen">${stage('felt', `<span class="eyebrow">Join room</span><div class="roomcode">${esc(P.code)}</div>
    <label class="fld"><span>Your name</span><input data-pin="name" value="${esc(P.name)}" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Name"></label>${err()}`)}</div>
  <div class="dock">${next('Join', 'join', { dis: P.wait })}</div></main>`;
}

const err = () => (P.err ? `<p class="perr" role="alert">${esc(P.err)}</p>` : '');

function lobbyBody(v) {
  const n = v.players.length, host = isHost(v), link = joinUrl(location.origin, v.code);
  const need = MIN_PLAYERS - n;
  const rows = v.players.map(p => `<div class="prow"><span class="dot${p.online ? ' on' : ''}" title="${p.online ? 'Online' : 'Offline'}"></span><span class="nt">${esc(p.name)}</span>${p.host ? '<span class="tag black">Host</span>' : ''}${p.id === v.me.id ? '<span class="tag red">You</span>' : ''}${host && !p.host ? `<button class="x" data-pa="kick" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${icons.close()}</button>` : ''}</div>`).join('');
  const seg = (m, t, d) => `<button class="segb${v.settings.mode === m ? ' on' : ''}" data-pa="mode" data-mode="${m}" role="radio" aria-checked="${v.settings.mode === m}" ${host ? '' : 'disabled'}><b>${t}</b><small>${d}</small></button>`;
  const st = v.settings, deal = st.play === 'deal';
  const segP = (m, t, d) => `<button class="segb${st.play === m ? ' on' : ''}" data-pa="play" data-play="${m}" role="radio" aria-checked="${st.play === m}" ${host ? '' : 'disabled'}><b>${t}</b><small>${d}</small></button>`;
  const dealHelp = deal ? 'The app deals the cards. You give clues and vote at the table, and the app keeps no score.' : 'The app runs the clues, the vote and the score.';
  const setup = host ? `<h2 class="mid" id="pl-play-h">How you play</h2><div class="seg" role="radiogroup" aria-labelledby="pl-play-h" aria-describedby="pl-help-play">${segP('full', 'Full game', 'Clues, vote and score.')}${segP('deal', 'Deal only', 'The app deals. You play it out at the table.')}</div>
    ${helpHTML('pl-help-play', dealHelp, 'Deal only works in Classic and Grid, on one phone or on many. The app deals the secret word, picks the Odd Card and shows the grid, then you give clues, vote and keep score the way you like.', 'how you play')}
    <h2 class="mid" id="pl-mode-h">Mode</h2><div class="seg" role="radiogroup" aria-labelledby="pl-mode-h" aria-describedby="pl-help-mode">${seg('classic', 'Classic', 'The Odd Card sees only the category, and everyone else sees the word.')}${seg('grid', 'Grid', 'Everyone sees the same 16 words, and the secret word is one of them.')}</div>
    ${helpHTML('pl-help-mode', st.mode === 'grid' ? 'Everyone sees the same 16 words, and the secret word is one of them.' : 'The Odd Card sees only the category. Everyone else sees the word.', 'In Grid, the accused Odd Card taps one of the 16 words to guess. In Classic, the Host says whether the guess was right.', 'mode')}
    ${deal ? '' : `<h2 class="mid" id="pl-laps-h">Clue laps</h2><div class="stepper" role="group" aria-labelledby="pl-laps-h" aria-describedby="pl-help-laps"><button data-pa="lminus" aria-label="Fewer laps" ${st.laps <= E.MIN_LAPS ? 'disabled' : ''}>−</button><output>${st.laps}</output><button data-pa="lplus" aria-label="More laps" ${st.laps >= E.MAX_LAPS ? 'disabled' : ''}>+</button><span class="pill">${lapsWord(st.laps)}</span></div>
    ${helpHTML('pl-help-laps', 'How many times the clues go round the table.', 'A lap is one clue from every player. More laps give everyone more to go on, and make the round longer. Pick as many as you like. Two is the default. During the clues you can also add a lap or go to the vote early.', 'clue laps')}
    <h2 class="mid" id="pl-target-h">Play to</h2><div class="stepper" role="group" aria-labelledby="pl-target-h" aria-describedby="pl-help-target"><button data-pa="tminus" aria-label="Lower target" ${v.settings.target <= E.MIN_TARGET ? 'disabled' : ''}>−</button><output>${v.settings.target}</output><button data-pa="tplus" aria-label="Raise target" ${v.settings.target >= E.MAX_TARGET ? 'disabled' : ''}>+</button><span class="pill">points</span></div>
    ${helpHTML('pl-help-target', 'The first player to reach this score wins the game.', `The range is ${E.MIN_TARGET} to ${E.MAX_TARGET} points. If two players reach it together, the game goes on with a tiebreak round.`, 'the target score')}`}`
    : `<p class="note">${v.settings.mode === 'grid' ? 'Grid' : 'Classic'} mode, ${deal ? 'deal only' : `first to ${v.settings.target} points, ${E.lapsLabel(v.settings.laps)} of clues`}. Waiting for the Host to start.</p>`;
  const seats = `<span class="eyebrow">Seat order</span>${host ? helpHTML('pl-help-seats', 'Clue turns go round the table in this order. Match how everyone is sitting.', 'You can move people up or down at any time, even in the middle of a game, from the menu. The player whose turn it is keeps their turn, and clues already given stand.', 'seat order') : '<p class="note">Clue turns go round the table in this order. The Host can change it.</p>'}${seatingHTML(v.players, { attr: host ? 'data-pa="seatmove"' : '', who: v.me.id })}`;
  return `${stage('felt', `<span class="eyebrow">Room code</span><div class="roomcode">${esc(v.code)}</div>
    <button type="button" class="qr-tap" data-pa="qrfull" aria-label="Show the join QR code full screen">${qrSvg(link, `QR code to join room ${v.code}`)}</button>
    <div class="row2 qrbtns"><button class="mbtn" data-pa="qrfull">Full screen</button><button class="mbtn" data-pa="copy">Copy link</button></div>
    <p class="note linkline">${esc(link)}</p>`)}
  ${stage('spy', `<span class="eyebrow">${n} of ${E.MAX_PLAYERS} players</span><div class="plist">${rows}</div>${host && need > 0 ? `<p class="note">You need ${MIN_PLAYERS} players to start. ${need} more to go.</p>` : ''}`)}
  ${stage('spy', seats)}
  ${stage('felt', setup)}`;
}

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
  if (P.step === 'entry') return entryHTML();
  if (!P.view) return P.step === 'room' ? `<main id="main" class="wrap"><div class="screen">${stage('spy', `<span class="eyebrow">Room ${esc(P.code)}</span><h1 class="mid">${P.conn ? 'Joining the room…' : 'Connecting to the room…'}</h1>${err()}`)}</div><div class="dock"><button class="mbtn" data-pa="leave" style="justify-content:center">Leave game</button></div></main>` : joinHTML();
  const v = P.view, g = v.game;
  const body = { lobby: lobbyBody, pass: passBody, clues: cluesBody, table: tableBody, vote: voteBody, tievote: tieVoteBody, reveal: revealBody, guess: guessBody, flip: flipBody, score: scoreBody, over: scoreBody, ended: endedBody }[v.phase]?.(v) || '';
  const dock = morePillHtml({ label: 'Menu', act: 'pmenu' }) + (v.phase === 'ended' ? `<button class="next" data-pa="leave">The Odd Card home</button>` : dockFor(v)); // the menu pill rides above Next
  const bar = `<div class="bar">${g ? `<span class="pill gold">Round ${g.round}</span>${g.play === 'deal' ? '<span class="pill">Deal only</span>' : `<span class="pill">First to ${g.target}</span>`}` : `<span class="pill gold">Room ${esc(v.code)}</span>`}${P.conn ? '' : '<span class="pill">Reconnecting…</span>'}</div>`;
  return `<main id="main" class="wrap" data-phase="${v.phase}">${bar}<div class="screen">${P.err && v.phase !== 'lobby' ? err() : ''}${body}${v.phase === 'lobby' ? err() : ''}</div>${dock ? `<div class="dock">${dock}</div>` : ''}</main>`;
}

export function menuSheet() {
  const v = P?.view, host = v && isHost(v) && v.phase !== 'ended';
  const conf = P.confirmRestart ? `<div class="confirm"><p>Restart the game for everyone? You all go back to the lobby with the same players and settings. Scores will be lost.</p><div class="row2"><button class="mbtn danger" data-pa="restartYes">Restart game</button><button class="mbtn" data-pa="restartNo">Keep playing</button></div></div>` : P.confirmEnd ? `<div class="confirm"><p>End the game for everyone? Scores will be lost.</p><div class="row2"><button class="mbtn danger" data-pa="endYes">End game</button><button class="mbtn" data-pa="endNo">Keep playing</button></div></div>` : '';
  return `<h2>Menu</h2><div class="menu"><button class="mbtn" data-act="faq">Rules &amp; FAQ</button><button class="mbtn" data-act="seating">Seat order</button><button class="mbtn" data-act="settings">Settings</button>
    ${host ? '<button class="mbtn" data-pa="restartAsk">Restart game</button><button class="mbtn danger" data-pa="endAsk">End game</button>' : ''}<button class="mbtn" data-pa="leave">Leave game</button></div>${conf}
    <button class="mbtn" style="margin-top:14px;justify-content:center" data-act="close">Close</button>`;
}

// Seat order, open from the menu in any phase. The Host gets the up and down buttons; everyone else reads the order.
export function seatingSheet() {
  const v = P?.view;
  if (!v || !v.players.length) return '<h2>Seat order</h2><p class="note">No game yet.</p><button class="mbtn" style="margin-top:14px;justify-content:center" data-act="seatingback">Back</button>';
  const host = isHost(v) && v.phase !== 'ended';
  return `<h2>Seat order</h2>${host ? helpHTML('pl-help-sheet', 'Clue turns go round the table in this order. Move people to match how everyone is sitting.', 'The player whose turn it is keeps their turn. Clues already given stand, and players who have not had their turn this lap follow the new order.', 'seat order') : '<p class="f-help">Clue turns go round the table in this order. Only the Host can change it.</p>'}
    <div class="sbody">${seatingHTML(v.players, { attr: host ? 'data-pa="seatmove"' : '', who: v.me.id })}</div>
    <button class="mbtn" style="margin-top:14px;justify-content:center" data-act="seatingback">Back</button>`;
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

// ---- QR: Fullscreen API with a full-viewport overlay fallback (iPhone Safari) --------
function toggleFullscreen(el) {
  if (document.fullscreenElement === el) { document.exitFullscreen?.(); return; }
  if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.add('is-full'));
  else el.classList.add('is-full');
}
export function showQr() {
  const v = P.view, link = joinUrl(location.origin, v.code);
  let el = document.getElementById('qrfs');
  if (!el) {
    el = Object.assign(document.createElement('div'), { id: 'qrfs', role: 'dialog', tabIndex: 0 });
    el.setAttribute('aria-label', 'Join QR code. Tap to close.');
    const close = () => { if (document.fullscreenElement === el) document.exitFullscreen?.(); el.hidden = true; el.classList.remove('is-full'); };
    el.addEventListener('click', close);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) el.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) close(); });
    document.body.append(el);
  }
  el.innerHTML = `${qrSvg(link, `QR code to join room ${v.code}`)}<p class="qr-code">${esc(v.code)}</p><p class="qr-hint">Tap to close</p>`;
  el.hidden = false; el.classList.add('is-full');
  toggleFullscreen(el);
}

// ---- events ------------------------------------------------------------------
const A = {
  exit: () => exit(),
  leave: () => leave(),
  join: joinRoom,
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
  restartAsk: () => { P.confirmRestart = true; deps.render(); },
  restartNo: () => { P.confirmRestart = false; deps.render(); },
  restartYes: () => { P.confirmRestart = false; send({ type: 'restart' }); deps.closeSheet(); },
  endAsk: () => { P.confirmEnd = true; deps.render(); },
  endNo: () => { P.confirmEnd = false; deps.render(); },
  endYes: () => { P.confirmEnd = false; send({ type: 'end' }); deps.closeSheet(); },
  qrfull: showQr,
  copy: async () => { try { await navigator.clipboard.writeText(joinUrl(location.origin, P.view.code)); flash('Link copied.'); } catch { flash('Couldn’t copy the link. Select it and copy by hand.'); } },
};

document.addEventListener('click', e => {
  if (!P) return;
  const el = e.target.closest('[data-pa]');
  if (el && A[el.dataset.pa]) { e.preventDefault(); A[el.dataset.pa](el); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (P && t.matches?.('[data-pin]')) P[t.dataset.pin] = t.dataset.pin === 'codeInput' ? t.value.toUpperCase().replace(/[^A-Z]/g, '') : t.value;
});
document.addEventListener('keydown', e => {
  if (P && e.key === 'Enter' && e.target.matches?.('[data-pin]')) {
    if (P.step === 'entry') joinRoom();
    else if (P.step === 'join') joinRoom();
    else if (e.target.dataset.pin === 'guess') A.guess();
  }
});
// A screen update that arrived while a card was held waits for the finger to lift.
['pointerup', 'pointercancel', 'keyup'].forEach(t => addEventListener(t, () => { if (P?.deferred) { P.deferred = false; setTimeout(deps.render, 0); } }));
export const resetMenu = () => { if (P) { P.confirmEnd = false; P.confirmRestart = false; } };
export function markRevealed(key) {
  if (!P) return;
  if (key === 'local') { P.revealedLocal = true; document.querySelectorAll('.dock [data-pa="localReady"]').forEach(b => { b.disabled = false; }); return; }
  if (key !== 'me' || P.revealed) return;
  P.revealed = true;
  document.querySelectorAll('.dock [data-pa="ready"], .dock [data-pa="begin"]').forEach(b => { b.disabled = false; });
}
export const defer = () => { if (P) P.deferred = true; };

// ---- the Host's setup carousel (setup.js) runs on top of a room in the lobby -------------------------------
// status: 'off' (no room, play with One phone), 'connecting', 'ready'. players come from the room, so phones that join show up live.
export function setupInfo() {
  if (!P?.setup) return { status: 'off', error: setupFail, code: null, players: [], me: null };
  const v = P.view;
  if (!v) return { status: 'connecting', error: P.err, code: P.code, players: [], me: null };
  return { status: 'ready', error: P.err, code: v.code, players: v.players, me: v.me.id, link: joinUrl(location.origin, v.code), settings: v.settings };
}
export async function openSetup(hostName) {
  if (P) return;
  setupFail = '';
  P = fresh({ setup: true, name: hostName, step: 'room', wait: true });
  deps.render();
  try {
    const res = await fetch('/api/create', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    if (!P?.setup) return;
    store.set(K.host(data.code), data.hostKey);
    P.code = data.code; P.wait = false;
    sendJoin();
  } catch (e) { P = null; setupFail = navigator.onLine === false ? 'You’re offline.' : 'Couldn’t reach the server.'; deps.render(); }
}
// A refresh in the middle of setup: go back into the same room with the stored seat.
export function resumeSetup(code) { P = fresh({ code, step: 'room', setup: true }); connect(); }
export const resetSetupFail = () => { setupFail = ''; };
// Make the room's local seats match `want` (names on this phone, not counting the Host).
export function syncLocals(want) {
  const v = P?.view;
  if (!P?.setup || !v || v.phase !== 'lobby' || !v.me.host || ws?.readyState !== 1) return;
  const have = v.players.filter(p => p.local), key = n => n.toLowerCase(), now = Date.now();
  const wanted = new Set(want.map(key));
  for (const p of have) if (!wanted.has(key(p.name))) send({ type: 'kick', id: p.id });
  for (const n of want) if (!have.some(p => key(p.name) === key(n)) && !(P.sent[key(n)] > now - 3000)) { P.sent[key(n)] = now; send({ type: 'addLocal', name: n }); }
}
export const kickPlayer = id => send({ type: 'kick', id });
// Put the room's seat order in line with the names in the order the setup shows them. Sends the whole order, so sending it twice is harmless.
export function syncSeating(names) {
  const v = P?.view;
  if (!P?.setup || !v || v.phase !== 'lobby' || !v.me.host || ws?.readyState !== 1) return;
  const key = n => n.toLowerCase(), byName = new Map(v.players.map(p => [key(p.name), p.id]));
  const want = [...new Set(names.map(n => byName.get(key(n))).filter(Boolean))];
  const order = [...want, ...v.players.map(p => p.id).filter(id => !want.includes(id))];
  if (order.every((id, i) => id === v.players[i].id)) return;
  const k = order.join(','); if (P.seatsSent?.key === k && Date.now() - P.seatsSent.at < 2000) return;
  P.seatsSent = { key: k, at: Date.now() };
  send({ type: 'setSeats', order });
}
export const applySettings = st => {
  const v = P?.view, key = `${st.mode}:${st.target}:${st.laps}:${st.play}`;
  if (!v || v.phase !== 'lobby' || ws?.readyState !== 1 || ['mode', 'target', 'laps', 'play'].every(k => v.settings[k] === st[k])) return;
  if (P.settingsSent?.key === key && Date.now() - P.settingsSent.at < 2000) return;
  P.settingsSent = { key, at: Date.now() };
  send({ type: 'settings', mode: st.mode, target: st.target, laps: st.laps, play: st.play });
};
// Hand the room to the play screens. The next view (phase 'pass') takes over the page.
export function startRoom(st) {
  if (!P || P.starting) return;
  if (ws?.readyState !== 1) return send({ type: 'start' }); // not connected: send() says so, and Start round stays tappable
  // Setup stays on screen until the room says the game is running (onView hands over), so the empty lobby never flashes between them.
  send({ type: 'start', ...(st ? { settings: { mode: st.mode, target: st.target, laps: st.laps, play: st.play } } : {}) }); P.starting = true;
  try { history.replaceState(null, '', `?room=${P.code}`); } catch { /* sandboxed */ }
  deps.render();
}
export function endSetup() { if (P?.setup) { const h = P.code; if (h) { send({ type: 'end' }); } leave(); } }
export const inSetup = () => !!P?.setup;
