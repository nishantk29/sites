// Top Rung shell: home, join, lobby, editor and rules screens, and the three ways to play:
//   room    the Host's device runs a room; players join on their own phones with a 6-letter code
//   tv      a read-only screen for a laptop on the TV (shows the board, never an answer)
//   local   one device, no network: the Host judges and taps who buzzed (works offline)
import { h, keepFocus, field, drafts, screen, scene, screenKey, panel } from './dom.js';
import { snapshot, play as glide } from './motion.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';
import { newRoom, reduce, viewFor, MAX_PLAYERS, MAX_TEAMS, unitFor } from './room.js';
import { connect } from './net.js';
import { session, local as localStore } from './store.js';
import { loadStarter, pool, editorScreen } from './editor.js';
import { gameScreen } from './game-ui.js';
import { COLS, VERSION } from './engine.js';
import { deal } from './content.js';
import { guardLeave, backStack, confirmSheet } from './play.js';
import { loadFresh, freshLine } from './fresh.js';
import { roomBar, waitingNote, settingsPanel, hostStep, joinStep, lobbyView, playerRows, MSG } from '../rooms/lobby.js';
import { codeCard } from '../rooms/views.js';
import { codeFromLink, joinUrl } from '../rooms/client.js';
import * as device from '../rooms/device.js';

const app = document.getElementById('app');
const S = { screen: 'home', starter: { categories: [], finals: [] }, st: null, conn: null, localRoom: null, hostId: null, kind: null, error: '', net: 'online', joinCode: '', starterLoaded: false, fresh: [], freshState: 'idle', received: 0, cue: null };
// Top Rung keeps its own room rules (the Host judges and doesn't play, teams, a TV screen), but its views use the
// same lobby fields as packages/rooms, so the shared room bar, code card and late-joiner note work on it.
const shim = () => ({ S: { view: S.st, net: S.net, received: S.received }, send: (m) => S.conn?.send(m) });
const PREFS = ['fx', 'buzz', 'awake']; // no timer here, so no sound setting
// A short buzz when this phone may act: the buzzers just opened for me, or I just got control of the board.
function cue(st) {
  const g = st?.game; const me = st?.me?.unit;
  const mayBuzz = g?.cur?.open && !g.cur.buzzed && !g.cur.locked.includes(me) && (g.phase === 'tie' ? g.cur.tied.includes(me) : g.control !== me);
  const used = () => g.board.flatMap((c) => c.cells).filter((c) => c.used).length;
  const now = !g || !me ? null : mayBuzz ? `open:${g.round}:${g.cur.col}:${g.cur.row}:${g.cur.locked.length}` : g.phase === 'board' && g.control === me ? `turn:${g.round}:${used()}` : null;
  if (now && S.cue !== null && now !== S.cue) device.buzz([60, 40, 60]);
  S.cue = now || '';
}

// The starter questions are only read on the Host's paths; a player's phone or the TV never shows them. They are in the
// offline copy, so a Host with no signal has them. A load that came back empty is tried again next time.
const needStarter = async () => { needFresh(); if (!S.starterLoaded) { S.starter = await loadStarter(); S.starterLoaded = S.starter.categories.length > 0; } };
// Fresh categories are a bonus: started in the background, never awaited, and the built-in set is what a game uses until they arrive.
function needFresh() {
  if (S.freshState !== 'idle') return;
  S.freshState = 'loading';
  let storage = null; try { storage = localStorage; } catch { /* blocked */ }
  loadFresh({ storage }).then((r) => { S.fresh = r.categories; S.freshState = r.status; if (S.screen === 'lobby' || S.screen === 'editor') render(); });
}

const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
const title = (t) => h('h2', { class: 'screen-title' }, t);

