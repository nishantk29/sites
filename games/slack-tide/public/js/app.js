// Slack Tide's screens: home, setup for one shared screen, the table, the result, a room on everyone's phones, and the
// TV. Rules live in engine.js; in a room the server has the game and this phone only draws what it is sent.
import { homeHtml } from './home.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';
import { newGame, apply, publicView, score, InvalidMove } from './engine.js';
import { computerMove } from './ai.js';
import { h, pool, results, winLine } from './draw.js';
import { playScreen, replaceKeepingFocus, fresh } from './play-screen.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'slack-tide', version: 1 });
const COMPUTERS = ['Ada', 'Bo', 'Cy'];
const LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

let local = null;   // a game on this screen: { game, names, bots: [bool], level, seat, draft, animate }
let online = null;  // an open room: { table }
let tv = null;      // the TV view, while it is up
let timer = null;
let homeNote = '';

const btn = (label, onclick, look = 'primary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
const stack = backStack({ onBack: (depth, screen) => (online ? online.table.away() : show(depth === 0 ? 'home' : screen || 'home')) });
const reloadHome = () => { location.href = '/'; };
guardLeave({ inProgress: () => local !== null && local.game.phase !== 'over', goHome: () => (online ? online.table.away() : reloadHome()) });
const MENU = { items: ['home', 'newRound', 'help', 'end'], labels: { newRound: 'New game', end: 'End game' } };

// ---------- one shared screen ----------
const persist = () => { const { game, names, bots, level } = local; saved.save({ game, names, bots, level }); };

function start({ people, total, level, names = [] }) {
  const all = Array.from({ length: total }, (_, i) => (i < people ? names[i] || (people === 1 ? 'You' : `Player ${i + 1}`) : COMPUTERS[i - people]));
  local = { game: newGame({ names: all, seed: `${Date.now()}-${Math.random()}` }), names: all, bots: all.map((_, i) => i >= people), level, seat: 0, draft: fresh() };
  persist();
  go('table');
}

function resume() {
  const rec = saved.load();
  if (!rec?.game) return go('home');
  local = { ...rec, seat: 0, draft: fresh() };
  go('table');
}

function move(m) {
  try { local.game = apply(local.game, m); } catch (e) { if (!(e instanceof InvalidMove)) throw e; return; }
  local.animate = true;
  persist();
  draw();
}

function localTable() {
  const { game, names, bots, draft } = local;
  if (game.phase === 'over') return resultScreen(publicView(game).players, [btn('Play again', () => start({ people: bots.filter((b) => !b).length, total: names.length, level: local.level, names }), 'primary', { 'data-key': 'again' })], menuBar());
  const people = bots.filter((b) => !b).length;
  // With one person their own pool stays large; with more, whoever is to move.
  if (people === 1) local.seat = bots.indexOf(false); else if (!bots[game.turn]) local.seat = game.turn;
  const mine = !bots[game.turn];
  clearTimeout(timer);
  if (!mine) timer = setTimeout(() => { if (local?.game === game) move(computerMove(game, local.level)); }, 1300);
  const animate = local.animate;
  local.animate = false;
  return playScreen({
    table: publicView(game), names, seat: local.seat, mine, draft, redraw: draw, send: move, animate, bar: menuBar(),
    title: mine ? (people === 1 ? 'Your turn' : `${names[game.turn]}, your turn`) : `${names[game.turn]} is choosing`,
  });
}

function menuBar() {
  const bar = h('div', { class: 'sl-bar' });
  mountMenu({ mount: bar, config: MENU, stack, ctx: () => ({ inProgress: true }), on: {
    home: () => { leaveLocal(); show('home'); stack.reset(); },
    newRound: () => { clearTimeout(timer); go('setup'); },
    end: () => { saved.clear(); leaveLocal(); stack.reset(); show('home'); },
  } });
  return bar;
}

function leaveLocal() { clearTimeout(timer); local = null; }

function resultScreen(players, actions, bar, names = null) {
  const list = names ? players.map((p, i) => ({ ...p, name: names[i] })) : players;
  const best = Math.max(...list.map((p) => score(p.pool).total));
  return h('main', { class: 'sl-end', id: 'main', tabindex: '-1' }, bar,
    h('div', { class: 'sl-water sl-water--end', 'aria-hidden': 'true' }, pool(list.find((p) => score(p.pool).total === best).pool)),
    h('div', { class: 'sl-end__head' }, h('h1', {}, winLine(list)), h('div', { class: 'sl-end__go' }, actions)),
    results(list),
    h('div', { class: 'sl-endpools' }, list.map((p) => h('section', {}, h('h2', {}, p.name), pool(p.pool, { label: p.name })))));
}

// ---------- screens ----------
const screens = {
  home: () => {
    const code = savedRoom();
    const resumeCard = resumeAction(saved);
    const rec = resumeCard && saved.load();
    // A big screen is most likely the TV; a phone is most likely joining one.
    const big = matchMedia('(min-width: 48rem) and (min-height: 30rem)').matches;
    const tvWay = { label: 'Play on a TV', act: 'tv', note: 'This screen is the TV. Everyone joins on their phone.' };
    const here = { label: 'Play on this screen', act: 'setup', note: 'Against computers, or take turns. Works offline.' };
    const rooms = [{ label: 'Join a game', act: 'join' }, { label: 'Host on phones', act: 'host' }];
    const starts = [
      code ? { label: `Rejoin room ${code}`, act: 'rejoin' } : null,
      resumeCard ? { label: 'Resume game', act: 'resume', detail: rec?.names ? `With ${rec.names.filter((n) => n !== 'You').join(', ')}.` : 'Pick up where you left off.' } : null,
      ...(big ? [tvWay, here, ...rooms] : [...rooms, here, tvWay]),
    ].filter(Boolean);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Slack Tide',
      tagline: 'Take creatures from the tide and let them sink into your pool.',
      facts: ['2 to 4 players', 'TV and phones', 'About 10 minutes'],
      steps: [{ icon: 'draw', text: 'Take 1 to 3' }, { icon: 'play', text: 'Drop them in' }, { icon: 'score', text: 'Fill all 20' }],
      primary: starts[0], secondary: starts.slice(1),
    }), 'text/html').body.firstElementChild);
    const on = (act, f) => main.querySelector(`[data-act="${act}"]`)?.addEventListener('click', f);
    on('setup', () => go('setup'));
    on('resume', resume);
    on('tv', () => go('tv'));
    on('host', () => openRoom((t) => t.host()));
    on('join', () => openRoom((t) => t.join()));
    on('rejoin', () => openRoom((t) => t.resume()));
    if (homeNote) main.querySelector('.f-home__actions').prepend(h('p', { class: 'sl-note', role: 'alert' }, homeNote));
    homeNote = '';
    return main;
  },

  setup: () => {
    const pick = { people: 1, total: 2, level: 'medium' };
    const inputs = [];
    const box = h('div', { class: 'sl-setup' });
    const row = (label, options, key) => h('fieldset', {}, h('legend', {}, label), h('div', { class: 'sl-options' }, options.map(([v, text]) =>
      btn(text, () => { pick[key] = v; pick.total = Math.max(pick.total, pick.people, 2); paint(); }, pick[key] === v ? 'primary' : 'secondary', { 'aria-pressed': String(pick[key] === v), 'data-key': `${key}-${v}` }))));
    const paint = () => {
      const bots = pick.total - pick.people;
      while (inputs.length < pick.people) inputs.push(h('input', { type: 'text', maxlength: 16, autocomplete: 'off', 'aria-label': `Name of player ${inputs.length + 1}`, placeholder: `Player ${inputs.length + 1}` }));
      replaceKeepingFocus(box, h('div', {},
        row('People here', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'people'),
        row('Pools in all', [2, 3, 4].filter((n) => n >= pick.people).map((n) => [n, String(n)]), 'total'),
        bots ? row(`Computers (${bots})`, Object.entries(LEVELS), 'level') : null,
        pick.people > 1 ? h('details', {}, h('summary', {}, 'Names (optional)'), inputs.slice(0, pick.people)) : null));
    };
    paint();
    return h('main', { class: 'sl-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Set up the game'), box,
      btn('Start', () => start({ ...pick, names: pick.people > 1 ? inputs.map((i) => i.value.trim()) : [] }), 'primary', { 'data-key': 'start' }));
  },

  table: () => localTable(),
};

