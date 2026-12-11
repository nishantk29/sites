// Brass Wallet client. One view of the table for every phone: pass-and-play on one phone (saved in localStorage, no room),
// or a room where each seat is on this phone or on its own phone. The reducer in table.js runs here (local) or in the Room.
import './icons.js';
import * as R from './rules.js';
import { newTable, reduce, viewFor, scoreTotal, midStamper, fixMessage, describeTable } from './table.js';
import { TAKEOVER_MS, takeoverBar } from './room.js';
import { joinUrl } from './qr.js';
import { wakeReconnect } from './wake.js';
import * as device from '../rooms/device.js';
import { settingsPanel } from '../rooms/lobby.js';
import { h, hostStep, joinStep, lobbyView, codeCard, MSG } from '../rooms/views.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet, confirmSheet } from './play.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { guardLeave } from './play.js';

const PREFS = ['fx', 'buzz', 'awake']; // no timers here, so no sound setting

const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Host's note under the wallet about seats on other phones: "Cal plays on their own phone." / "Cal, Dee and Eve play on their own phones."
const remoteNote = (names) => `<p class="xs tint">${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]} ${names.length === 1 ? 'plays on their own phone. Tap their name' : 'play on their own phones. Tap their names'} to see or fix their wallet.</p>`;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
// The one-phone table: saved after every move (kit savedGame), 3 days not 12 hours, because a Brass game can run long.
// A table an older version saved under brass.local moves over once.
const saved = savedGame({ key: 'brass-wallet', version: 1, maxAgeMs: 3 * 24 * 60 * 60 * 1000 });
const K = { local: 'brass.local', last: 'brass.last', host: (c) => `brass.host.${c}`, seat: (c) => `brass.seat.${c}`, name: 'brass.name', sel: 'brass.sel', paused: 'brass.paused' };
const icon = (id, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const ordinal = (n) => ['1st', '2nd', '3rd', '4th'][n - 1] || `${n}th`;
const clock = (t) => { const d = new Date(t); const m = String(d.getMinutes()).padStart(2, '0'); return `${d.getHours() % 12 || 12}:${m}`; };
const money = R.fmtMoney;

// ---- state -------------------------------------------------------------------------------------------------------------
const A = { page: 'start', mode: null, code: '', view: null, sel: null, sheet: null, conn: false, lobby: null, err: '', flash: '', draft: {}, busy: false, got: 0, pendingName: null, linkCode: '' };
let T = null; // local table (pass-and-play)
let ws = null, timer = null, tries = 0, stopWake = null, wanted = false, hostSeated = false, gotOpen = false;
let settings = null; // the open phone-settings sheet, refilled when the room sends a new view

const seatOf = (id) => A.view?.seats.find((s) => s.id === id);
const me = () => A.view?.me;
const colourCss = (s) => R.colourOf(s.colour).css;
const tok = (s, cls = 'xs') => `<span class="tok ${cls}" style="--tok-bg:${colourCss(s)};--tok-rim:${colourCss(s)}"></span>`;
const canControl = (s) => !!s && ((me().host && s.where === 'local') || me().seatId === s.id);

function flash(msg) { A.flash = msg; render(); clearTimeout(flash.t); flash.t = setTimeout(() => { A.flash = ''; render(); }, 4500); }

// ---- transport ---------------------------------------------------------------------------------------------------------
function saveLocal() { saved.save(T); }
function migrateLocal() {
  const old = store.get(K.local); if (!old) return;
  if (!saved.has()) { try { saved.save(JSON.parse(old)); } catch { /* unreadable: drop it */ } }
  store.del(K.local);
}
function localView() { A.view = viewFor(T, { host: true }); }
// Each change carries a message id, so the table applies it once (see midStamper in table.js).
const newMid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('');
const stampMid = midStamper({ newMid });
function send(msg) {
  msg = stampMid(msg);
  if (A.mode === 'local') {
    const r = reduce(T, { host: true }, msg, Math.random, Date.now());
    if (r.error) { flash(r.error); return r; }
    const was = A.view?.phase; saveLocal(); localView();
    if (was === 'setup' && A.view.phase === 'turns') A.sel = defaultSeat()?.id; // first in the turn order
    if (A.sel) store.set(K.sel, A.sel);
    render(); return r;
  }
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); else flash('You’re offline. Reconnecting…');
  return null;
}
function closeSocket() { clearTimeout(timer); if (ws) { ws.onclose = null; try { ws.close(); } catch { /* closed */ } ws = null; } }
function connect() {
  closeSocket();
  const code = A.code;
  const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
  ws = s;
  s.onopen = () => {
    tries = 0; A.conn = true; gotOpen = true;
    const hostKey = store.get(K.host(code));
    const seat = (() => { try { return JSON.parse(store.get(K.seat(code)) || 'null'); } catch { return null; } })();
    if (hostKey) s.send(JSON.stringify({ type: 'hello', hostKey }));
    else if (seat) s.send(JSON.stringify({ type: 'hello', ...seat }));
    else s.send(JSON.stringify({ type: 'hello' }));
    render();
  };
  s.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (s !== ws) return;
    if (m.type === 'view') onView(m.view);
    else if (m.type === 'lobby') onLobby(m);
    else if (m.type === 'joined') { store.set(K.seat(code), JSON.stringify({ seatId: m.seatId, token: m.token })); store.set(K.last, code); A.err = ''; A.pendingName = null; }
    else if (m.type === 'host') { store.set(K.host(code), m.hostKey); store.del(K.seat(code)); flash('You’re the Host now. The seats from the Host phone are on this phone.'); }
    else if (m.type === 'error') onError(m.error);
    else if (m.type === 'fatal') {
      if (m.clear) { store.del(K.seat(code)); store.del(K.host(code)); }
      leaveRoom(m.error);
    }
  };
  s.onclose = () => {
    if (s !== ws || !wanted) return; A.conn = false;
    if (!gotOpen && tries >= 3) { leaveRoom(MSG.notFound(code)); return; } // never got in: the room is gone
    render(); timer = setTimeout(connect, Math.min(8000, 400 * 2 ** tries++)); };
}
// What the table said about itself before this phone sat down: who is in, and which seats are open.
// A name typed on the join step sits at the table straight away, unless a seat is open (then the phone picks one).
function onLobby(m) {
  A.lobby = m;
  if (A.pendingName != null && !m.open.length) {
    if (m.started) return backToJoin(MSG.started);
    return doJoin(undefined, A.pendingName);
  }
  if (m.started && !m.open.length) return backToJoin(MSG.started);
  if (A.pendingName != null) { A.draft.name = A.pendingName; A.pendingName = null; }
  if (A.page === 'help') render(); else { A.page = 'join'; render(); }
}
function onError(error) {
  if (A.pendingName != null) return backToJoin(error); // the table would not seat the name typed on the join step (full, started)
  if (A.page === 'join') { A.err = error; return render(); }
  flash(error);
}
// Back to the join step with a message (the room is not found, full or started): the socket is dropped.
function backToJoin(error) {
  wanted = false; closeSocket(); A.mode = null; A.conn = false; A.pendingName = null; A.err = error; A.busy = false;
  A.page = 'joinstep';
  render();
}
function openRoom(code) {
  A.mode = 'room'; A.code = code; wanted = true; hostSeated = false; A.conn = false; gotOpen = false;
  if (!stopWake) stopWake = wakeReconnect({ getSocket: () => ws, isStopped: () => !wanted, reconnect: () => { clearTimeout(timer); tries = 0; connect(); } });
  connect();
}
// Leave game on a player's own phone: tell the table first so the seat opens (they or someone else can take it), then
// forget the seat token, which no longer works. The Host phone just goes; a player can take over after TAKEOVER_MS.
function leaveTable() {
  const m = A.view?.me;
  if (A.mode === 'room' && m && !m.host && m.seatId && ws && ws.readyState === 1) {
    ws.send(JSON.stringify(stampMid({ type: 'leave' })));
    store.del(K.seat(A.code));
  }
  return leaveRoom();
}
async function leaveRoom(error = '') {
  wanted = false; closeSocket(); A.mode = null; A.view = null; A.err = error; A.conn = false; A.pendingName = null; T = null; store.del(K.last); store.del(K.paused);
  A.sheet = null;
  await resetHistory();
  A.page = 'start';
  try { history.replaceState(history.state, '', '/'); } catch { /* sandboxed */ }
  device.awake(false);
  render();
}
// The seat whose turn it is: the first seat in the turn order that hasn't ended its turn.
const turnOf = (v) => (v?.phase === 'turns' ? v.order.find((id) => !v.seats.find((s) => s.id === id)?.done) ?? null : null);
function onView(v) {
  const was = A.view?.phase;
  // A short buzz when the turn comes to this player's own phone (the host phone holds every local seat, so it stays quiet).
  if (!v.me.host && v.me.seatId && turnOf(v) === v.me.seatId && turnOf(A.view) !== v.me.seatId) device.buzz([60, 40, 60]);
  A.view = v; A.got = Date.now(); A.err = ''; A.pendingName = null;
  if (!['table', 'log', 'help'].includes(A.page)) { A.page = 'table'; enter('table'); }
  if (me().host && v.seats.length === 0 && v.phase === 'setup' && !hostSeated) { hostSeated = true; send({ type: 'addSeat', name: store.get(K.name) || '', isHost: true }); }
  if (!A.sel || !seatOf(A.sel) || (was === 'setup' && v.phase === 'turns')) A.sel = defaultSeat()?.id ?? null;
  store.set(K.last, A.code); store.del(K.paused);
  render();
  settings?.refill?.();
}
function defaultSeat() {
  const v = A.view; if (!v) return null;
  if (!me().host) return seatOf(me().seatId) || v.seats[0];
  const cur = v.order.map(seatOf).find((s) => s && !s.done && s.where === 'local');
  return cur || v.seats.find((s) => s.where === 'local') || v.seats[0];
}

