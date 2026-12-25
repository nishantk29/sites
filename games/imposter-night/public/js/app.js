// Imposter Night shell. Two ways to play, one rule book (engine.js):
//   local   one phone passed around the table, no network (works offline)
//   room    everyone on their own phone with a 6-letter code (Worker + Durable Object). The room screens and rules
//           are the ones every Game Night game shares (../rooms); room.js gives them this game.
import { h, mark, field, keepFocus } from './dom.js';
import * as E from './engine.js';
import { names as nameStore, prefs } from './store.js';
import { codeFromLink, roomClient } from '../rooms/client.js';
import { againRow, lobbyScreen, playerList, roomBar as sharedBar, roomsScreen, settingsPanel, waitingNote } from '../rooms/lobby.js';
import * as device from '../rooms/device.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet, confirmSheet } from './play.js';
import { CATEGORIES } from './words.js';
import { SHAPES, SIZES } from './shapes.js';
import { board, pad, pawn, replay, hasDraft, newDraft, shapeIcon, colorOf } from './board.js';
import { homeHtml, startMascot } from './home.js';
import { MASCOT } from './mascot.js';

const app = document.getElementById('app');
const S = { entry: 'host',
  screen: 'home', mode: null, error: '', offset: 0,
  cfg: { count: 5, turns: 2, seconds: 20, category: '', target: E.DEFAULTS.target, ...prefs.load() },
  names: nameStore.load(), game: null, scores: {}, round: 1, ui: { show: false, pick: null }, draft: null, draftKey: null,
  st: null, link: null, timer: null, cue: null, back: null,
};
const PHONE = ['fx', 'buzz', 'sound', 'awake']; // this phone's settings in a room
const ignorable = /still time|Drawing is over|not your turn|turn has not started|Time ran out/i;

// The one-phone game saves after every move, so a reload or a closed tab loses nothing; home offers Resume.
const saved = savedGame({ key: 'imposter-night', version: 1 });
const persist = () => { if (S.game) saved.save({ game: S.game, scores: S.scores, round: S.round }); };
// Back steps through the screens; a sheet (Settings, the menu) closes first. It never drops a game.
const stack = backStack({ onBack: (depth, screen) => backTo(depth === 0 ? 'home' : screen) });

// The room this phone is in. Every change from the server lands here and redraws.
const client = roomClient({ key: 'imposter-night', onChange: onRoom });
let sheet = null; // the open Settings sheet in a room, refilled when the room sends new settings
function onRoom(rs) {
  if (rs.error && ignorable.test(rs.error)) rs.error = ''; // a timeout another phone already sent, and the like
  S.st = rs.view;
  if (S.mode !== 'room') return;
  if (rs.view) {
    S.offset = rs.view.now - rs.received;
    const next = rs.view.phase === 'lobby' ? 'lobby' : 'play';
    if (S.screen === 'how') S.back = next; else S.screen = next;
    cue(rs.view);
  } else if (rs.net === 'idle' && ['lobby', 'play'].includes(S.screen)) S.screen = 'rooms'; // removed, or the room ended
  device.awake(!!rs.view && rs.view.phase === 'play');
  render();
  sheet?.refill?.();
}
// A buzz when your own drawing turn starts, or when it is your turn to guess. Not for the state a phone gets when it
// opens or reconnects, so a phone that slept does not buzz again for a turn it already knew about.
function cue(v) {
  const g = v.game, me = v.me?.id;
  if (!g || !me) return;
  const key = g.phase === 'draw' && g.current === me ? `draw${v.round}.${g.turn}` : g.phase === 'guess' && g.suspect === me ? `guess${v.round}` : '';
  if (S.cue !== null && key && key !== S.cue) device.buzz([60, 40, 60]); // null: the first state this phone got
  S.cue = key;
}

const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
const title = (t) => h('h2', { class: 'screen-title' }, t);
const help = (t, id) => h('p', { class: 'muted', id }, t);
const errorText = () => (S.mode === 'room' ? client.S.error : S.error);
const errorBox = () => (errorText() ? h('p', { class: 'error', role: 'alert' }, errorText()) : null);
const idx = (v, id) => v.players.findIndex((p) => p.id === id);
const nameOf = (v, id) => v.players.find((p) => p.id === id)?.name ?? '';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function labelled(text, control, note) {
  const id = control.id || `f-${Math.random().toString(36).slice(2, 7)}`; control.id = id;
  const noteEl = note ? help(note, `${id}-h`) : null;
  if (noteEl) control.setAttribute('aria-describedby', noteEl.id);
  return h('div', { class: 'pair' }, h('label', { for: id }, text), control, noteEl);
}
const select = (id, options, value, onchange) => h('select', { id, onchange: (e) => onchange(e.target.value) }, options.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));

// ---- the game's state, whichever way it is played ---------------------------------------------------------------------
const inRoom = () => S.mode === 'room';
const gameNow = () => (inRoom() ? S.st?.game : S.game); // the engine's state (one phone) or the room's view of it
const scoresNow = () => (inRoom() ? Object.fromEntries((S.st?.lobby?.players || []).map((p) => [p.id, p.score])) : S.scores);
// The game is over once a round's result has someone on the target score. Its scores stay until the next game.
function gameOver() {
  const g = gameNow();
  return !!g && g.phase === 'result' && E.gameResult(scoresNow(), g.players.map((p) => p.id), E.targetOf(g.settings)).over;
}
const isHost = () => (inRoom() ? !!S.st?.me?.host : true);
const inProgress = () => S.screen === 'play' && !!gameNow() && !gameOver();