// ---- one-phone game: a local room run by the same reducer the Worker uses ----
function actorFor(room, msg) {
  if (msg.type !== 'buzz') return { playerId: S.hostId };
  const p = room.players.find((x) => !x.host && unitFor(room, x) === msg.unit);
  return { playerId: p?.id };
}
// A move is saved just after it is drawn, so writing to storage never holds up the picture; leaving the page saves at once.
let unsaved = null;
const saveNow = () => { clearTimeout(unsaved); if (unsaved !== null && S.localRoom) localStore.save(S.localRoom); unsaved = null; };
const saveSoon = () => { clearTimeout(unsaved); unsaved = setTimeout(saveNow, 50); };
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

function localSend(msg) {
  const room = S.localRoom;
  const r = reduce(room, actorFor(room, msg), msg);
  if (r.error) S.error = r.error; else S.error = '';
  saveSoon();
  if (S.screen === 'lobby' || S.screen === 'play') S.screen = room.game ? 'play' : 'lobby';
  else if (S.screen === 'how' && (S.back === 'lobby' || S.back === 'play')) S.back = room.game ? 'play' : 'lobby';
  render();
}
function newLocal() {
  saveNow();
  S.kind = 'local'; S.localRoom = newRoom('LOCAL', 'local');
  S.hostId = reduce(S.localRoom, {}, { type: 'join', name: 'Host', hostKey: 'local' }).data.playerId;
  S.screen = 'lobby'; localStore.save(S.localRoom);
}
function resumeLocal() {
  const room = localStore.load();
  if (!room || (room.game && room.game.v !== VERSION)) return false;
  S.kind = 'local'; S.localRoom = room; S.hostId = room.players.find((p) => p.host)?.id;
  S.screen = room.game ? 'play' : 'lobby';
  return true;
}
const localState = () => viewFor(S.localRoom, { playerId: S.hostId }, new Set(S.localRoom.players.map((p) => p.id)));

// ---- rooms ----
const rememberName = (n) => { try { localStorage.setItem('clue-board:name', n); } catch { /* storage blocked */ } };
const savedName = () => { try { return localStorage.getItem('clue-board:name') || ''; } catch { return ''; } };
async function createRoom(name = 'Host') {
  S.error = ''; S.busy = true; rememberName(name); render();
  try {
    await needStarter();
    const r = await fetch('/api/create', { method: 'POST' });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || MSG.noRoom);
    session.save({ code: d.code, hostKey: d.hostKey, host: true });
    S.kind = 'room'; S.screen = 'lobby'; S.busy = false; join({ code: d.code, host: true, hostKey: d.hostKey, name });
  } catch (e) { S.busy = false; S.error = navigator.onLine ? e.message : `${MSG.offline} To play offline, use Play on one phone.`; render(); }
}

function join({ code, name, host, hostKey }) {
  S.conn?.close();
  const saved = session.load();
  const sess = saved && saved.code === code ? saved : { code, hostKey: hostKey || null, host: !!host };
  S.kind = 'room'; S.st = null;
  S.conn = connect({
    code,
    hello: () => (sess.playerId ? { type: 'hello', playerId: sess.playerId, token: sess.token } : { type: 'hello', join: name, hostKey: sess.hostKey || undefined }),
    onJoined: (m) => { sess.playerId = m.playerId; sess.token = m.token; session.save(sess); },
    onState: (m) => { S.st = m; S.received = Date.now(); S.error = ''; follow(m); cue(m); render(); },
    onError: (e) => { S.error = e; if (S.screen === 'wait' && !S.st && !host) { S.conn?.close(); S.conn = null; S.screen = 'join'; } render(); },
    onFatal: (m) => { S.error = m.error; if (m.clear) session.clear(); S.conn = null; S.st = null; S.screen = 'home'; render(); },
    onStatus: (n) => { S.net = n; render(); },
  });
  S.screen = 'wait'; render();
}
// A new state moves this phone to the lobby or the game, but someone reading How to play stays there until they tap Back.
function follow(m) {
  const next = m.phase === 'lobby' ? 'lobby' : 'play';
  if (S.screen === 'how') S.back = next; else S.screen = next;
}
function watchTv(code) {
  S.conn?.close(); S.kind = 'tv'; S.st = null;
  S.conn = connect({ code, hello: () => ({ type: 'hello', screen: true }), onState: (m) => { S.st = m; follow(m); render(); },
    onFatal: (m) => { S.error = m.error; S.screen = 'home'; render(); }, onStatus: (n) => { S.net = n; render(); } });
  S.screen = 'wait'; render();
}