// Make a room: the Host's name is saved, the room is made, and the first view of it opens the table.
async function startTable(name) {
  if (A.busy) return; A.busy = true; A.err = ''; store.set(K.name, name); render();
  try {
    const res = await fetch('/api/create', { method: 'POST' });
    if (!res.ok) throw new Error('create');
    const { code, hostKey } = await res.json();
    store.set(K.host(code), hostKey);
    try { history.replaceState(history.state, '', `/?room=${code}`); } catch { /* sandboxed */ }
    A.busy = false; openRoom(code);
  } catch { A.busy = false; A.err = MSG.noRoom; render(); }
}
function startLocal(resume) {
  if (resume) T = saved.load(); else T = null;
  if (!T) { T = newTable(); reduce(T, { host: true }, { type: 'addSeat', name: store.get(K.name) || '', isHost: true }, Math.random, Date.now()); }
  A.mode = 'local'; A.code = ''; A.page = 'table'; A.sel = null; saveLocal(); localView(); A.sel = (resume && seatOf(store.get(K.sel))?.id) || defaultSeat()?.id;
  enter('table'); render();
}
// The join step: the code is checked, the name is kept, and the table seats it as soon as it answers (see onLobby).
async function joinCode(raw, name) {
  const code = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
  A.busy = true; A.err = ''; A.pendingName = name; store.set(K.name, name); render();
  try {
    const res = await fetch(`/api/room/${code}`);
    A.busy = false;
    if (!res.ok) { A.pendingName = null; A.err = MSG.notFound(code); return render(); }
  } catch { A.busy = false; A.pendingName = null; A.err = MSG.offline; return render(); }
  A.linkCode = A.linkCode && A.linkCode === code ? code : '';
  openRoom(code);
}

// ---- Back, history and leaving ------------------------------------------------------------------------------------------
// Every screen after home adds a history entry, and every open sheet holds one, so Back closes the sheet, then steps to the
// screen before; it never drops a table (kit backStack, js/play.js).
const stack = backStack({ onBack: (depth, screen) => backTo(depth, screen) });
let releasing = Promise.resolve(); // the history entry of a closing sheet is still going: wait before the next push or reset
const settled = () => releasing;
let sheetNow = null, release = null;
Object.defineProperty(A, 'sheet', {
  enumerable: true,
  get: () => sheetNow,
  set(v) {
    const was = !!sheetNow; sheetNow = v;
    if (v && !was) release = stack.layer(() => { release = null; sheetNow = null; render(); });
    else if (!v && was && release) { const r = release; release = null; releasing = r(); }
  },
});
async function resetHistory() { await settled(); await stack.reset(); }
// A screen the player opens: one history entry, so Back returns to the one before.
async function go(page) {
  if (page === A.page) return;
  await settled();
  stack.push(page); A.page = page; A.err = ''; render(); scrollTo(0, 0);
}
// A game's first screen: the history is reset to the page the game was opened on, so Back from it reaches home, never a blank page.
async function enter(page) { await resetHistory(); stack.push(page); }
const goBack = () => { if (stack.depth > 0) history.back(); else { A.page = A.view ? 'table' : 'start'; render(); } };
const SCREENS = { table: () => !!A.view, log: () => !!A.view, help: () => true, host: () => true, joinstep: () => true };
function backTo(depth, screen) {
  if (A.view && (!screen || depth === 0)) {
    // Back out of the table itself: a room stays open (its Menu opens), a one-phone table is saved and home offers it back.
    if (A.mode === 'room') { A.page = 'table'; stack.push('table'); render(); document.querySelector('.f-menu-btn')?.click(); return; }
    return goHome();
  }
  A.page = screen && SCREENS[screen]?.() ? screen : 'start'; A.err = ''; render();
}
// Kit sheets (the Menu, Settings, a confirm step) that the screen underneath no longer belongs to.
function closeKitSheets() { for (const d of document.querySelectorAll('dialog.f-sheet[open]')) { d.close(); d.remove(); } settings = null; }
// Home, keeping what home offers: a one-phone table (Resume) and a room this phone sits in (Rejoin; its seat is kept).
async function goHome() {
  if (A.mode === 'room' && A.code) store.set(K.paused, A.code);
  store.del(K.last);
  wanted = false; closeSocket(); clearTimeout(hostTimer);
  A.mode = null; A.view = null; A.err = ''; A.conn = false; A.pendingName = null; A.sheet = null; T = null;
  await resetHistory();
  closeKitSheets(); A.page = 'start';
  try { history.replaceState(history.state, '', '/'); } catch { /* sandboxed */ }
  device.awake(false);
  render();
}
// End the one-phone game: the table and its save go.
async function endLocal() {
  saved.clear(); store.del(K.sel); T = null; A.mode = null; A.view = null; A.sel = null; A.sheet = null;
  await resetHistory(); closeKitSheets(); A.page = 'start'; device.awake(false); render();
}
const askLeave = (o) => confirmSheet({ ...o, stack });
// The header logo and the Game Night link ask first while a table is open. The logo's own page is this page: it goes home in place.
const leaveWin = { location: { set href(u) { let same = false; try { same = new URL(u, location.href).origin === location.origin; } catch { /* odd link */ } if (same) goHome(); else location.href = u; } } };

// ---- take over as host --------------------------------------------------------------------------------------------------
// A player on their own phone sees this when the host phone drops. After a short wait they can take over: the seats on the
// host phone move to their phone, so the game keeps going.
let hostTimer = null;
function hostBar(v) {
  clearTimeout(hostTimer);
  if (A.mode !== 'room' || !v || v.hostAway == null) return '';
  const away = v.hostAway + (Date.now() - A.got);
  const bar = takeoverBar(v, away);
  if (bar === 'none') return '';
  if (bar === 'wait') {
    hostTimer = setTimeout(render, TAKEOVER_MS - away + 100);
    return `<div class="hostbar" role="status"><p>The Host’s phone has dropped. Waiting for it to come back.</p></div>`;
  }
  return `<div class="hostbar" role="status"><p>The Host’s phone has dropped. Take over to keep the game going on this phone.</p><button class="f-btn f-btn--secondary" data-act="claimHost">Take over as Host</button></div>`;
}