// ---- how moves reach the rules --------------------------------------------------------------
function send(msg) {
  if (S.mode === 'room') { client.send(msg); return; }
  const before = S.game.phase;
  const r = E.act(S.game, msg, Date.now());
  if (r.error) { S.error = r.error; render(); return; }
  S.game = r.state; S.error = ''; S.ui = { show: false, pick: null };
  if (before !== 'result' && r.state.phase === 'result') for (const [id, n] of Object.entries(r.state.result.points)) S.scores[id] = (S.scores[id] || 0) + n;
  persist();
  render();
}

// ---- screens: moving between them -----------------------------------------------------------------------------------
// A screen the player opens gets a history entry, so Back returns to the screen they came from.
function go(screen) {
  if (screen !== S.screen) stack.push(screen);
  S.screen = screen;
  render();
}
// A game starts from the page it was opened on: the history is reset first, so Back from its first screen is home
// (with Resume), and a game never piles up history.
function enter(screen) {
  stack.reset().then(() => { stack.push(screen); S.screen = screen; render(); });
}
// The on-screen Back button is the browser's Back when there is history to go to, so the two stay in step.
const goBack = (fallback) => { if (stack.depth > 0) history.back(); else { S.screen = fallback; render(); } };
// Where the browser's Back lands: the screen the history entry names.
function backTo(screen) {
  // Back in an online game in progress opens its Host menu, so Back never drops the room.
  if (inRoom() && S.screen === 'play' && S.st?.game) { stack.push('play'); document.querySelector('.f-nav-btn, .f-menu-btn')?.click(); return; }
  const kept = { how: true, play: !!(S.game || S.st?.game), lobby: !!S.st, setup: !inRoom() };
  if (kept[screen]) { S.screen = screen; render(); return; }
  goHome();
}
// Closes any open sheet (the menu, Settings, a confirm step) that the screen underneath no longer belongs to.
function closeSheets() {
  for (const d of document.querySelectorAll('dialog.f-sheet[open]')) { d.close(); d.remove(); }
  sheet = null;
}
// Home, keeping what home offers: a one-phone game (Resume) and a room this phone is in (its seat is kept).
function goHome() {
  if (inRoom()) client.pause();
  closeSheets();
  S.mode = null; S.game = null; S.st = null; S.link = null; S.error = ''; S.screen = 'home';
  device.awake(false);
  render();
}
// The game ends on this phone: the scores and the save go, and home opens. A room is left by leave().
async function endGame() {
  saved.clear();
  S.game = null; S.scores = {}; S.round = 1; S.mode = null; S.st = null; S.link = null;
  closeSheets();
  await stack.reset();
  S.screen = 'home'; S.error = '';
  device.awake(false);
  render();
}
// Leave the room for good (the seat goes), or on this phone end the game.
async function leave() {
  if (S.mode === 'room') client.leave();
  await endGame();
}
// Back to the home page from the host-or-join page; a room this phone is still in stays saved.
const roomsBack = () => stack.reset().then(goHome);

// ---- one phone ------------------------------------------------------------------------------
function startLocal() {
  const used = new Set();
  const players = Array.from({ length: S.cfg.count }, (_, i) => {
    let name = (S.names[i] || '').trim().slice(0, 16) || `Player ${i + 1}`;
    while (used.has(name.toLowerCase())) name += ` ${i + 1}`;
    used.add(name.toLowerCase());
    return { id: `p${i + 1}`, name };
  });
  const r = E.createGame({ players, settings: { turns: S.cfg.turns, seconds: S.cfg.seconds, category: S.cfg.category || null, target: S.cfg.target }, now: Date.now(), autoStart: false });
  if (r.error) { S.error = r.error; render(); return; }
  S.round = S.keepScores ? S.round + 1 : 1;
  S.mode = 'local'; S.offset = 0; S.game = r.state; S.error = ''; S.ui = { show: false, pick: null }; S.draft = null;
  if (!S.keepScores) S.scores = {};
  S.keepScores = false;
  persist();
  enter('play');
}
// Same players, and the settings as they stand now. The result screen's Play again: a new game once someone has won.
function playAgain() {
  S.keepScores = !gameOver();
  startLocal();
}
function newGame() {
  saved.clear();
  S.game = null; S.mode = null; S.scores = {}; S.round = 1; S.error = '';
  enter('setup');
}
function resume() {
  const s = saved.load();
  if (!s?.game) { S.screen = 'home'; render(); return; }
  S.mode = 'local'; S.offset = 0; S.game = s.game; S.scores = s.scores || {}; S.round = s.round || 1; S.ui = { show: false, pick: null }; S.draft = null; S.error = '';
  enter('play');
}

// ---- rooms ----------------------------------------------------------------------------------
function openRooms(code = null, entry = 'host') {
  S.mode = 'room'; S.link = code; S.entry = code ? 'join' : entry; S.error = ''; client.clearError();
  go(client.S.view ? (client.S.view.phase === 'lobby' ? 'lobby' : 'play') : 'rooms');
}