const roomApi = () => ({ send: (m) => S.conn?.send(m), home: leave });
const localApi = () => ({ send: localSend, local: true, buzzAs: (unit) => localSend({ type: 'buzz', unit }), home: leave });
function leave() {
  saveNow();
  if (S.kind === 'local' && S.localRoom?.game?.phase === 'over') localStore.clear();
  // Free the seat when the rules allow it (in the lobby, or while watching). Mid-game a player's score stays on the board.
  const st = S.st;
  if (S.kind === 'room' && st?.me && (st.phase === 'lobby' || st.me.waiting || st.game?.phase === 'over')) S.conn?.send({ type: 'leave' });
  S.conn?.close(); S.conn = null; S.st = null; S.cue = null; S.screen = 'home'; session.clear(); history.replaceState(null, '', location.pathname); render(); }

// ---- screens ----
function home() {
  const saved = localStore.load();
  const resume = saved?.game?.v === VERSION && saved.phase !== 'lobby';
  // Parsed from the kit's template with fixed text only (no player text), so the page never builds HTML from what someone typed.
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Top Rung',
    tagline: 'A trivia game for a group. One person hosts and reads the questions. Everyone else buzzes in from their own phone.',
    players: `For up to ${MAX_PLAYERS} players, plus a Host`,
    mascot: MASCOT,
    primary: { label: 'Host a game', act: 'host', note: 'Run the game on this phone or a laptop. Everyone joins on their own phone.' },
    secondary: [
      { label: 'Join a game', act: 'join', note: 'Type the room code from the Host’s screen.' },
      { label: 'Play on one phone', act: 'local', note: 'No network needed. The Host taps who called out first.' },
      resume ? { label: 'Resume one-phone game', act: 'resume' } : null,
      { label: 'Edit questions', act: 'editor', note: 'Write your own ladders, or change the starter ones.' },
    ].filter(Boolean),
  }), 'text/html').body.firstElementChild);
  const acts = {
    host: () => { S.error = ''; S.screen = 'host'; render(); },
    join: () => { S.error = ''; S.screen = 'join'; render(); },
    local: async () => { await needStarter(); newLocal(); render(); },
    resume: async () => { await needStarter(); resumeLocal(); render(); },
    editor: async () => { await needStarter(); S.screen = 'editor'; render(); },
  };
  for (const b of main.querySelectorAll('[data-act]')) b.addEventListener('click', acts[b.dataset.act]);
  if (S.error) main.querySelector('.f-home__panel').prepend(h('p', { class: 'error', role: 'alert' }, S.error));
  return main;
}
// Help in the top bar and How to play open the rules in place, and Back returns to the screen you were on.
function openHelp() {
  if (S.screen !== 'how') { S.back = S.screen; S.screen = 'how'; }
  render();
}