// ---- screens -----------------------------------------------------------------------------------------------------------
const dock = (inner) => (inner ? `<div class="dock">${inner}</div>` : '');
const tableDock = (inner = '') => dock(inner);
// The shared views are DOM nodes; this page is built from strings. A screen leaves a slot where a view goes, and render()
// swaps the node in after the markup is set.
let slots = {};
const slot = (id, make) => { slots[id] = make; return `<div data-slot="${id}"></div>`; };
// A screen's body: the lead pane (the thing at hand) and the side pane (the rest). They stack on a phone and sit side by
// side from 60rem wide, or on a phone held sideways (family.css .f-wrap).
const panes = (lead, side = '', cls = '') => `<main id="main" class="f-wrap${cls ? ` ${cls}` : ''}"><div class="f-pane f-pane--lead">${lead}</div><div class="f-pane f-pane--side">${side}</div></main>`;
// The title bar of a table screen. The Host menu (kit mountMenu) takes the slot at its end.
const barHtml = (title, sub, right = '', menu = true) => `<div class="bar"><div style="flex:1"><h1 class="disp">${esc(title)}</h1><p>${esc(sub)}</p></div>${right}${menu ? '<div class="bar-menu" data-menu-slot></div>' : ''}</div>`;

// The kit's home template (packages/game-kit/home.js): the hero and one action panel, placed like every other game.
// Entry actions in the standard order: Host a game, Join a game, Play on one phone. A saved table (or a room this phone left
// through Game home) is offered first, as Resume. How to play lives on /help, behind the top bar's help icon.
function pausedRoom() {
  const code = store.get(K.paused);
  return code && (store.get(K.host(code)) || store.get(K.seat(code))) ? code : null;
}
function startScreen() {
  const table = saved.load();
  const room = pausedRoom();
  const resumes = [
    table ? resumeAction(saved, { label: 'Resume game', note: describeTable(table) }) : null,
    room ? { label: `Rejoin room ${room}`, act: 'rejoin', note: 'Back to your seat at the table.' } : null,
  ].filter(Boolean);
  const hostAct = { label: 'Host a game', act: 'host', note: 'Make a room with a code. Players join on their own phones.' };
  return homeHtml({
    title: 'Brass Wallet',
    tagline: 'Keeps the money straight for your Brass: Birmingham game. The board can stay on the table.',
    players: `For ${R.MIN_PLAYERS} to ${R.MAX_PLAYERS} players. Everyone starts with £${R.START_MONEY} and no income.`,
    mascot: MASCOT,
    primary: resumes[0] || hostAct,
    secondary: [...resumes.slice(1), ...(resumes.length ? [hostAct] : []),
      { label: 'Join a game', act: 'joinstep', note: 'Type the room code from the Host’s screen.' },
      { label: 'Play on one phone', act: 'local', note: 'No internet needed. The table is saved on this phone.' }],
  });
}

// Host a game: one card, "Your name" (Enter submits, in Safari too).
function hostPage() {
  return panes(slot('host', () => hostStep({ name: store.get(K.name) || '', busy: A.busy, error: A.err,
    note: 'Players join on their own phones. You can also add seats on this phone.', onSubmit: (n) => startTable(n), onBack: goBack })), '', 'rm-entrypage');
}
// Join a game: the room code (from the link, then only the name) and your name.
function joinPage() {
  return panes(slot('join', () => joinStep({ code: A.linkCode || null, codeValue: A.draft.code || '', name: store.get(K.name) || '', busy: A.busy, error: A.err, codeLen: 4,
    onSubmit: (c, n) => joinCode(c, n), onBack: goBack })), '', 'rm-entrypage');
}
// The table has open seats (a player left, or the Host opened one for a phone): pick one, or sit at a new seat.
function joinScreen() {
  const l = A.lobby || {};
  const open = l.open || [];
  return `${barHtml('Join table ' + A.code, l.started ? 'The game has started' : 'Take an open seat or pick a name', '', false)}
${panes(`${open.length ? `<section><p class="grp">Take an open seat</p><ul class="rows">${open.map((o) => `<li><button class="rowmain" data-act="claim" data-seat="${o.id}"><span class="t"><b>${esc(o.name)}</b><span>Open seat</span></span></button></li>`).join('')}</ul></section>` : ''}
 ${!l.started ? `<form data-form="name" style="display:grid;gap:var(--s2)"><label class="grp" for="nm">Your name</label><input id="nm" class="well" maxlength="${R.NAME_MAX}" autocomplete="off" value="${esc(A.draft.name ?? store.get(K.name) ?? '')}" data-in="name" placeholder="Your name"></form>` : ''}
 ${A.err ? `<p class="why err-text" role="alert">${esc(A.err)}</p>` : ''}`,
 `<button class="f-btn f-btn--secondary" data-act="home">Back</button>`)}${!l.started ? dock(`<button class="f-btn f-btn--primary" data-act="join">Join</button>`) : ''}`;
}
// Getting back into a room after a reload or Game home.
function waitScreen() {
  return `${barHtml('Back to the table', `Room ${A.code}`, '', false)}${panes(`<p class="sm" role="status">${A.conn ? 'Connected. Getting your seat.' : MSG.lost}</p>`, `<button class="f-btn f-btn--secondary" data-act="home">Game home</button>`)}`;
}