// ---- pieces ---------------------------------------------------------------------------------
// Every screen is the kit's frame (docs/design-standard.md): a lead pane (the hero, the role, the drawing) and a side
// pane (everything you act on). They stack on a phone and sit side by side on a laptop or a phone held sideways.
// On a play screen the lead pane is one field of the game's colour, from the top bar to the edges, holding the turn, the
// timer and the drawing. A moment (passing the phone, a role, a guess) is all field: nothing else is on the screen.
function screen(lead, side, { play = false, top = null, h1 = true, cls = '', wrap = '' } = {}) {
  const pane = (kind) => `f-pane f-pane--${kind}${cls ? ` ${cls}` : ''}`;
  const heading = h1 ? h('h1', { class: 'f-sr-only' }, 'Imposter Night') : null;
  const main = h('main', { id: 'main', class: `f-wrap${play ? ' f-wrap--play' : ''}` },
    h('div', { class: pane('lead') }, heading, top ? h('div', { class: 'play-top' }, top) : null, lead),
    h('div', { class: pane('side') }, side));
  if (wrap) main.classList.add(...wrap.split(' '));
  return main;
}
// Every in-game screen starts with the play bar: the round, and the Host menu at its end (docs/design-standard.md).
const playScreen = (top, lead, side) => screen(lead, side, { play: true, wrap: 'is-board', top: [playBar(), ...top] });
const moment = (lead, side, look = '') => screen(lead, side, { play: true, wrap: `is-moment${look}`, top: [playBar()] });
// The button for the next step. On an upright phone it stays at the foot of the screen, on the page's own colour.
const dock = (...kids) => h('div', { class: 'dock' }, kids);
const bigPawn = (i, opts) => h('div', { class: 'big-pawn' }, pawn(i, opts));
function openHelp() {
  if (S.screen !== 'how') { S.back = S.screen; go('how'); }
}
const roomBar = () => (inRoom() && S.st ? sharedBar(client) : null);

// The Host menu's items. Only the items that do something now are shown (menuItems in play.js).
function menuConfig() {
  const room = inRoom();
  return {
    room,
    items: ['home', 'settings', 'newRound', 'help', 'end'],
    labels: { newRound: 'Play again' },
    hints: {
      home: room ? 'Leave the game screen. Your seat is kept' : 'Your game is saved',
      settings: 'Applies from the next round',
      newRound: 'Same players',
    },
    confirm: {
      home: room
        ? { title: 'Leave the game screen?', body: 'Your seat is kept. Open the game again to come back to it.', ok: 'Leave', cancel: 'Keep playing' }
        : { title: 'Leave this game?', body: 'Your game is saved. Open it again to pick up where you left off.', ok: 'Leave', cancel: 'Keep playing' },
      end: room
        ? { title: 'End this game?', body: 'Everyone goes back to the lobby. The scores are kept.', ok: 'End game', cancel: 'Keep playing' }
        : { title: 'End the game?', body: 'The scores and the drawing are lost. This can’t be undone.', ok: 'End game', cancel: 'Keep playing' },
    },
    extra: room ? [{ id: 'room', label: 'Room and players', hint: 'Who is here, sound and vibration', all: true }] : [],
  };
}
const menuCtx = () => ({ host: isHost(), inProgress: inProgress(), roundOver: gameNow()?.phase === 'result' });
const menuOn = () => ({
  home: () => stack.reset().then(goHome),
  settings: openSettings,
  newRound: () => (inRoom() ? client.send({ type: 'start' }) : playAgain()),
  help: openHelp,
  end: () => (inRoom() ? client.send({ type: 'lobby' }) : endGame()),
  room: openRoomSheet,
});
// The play bar, with the Host menu at its end. Online games redraw often; mountMenu keeps one menu per page.
function playBar() {
  const over = gameOver();
  const n = inRoom() ? S.st?.round : S.round;
  const bar = h('div', { class: 'play-bar f-playbar' }, h('p', { class: 'round-count' }, over ? 'Final standings' : `Round ${n || 1}`));
  mountMenu({ mount: bar, config: menuConfig(), ctx: menuCtx, on: menuOn(), stack });
  return bar;
}

// Settings: the game's own choices, in the setup screen, the lobby and the Settings sheet. pick(key, value) gets each change.
const TARGET_NOTE = 'The game ends after the round in which someone reaches this score. The highest score wins.';
const coerce = (key, raw) => (key === 'category' ? raw || null : Number(raw));
function settingFields(s, pick, ids = 'cfg') {
  const sel = (name, options, value, key) => select(`${ids}-${name}`, options, value, (raw) => pick(key, coerce(key, raw)));
  return [
    labelled('Turns each', sel('turns', E.TURN_CHOICES.map((n) => [n, plural(n, 'turn')]), s.turns, 'turns'), 'You add one mark on each turn. More turns give the imposter more to copy.'),
    labelled('Time per turn', sel('seconds', E.SECOND_CHOICES.map((n) => [n, `${n} seconds`]), s.seconds, 'seconds'), 'When time runs out, whatever you have drawn so far counts. If you drew nothing, you miss that turn.'),
    labelled('Category', sel('cat', [['', 'Random'], ...CATEGORIES.map((x) => [x, x])], s.category || '', 'category'), 'The crew sees the word and its category. The imposter sees only the category.'),
    labelled('Play to', sel('target', E.TARGET_CHOICES.map((n) => [n, plural(n, 'point')]), E.targetOf(s), 'target'), TARGET_NOTE),
  ];
}
const SETTINGS_NOTE = 'These apply from the next round. The round you are playing keeps its time.';
function openSettings() {
  if (inRoom()) {
    if (sheet) return;
    sheet = settingsSheet({
      title: 'Settings', note: SETTINGS_NOTE, stack,
      body: () => settingFields(client.S.view?.lobby?.settings || {}, (key, v) => client.send({ type: 'settings', settings: { [key]: v } }), 'rm'),
    });
    sheet.then(() => { sheet = null; });
    return;
  }
  settingsSheet({
    title: 'Settings', note: SETTINGS_NOTE, stack,
    body: () => settingFields(S.cfg, (key, v) => { S.cfg[key] = v; prefs.save(S.cfg); }, 'set'),
  });
}
// A room's player list, this phone's own settings and Leave game, from the Host menu's last item.
async function leaveAsk() {
  const yes = await confirmSheet({ title: 'Leave this game?', body: 'You leave the room for good.', ok: 'Leave', cancel: 'Keep playing', danger: true, stack });
  if (yes) leave();
}
function openRoomSheet() {
  settingsSheet({
    title: 'Room and players', stack,
    body: () => {
      const v = client.S.view;
      return [
        playerList(client, { scores: true }),
        settingsPanel({ only: PHONE }),
        v?.me?.canLeave === false ? h('p', { class: 'rm-status' }, 'You can leave between rounds.') : btn('Leave game', leaveAsk, 'danger'),
      ];
    },
  });
}