function how() {
  const b = (t) => h('strong', {}, t);
  const p = (...kids) => h('p', { class: 'lede' }, ...kids);
  return screen([title('How to play'),
    h('p', { class: 'lede goal' }, 'Have the most points when every ladder has been climbed.'),
    p('One person is the Host. The Host taps ', b('Host a game'), ', reads the questions out loud and judges the answers, but doesn’t play.'),
    p('Everyone else joins on their own phone: tap ', b('Join a game'), ' and type the room code from the Host’s screen. To play with just one phone, the Host taps ', b('Play on one phone'), '. When everyone is in, the Host taps ', b('Start game'), '.')],
    [h('ol', { class: 'steps' },
      h('li', {}, 'There are six ladders, one for each subject, with five questions from easy at the bottom to hard at the top.'),
      h('li', {}, 'On your turn, pick a ladder. The Host reads its next question, and you answer out loud.'),
      h('li', {}, 'Right: the rung’s points go in your pot. Tap ', b('Bank'), ' to keep them, or ', b('Climb'), ' to try the next rung.'),
      h('li', {}, 'Wrong: your pot is gone. Everyone else can ', b('Buzz in'), ', and the first right answer takes the pot and the rung.'),
      h('li', {}, 'Answer the top rung and your whole pot is doubled.'),
      h('li', {}, 'Then it is the next player’s turn. A wrong buzz costs nothing, but you can’t try that question again.')),
    h('p', { class: 'muted example' }, 'For example, Priya climbs Space. She gets the 1 and the 2, so 3 points are in her pot. She climbs for 3 more and misses. Sam buzzes, gets it right and takes 6 points.'),
    p('A short game is one board. A long game has two, and the second is worth double, starting with whoever is behind. A tie at the end is settled by one more question: the first right buzz wins.'),
    p('In teams, each team shares one pot and one score.'),
    h('div', { class: 'spacer' }), btn('Back', () => { S.screen = S.back || 'home'; render(); }, 'primary')]);
}

function hostScreen() {
  return screen(hostStep({ name: savedName(), busy: !!S.busy, error: S.error, note: 'You run the game and judge the answers, but don’t play. Everyone else joins on their own phone.',
    onSubmit: (n) => createRoom(n), onBack: () => { S.error = ''; S.screen = 'home'; render(); } }), null, { cls: 'rm-entrypage' });
}

function joinScreen() {
  const go = async (c, n) => {
    S.error = ''; S.busy = true; S.lastCode = c; rememberName(n); render();
    try {
      const r = await fetch(`/api/room/${c}`);
      if (!(await r.json()).exists) { S.busy = false; S.error = MSG.notFound(c); return render(); }
    } catch { S.busy = false; S.error = MSG.offline; return render(); }
    S.busy = false; session.clear(); join({ code: c, name: n });
  };
  return screen(joinStep({ code: S.joinCode || null, codeValue: S.lastCode || '', name: savedName(), busy: !!S.busy, error: S.error, onSubmit: go, onBack: () => { S.error = ''; S.joinCode = ''; S.screen = 'home'; render(); } }), null, { cls: 'rm-entrypage' });
}