const seatColour = (s) => R.colourOf(s.colour);
// One row of the lobby: the colour, and for the Host the seat's options (rename, colour, move, remove).
function seatControls(s, host) {
  const c = seatColour(s);
  const frag = document.createDocumentFragment();
  frag.append(h('span', { class: 'tok xs', 'data-colour': s.colour, title: c.label, style: `--tok-bg:${c.css};--tok-rim:${c.css}` }));
  if (host) frag.append(h('button', { type: 'button', class: 'f-btn f-btn--secondary rm-remove', 'data-act': 'menu', 'data-seat': s.id, 'aria-label': `Seat options for ${s.name}` }, 'Edit'));
  return frag;
}
// The lobby: the shared code card, the players, Start. Used by the Host and by every player waiting for the start.
function setupScreen(v) {
  const m = me(); const n = v.seats.length; const room = A.mode === 'room';
  const open = v.seats.find((s) => s.open);
  const mine = (s) => (m.host ? s.where === 'local' : s.id === m.seatId);
  const players = v.seats.map((s) => ({ id: s.id, name: s.name, host: room && s.host, me: room && mine(s), away: s.where === 'remote' && !s.open && !s.online, tag: s.open ? 'Open seat' : null, node: seatControls(s, m.host) }));
  const add = m.host ? h('div', { class: 'rm-add' },
    n < R.MAX_PLAYERS ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-act': 'addSeat' }, 'Add a seat on this phone') : null,
    h('p', { class: 'rm-note' }, room ? 'Pick colours if you like. The first turn order is random.' : 'This table lives on this phone. No code needed. Pick colours if you like. The first turn order is random.')) : null;
  const leaveBody = !room ? 'The table on this phone is deleted.' : m.host ? 'The table stays open for the other phones, and a player can take over as Host.' : 'Your seat opens for someone else.';
  const view = lobbyView({
    code: v.code, url: v.code ? joinUrl(location.origin, v.code) : '', gameName: 'Brass Wallet', players, min: R.MIN_PLAYERS, max: R.MAX_PLAYERS, isHost: m.host,
    reason: open ? `${open.name}’s seat is still open. Remove it or give it to a phone.` : null, settings: add,
    startLabel: 'Start the canal era', onStart: () => send({ type: 'start' }), onLeave: () => (room ? leaveTable() : endLocal()),
    after: [settingsPanel({ only: PREFS }), h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-act': 'help' }, 'How to play')],
    showCode: !!v.code, countLabel: `Players (${n} of ${R.MAX_PLAYERS})`, askFn: (o) => askLeave({ ...o, title: 'Leave this game?', body: leaveBody }),
  });
  // one phone: no code card, so one centred column; a room: the code on the left and what you act on on the right
  return panes(slot('lead', () => view.querySelector('.rm-lead')), slot('side', () => view.querySelector('.rm-side')), `rm lobby${v.code ? '' : ' rm-entrypage'}`);
}

const eraName = (v) => (v.era === 'canal' ? 'Canal era' : 'Rail era');
const actsHtml = (v, s, ctl) => {
  const dots = Array.from({ length: v.maxActions }, (_, i) => `<i class="${i < s.actions ? 'u' : ''}"></i>`).join('');
  const label = s.actions >= v.maxActions ? `All ${v.maxActions} actions used` : `Action ${Math.min(s.actions + 1, v.maxActions)} of ${v.maxActions}`;
  return ctl && v.phase === 'turns' && !s.done
    ? `<button class="acts" data-act="action" data-seat="${s.id}" aria-label="${label}. Tap to count an action.">${dots}${label}</button>`
    : `<span class="acts">${dots}${s.done ? 'Turn ended' : label}</span>`;
};
function coinsHtml(v, s) {
  const c = (cls, face, label, act, extra = '') => `<button class="cn" data-act="${act}" data-seat="${s.id}" ${extra}><span class="coin ${cls}"><span>${face}</span></span>${label}</button>`;
  const links = v.era === 'canal'
    ? c('cu', '£' + R.CANAL_COST, 'Canal link', 'spend', `data-amount="${R.CANAL_COST}" data-kind="canal"`)
    : c('cu', '£' + R.RAIL_COST, 'Rail link', 'spend', `data-amount="${R.RAIL_COST}" data-kind="rail"`) + c('cu', '£' + R.DOUBLE_RAIL_COST, 'Two rail links', 'spend', `data-amount="${R.DOUBLE_RAIL_COST}" data-kind="rail2"`);
  return `<div class="coins">${links}${c('cu', '£…', 'Other cost', 'other')}${c('', '+' + R.LOAN_AMOUNT, 'Take a loan', 'loan')}${c('', '+' + R.MERCHANT_BONUS_MONEY, 'Warrington bonus', 'merchant')}</div>
<div style="display:flex;gap:var(--s5);flex-wrap:wrap"><button class="link" data-act="incomeSheet" data-seat="${s.id}">${icon('up', 'sm')}Change income</button><button class="link" data-act="vpSheet" data-seat="${s.id}">${icon('star', 'sm')}Add VP</button><button class="link" data-act="oxford" data-seat="${s.id}">${icon('up', 'sm')}Oxford bonus: income +${R.MERCHANT_BONUS_SPACES} spaces</button></div>`;
}
function logRows(v, filterId, limit) {
  const rows = v.log.filter((l) => !filterId || l.seat === filterId).slice(0, limit);
  return rows.length ? rows.map((l) => `<p class="lg-row${/fixed/.test(l.text) ? ' fix' : ''}"><time>${clock(l.t)}</time><span>${esc(l.text)}</span></p>`).join('') : `<p class="lg-row">No changes yet.</p>`;
}

function walletScreen(v) {
  const m = me(); const s = seatOf(A.sel) || defaultSeat();
  const ctl = canControl(s);
  const pos = v.order.indexOf(s.id) + 1;
  const own = m.seatId === s.id;
  const title = `${eraName(v)}, round ${v.round} of ${v.rounds}`;
  const sub = m.host ? (v.code ? `Room ${v.code}` : 'On this phone only') : `${s.name}, ${R.colourOf(s.colour).label.toLowerCase()}. You go ${ordinal(pos)}.`;
  const head = barHtml(title, sub, m.host ? '' : actsHtml(v, s, ctl)); // host: the table log is in the Menu
  const chips = m.host ? `<nav class="seats" aria-label="Wallets">${v.seats.map((x) => `<button class="seat${x.id === s.id ? ' on' : ''}${x.where === 'remote' ? ' rem' : ''}" style="--c:${colourCss(x)}" data-act="pick" data-seat="${x.id}"${x.id === s.id ? ' aria-current="true"' : ''}><i></i>${esc(x.name)}</button>`).join('')}</nav>` : '';
  const where = s.where === 'local' ? (m.host ? ', on this phone' : '') : ', on their phone';
  const label = own ? `${esc(s.name)}’s money` : `${esc(s.name)}’s money${where}`;
  const acts = m.host ? actsHtml(v, s, ctl) : '';
  const stats = `<div class="sub2" style="margin-top:var(--s3)"><span>Spent <b>${money(s.spent)}</b></span><span>Income <b>${money(s.level)}</b></span><span>Loans <b>${s.loans}</b></span><span>VP <b>${s.vp}</b></span></div>`;
  // A shortfall from income waits on the wallet until it is settled: tiles first, then VP (RULES.md, Turn order and income).
  const owed = s.owed && (ctl || m.host)
    ? `<section class="f-box" style="display:grid;gap:var(--s2)"><p class="sm"><b>${esc(s.name)} is ${money(s.owed)} short from income.</b> Sell industry tiles at the board for half their cost, rounded down. Each £1 still owed costs 1 VP.</p><button class="f-btn f-btn--secondary" data-act="shortSheet" data-seat="${s.id}">Settle the shortfall</button></section>` : '';
  const below = ctl ? owed + coinsHtml(v, s)
    : owed + `<p class="xs tint">${esc(s.name)} plays on their own phone. ${m.host ? 'You can see and fix their wallet.' : ''}</p>`;
  const rowLabel = m.host ? `<p class="sm tint" style="display:flex;justify-content:space-between;align-items:center;min-height:44px">${label} ${acts}</p>` : `<p class="sm tint">${label}</p>`;
  const hostLinks = m.host ? `<p class="sm" style="display:flex;gap:var(--s5);flex-wrap:wrap"><button class="link" data-act="fixSheet" data-seat="${s.id}">${icon('pen', 'sm')}Fix wallet</button>${s.where === 'remote' && R.ALLOW_SEAT_TAKEOVER ? `<button class="link" data-act="takeSheet" data-seat="${s.id}">Move to this phone</button>` : ''}${A.mode === 'room' && s.where === 'remote' && !s.open && s.online ? `<button class="link" data-act="handoverSheet" data-seat="${s.id}">Make them the Host</button>` : ''}</p>` : '';
  const ledger = `<section class="ledger" style="padding:var(--s2) 0"><p class="lg-row" style="font-weight:600;align-items:center">${esc(s.name)}’s log${s.canUndo && (ctl || m.host) ? `<button class="link" style="margin-left:auto" data-act="undo" data-seat="${s.id}">Undo last change</button>` : ''}</p>${logRows(v, s.id, 4)}</section>`;
  let dockHtml = '';
  if (ctl && v.phase === 'turns') {
    const waiting = v.seats.filter((x) => !x.done && x.id !== s.id);
    dockHtml = s.done
      ? `<p class="why" id="why">${esc(s.name)} ended their turn. ${waiting.length ? 'Waiting for ' + waiting.map((x) => esc(x.name)).join(', ') + '.' : ''} ${m.host ? '<button class="link" data-act="endRound">End the round now</button>' : ''}</p><button class="f-btn f-btn--primary" disabled aria-describedby="why">Turn ended</button>`
      : `<button class="f-btn f-btn--primary" data-act="endTurn" data-seat="${s.id}">${own ? 'End my turn' : `End ${esc(s.name)}’s turn`}</button>`;
  } else if (m.host && v.phase === 'turns') dockHtml = `<p class="why">${esc(s.name)} ends their turn on their own phone. <button class="link" data-act="endRound">End the round now</button></p>`;
  return `${head}${chips}${panes(`<section>${rowLabel}<p class="bal" aria-label="Money ${money(s.money)}">${money(s.money)}</p>${stats}</section>${below}`, `${hostLinks}${ledger}${m.host && v.seats.some((x) => x.where === 'remote') ? remoteNote(v.seats.filter((x) => x.where === 'remote').map((x) => esc(x.name))) : ''}`)}${tableDock(dockHtml)}`;
}

function roundScreen(v) {
  const m = me(); const last = v.round === v.rounds; const lastGame = last && v.era === 'rail';
  const order = v.nextOrder.map(seatOf);
  const note = (s, i) => { const prev = order[i - 1]; const tie = prev && prev.spent === s.spent; return `spent ${money(s.spent)}${tie ? ', tie kept' : ''}`; };
  const plan = Object.fromEntries(v.plan.map((p) => [p.id, p]));
  const cell = (s) => { const p = plan[s.id]; if (lastGame) return 'no income'; return p.level >= 0 ? `+${money(p.level)}` : `pays ${money(-p.level)}${p.short ? `, short ${money(p.short)}` : ''}`; };
  const cta = lastGame ? 'Score the game' : last ? `Pay income, score the ${v.era} era` : `Pay income, start round ${v.round + 1}`;
  return `${barHtml(`End of round ${v.round}`, `${eraName(v)}, ${v.rounds - v.round} round${v.rounds - v.round === 1 ? '' : 's'} left`)}
${panes(`<section><h2 class="disp" style="font-size:var(--xl)">Next round’s order</h2><p class="sm tint" style="margin:6px 0 var(--s3)">Least spent goes first. Ties keep the current order.</p>
 <ol class="rows">${order.map((s, i) => `<li><span class="disp num" style="font-size:var(--xl);width:28px">${i + 1}</span>${tok(s)}<span class="t"><b>${esc(s.name)}</b></span><span class="tint sm">${note(s, i)}</span></li>`).join('')}</ol></section>`,
 `<section class="ledger" style="padding:var(--s2) 0"><p class="lg-row" style="font-weight:600">Income</p>${v.seats.map((s) => `<p class="lg-row" style="justify-content:space-between"><span>${esc(s.name)}</span><b style="font-variant-numeric:tabular-nums">${cell(s)}</b></p>`).join('')}
 <p class="lg-row" style="font-size:var(--xs);color:var(--tint)">${lastGame ? 'This was the last round, so no income is paid. ' : ''}Can’t pay? Sell an industry tile for half its cost, rounded down. If that’s still not enough, lose 1 VP for each £1 short.</p></section>`)}${tableDock(m.host ? `<button class="f-btn f-btn--primary" data-act="collect">${cta}</button>` : `<p class="why" id="why">The Host closes the round.</p><button class="f-btn f-btn--primary" disabled aria-describedby="why">${cta}</button>`)}`;
}

function scoringScreen(v) {
  const m = me(); const canal = v.era === 'canal';
  const missing = v.seats.find((s) => scoreTotal(v.scores[s.id]) === null);
  const cell = (s, k) => { const val = v.scores[s.id][k]; return m.host ? `<input inputmode="numeric" pattern="[0-9]*" value="${val ?? ''}" aria-label="${esc(s.name)} ${k}" data-in="score" data-seat="${s.id}" data-k="${k}" id="sc-${s.id}-${k}">` : `${val ?? '…'}`; };
  const name = (s) => (m.host ? `<button class="link" data-act="fixSheet" data-seat="${s.id}" aria-label="Fix ${esc(s.name)}’s wallet">${esc(s.name)}</button>` : esc(s.name));
  const rows = v.seats.map((s) => { const t = scoreTotal(v.scores[s.id]); return `<tr><td style="display:flex;align-items:center;gap:8px;min-height:56px">${tok(s)}${name(s)}</td><td>${cell(s, 'links')}</td><td>${cell(s, 'tiles')}</td><td><b>${t ?? '…'}</b></td></tr>`; }).join('');
  const why = missing ? `Type ${esc(missing.name)}’s totals to continue.` : '';
  return `${barHtml(`End of the ${v.era} era`, 'Count on the board, then type the totals')}
${panes(`<div class="ledger" style="padding:var(--s2) var(--s3)"><table class="sc"><tr><th>Player</th><th>Links</th><th>Tiles</th><th>Total VP</th></tr>${rows}</table></div>`,
 `${canal ? `<section><h2 class="disp" style="font-size:var(--lg)">Before the rail era</h2><ol style="margin-top:var(--s2);display:grid;gap:6px" class="sm tint"><li>1. Score your canal links, then your flipped industry tiles.</li><li>2. Take every canal link and level 1 industry tile off the board.</li><li>3. Refill the merchant beer, shuffle the cards and draw 8 each.</li></ol></section>`
    : `<p class="sm tint">After this, the game is over. Most VP wins. Ties go to income first, then money.</p>`}
  ${m.host ? `<p class="xs tint">Tap a name to fix that wallet, or undo the last fix.</p>` : ''}`)}${tableDock(m.host ? `${why ? `<p class="why" id="why">${why} <button class="link" data-act="fillZero">Count blanks as 0</button></p>` : ''}<button class="f-btn f-btn--primary" data-act="continue"${why ? ' disabled aria-describedby="why"' : ''}>${canal ? 'Start the rail era' : 'Finish the game'}</button>`
  : `<p class="why" id="why">The Host types the totals.</p><button class="f-btn f-btn--primary" disabled aria-describedby="why">${canal ? 'Start the rail era' : 'Finish the game'}</button>`)}`;
}

function overScreen(v) {
  const ranked = v.final.map(seatOf); const win = ranked[0];
  const tie = ranked.length > 1 && ranked[1].vp === win.vp;
  return `${barHtml('Game over', `${v.seats.length} players`)}
${panes(`<div><p class="sm tint">${tie ? 'Tied on VP, so income decides, then money' : 'Winner'}</p><h2 class="disp win">${esc(win.name)} wins</h2></div>
 <ol class="rows">${ranked.map((s, i) => `<li><span class="disp num" style="font-size:var(--xl);width:28px">${i + 1}</span>${tok(s)}<span class="t"><b>${esc(s.name)}</b><span>Income ${money(s.level)}, money ${money(s.money)}</span></span><span class="n">${s.vp} VP</span></li>`).join('')}</ol>`,
 `<section class="ledger" style="padding:var(--s2) 0"><p class="lg-row" style="font-weight:600">Table log</p>${logRows(v, null, 6)}</section>`)}${tableDock(me().host ? `<button class="f-btn f-btn--primary" data-act="again">Play again</button>` : `<p class="why">${v.hostAway != null ? 'The Host’s phone has dropped. Take over as Host to start another game.' : 'The Host can start another game.'}</p>`)}`;
}

// How to play: the top bar's Help and the home screen's link open it in place, so a game in progress keeps its socket.
// help.html has the same steps for a phone with no JavaScript.
const HOW = `<h2 class="f-h3">Start a table</h2>
 <ol class="f-rules">
  <li>Tap <b>Host a game</b> to make a room with a code. Players tap <b>Join a game</b> and type the code, or the Host adds seats with <b>Add a seat on this phone</b>.</li>
  <li>No signal? Tap <b>Play on one phone</b>. The table is saved on this phone.</li>
  <li>When everyone has a seat, the Host taps <b>Start the canal era</b>. Everyone starts with £${R.START_MONEY} and no income.</li>
 </ol>
 <h2 class="f-h3">Each round</h2>
 <ol class="f-rules">
  <li>Take your turn at the board, then tap what you paid or gained: a link, <b>Other cost</b>, <b>Take a loan</b> or <b>Merchant bonus</b>.</li>
  <li>Tap <b>End my turn</b>. When every turn has ended, the round closes.</li>
  <li>The app shows the next turn order, least spent first, and what each player gets or pays. The Host taps <b>Pay income</b>.</li>
  <li>Can’t pay your income? Sell industry tiles at the board, then tap <b>Settle the shortfall</b> on your wallet and type what they sold for. Each £1 still owed costs 1 VP, and VP stops at 0.</li>
 </ol>
 <h2 class="f-h3">End of an era</h2>
 <ol class="f-rules">
  <li>The Host types each player’s link VP and tile VP from the board.</li>
  <li>After the rail era, most VP wins. Ties go to income first, then money.</li>
 </ol>
 <h2 class="f-h3">Questions</h2>
 <div class="f-faq">
  <details><summary>What if someone taps the wrong thing?</summary><p>Tap <b>Undo last change</b> on that wallet. The Host can also tap <b>Fix wallet</b> and set the right numbers. Every fix goes in the log.</p></details>
  <details><summary>What if the Host’s phone drops?</summary><p>After 15 seconds, a player on their own phone can tap <b>Take over as Host</b> to keep the game going.</p></details>
  <details><summary>Is this an official Brass app?</summary><p>No. Brass: Birmingham is published by Roxley, and this is an unofficial companion app. The app doesn’t use Roxley’s art or copy its rules text. The numbers come from the 2018 Roxley rulebook.</p></details>
 </div>`;
function helpScreen() {
  return panes(`<section class="f-hero hero"><h1 class="disp">How to play</h1><p class="f-lede">Brass Wallet keeps the money for Brass: Birmingham, for 2 to 4 players. The board stays on the table, and you tap what you paid or gained.</p></section>`,
    `${HOW}<button class="f-btn f-btn--primary" data-act="back">Back</button>`);
}

function logScreen(v) {
  return `${barHtml('Table log', 'Every change, newest first', `<button class="link q" data-act="back">Back</button>`, false)}
<main id="main" class="f-page"><section class="ledger" style="padding:var(--s2) 0">${logRows(v, null, R.LOG_MAX)}</section></main>`;
}

// ---- sheets ------------------------------------------------------------------------------------------------------------
function stepper(key, val, fmt, label) {
  return `<li><span class="t"><b>${label[0].toUpperCase() + label.slice(1)}</b></span><span class="stp"><button data-act="step" data-key="${key}" data-d="-1" aria-label="Less ${label}">−</button><b>${fmt(val)}</b><button data-act="step" data-key="${key}" data-d="1" aria-label="More ${label}">+</button></span></li>`;
}
// What settling a shortfall will do, as the player types what their tiles raised.
function shortPreview(s, raw) {
  const tiles = num(raw); const r = R.settleShortfall({ vp: s.vp, short: s.owed, tiles: tiles > 0 ? tiles : 0 });
  return `${r.vpLost ? `Loses ${r.vpLost} VP` : 'Loses no VP'}${r.money ? `, keeps ${money(r.money)}` : ''}.${r.unpaid ? ` Only ${Math.max(0, s.vp)} VP to lose, so VP stops at 0.` : ''}`;
}
function sheetHtml(v) {
  const sh = A.sheet; if (!sh) return '';
  const s = sh.seat && v ? seatOf(sh.seat) : null;
  const fresh = !sh.shown; sh.shown = true;
  const wrap = (label, body, cls = '') => `<div class="${[fresh ? 'anim' : '', cls].join(' ').trim()}"><div class="scrim" data-act="closeSheet"></div><dialog open class="sheet" style="color:var(--ink);width:auto;margin:0" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${body}</dialog></div>`;
  if (sh.kind === 'overwrite') {
    const saved = (() => { try { return describeTable(JSON.parse(store.get(K.local))); } catch { return 'the saved table'; } })();
    return wrap('Start a new table', `<h2 class="disp" style="font-size:var(--xl)">Start a new table?</h2><p class="sm tint">This phone has a saved table: ${esc(saved)}. A new table replaces it, and the saved wallets and log are lost.</p>
   <div style="display:grid;gap:var(--s2)"><button class="f-btn f-btn--primary" data-act="resume">Pick up the saved table</button><button class="f-btn f-btn--secondary" data-act="localConfirm">Start a new table</button><button class="link" style="justify-self:center" data-act="closeSheet">Cancel</button></div>`);
  }
  if (sh.kind === 'other') return wrap('Other cost', `<h2 class="disp" style="font-size:var(--xl)">${esc(s.name)} spends</h2><p class="sm tint">Type the cost in £. It goes back to the bank.</p>
   <form data-form="other" style="display:grid;gap:var(--s3)"><input id="amt" class="well big-in" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Cost in pounds" placeholder="£0" value="${esc(sh.amount ?? '')}" data-in="amount"><button class="f-btn f-btn--primary" type="submit">Spend</button></form>`);
  if (sh.kind === 'short') {
    return wrap('Settle the shortfall', `<h2 class="disp" style="font-size:var(--xl)">${esc(s.name)} is ${money(s.owed)} short</h2><p class="sm tint">Type what the sold tiles raised in £. Type 0 if there are no tiles to sell.</p>
   <form data-form="short" style="display:grid;gap:var(--s3)"><input id="tiles" class="well big-in" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Tiles sold for, in pounds" placeholder="£0" value="${esc(sh.amount ?? '')}" data-in="amount"><p class="sm" id="short-preview" aria-live="polite">${esc(shortPreview(s, sh.amount ?? ''))}</p><button class="f-btn f-btn--primary" type="submit">Settle</button></form>`);
  }
  if (sh.kind === 'income') {
    const to = R.clampSpace(s.space + sh.n);
    return wrap('Income spaces', `<h2 class="disp" style="font-size:var(--xl)">Move ${esc(s.name)}’s income</h2><p class="sm tint">Income is £${s.level} now. Count the spaces on the board.</p>
   <ul class="rows">${stepper('n', sh.n, (n) => (n > 0 ? '+' + n : String(n).replace('-', '−')), 'spaces')}</ul><p class="sm">New income <b>${money(R.incomeOfSpace(to))}</b></p><button class="f-btn f-btn--primary" data-act="saveIncome"${sh.n === 0 ? ' disabled' : ''}>Move income</button>`);
  }
  if (sh.kind === 'vp') return wrap('Add VP', `<h2 class="disp" style="font-size:var(--xl)">${esc(s.name)}’s VP</h2><p class="sm tint">${esc(s.name)} has ${s.vp} VP now. Tap minus to take VP away.</p>
   <ul class="rows">${stepper('n', sh.n, (n) => (n > 0 ? '+' + n : String(n).replace('-', '−')), 'VP')}</ul><button class="f-btn f-btn--primary" data-act="saveVp"${sh.n === 0 ? ' disabled' : ''}>Save VP</button>`);
  if (sh.kind === 'fix') return wrap(`Fix ${s.name}’s wallet`, `<div style="display:flex;gap:var(--s3);align-items:center">${tok(s, 's')}<h2 class="disp" style="font-size:var(--xl)">Fix ${esc(s.name)}’s wallet</h2></div>
   <p class="sm tint">${s.where === 'remote' ? `${esc(s.name)} plays on their own phone. ` : ''}The fix goes in their log and the table log.</p>
   <ul class="rows">${stepper('money', sh.money, money, 'money')}${stepper('space', sh.space, (n) => `space ${n}, ${money(R.incomeOfSpace(n))}`, 'income space')}${stepper('vp', sh.vp, String, 'VP')}</ul>
   <input class="well" maxlength="80" placeholder="Reason for the log (optional)" aria-label="Reason" value="${esc(sh.reason || '')}" data-in="reason">
   <div style="display:grid;gap:2px"><button class="f-btn f-btn--primary" data-act="saveFix">Save fix</button>${s.canUndo ? `<button class="link" style="justify-self:center" data-act="undoHost" data-seat="${s.id}">Undo ${esc(s.name)}’s last change</button>` : ''}</div>`);
  if (sh.kind === 'take') return wrap('Move seat', `<h2 class="disp" style="font-size:var(--xl)">Move ${esc(s.name)} to this phone?</h2><p class="sm tint">Use this if ${esc(s.name)}’s phone dropped. Their wallet and log stay as they are, and the old phone loses this seat.</p>
   <div style="display:grid;gap:var(--s2)"><button class="f-btn f-btn--primary" data-act="takeConfirm" data-seat="${s.id}">Move ${esc(s.name)} here</button><button class="f-btn f-btn--secondary" data-act="closeSheet">Cancel</button></div>`);
  if (sh.kind === 'handover') return wrap('Make host', `<h2 class="disp" style="font-size:var(--xl)">Make ${esc(s.name)} the Host?</h2><p class="sm tint">${esc(s.name)}’s phone gets every seat on this phone, yours included, and runs the table from now on. This phone leaves the table.</p>
   <div style="display:grid;gap:var(--s2)"><button class="f-btn f-btn--primary" data-act="handoverConfirm" data-seat="${s.id}">Make ${esc(s.name)} the Host</button><button class="f-btn f-btn--secondary" data-act="closeSheet">Cancel</button></div>`);
  if (sh.kind === 'menu') {
    const online = A.mode === 'room';
    return wrap('Seat options', `<div style="display:flex;gap:var(--s3);align-items:center">${tok(s, 's')}<h2 class="disp" style="font-size:var(--xl)">${esc(s.name)}</h2></div>
   <form data-form="rename" style="display:grid;gap:var(--s2)"><input id="rn" class="well" maxlength="${R.NAME_MAX}" aria-label="Name" value="${esc(sh.name)}" data-in="rename"><button class="f-btn f-btn--secondary" type="submit">Save name</button></form>
   <div><p class="grp">Colour</p><div class="sw">${R.COLOURS.map((c) => `<button style="--c:${c.css}" data-act="colour" data-seat="${s.id}" data-colour="${c.id}" aria-label="${c.label}" aria-pressed="${s.colour === c.id}"></button>`).join('')}</div></div>
   <div style="display:grid;gap:2px">${s.where === 'remote' ? `<button class="link" data-act="toLocal" data-seat="${s.id}">Play on this phone instead</button>` : ''}${online && s.where === 'local' && !s.host ? `<button class="link" data-act="release" data-seat="${s.id}">Let them join on their own phone</button>` : ''}${online && s.where === 'remote' && !s.open && s.online ? `<button class="link" data-act="handoverSheet" data-seat="${s.id}">Make them the Host</button>` : ''}${!s.host ? `<button class="link" data-act="remove" data-seat="${s.id}">Remove this seat</button>` : ''}</div>
   <button class="f-btn f-btn--secondary" data-act="closeSheet">Done</button>`);
  }
  return '';
}

// ---- the Host menu ----------------------------------------------------------------------------------------------------------
// Game home, How to play, then Brass's own items, then End game (one phone) or Leave game (a room). No New round (one long
// game) and no Settings item: Brass has no game settings, only this phone's own (Phone settings).
function menuConfig() {
  const room = A.mode === 'room'; const host = !!me()?.host;
  const extra = [
    { id: 'log', label: 'Table log', hint: 'Every change, newest first', all: true },
    { id: 'phone', label: 'Phone settings', hint: 'Animations, vibration, keep the screen on', all: true },
  ];
  if (room) extra.push({ id: 'room', label: 'Room code', hint: 'The code and QR for late joiners', all: true });
  if (room && !host) extra.push({ id: 'leave', label: 'Leave game', hint: 'Your seat opens for someone else', all: true, confirm: true });
  const gone = { cancel: 'Keep playing', danger: true };
  return {
    room, items: room && !host ? ['home', 'help'] : ['home', 'help', 'end'],
    labels: room ? { end: 'Leave game' } : {},
    hints: { home: room ? 'Your seat is kept: rejoin from the home page' : 'The table is saved: resume from the home page', help: 'The steps and the rules', end: room ? 'The table stays open for the other phones' : 'Delete this table' },
    extra,
    confirm: {
      end: room ? { title: 'Leave this game?', body: 'The table stays open for the other phones, and a player can take over as Host.', ok: 'Leave', ...gone }
        : { title: 'End the game?', body: 'The table on this phone is deleted: every wallet and the log. This can’t be undone.', ok: 'End game', ...gone },
      leave: { title: 'Leave this game?', body: 'Your seat opens for someone else.', ok: 'Leave', ...gone },
    },
  };
}
const menuCtx = () => ({ host: !!me()?.host, inProgress: true, roundOver: false });
function openPhone() {
  settings = settingsSheet({ title: 'Phone settings', note: 'These apply to this phone only.', body: () => [settingsPanel({ only: PREFS })], stack });
  const mine = settings; mine.then(() => { if (settings === mine) settings = null; });
}
function openRoomSheet() {
  const v = A.view; if (!v?.code) return;
  settingsSheet({ title: `Room ${v.code}`, note: 'Players tap Join a game and type the code, or scan the QR code.', body: () => [h('div', { class: 'rm' }, codeCard({ code: v.code, url: joinUrl(location.origin, v.code), gameName: 'Brass Wallet', note: '' }))], stack });
}
const menuOn = () => ({
  home: goHome, help: () => go('help'), end: () => (A.mode === 'room' ? leaveTable() : endLocal()), leave: leaveTable,
  log: () => go('log'), phone: openPhone, room: openRoomSheet,
});

// ---- render ------------------------------------------------------------------------------------------------------------
function body() {
  const v = A.view;
  if (A.page === 'help') return helpScreen();
  if (A.page === 'host') return hostPage();
  if (A.page === 'joinstep') return joinPage();
  if (A.page === 'wait' && !v) return waitScreen();
  if (A.page === 'join') return joinScreen();
  if (A.page === 'start' || !v) return startScreen();
  if (A.page === 'log') return logScreen(v);
  if (v.phase === 'setup') return setupScreen(v);
  if (v.phase === 'endround') return roundScreen(v);
  if (v.phase === 'scoring') return scoringScreen(v);
  if (v.phase === 'over') return overScreen(v);
  return walletScreen(v);
}
const isHome = () => A.page === 'start' || (!A.view && !['join', 'help', 'host', 'joinstep', 'wait'].includes(A.page));
function render() {
  const active = document.activeElement;
  const keep = active && active.id && $app.contains(active) && active.tagName === 'INPUT' ? { id: active.id, val: active.value, s: active.selectionStart, e: active.selectionEnd } : null;
  const v = A.view;
  slots = {};
  const html = body();
  $app.innerHTML = `${A.mode === 'room' && !A.conn && A.page !== 'wait' ? `<p class="banner" role="status" id="reconnecting">${MSG.lost}</p>` : ''}<div class="screen${isHome() ? ' screen--home' : ''}"${A.sheet ? ' inert' : ''}>${['start', 'join', 'help', 'host', 'joinstep', 'wait'].includes(A.page) ? '' : hostBar(v)}${html}</div>${v || A.sheet?.kind === 'overwrite' ? sheetHtml(v) : ''}${A.flash ? `<p class="flash" role="status">${esc(A.flash)}</p>` : ''}`;
  for (const [id, make] of Object.entries(slots)) { const at = $app.querySelector(`[data-slot="${id}"]`); const node = make(); if (node) at?.replaceWith(node); else at?.remove(); }
  if (isHome() && A.err) { const panel = $app.querySelector('.f-home__panel'); if (panel) panel.prepend(h('p', { class: 'f-notice f-notice--error', role: 'alert' }, A.err)); }
  const menuSlot = $app.querySelector('[data-menu-slot]');
  if (menuSlot && v) mountMenu({ mount: menuSlot, config: menuConfig(), ctx: menuCtx, on: menuOn(), stack });
  device.awake(!!v && ['turns', 'endround', 'scoring'].includes(v.phase) && A.page !== 'start');
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.value = keep.val; el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch { /* not text */ } } }
  else if (A.sheet?.focus) { const el = document.getElementById(A.sheet.focus); A.sheet.focus = null; el?.focus(); }
  // A sheet is modal: the screen behind it is inert, so focus that is not already in the sheet moves to the sheet itself.
  const sheet = $app.querySelector('dialog.sheet');
  if (sheet && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
  document.title = v?.phase && v.phase !== 'setup' ? `Brass Wallet: ${v.era} round ${v.round}` : 'Brass Wallet';
}