function roleCard(v, i) {
  if (v.role === 'imposter') return h('section', { class: 'card role imposter', 'aria-label': 'Your role' }, bigPawn(i, { imposter: true }),
    h('p', { class: 'label' }, `Category: ${v.category}`), h('p', { class: 'role-big' }, 'You are the imposter'),
    h('p', { class: 'lede' }, 'You don’t know the word. Draw things that fit in, and work it out from what the others draw.'));
  return h('section', { class: 'card role', 'aria-label': 'Your role' }, bigPawn(i),
    h('p', { class: 'label' }, `You are on the crew. Category: ${v.category}`), h('p', { class: 'role-big' }, v.word),
    h('p', { class: 'lede' }, 'Draw something that shows you know the word, but don’t make it too easy. The imposter is copying you.'));
}
const roleLook = (v) => (v.role === 'imposter' ? ' is-imposter' : '');

function legend(v) {
  return h('ul', { class: 'legend', 'aria-label': 'Players and their numbers' }, v.players.map((p, i) => h('li', { class: v.current === p.id ? 'now' : '' },
    pawn(i), h('span', { class: 'who' }, p.name), v.current === p.id ? h('span', { class: 'f-sr-only' }, ' (drawing)') : null)));
}
const marksOf = (v, id) => v.marks.filter((m) => m.by === id).map((m) => E.describeMark(m));
function drawingAsText(v) {
  const rows = v.marks.map((m) => h('li', {}, `${nameOf(v, m.by)} ${E.describeMark(m)}.`));
  return h('details', { class: 'tools' }, h('summary', {}, 'Read the drawing as text'),
    rows.length ? h('ol', { class: 'plain' }, rows) : h('p', { class: 'muted' }, 'Nothing drawn yet.'));
}
const canvasLabel = (v) => `Shared drawing with ${plural(v.marks.filter((m) => m.kind !== 'skip').length, 'mark')}. Open Read the drawing as text to hear every mark described.`;

function startTimer(v, timeEl, fillEl, expire) {
  clearInterval(S.timer);
  const total = v.settings.seconds * 1000; let last = 0;
  const tick = () => {
    const left = v.deadline - (Date.now() + S.offset);
    timeEl.textContent = `${Math.max(0, Math.ceil(left / 1000))} seconds left`;
    fillEl.style.transform = `scaleX(${Math.min(1, Math.max(0, left / total))})`;
    if (left <= 0 && Date.now() - last > 1000) { last = Date.now(); expire(left); }
  };
  tick(); S.timer = setInterval(tick, 200);
}
const timerBox = () => { const t = h('p', { class: 'timer' }), f = h('div', { class: 'timefill' }); return { t, f, el: h('div', { class: 'timebox' }, t, h('div', { class: 'timebar', 'aria-hidden': 'true' }, f)) }; };

// ---- screens: home and setup ----------------------------------------------------------------
// The kit's home template (packages/game-kit/home.js): the hero and one action panel, placed like every other game.
// How to play lives on /help, behind the top bar's help icon. Fixed text only, so it is safe to parse.
function home() {
  const resumeOffer = resumeAction(saved);
  const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
    title: 'Imposter Night',
    tagline: 'Everyone draws the same secret word, except the imposter. Add one mark each, then vote on who was faking it.',
    players: `For ${E.MIN_PLAYERS} to ${E.MAX_PLAYERS} players`,
    mascot: MASCOT,
    primary: resumeOffer || { label: 'Host a game', act: 'host', note: 'Everyone joins with the room code or by scanning it, and plays on their own phone. Needs a connection.' },
    secondary: [...(resumeOffer ? [{ label: 'Host a game', act: 'host' }] : []), { label: 'Join a game', act: 'join', note: 'Type the room code from the Host’s screen.' },
      ...(resumeOffer ? [{ label: 'Start over', act: 'local' }] : [{ label: 'Play on one phone', act: 'local', note: 'One phone goes around the table. Works without a signal.' }])],
  }), 'text/html').body.firstElementChild);
  const err = errorBox();
  if (err) main.querySelector('.f-home__panel').prepend(err);
  const acts = {
    local: () => newGame(),
    resume: () => resume(),
    host: () => openRooms(null, 'host'),
    join: () => openRooms(null, 'join'),
  };
  for (const b of main.querySelectorAll('[data-act]')) b.addEventListener('click', () => acts[b.dataset.act]());
  return main;
}