function draw() { if (local) replaceKeepingFocus(app, localTable()); }

// show() draws a screen; go() also adds a history entry, so Back returns to the screen before it.
function show(name) {
  if (tv && name !== 'tv') { tv.stop(); tv = null; }
  if (name === 'home') leaveLocal();
  if (name === 'tv') return openTv();
  app.replaceChildren(screens[name]());
  window.scrollTo(0, 0);
}
function go(name) {
  show(name);
  if (name !== 'home') stack.push(name);
}

async function openTv() {
  try {
    const { runTv } = await import('./tv.js');
    tv = runTv(app, { onClose: () => { stack.reset(); show('home'); } });
  } catch {
    homeNote = 'The TV view needs an internet connection the first time.';
    show('home');
  }
}

// ---------- rooms ----------
// The room this phone still has a seat in, or null (rooms/client.js writes it).
function savedRoom() {
  try { const s = JSON.parse(localStorage.getItem('slack-tide:room')); return s?.playerId ? s.code : null; } catch { return null; }
}

let opening = false;
async function openRoom(begin) {
  if (opening || online) return;
  opening = true;
  try {
    const mod = await import('./online.js');
    const draft = fresh();
    let seen = -1;
    const table = mod.seatTable({
      key: 'slack-tide', gameName: 'Slack Tide', seats: 4,
      onScreen: (node) => { app.replaceChildren(h('main', { class: 'sl-page sl-room', id: 'main', tabindex: '-1' }, node)); tableSize(node); },
      onTable: (view, info) => {
        const animate = seen >= 0 && view.game.n === seen + 1;
        const first = seen < 0 || !app.querySelector('.sl-play');
        seen = view.game.n;
        drawRoom(view, draft, info, animate);
        if (first) window.scrollTo(0, 0); // the lobby's Start button is far down
      },
      onClosed: (note) => { online = null; homeNote = note; stack.reset(); show('home'); },
    });
    await table.ready;
    online = { table };
    stack.push('room');
    await begin(table);
  } catch (e) {
    console.error(e);
    homeNote = 'Rooms need an internet connection. Try again in a moment.';
    show('home');
  } finally { opening = false; }
}