// A room's lobby (Host and joiners): the one shared lobby. The Host judges and is not a player, so the counts leave them out.
function roomLobby() {
  const st = S.st; const L = st.lobby; const host = st.role === 'host'; const teams = L.settings.mode === 'teams';
  const api = roomApi();
  const poolNow = pool(S.starter, S.fresh);
  const rounds = S.rounds ?? (L.settings.rounds === 1 ? 1 : 2);
  const code = L.code;
  const opt = (label, on, fn) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': String(on), onclick: fn }, label);
  const settings = h('div', { class: 'stack' },
    h('h3', { class: 'sub' }, 'Game settings'),
    h('div', { class: 'f-btn-row' }, opt('Everyone for themselves', !teams, () => api.send({ type: 'settings', mode: 'players' })), opt('Teams', teams, () => api.send({ type: 'settings', mode: 'teams' }))),
    teams ? h('div', { class: 'f-btn-row' }, [2, 3, 4].filter((n) => n <= MAX_TEAMS).map((n) => opt(`${n} teams`, L.settings.teams === n, () => api.send({ type: 'settings', teams: n })))) : null,
    h('div', { class: 'f-btn-row' }, opt('Two rounds', rounds === 2, () => { S.rounds = 2; render(); }), opt('One round', rounds === 1, () => { S.rounds = 1; render(); })),
    h('p', { class: 'muted' }, `You have ${poolNow.categories.length} categories and ${poolNow.finals.length} tie-break questions ticked. Two rounds use ${COLS * 2} categories, and one round uses ${COLS}.`),
    h('p', { class: 'muted', role: 'status' }, freshLine(S.freshState)),
    btn('Edit questions', () => { S.screen = 'editor'; render(); }),
    h('p', { class: 'muted' }, `To show the board on a TV, open ${location.origin}/#tv=${code} on a laptop connected to it. The TV never shows an answer.`));
  // The Host judges and does not play, so the Host is not listed: the heading counts exactly the rows below it.
  const seatedPlayers = L.players.filter((p) => !p.host);
  const players = seatedPlayers.map((p) => ({ id: p.id, name: p.name, me: p.id === st.me?.id, away: !p.connected, waiting: p.waiting,
    node: teams ? h('select', { 'aria-label': `Team for ${p.name}`, disabled: !host && p.id !== st.me?.id, onchange: (e) => api.send({ type: 'team', id: p.id, team: Number(e.target.value) }) },
      [...Array(L.settings.teams).keys()].map((i) => h('option', { value: i + 1, selected: p.team === i + 1 }, `Team ${i + 1}`))) : null }));
  const seated = seatedPlayers.length;
  const view = lobbyView({
    code, url: joinUrl(code), gameName: 'Top Rung', players, count: seated, min: 2, max: MAX_PLAYERS, isHost: host,
    settings: host ? settings : null, countLabel: `Players (${seated} of ${MAX_PLAYERS})`, bar: roomBar(shim()), error: S.error,
    blurb: host ? 'You judge the answers and don’t play, so you aren’t in the count.' : `You’re in room ${code}. The game starts when the Host taps Start game.`,
    startLabel: 'Start game', onStart: () => startGame(api, poolNow, rounds), onRemove: (p) => api.send({ type: 'kick', id: p.id }),
    onLeave: leave, after: [settingsPanel({ only: PREFS })] });
  return screen(view.querySelector('.rm-lead'), view.querySelector('.rm-side'), { cls: 'rm lobby' });
}

// A laptop on the TV shows the code and who is in, and nothing else.
function tvLobby() {
  const st = S.st; const L = st.lobby;
  const seated = L.players.filter((p) => !p.host);
  return screen([title('Lobby'), codeCard({ code: L.code, url: joinUrl(L.code), gameName: 'Top Rung' })],
    [h('h3', { class: 'sub' }, `Players (${seated.length} of ${MAX_PLAYERS})`), seated.length ? playerRows(seated.map((p) => ({ id: p.id, name: p.name })), {}) : h('p', { class: 'muted' }, 'Nobody has joined yet.')], { cls: 'rm lobby' });
}