function how() {
  return screen([title('How to play'),
    h('p', { class: 'lede goal' }, 'The crew wins by catching the imposter. The imposter wins by blending in, or by guessing the secret word.'),
    h('p', { class: 'lede' }, 'Play on one phone that you pass around, or on everyone’s own phone with a room code. In a room, the Host taps ', h('strong', {}, 'Start game'), '.')],
    [h('ol', { class: 'plain steps' },
      h('li', {}, 'Each player looks at their role in private. The crew sees a category and a secret word. The imposter sees only the category.'),
      h('li', {}, 'Take turns adding one mark to the shared drawing: one line, or one sticker. Tap ', h('strong', {}, 'Done'), ' before time runs out.'),
      h('li', {}, 'Crew, show that you know the word, but don’t make it too easy. Imposter, copy the crew and try to work out the word.'),
      h('li', {}, 'When every turn is done, everyone picks who they think the imposter is and taps ', h('strong', {}, 'Lock in vote'), '. Votes are secret.'),
      h('li', {}, 'If a crew player gets the most votes, the vote is tied, or nobody votes, the imposter wins.'),
      h('li', {}, 'If the imposter gets the most votes, they get one guess at the word. A right guess still wins it for the imposter.')),
    h('p', { class: 'muted example' }, 'For example, the category is Animals and the word is giraffe. Ana draws a long neck, Ben adds spots, and Cy, the imposter, adds a tail to fit in. If the table votes for Cy, Cy can still win by guessing giraffe.'),
    h('p', { class: 'muted' }, 'Points: if the crew wins, every crew player gets 2. If the imposter wins, they get 3 for escaping or 2 for guessing the word. Anyone who voted for the imposter gets 1 more. Scores add up over the rounds, and the first player to 5 points wins the game (the Host can pick another target). If two players pass it in the same round, the higher score wins, and equal scores share the win.'),
    h('p', { class: 'muted' }, 'You can place a sticker with the arrow keys and Enter, and Read the drawing as text describes every mark, so nobody needs to see or draw to play.'),
    h('div', { class: 'spacer' }),
    btn('Back', () => goBack(S.back || 'home'), 'primary')]);
}

function setup() {
  const c = S.cfg;
  const save = () => { prefs.save(c); nameStore.save(S.names); };
  const nameInputs = Array.from({ length: c.count }, (_, i) => {
    const el = h('input', { id: `name-${i}`, type: 'text', maxlength: 16, autocomplete: 'off', placeholder: `Player ${i + 1}`, value: S.names[i] || '', oninput: (e) => { S.names[i] = e.target.value; save(); } });
    return h('div', { class: 'name-row' }, h('label', { for: `name-${i}`, class: 'swatch', style: `background:${colorOf(i)}` }, h('span', { class: 'f-sr-only' }, 'Name for player '), String(i + 1)), el);
  });
  return screen([title('Who’s playing?'), h('p', { class: 'lede' }, 'Add names in the order you sit. One of you will be the imposter.'),
    h('div', { class: 'lineup' }, nameInputs.map((_, i) => pawn(i)))],
    [labelled('Players', select('cfg-count', Array.from({ length: E.MAX_PLAYERS - E.MIN_PLAYERS + 1 }, (_, i) => [i + 4, `${i + 4} players`]), c.count, (v) => { c.count = Number(v); save(); keepFocus(render); }), '4 to 10 people.'),
    h('div', { class: 'names' }, nameInputs),
    h('details', { class: 'tools', open: S.moreOpen || false, ontoggle: (e) => { S.moreOpen = e.target.open; } }, h('summary', {}, 'Turns, time, category and score'), h('div', { class: 'stack' },
    labelled('Turns each', select('cfg-turns', E.TURN_CHOICES.map((n) => [n, plural(n, 'turn')]), c.turns, (v) => { c.turns = Number(v); save(); }), 'You add one mark on each turn. More turns give the imposter more to copy.'),
    labelled('Time per turn', select('cfg-seconds', E.SECOND_CHOICES.map((n) => [n, `${n} seconds`]), c.seconds, (v) => { c.seconds = Number(v); save(); }), 'When time runs out, whatever you have drawn so far counts. If you drew nothing, you miss that turn.'),
    labelled('Category', select('cfg-cat', [['', 'Random'], ...CATEGORIES.map((x) => [x, x])], c.category, (v) => { c.category = v; save(); }), 'The crew sees the word and its category. The imposter sees only the category.'),
    labelled('Play to', select('cfg-target', E.TARGET_CHOICES.map((n) => [n, plural(n, 'point')]), E.targetOf(c), (v) => { c.target = Number(v); save(); }), TARGET_NOTE))),
    errorBox(),
    dock(btn('Start game', startLocal, 'primary')), btn('Back', () => goBack('home'))], { wrap: 'is-setup' });
}

function roomsPage() {
  return screen(h('div', { class: 'lineup' }, [0, 1, 2, 3].map((i) => pawn(i, { imposter: i === 2 }))), roomsScreen(client, { code: S.link, mode: S.entry, onBack: roomsBack, hostNote: '4 to 10 players. You play too. Everyone needs an internet connection.' }), { wrap: 'is-lobby is-entry' });
}

function lobby() {
  const L = S.st.lobby;
  const set = (patch) => client.send({ type: 'settings', settings: patch });
  const pickers = h('div', { class: 'stack' },
    labelled('Turns each', select('cfg-turns', E.TURN_CHOICES.map((n) => [n, plural(n, 'turn')]), L.settings.turns, (v) => set({ turns: Number(v) })), 'You add one mark on each turn.'),
    labelled('Time per turn', select('cfg-seconds', E.SECOND_CHOICES.map((n) => [n, `${n} seconds`]), L.settings.seconds, (v) => set({ seconds: Number(v) })), 'When time runs out, whatever you have drawn so far counts.'),
    labelled('Category', select('cfg-cat', [['', 'Random'], ...CATEGORIES.map((x) => [x, x])], L.settings.category || '', (v) => set({ category: v || null })), 'The crew sees the word and its category. The imposter sees only the category.'),
    labelled('Play to', select('cfg-target', E.TARGET_CHOICES.map((n) => [n, plural(n, 'point')]), E.targetOf(L.settings), (v) => set({ target: Number(v) })), TARGET_NOTE));
  const blurb = `${plural(L.settings.turns, 'turn')} each, ${L.settings.seconds} seconds per turn, ${L.settings.category ? `category ${L.settings.category}` : 'random category'}, first to ${plural(E.targetOf(L.settings), 'point')} wins.`;
  const room = lobbyScreen(client, { settings: pickers, startLabel: 'Start game', blurb, onLeave: leave, after: [btn('How to play', openHelp), settingsPanel({ only: PHONE })] });
  return screen(room.querySelector('.rm-lead'), room.querySelector('.rm-side'), { cls: 'rm', wrap: 'is-lobby' });
}