// The lobby is the shared one. Added here: how many pools there will be, and only that many open seats listed.
function tableSize(node) {
  const view = online?.table.view;
  if (!view || view.phase !== 'lobby' || !node.matches('.rm-lobby')) return;
  const size = Math.max(view.lobby.settings.seats || 2, view.lobby.players.length);
  [...node.querySelectorAll('.st-open')].slice(size - view.lobby.players.length).forEach((li) => li.remove());
  const status = node.querySelector('.rm-status[role="status"]');
  if (status) status.textContent = view.me.host ? 'Everyone in? Tap Start.' : 'The Host starts the game when everyone is in.';
  if (!view.me.host) return;
  status?.before(h('div', { class: 'sl-options', role: 'group', 'aria-label': 'Pools in all' }, h('span', {}, 'Pools'),
    [2, 3, 4].map((n) => btn(String(n), () => setPools(n), size === n ? 'primary' : 'secondary', { 'aria-pressed': String(size === n), disabled: n < view.lobby.players.length }))));
}

// The shared lobby cannot send a game's own setting, so this goes to the room with this phone's saved seat.
async function setPools(seats) {
  try {
    const { code, playerId, token } = JSON.parse(localStorage.getItem('slack-tide:room'));
    await fetch('/api/seats', { method: 'POST', body: JSON.stringify({ code, playerId, token, seats }) });
  } catch { /* offline: the buttons stay as they were */ }
}

function roomMenu() {
  const bar = h('div', { class: 'sl-bar' });
  mountMenu({ mount: bar, stack, config: { items: ['home', 'room', 'help', 'leave'], labels: { room: 'Room and players', leave: 'Leave game' } },
    ctx: () => ({ inProgress: true, host: online?.table.isHost }),
    on: { home: () => online?.table.away(), leave: () => online?.table.leave(), room: () => settingsSheet({ title: 'Room and players', body: () => online.table.roomPanel(), stack }) } });
  bar.append(online.table.net);
  return bar;
}

function drawRoom(view, draft, info, animate) {
  const g = view.game, t = g.table, redraw = () => drawRoom(view, draft, info, false);
  const tags = g.seats.map((id) => (id === null ? 'computer' : view.lobby.players.find((p) => p.id === id)?.connected ? '' : 'phone away'));
  if (t.phase === 'over') {
    const host = view.lobby.players.find((p) => p.host);
    const actions = view.me.host ? [btn('Play again', () => online.table.again()), btn('Change players', () => online.table.lobby(), 'secondary')] : [h('p', {}, `${host?.name || 'The Host'} can start another game.`)];
    return replaceKeepingFocus(app, resultScreen(t.players, actions, roomMenu(), g.names));
  }
  const watching = g.seat === null;
  const seat = watching ? t.turn : g.seat;
  const mine = !watching && t.turn === g.seat && !info.sent;
  replaceKeepingFocus(app, playScreen({
    table: t, names: g.names, seat, mine, draft, redraw, tags, animate, own: !watching, bar: roomMenu(), note: info.refused,
    send: (m) => { online.table.send(m.type, { current: m.current, cols: m.cols }); drawRoom(view, draft, { sent: true }, false); },
    title: mine ? 'Your turn' : t.turn === g.seat ? 'Sinking' : `${g.names[t.turn]} is choosing`,
  }));
}

// ---------- start ----------
const link = new URL(location.href);
const invite = link.searchParams.get('room');
if (invite) {
  show('home');
  import('./online.js').then((m) => { const code = m.codeFromLink(); if (code) openRoom((t) => t.join(code)); });
} else if (link.searchParams.has('tv')) {
  go('tv');
} else {
  show('home');
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