// ---- events ------------------------------------------------------------------------------------------------------------
const num = (x) => { const n = Number(String(x).replace(/[£\s]/g, '')); return Number.isInteger(n) ? n : NaN; };
function rejoin() {
  const code = store.get(K.paused); if (!code) return;
  A.page = 'wait'; store.set(K.last, code); store.del(K.paused); openRoom(code); render();
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const d = el.dataset; const v = A.view;
  const seat = d.seat;
  switch (d.act) {
    case 'host': return go('host');
    case 'joinstep': A.linkCode = ''; return go('joinstep');
    case 'local': if (saved.has()) { A.sheet = { kind: 'overwrite' }; return render(); } return startLocal(false);
    case 'localConfirm': A.sheet = null; return startLocal(false);
    case 'resume': A.sheet = null; return startLocal(true);
    case 'rejoin': return rejoin();
    case 'leave': return leaveTable();
    case 'home': return goHome();
    case 'join': return doJoin();
    case 'claim': return doJoin(seat);
    case 'back': return goBack();
    case 'help': e.preventDefault(); A.sheet = null; return go('help');
    case 'pick': A.sel = seat; return render();
    case 'closeSheet': A.sheet = null; return render();
    case 'start': case 'collect': case 'again': case 'endRound': return send({ type: d.act });
    case 'continue': return send({ type: 'continue' });
    case 'fillZero': v.seats.forEach((s) => send({ type: 'scoreZero', seat: s.id })); return;
    case 'addSeat': return send({ type: 'addSeat' });
    case 'spend': return send({ type: 'spend', seat, amount: Number(d.amount), kind: d.kind });
    case 'loan': case 'merchant': case 'oxford': case 'endTurn': return send({ type: d.act, seat });
    case 'undo': return send({ type: 'undo', seat });
    case 'action': { const s = seatOf(seat); return send({ type: 'action', seat, n: s.actions >= v.maxActions ? 0 : s.actions + 1 }); }
    case 'other': A.sheet = { kind: 'other', seat, focus: 'amt' }; return render();
    case 'shortSheet': A.sheet = { kind: 'short', seat, focus: 'tiles' }; return render();
    case 'incomeSheet': A.sheet = { kind: 'income', seat, n: 1 }; return render();
    case 'vpSheet': A.sheet = { kind: 'vp', seat, n: 1 }; return render();
    case 'fixSheet': { const s = seatOf(seat); A.sheet = { kind: 'fix', seat, money: s.money, space: s.space, vp: s.vp, reason: '' }; return render(); }
    case 'takeSheet': A.sheet = { kind: 'take', seat }; return render();
    case 'menu': A.sheet = { kind: 'menu', seat, name: seatOf(seat).name }; return render();
    case 'step': {
      const sh = A.sheet; const k = d.key; const dd = Number(d.d);
      if (k === 'n') sh.n += dd; else if (k === 'money') sh.money = Math.max(0, sh.money + dd); else if (k === 'space') sh.space = R.clampSpace(sh.space + dd); else sh.vp += dd;
      return render();
    }
    case 'saveIncome': { const sh = A.sheet; A.sheet = null; return send({ type: 'income', seat: sh.seat, spaces: sh.n }); }
    case 'saveVp': { const sh = A.sheet; A.sheet = null; return send({ type: 'vp', seat: sh.seat, n: sh.n }); }
    case 'saveFix': {
      const sh = A.sheet; const msg = fixMessage(seatOf(sh.seat), sh);
      A.sheet = null; return msg ? send(msg) : render();
    }
    case 'undoHost': { const reason = A.sheet?.reason || ''; A.sheet = null; return send({ type: 'undo', seat, reason }); }
    case 'takeConfirm': A.sheet = null; return send({ type: 'toLocal', seat });
    case 'handoverSheet': A.sheet = { kind: 'handover', seat }; return render();
    case 'handoverConfirm': A.sheet = null; render(); return send({ type: 'handover', seat });
    case 'claimHost': return send({ type: 'claimHost' });
    case 'colour': return send({ type: 'colour', seat, colour: d.colour });
    case 'toLocal': case 'release': case 'remove': A.sheet = null; return send({ type: d.act, seat });
    default: break;
  }
});
function doJoin(seat, typed) {
  const name = (typed ?? A.draft.name ?? store.get(K.name) ?? '').trim();
  if (!seat && !name) { A.err = MSG.name; return render(); }
  if (!ws || ws.readyState !== 1) { A.err = MSG.lost; return render(); }
  if (name) store.set(K.name, name);
  ws.send(JSON.stringify(stampMid({ type: 'hello', join: name || 'Player', seat })));
}
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  if (kind === 'name') return doJoin();
  if (kind === 'other') {
    const n = num(document.getElementById('amt').value); const sh = A.sheet;
    if (!(n > 0)) return flash('Type a whole amount of £1 or more.');
    A.sheet = null; return send({ type: 'spend', seat: sh.seat, amount: n, kind: 'other' });
  }
  if (kind === 'short') {
    const raw = document.getElementById('tiles').value.trim(); const n = raw === '' ? 0 : num(raw); const sh = A.sheet;
    if (!Number.isInteger(n) || n < 0) return flash('Type what the tiles sold for, £0 or more.');
    A.sheet = null; return send({ type: 'settle', seat: sh.seat, tiles: n });
  }
  if (kind === 'rename') { const sh = A.sheet; A.sheet = null; return send({ type: 'rename', seat: sh.seat, name: sh.name }); }
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-in]'); if (!el) return;
  const k = el.dataset.in;
  if (k === 'code') A.draft.code = el.value.toUpperCase();
  else if (k === 'name') A.draft.name = el.value;
  else if (k === 'amount' && A.sheet) {
    A.sheet.amount = el.value;
    const out = A.sheet.kind === 'short' && document.getElementById('short-preview');
    if (out) out.textContent = shortPreview(seatOf(A.sheet.seat), el.value);
  }
  else if (k === 'reason' && A.sheet) A.sheet.reason = el.value;
  else if (k === 'rename' && A.sheet) A.sheet.name = el.value;
  else if (k === 'score') { const raw = el.value.trim(); send({ type: 'score', seat: el.dataset.seat, [el.dataset.k]: raw === '' ? null : num(raw) }); }
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && A.sheet && !document.querySelector('dialog.f-sheet[open]')) { A.sheet = null; render(); } });