// Someone who joined mid-round watches the drawing and plays from the next round.
function watchScreen(v) {
  return playScreen([roomBar(), waitingNote(client), errorBox()],
    [board(v.marks, v.players, canvasLabel(v)), legend(v)],
    [h('p', { class: 'muted' }, `The category is ${v.category}. You don’t see the word this round.`), drawingAsText(v)]);
}

// ---- screens: the game, for either mode -------------------------------------------------------
function passScreen(v, who, action, label, text) {
  return moment([bigPawn(idx(v, who.id)), h('p', { class: 'label' }, 'Pass the phone to'), h('p', { class: 'big' }, who.name), h('p', { class: 'lede' }, text)],
    [errorBox(), btn(label, action, 'primary')]);
}

function revealScreen(v, meId, isLocal) {
  if (isLocal) {
    const next = v.players.find((p) => !v.seen.includes(p.id));
    if (!S.ui.show) return passScreen(v, next, () => { S.ui.show = true; render(); }, 'See my role', 'Everyone else, look away.');
    const mine = E.viewFor(S.game, next.id);
    return moment(roleCard(mine, idx(v, next.id)), [errorBox(), btn('Hide and pass on', () => send({ type: 'ready', by: next.id }), 'primary')], roleLook(mine));
  }
  const mine = v;
  const waiting = v.players.length - v.seen.length;
  return moment(roleCard(mine, idx(v, meId)), [roomBar(), errorBox(),
    v.seen.includes(meId) ? h('p', { class: 'status', role: 'status' }, `Waiting for ${plural(waiting, 'player')} to be ready.`)
      : btn('I’m ready', () => send({ type: 'ready' }), 'primary'),
    S.st.me.host && waiting ? btn('Skip waiting', () => send({ type: 'force' })) : null], roleLook(mine));
}

function drawScreen(v, meId) {
  const isLocal = S.mode === 'local';
  const turnId = v.current, mine = turnId === meId || isLocal;
  const who = nameOf(v, turnId), i = idx(v, turnId);
  if (S.draftKey !== v.turn) { S.draft = newDraft(); S.draftKey = v.turn; }
  const d = S.draft;
  const head = h('div', { class: 'turnhead' }, h('p', { class: 'label' }, `Turn ${v.turn + 1} of ${v.turns}`),
    h('h2', { class: 'screen-title', role: 'status' }, isLocal || turnId !== meId ? `${who}’s turn` : 'Your turn'));

  if (isLocal && v.waiting) {
    return playScreen([head, errorBox()], [board(v.marks, v.players, canvasLabel(v)), legend(v)],
      [dock(h('p', { class: 'muted' }, `Pass to ${who}. Time starts when you tap.`), btn('Start my turn', () => send({ type: 'begin', by: turnId }), 'primary')), drawingAsText(v)]);
  }
  const tm = timerBox();
  if (!mine) {
    startTimer(v, tm.t, tm.f, (left) => { if (left < -3000) send({ type: 'timeout' }); });
    return playScreen([roomBar(), head, errorBox(), tm.el], [board(v.marks, v.players, canvasLabel(v)), legend(v)],
      [h('p', { class: 'muted', role: 'status' }, `${who} is drawing.`), drawingAsText(v)]);
  }
  const submit = () => {
    if (!hasDraft(d)) return;
    send(d.mode === 'line' ? { type: 'stroke', by: turnId, points: d.points } : { type: 'shape', by: turnId, shape: d.shape, x: d.x, y: d.y, size: d.size });
  };
  const done = btn('Done', submit, 'primary', hasDraft(d) ? {} : { disabled: true });
  const sync = () => { done.disabled = !hasDraft(d); };
  startTimer(v, tm.t, tm.f, (left) => {
    if (S.mode === 'room' && S.beeped !== v.turn) { S.beeped = v.turn; device.beep(); }
    if (hasDraft(d) && left > -2000) submit(); else send({ type: 'timeout', by: turnId });
  });
  const modeBtn = (m, label) => btn(label, () => { d.mode = m; render(); }, 'secondary', { 'aria-pressed': String(d.mode === m) });
  const tools = d.mode === 'sticker' ? h('div', { class: 'stack' },
    h('div', { class: 'shapes', role: 'group', 'aria-label': 'Sticker shape' }, SHAPES.map((sh) => h('button', { type: 'button', class: 'f-btn f-btn--secondary shape', 'aria-pressed': String(d.shape === sh), onclick: () => { d.shape = sh; render(); } }, shapeIcon(sh), h('span', {}, sh[0].toUpperCase() + sh.slice(1))))),
    h('div', { class: 'f-btn-row', role: 'group', 'aria-label': 'Sticker size' }, Object.keys(SIZES).map((z) => btn(z[0].toUpperCase() + z.slice(1), () => { d.size = z; render(); }, 'secondary', { 'aria-pressed': String(d.size === z) }))))
    : null;
  return playScreen([roomBar(), head, errorBox(), tm.el],
    [pad({ marks: v.marks, players: v.players, index: i, draft: d, onChange: sync, onConfirm: submit }), legend(v)],
    [h('p', { class: 'muted', id: 'pad-help' }, d.mode === 'line' ? 'Draw one line without lifting your finger. Touching again starts the line over. Then tap Done. On a keyboard, tap Place a sticker and use the arrow keys.' : 'Tap the canvas to place the sticker, then tap Done. On a keyboard, move it with the arrow keys and press Enter.'),
    h('div', { class: 'f-btn-row' }, modeBtn('line', 'Draw a line'), modeBtn('sticker', 'Place a sticker')), tools, dock(done),
    drawingAsText(v)]);
}