function lobby() {
  if (S.kind === 'room') return roomLobby();
  if (S.kind === 'tv') return tvLobby();
  const st = localState();
  const L = st.lobby; const teams = L.settings.mode === 'teams';
  const api = localApi();
  const seated = L.players.filter((p) => !p.host);
  const poolNow = pool(S.starter, S.fresh);
  const rounds = S.rounds ?? (L.settings.rounds === 1 ? 1 : 2);
  // Everyone playing stands on a rung of the ladder; bare rungs wait for the next.
  const rows = seated.map((p) => h('li', { 'data-id': p.id }, h('span', { class: 'pname' }, p.name),
    teams ? h('select', { 'aria-label': `Team for ${p.name}`, onchange: (e) => api.send({ type: 'team', id: p.id, team: Number(e.target.value) }) },
      [...Array(L.settings.teams).keys()].map((i) => h('option', { value: i + 1, selected: p.team === i + 1 }, `Team ${i + 1}`))) : null,
    h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-label': `Remove ${p.name}`, onclick: () => api.send({ type: 'kick', id: p.id }) }, 'Remove')));
  const bare = Array.from({ length: Math.max(0, 3 - seated.length) }, () => h('li', { class: 'is-bare', 'aria-hidden': 'true' }));
  const nm = field('l-name', { maxlength: 20, 'aria-label': 'Player name', placeholder: 'Player name', autocomplete: 'off' });
  // joining needs no socket here: the local room joins players directly
  const add = h('form', { class: 'addrow', onsubmit: (e) => { e.preventDefault(); const n = (drafts['l-name'] || '').trim(); delete drafts['l-name']; if (n) localSend({ type: 'join', name: n }); else render(); } },
    nm, h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Add player'));
  const opt = (label, on, fn) => h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': String(on), onclick: fn }, label);
  return scene([h('div', { class: 'tr-head' }, title('Who is playing?'), h('p', { class: 'muted' }, `${seated.length} of ${MAX_PLAYERS} players`)),
    h('ul', { class: 'tr-ladder plist' }, rows, bare), add],
  [h('div', { class: 'tr-pair tr-pair--wide' }, opt('Everyone for themselves', !teams, () => api.send({ type: 'settings', mode: 'players' })), opt('Teams', teams, () => api.send({ type: 'settings', mode: 'teams' }))),
    teams ? h('div', { class: 'tr-pair' }, [2, 3, 4].filter((n) => n <= MAX_TEAMS).map((n) => opt(`${n} teams`, L.settings.teams === n, () => api.send({ type: 'settings', teams: n })))) : null,
    h('div', { class: 'tr-pair' }, opt('Two rounds', rounds === 2, () => { S.rounds = 2; localSettingRounds(2); }), opt('One round', rounds === 1, () => { S.rounds = 1; localSettingRounds(1); })),
    h('div', { class: 'tr-start' }, S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null,
      h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: () => startGame(api, poolNow, rounds) }, 'Start game')),
    h('p', { class: 'muted' }, `You have ${poolNow.categories.length} categories and ${poolNow.finals.length} tie-break questions ticked. Two rounds use ${COLS * 2} categories, and one round uses ${COLS}.`),
    h('p', { class: 'muted', role: 'status' }, freshLine(S.freshState)),
    h('div', { class: 'tr-pair' }, btn('Edit questions', () => { S.screen = 'editor'; render(); }), btn('Leave game', leave)),
    phoneSettings()], { cls: 'is-setup' });
}
const phoneSettings = () => panel('Phone settings', () => settingsPanel({ only: PREFS }));
// Deal on the Host's device and send only the 6 or 12 categories and the one final the game uses, so the message stays small.
function startGame(api, poolNow, rounds) {
  const d = deal(poolNow.categories, poolNow.finals, { rounds, seed: Math.floor(Math.random() * 4294967296) });
  if (d.error) { S.error = d.error; return render(); }
  S.error = '';
  api.send({ type: 'start', rounds, content: { categories: d.boards.flat(), finals: [d.final] } });
}
// The round count rides on the start message; keep the toggle in the UI only.
function localSettingRounds(n) { S.rounds = n; render(); }

function waiting() {
  return screen(h('p', { class: 'lede', role: 'status' }, S.net === 'offline' ? 'Connection lost. Trying to reconnect.' : 'Joining the room…'),
    [S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null, h('div', { class: 'spacer' }), btn('Cancel', leave)]);
}

// ---- render ----
function build() {
  const sc = S.screen;
  if (sc === 'how') return how();
  if (sc === 'editor') return editorScreen(S.starter, { back: () => { S.screen = S.kind && (S.localRoom || S.st) ? 'lobby' : 'home'; render(); }, redraw: render, fresh: S.fresh });
  if (sc === 'host') return hostScreen();
  if (sc === 'join') return joinScreen();
  if (sc === 'wait') return waiting();
  if (sc === 'lobby') return lobby();
  if (sc === 'play') {
    const st = S.kind === 'local' ? localState() : S.st;
    if (!st?.game) return waiting();
    const top = [];
    if (S.kind === 'room') top.push(roomBar(shim()), waitingNote(shim()));
    else if (S.net === 'offline' && S.kind === 'tv') top.push(h('p', { class: 'error', role: 'status' }, 'Connection lost. Trying to reconnect.'));
    if (S.error) top.push(h('p', { class: 'error', role: 'alert' }, S.error));
    const side = S.kind !== 'tv' ? phoneSettings() : null;
    return gameScreen(st, S.kind === 'local' ? localApi() : roomApi(), { top: top.filter(Boolean), side });
  }
  return home();
}
// Every screen past home is one history step, so Back returns to the screen before instead of leaving the site.
const stack = backStack({ onBack: () => back() });
const named = () => S.kind === 'local' && S.screen === 'lobby' && S.localRoom.players.length > 1;
const playing = () => S.screen === 'play' || (S.kind === 'room' && S.screen === 'lobby') || named();
let unwinding = false;
function syncHistory() {
  if (unwinding) return;
  if (S.screen !== 'home') { if (stack.depth === 0) stack.push(S.screen); return; }
  if (stack.depth === 0) return;
  unwinding = true;
  stack.reset().then(() => { unwinding = false; syncHistory(); });
}
async function back() {
  if (S.screen === 'how') S.screen = S.back || 'home';
  else if (S.screen === 'editor') S.screen = S.kind && (S.localRoom || S.st) ? 'lobby' : 'home';
  else if (playing()) {
    // A game is not dropped by one press: stay on it unless the player says to leave.
    stack.push(S.screen);
    const body = named() ? 'The names you added will be lost.'
      : S.kind === 'local' ? 'Your game is saved. Open it again to pick up where you left off.' : 'You will lose this game if you leave.';
    if (await confirmSheet({ title: 'Leave this game?', body, ok: 'Leave', cancel: 'Resume', stack })) leave();
    return;
  } else { S.error = ''; S.joinCode = ''; S.screen = 'home'; }
  render();
}

let shown = '';
function render() {
  const snap = snapshot(app); // pieces, players and scores move from where they were
  keepFocus(() => app.replaceChildren(build()));
  // A new screen starts at the top. Without this it opens wherever the last one was left, with its question or
  // heading above the window.
  const game = S.screen === 'play' ? (S.kind === 'local' ? localState() : S.st)?.game : null;
  const key = screenKey(S.screen, game);
  if (key !== shown) window.scrollTo(0, 0);
  shown = key;
  // A new question is the most there is to draw at once, so it is drawn first and the climber sets off a frame later
  // (hidden for that one frame, so it is never seen at the end of its walk before it starts).
  if (game?.phase === 'clue') {
    app.classList.add('is-landing');
    requestAnimationFrame(() => setTimeout(() => { app.classList.remove('is-landing'); glide(app, snap, {}); }));
  } else glide(app, snap, {});
  document.documentElement.toggleAttribute('data-tv', S.kind === 'tv');
  document.documentElement.dataset.pwaQuiet = S.screen === 'play' ? '1' : '';
  device.awake(S.screen === 'play' && S.kind !== null);
  syncHistory();
}
document.addEventListener('cb-redraw', render);

// The logo goes to the home screen (leave() frees the seat when the rules allow, and keeps a one-phone game for Resume);
// it and the Game Night link ask first while a game or room is on.
guardLeave({
  inProgress: () => S.screen === 'play' || (S.kind === 'room' && S.screen === 'lobby') || (S.screen === 'how' && S.back === 'play'),
  goHome: leave,
});

// ---- boot ----
function route() {
  const hash = location.hash;
  const t = hash.match(/^#tv=([A-Za-z]{6})$/);
  if (t) return watchTv(t[1].toUpperCase());
  // A scanned QR code or shared link opens ?room=CODE (the shared rooms link); the older #join=CODE still works.
  const linked = codeFromLink();
  if (linked) { S.joinCode = linked; S.screen = 'join'; return render(); }
  const saved = session.load();
  if (saved?.playerId && navigator.onLine) { if (saved.host) needStarter(); return join({ code: saved.code, host: saved.host }); }
  render();
}
// The top bar is static (index.html, from the kit). Help opens How to play in place, so a game in progress isn't lost.
document.querySelector('.f-header-help')?.addEventListener('click', (e) => { e.preventDefault(); openHelp(); });
startMascot();
device.apply();
render();
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