// ---- the top bar ----
// The logo goes to the start screen (a one-phone table is saved, so start offers it again; a room is left, the seat opens
// for a player). It and the Game Night link ask first while a table is open.
guardLeave({
  inProgress: () => !!A.view && (['table', 'log'].includes(A.page) || (A.page === 'help' && ['table', 'log'].includes(A.back))),
  goHome: () => {
    if (A.mode === 'room') return leaveTable();
    A.mode = null; A.view = null; A.page = 'start'; A.sheet = null; A.err = ''; T = null;
    render(); scrollTo(0, 0);
  },
});

// ---- boot --------------------------------------------------------------------------------------------------------------
(function boot() {
  device.apply();
  migrateLocal();
  // the kit top bar is static (index.html); its help icon opens How to play in place, so a game in progress keeps its socket
  document.querySelector('.f-header-help')?.setAttribute('data-act', 'help');
  // The logo and the Game Night link ask before leaving a table (it is kept: home offers it back).
  guardLeave({ inProgress: () => !!A.view, win: leaveWin, confirm: askLeave });
  startMascot();
  const q = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  const last = store.get(K.last);
  const code = (q || last || '').toUpperCase();
  const known = /^[A-Z]{4}$/.test(code) && (store.get(K.host(code)) || store.get(K.seat(code)));
  if (known) { A.page = 'wait'; A.code = code; render(); return openRoom(code); } // a reload goes back to the same room, seat and phase
  if (/^[A-Z]{4}$/.test(q)) { A.page = 'joinstep'; A.linkCode = q; } // a link or QR: only the name is asked
  render();
})();