function voteBody(v, voterId, onLock) {
  const pick = S.ui.pick;
  const lock = btn('Lock in vote', () => onLock(pick), 'primary', pick ? {} : { disabled: true });
  return [h('p', { class: 'muted' }, 'Pick a player to see only their marks. Your vote is secret and final.'),
    h('ul', { class: 'votes' }, v.players.filter((p) => p.id !== voterId).map((p) => {
      const lines = marksOf(v, p.id);
      return h('li', {}, h('button', { type: 'button', class: 'f-btn f-btn--secondary vote', 'aria-pressed': String(pick === p.id), onclick: () => { S.ui.pick = p.id; render(); } },
        h('span', { class: 'swatch', style: `background:${colorOf(idx(v, p.id))}`, 'aria-hidden': 'true' }, String(idx(v, p.id) + 1)),
        h('span', { class: 'vname' }, h('b', {}, p.name), h('small', {}, lines.length ? lines.join('; ') : 'Added nothing'))));
    })), dock(lock)];
}

// The drawing on the vote screen: picking a player lights up their marks, and Replay shows the order it was built in.
function studyBoard(v) {
  const svg = board(v.marks, v.players, canvasLabel(v), S.ui.pick);
  const who = h('p', { class: 'muted replay-who', 'aria-live': 'polite' });
  return [svg, btn('Replay the drawing', () => replay(svg, v.marks, v.players, (t) => { who.textContent = t; })), who];
}

function voteScreen(v, meId, isLocal) {
  if (isLocal) {
    const voter = v.players.find((p) => !v.voted.includes(p.id));
    if (!S.ui.show) return passScreen(v, voter, () => { S.ui.show = true; render(); }, 'Start my vote', 'Time to vote in secret. Everyone else, look away.');
    return playScreen([errorBox(), title(`${voter.name}, who is the imposter?`)], studyBoard(v),
      [...voteBody(v, voter.id, (pick) => send({ type: 'vote', by: voter.id, target: pick })), drawingAsText(v)]);
  }
  if (v.voted.includes(meId)) {
    return playScreen([roomBar(), errorBox(), title('Vote locked in')], board(v.marks, v.players, canvasLabel(v)),
      [h('p', { class: 'status', role: 'status' }, `${v.voted.length} of ${v.players.length} have voted.`), S.st.me.host ? btn('Skip waiting', () => send({ type: 'force' })) : null]);
  }
  return playScreen([roomBar(), errorBox(), title('Who is the imposter?')], studyBoard(v),
    [...voteBody(v, meId, (pick) => send({ type: 'vote', target: pick })), drawingAsText(v)]);
}

function guessScreen(v, meId, isLocal) {
  const suspect = nameOf(v, v.suspect);
  const text = field('guess-text', { type: 'text', maxlength: 40, autocomplete: 'off', autocapitalize: 'none' });
  const form = () => h('div', { class: 'stack' }, labelled('Your guess at the secret word', text, `The category is ${v.category}.`),
    btn('Lock in guess', () => send({ type: 'guess', by: v.suspect, text: text.value }), 'primary'),
    btn('Skip', () => send({ type: 'guess', by: v.suspect, text: '' })));
  const mineToGuess = isLocal || meId === v.suspect;
  if (isLocal && !S.ui.show) return passScreen(v, v.players[idx(v, v.suspect)], () => { S.ui.show = true; render(); }, 'Make my guess', `${suspect} got the most votes. Everyone else, look away.`);
  return moment(
    [bigPawn(idx(v, v.suspect), { imposter: true }), title(mineToGuess ? 'You were caught' : `${suspect} was caught`),
      h('p', { class: 'lede' }, mineToGuess ? 'The crew found you. Guess the secret word to win anyway.' : `${suspect} is guessing the secret word.`)],
    [roomBar(), errorBox(), mineToGuess ? form() : h('p', { class: 'status', role: 'status' }, 'Waiting for the guess.'),
    !isLocal && S.st.me.host && !mineToGuess ? btn('Skip waiting', () => send({ type: 'force' })) : null], ' is-imposter');
}

function resultScreen(v, scores, isLocal) {
  const r = v.result, crew = r.winner === 'crew';
  const why = E.outcomeReason(r.outcome, v.tally);
  const order = [...v.players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  const target = E.targetOf(v.settings);
  const game = E.gameResult(scores, v.players.map((p) => p.id), target);
  const champs = game.winners.map((id) => nameOf(v, id));
  const gameLine = game.over
    ? h('section', { class: 'champion', 'aria-label': 'Game over' }, h('p', { class: 'label' }, 'Game over'),
      h('p', { class: 'role-big' }, champs.length > 1 ? `${champs.join(' and ')} share the win` : `${champs[0]} wins the game`),
      h('p', { class: 'muted' }, `Top score ${plural(game.top, 'point')}. The target was ${target}.`))
    : h('p', { class: 'muted' }, `First to ${plural(target, 'point')} wins the game.`);
  const voteWords = (p) => `${plural(v.tally.counts[p.id], 'vote')}${v.votes[p.id] ? `, voted for ${nameOf(v, v.votes[p.id])}` : ', did not vote'}`;
  return playScreen([],
    [
      h('section', { class: `card verdict${crew ? '' : ' imposter'}`, 'aria-label': 'Result' },
        h('p', { class: 'role-big' }, crew ? 'The crew wins' : 'The imposter wins'), h('p', { class: 'lede' }, why)),
      h('div', { class: 'lineup' }, v.players.map((p, i) => pawn(i, { imposter: p.id === v.imposter }))),
      h('dl', { class: 'facts' }, h('dt', {}, 'The imposter was'), h('dd', {}, nameOf(v, v.imposter)), h('dt', {}, 'The word was'), h('dd', {}, v.word),
        v.guess?.text ? [h('dt', {}, 'Their guess'), h('dd', {}, v.guess.text)] : null),
      board(v.marks, v.players, canvasLabel(v)), drawingAsText(v)],
    [roomBar(), errorBox(),
    game.over ? null : title('Scores'),
    gameLine,
    h('ul', { class: 'scores' }, order.map((p) => h('li', { class: 'score' }, h('span', { class: 'swatch', style: `background:${colorOf(idx(v, p.id))}`, 'aria-hidden': 'true' }, String(idx(v, p.id) + 1)),
      h('span', { class: 'score-name' }, p.name, h('small', {}, voteWords(p))),
      h('span', { class: 'score-tag' }, r.points[p.id] ? `+${r.points[p.id]}` : ''), h('span', { class: 'score-val' }, String(scores[p.id] || 0))))),
    isLocal ? [dock(game.over ? btn('New game', () => { S.keepScores = false; startLocal(); }, 'primary') : btn('Next round', () => { S.keepScores = true; startLocal(); }, 'primary')),
      btn('Change players', () => { saved.clear(); S.game = null; S.mode = null; S.keepScores = false; enter('setup'); }),
      btn('Imposter Night home', leave)]
      : h('div', { class: 'rm dock' }, againRow(client, { againLabel: game.over ? 'New game' : 'Next round' }))]);
}

function play() {
  const isLocal = S.mode === 'local';
  if (!isLocal && !S.st) return waitPage();
  const meId = isLocal ? null : S.st.me?.id;
  const v = isLocal ? E.viewFor(S.game, null) : S.st.game;
  if (!v) return playScreen([], h('p', { class: 'status', role: 'status' }, 'Getting the game ready.'), [roomBar()]);
  if (!isLocal && S.st.me?.waiting && v.phase !== 'result') return watchScreen(v);
  switch (v.phase) {
    case 'reveal': return revealScreen(v, meId, isLocal);
    case 'draw': return drawScreen(v, meId);
    case 'vote': return voteScreen(v, meId, isLocal);
    case 'guess': return guessScreen(v, meId, isLocal);
    default: return resultScreen(v, isLocal ? S.scores : Object.fromEntries(S.st.lobby.players.map((p) => [p.id, p.score])), isLocal);
  }
}

// A phone that slept or reloaded, on its way back into its room.
const waitPage = () => screen(h('p', { class: 'status', role: 'status' }, `Getting back into room ${client.S.code || ''}.`), [errorBox(), h('div', { class: 'spacer' }), btn('Back', roomsBack)]);
const screens = { home, how, setup, rooms: roomsPage, lobby: () => (S.st ? lobby() : waitPage()), play, wait: waitPage };
let lastKey = '';
// What moves when a new screen arrives: the big pawn steps up and its words follow, or the line-up lands one by one with
// the imposter last. Transform and opacity only, once, and nothing when this phone asks for no animation.
function arrive() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off') return;
  const up = (els, gap, from, start = 0) => [...els].forEach((el, i) => el.animate(
    [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, delay: start + i * gap, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  up(app.querySelectorAll('.big-pawn .pawn'), 0, 'translateY(36px)');
  up(app.querySelectorAll('.is-moment .big, .is-moment .role-big, .is-moment .screen-title'), 0, 'translateY(12px)', 100);
  up(app.querySelectorAll('.is-board .lineup .pawn:not(.is-imposter)'), 30, 'translateY(16px)');
  up(app.querySelectorAll('.is-board .lineup .is-imposter'), 0, 'translateY(-28px) scale(1.3)', 340);
}
function render() {
  clearInterval(S.timer);
  keepFocus(() => { app.replaceChildren(screens[S.screen]()); });
  // A new screen or phase starts at the top of the page; a redraw of the same one keeps the scroll.
  const key = `${S.screen}|${S.game?.phase}|${S.game?.turn}|${S.st?.game?.phase}|${S.st?.game?.turn}|${S.ui.show}`;
  if (key !== lastKey) { lastKey = key; window.scrollTo(0, 0); arrive(); }
}

// The kit top bar is static (index.html). Its help icon opens How to play in place, so a game in progress isn't lost.
document.querySelector('.f-header-help')?.addEventListener('click', (e) => { e.preventDefault(); openHelp(); });
// The logo goes home (the Host ends an online game for everyone first); it and the Game Night link ask before leaving a game in progress (it is saved, so Resume brings it back).
guardLeave({
  inProgress, isHost: () => inRoom() && isHost(),
  endForAll: () => client.send({ type: 'lobby' }),
  goHome: async () => { await stack.reset(); goHome(); },
});
startMascot();

// Opened from a room's link or QR: straight to joining it. Otherwise, a phone that was in a room goes back in.
const linked = codeFromLink();
if (linked) openRooms(linked);
else if (client.saved()?.playerId) {
  S.mode = 'room'; S.screen = 'wait'; render();
  client.resume().then((back) => { if (!back) { S.mode = null; S.screen = 'home'; render(); } });
} else render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
