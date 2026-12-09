// Imposter Night shell. Two ways to play, one rule book (engine.js):
//   local   one phone passed around the table, no network (works offline)
//   room    everyone on their own phone with a 6-letter code (Worker + Durable Object)
import { h, mark, field, keepFocus } from './dom.js';
import * as E from './engine.js';
import { connect } from './net.js';
import { names as nameStore, prefs, local as localStore, session } from './store.js';
import { CATEGORIES } from './words.js';
import { SHAPES, SIZES } from './shapes.js';
import { board, pad, hasDraft, newDraft, shapeIcon, colorOf } from './board.js';

const app = document.getElementById('app');
const HOME = 'https://gamenight.hatethespurs.com/';
const S = {
  screen: 'home', mode: null, error: '', net: 'online', offset: 0,
  cfg: { count: 5, turns: 2, seconds: 20, category: '', ...prefs.load() },
  names: nameStore.load(), game: null, scores: {}, ui: { show: false, pick: null }, draft: null, draftKey: null, leaving: false,
  conn: null, st: null, joinCode: '', timer: null,
};

const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
const link = (label, href, look = 'secondary') => h('a', { class: `f-btn f-btn--${look}`, href }, label);
const title = (t) => h('h2', { class: 'screen-title' }, t);
const help = (t, id) => h('p', { class: 'muted', id }, t);
const errorBox = () => (S.error ? h('p', { class: 'error', role: 'alert' }, S.error) : null);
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

// ---- how moves reach the rules --------------------------------------------------------------
function send(msg) {
  if (S.mode === 'room') { S.conn?.send(msg); return; }
  const before = S.game.phase;
  const r = E.act(S.game, msg, Date.now());
  if (r.error) { S.error = r.error; render(); return; }
  S.game = r.state; S.error = ''; S.ui = { show: false, pick: null };
  if (before !== 'result' && r.state.phase === 'result') for (const [id, n] of Object.entries(r.state.result.points)) S.scores[id] = (S.scores[id] || 0) + n;
  localStore.save({ game: S.game, scores: S.scores });
  render();
}
const ignorable = /still time|Drawing is over|not your turn|turn has not started|Time ran out/i;

// ---- local (one phone) ----------------------------------------------------------------------
function startLocal() {
  const used = new Set();
  const players = Array.from({ length: S.cfg.count }, (_, i) => {
    let name = (S.names[i] || '').trim().slice(0, 16) || `Player ${i + 1}`;
    while (used.has(name.toLowerCase())) name += ` ${i + 1}`;
    used.add(name.toLowerCase());
    return { id: `p${i + 1}`, name };
  });
  const r = E.createGame({ players, settings: { turns: S.cfg.turns, seconds: S.cfg.seconds, category: S.cfg.category || null }, now: Date.now(), autoStart: false });
  if (r.error) { S.error = r.error; render(); return; }
  S.mode = 'local'; S.offset = 0; S.game = r.state; S.error = ''; S.ui = { show: false, pick: null }; S.draft = null;
  if (!S.keepScores) S.scores = {};
  S.keepScores = false;
  localStore.save({ game: S.game, scores: S.scores });
  S.screen = 'play'; render();
}
function resume() {
  const saved = localStore.load();
  if (!saved?.game) return false;
  S.mode = 'local'; S.offset = 0; S.game = saved.game; S.scores = saved.scores || {}; S.screen = 'play'; S.ui = { show: false, pick: null };
  return true;
}

// ---- rooms ----------------------------------------------------------------------------------
async function createRoom() {
  S.error = ''; render();
  try {
    const r = await fetch('/api/create', { method: 'POST' });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Couldn’t create a room. Try again.');
    session.save({ code: d.code, hostKey: d.hostKey, host: true });
    join({ code: d.code, host: true, hostKey: d.hostKey, name: S.names[0] || 'Host' });
  } catch (e) { S.error = navigator.onLine ? e.message : 'You’re offline. Rooms need a connection, but Pass the phone works without one.'; render(); }
}
function join({ code, name, host, hostKey }) {
  S.conn?.close();
  const saved = session.load();
  const sess = saved && saved.code === code ? saved : { code, hostKey: hostKey || null, host: !!host };
  S.mode = 'room'; S.st = null;
  S.conn = connect({
    code,
    hello: () => (sess.playerId ? { type: 'hello', playerId: sess.playerId, token: sess.token } : { type: 'hello', join: name, hostKey: sess.hostKey || undefined }),
    onJoined: (m) => { sess.playerId = m.playerId; sess.token = m.token; session.save(sess); },
    onState: (m) => { S.st = m; S.offset = m.now - Date.now(); S.error = ''; const next = m.phase === 'lobby' ? 'lobby' : 'play'; if (S.screen === 'how') S.back = next; else S.screen = next; render(); },
    onError: (e) => { if (!ignorable.test(e)) { S.error = e; render(); } },
    onFatal: (m) => { S.error = m.error; if (m.clear) session.clear(); S.conn = null; S.st = null; S.screen = 'home'; render(); },
    onStatus: (n) => { S.net = n; render(); },
  });
  S.screen = 'wait'; render();
}
function leave() {
  S.conn?.close(); S.conn = null; S.st = null; session.clear(); localStore.clear();
  S.mode = null; S.game = null; S.leaving = false; S.screen = 'home'; S.error = ''; render();
}
async function rejoin() {
  const sess = session.load();
  if (!sess) return false;
  try {
    const r = await fetch(`/api/room/${sess.code}`); const d = await r.json();
    if (!d.exists) { session.clear(); return false; }
  } catch { return false; }
  join({ code: sess.code, host: sess.host, hostKey: sess.hostKey, name: S.names[0] || 'Host' });
  return true;
}

// ---- pieces ---------------------------------------------------------------------------------
const wrap = (...kids) => h('main', { class: 'wrap' }, ...kids);
const roomBar = () => (S.mode === 'room' && S.st ? h('p', { class: 'roombar' }, `Room ${S.st.lobby.code}`, S.net === 'offline' ? h('span', { role: 'status' }, ', reconnecting') : null) : null);

function leaveMenu() {
  if (!S.leaving) return h('details', { class: 'tools' }, h('summary', {}, 'Game menu'), h('div', { class: 'stack' }, btn('Leave game', () => { S.leaving = true; render(); }, 'danger')));
  return h('div', { class: 'tools confirm' }, h('p', { class: 'muted' }, S.mode === 'room' ? 'Leave this room? You won’t be able to come back into this game.' : 'Leave this game? The scores and the drawing will be lost.'),
    h('div', { class: 'f-btn-row' }, btn('Leave game', leave, 'danger'), btn('Keep playing', () => { S.leaving = false; render(); })));
}

function roleCard(v) {
  if (v.role === 'imposter') return h('section', { class: 'card role imposter', 'aria-label': 'Your role' },
    h('p', { class: 'label' }, 'Your role'), h('p', { class: 'role-big' }, 'You are the imposter'),
    h('p', { class: 'lede' }, `The category is ${v.category}, but you don’t know the word. Draw things that fit in, and work out the word from what the others draw.`));
  return h('section', { class: 'card role', 'aria-label': 'Your role' },
    h('p', { class: 'label' }, `You are on the crew. Category: ${v.category}`), h('p', { class: 'role-big' }, v.word),
    h('p', { class: 'lede' }, 'Draw something that shows you know the word, but don’t make it too easy. The imposter is copying you.'));
}

function legend(v) {
  return h('ul', { class: 'legend', 'aria-label': 'Players and their numbers' }, v.players.map((p, i) => h('li', { class: v.current === p.id ? 'now' : '' },
    h('span', { class: 'swatch', style: `background:${colorOf(i)}`, 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, p.name, v.current === p.id ? ' (drawing)' : ''))));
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
function home() {
  const saved = localStore.load();
  return wrap(
    h('div', { class: 'hero' }, mark('hero-mark'), h('h1', { class: 'wordmark' }, 'Imposter Night')),
    h('p', { class: 'lede' }, 'Everyone gets the same secret word except one imposter. Take turns adding one mark to a shared drawing, then vote on who was faking it.'),
    errorBox(),
    h('div', { class: 'stack' },
      btn('Pass the phone', () => { S.screen = 'setup'; S.error = ''; render(); }, 'primary'),
      help('Play on one phone, 4 to 10 players. Works without a signal.'),
      saved?.game ? btn('Resume game', () => { resume(); render(); }) : null,
      btn('Host a game', createRoom),
      btn('Join a game', () => { S.screen = 'join'; S.error = ''; render(); }),
      help('Everyone plays on their own phone with a room code. Needs a connection.'),
      btn('How to play', () => { S.back = 'home'; S.screen = 'how'; render(); }),
      link('All games', HOME)));
}

function how() {
  return wrap(title('How to play'),
    h('p', { class: 'lede goal' }, 'The crew wins by catching the imposter. The imposter wins by blending in, or by guessing the secret word.'),
    h('p', { class: 'lede' }, 'Play on one phone that you pass around, or on everyone’s own phone with a room code. In a room, the Host starts the game.'),
    h('ol', { class: 'plain steps' },
      h('li', {}, 'Each player looks at their role in private. The crew sees a category and a secret word. The imposter sees only the category.'),
      h('li', {}, 'Take turns adding one mark to the shared drawing: one line, or one sticker. Tap ', h('strong', {}, 'Done'), ' before time runs out.'),
      h('li', {}, 'Crew, show that you know the word, but don’t make it too easy. Imposter, copy the crew and try to work out the word.'),
      h('li', {}, 'When every turn is done, everyone picks who they think the imposter is and taps ', h('strong', {}, 'Lock in vote'), '. Votes are secret.'),
      h('li', {}, 'If a crew player gets the most votes, or there is a tie, the imposter wins.'),
      h('li', {}, 'If the imposter gets the most votes, they get one guess at the word. A right guess still wins it for the imposter.')),
    h('p', { class: 'muted example' }, 'For example, the category is Animals and the word is giraffe. Ana draws a long neck, Ben adds spots, and Cy, the imposter, adds a tail to fit in. If the table votes for Cy, Cy can still win by guessing giraffe.'),
    h('p', { class: 'muted' }, 'Points: if the crew wins, every crew player gets 2. If the imposter wins, they get 3 for escaping or 2 for guessing the word. Anyone who voted for the imposter gets 1 more. Scores add up over the rounds you play.'),
    h('p', { class: 'muted' }, 'You can place a sticker with the arrow keys and Enter, and Read the drawing as text describes every mark, so nobody needs to see or draw to play.'),
    h('div', { class: 'spacer' }),
    btn('Back', () => { S.screen = S.back || 'home'; render(); }, 'primary'));
}

function setup() {
  const c = S.cfg;
  const save = () => { prefs.save(c); nameStore.save(S.names); };
  const nameInputs = Array.from({ length: c.count }, (_, i) => {
    const el = h('input', { id: `name-${i}`, type: 'text', maxlength: 16, autocomplete: 'off', placeholder: `Player ${i + 1}`, value: S.names[i] || '', oninput: (e) => { S.names[i] = e.target.value; save(); } });
    return h('div', { class: 'pair' }, h('label', { for: `name-${i}` }, `Name for player ${i + 1}`), el);
  });
  return wrap(title('Set up the game'),
    labelled('Players', select('cfg-count', Array.from({ length: E.MAX_PLAYERS - E.MIN_PLAYERS + 1 }, (_, i) => [i + 4, `${i + 4} players`]), c.count, (v) => { c.count = Number(v); save(); keepFocus(render); }), '4 to 10 people.'),
    h('div', { class: 'stack names' }, nameInputs),
    labelled('Turns each', select('cfg-turns', E.TURN_CHOICES.map((n) => [n, plural(n, 'turn')]), c.turns, (v) => { c.turns = Number(v); save(); }), 'You add one mark on each turn. More turns give the imposter more to copy.'),
    labelled('Time per turn', select('cfg-seconds', E.SECOND_CHOICES.map((n) => [n, `${n} seconds`]), c.seconds, (v) => { c.seconds = Number(v); save(); }), 'When time runs out, whatever you have drawn so far counts. If you drew nothing, you miss that turn.'),
    labelled('Category', select('cfg-cat', [['', 'Random'], ...CATEGORIES.map((x) => [x, x])], c.category, (v) => { c.category = v; save(); }), 'The crew sees the word and its category. The imposter sees only the category.'),
    errorBox(),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' }, btn('Start game', startLocal, 'primary'), btn('Back', () => { S.screen = 'home'; render(); })));
}

function joinScreen() {
  const code = field('join-code', { type: 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', inputmode: 'text', value: S.joinCode });
  const nm = field('join-name', { type: 'text', maxlength: 16, autocomplete: 'off', placeholder: 'Your name' });
  const go = () => {
    const c = code.value.trim().toUpperCase(), n = nm.value.trim();
    if (!/^[A-Z]{6}$/.test(c)) { S.error = 'Room codes are 6 letters. Check the code on the Host’s phone.'; render(); return; }
    if (!n) { S.error = 'Type a name to join.'; render(); return; }
    S.joinCode = c; session.clear(); join({ code: c, name: n });
  };
  return wrap(title('Join a game'),
    labelled('Room code', code, 'Six letters, shown on the Host’s phone.'),
    labelled('Your name', nm, 'Up to 16 characters.'),
    errorBox(), h('div', { class: 'spacer' }),
    h('div', { class: 'stack' }, btn('Join', go, 'primary'), btn('Back', () => { S.screen = 'home'; S.error = ''; render(); })));
}

function lobby() {
  const st = S.st, me = st.me, isHost = !!me?.host, L = st.lobby;
  const nPlayers = L.players.length, enough = nPlayers >= E.MIN_PLAYERS;
  const set = (patch) => S.conn.send({ type: 'settings', ...patch });
  return wrap(
    h('div', { class: 'codebox' }, h('p', { class: 'label' }, 'Room code'), h('p', { class: 'code', 'aria-label': L.code.split('').join(' ') }, L.code),
      h('p', { class: 'lede' }, 'Everyone else opens imposternight.hatethespurs.com, taps ', h('strong', {}, 'Join a game'), ' and types this code.')),
    roomBar(), errorBox(),
    title(`Players (${nPlayers})`),
    h('ul', { class: 'plist' }, L.players.map((p) => h('li', { class: 'prow' },
      h('span', { class: 'pname' }, p.name, p.host ? ' (Host)' : '', p.id === me?.id ? ' (you)' : ''),
      h('span', { class: 'muted' }, p.connected ? 'Here' : 'Away'),
      isHost && !p.host ? btn('Remove', () => S.conn.send({ type: 'kick', id: p.id }), 'secondary', { 'aria-label': `Remove ${p.name}` }) : null))),
    isHost ? h('div', { class: 'stack' },
      labelled('Turns each', select('cfg-turns', E.TURN_CHOICES.map((n) => [n, plural(n, 'turn')]), L.settings.turns, (v) => set({ turns: Number(v) })), 'You add one mark on each turn.'),
      labelled('Time per turn', select('cfg-seconds', E.SECOND_CHOICES.map((n) => [n, `${n} seconds`]), L.settings.seconds, (v) => set({ seconds: Number(v) })), 'When time runs out, whatever you have drawn so far counts.'),
      labelled('Category', select('cfg-cat', [['', 'Random'], ...CATEGORIES.map((x) => [x, x])], L.settings.category || '', (v) => set({ category: v || null })), 'The crew sees the word and its category. The imposter sees only the category.'))
      : h('p', { class: 'muted' }, `${plural(L.settings.turns, 'turn')} each, ${L.settings.seconds} seconds per turn, ${L.settings.category ? `category ${L.settings.category}` : 'random category'}.`),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      isHost ? btn('Start game', () => S.conn.send({ type: 'start' }), 'primary', enough ? {} : { disabled: true, 'aria-describedby': 'need' }) : h('p', { class: 'status', role: 'status' }, 'Waiting for the Host to start.'),
      isHost && !enough ? help(`You need at least ${E.MIN_PLAYERS} players to start. ${E.MIN_PLAYERS - nPlayers} more to go.`, 'need') : null,
      btn('How to play', () => { S.back = 'lobby'; S.screen = 'how'; render(); }),
      btn('Leave game', leave, 'danger')));
}

// ---- screens: the game, for either mode -------------------------------------------------------
function passScreen(v, who, action, label, text) {
  return wrap(roomBar(), errorBox(), h('p', { class: 'label' }, 'Pass the phone'), h('p', { class: 'big' }, who), h('p', { class: 'lede' }, text),
    h('div', { class: 'spacer' }), btn(label, action, 'primary'), leaveMenu());
}

function revealScreen(v, meId, isLocal) {
  if (isLocal) {
    const next = v.players.find((p) => !v.seen.includes(p.id));
    if (!S.ui.show) return passScreen(v, next.name, () => { S.ui.show = true; render(); }, 'See my role', `Hand the phone to ${next.name}. Everyone else, look away.`);
    const mine = E.viewFor(S.game, next.id);
    return wrap(errorBox(), roleCard(mine), h('div', { class: 'spacer' }), btn('Hide and pass on', () => send({ type: 'ready', by: next.id }), 'primary'));
  }
  const mine = v;
  const waiting = v.players.length - v.seen.length;
  return wrap(roomBar(), errorBox(), roleCard(mine), h('div', { class: 'spacer' }),
    v.seen.includes(meId) ? h('p', { class: 'status', role: 'status' }, `Waiting for ${plural(waiting, 'player')} to be ready.`)
      : btn('I’m ready', () => send({ type: 'ready' }), 'primary'),
    S.st.me.host && waiting ? btn('Skip waiting', () => send({ type: 'force' })) : null, leaveMenu());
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
    return wrap(head, errorBox(), board(v.marks, v.players, canvasLabel(v)), legend(v),
      h('p', { class: 'lede' }, `Pass the phone to ${who}. The timer starts when ${who} taps `, h('strong', {}, 'Start my turn'), '.'),
      drawingAsText(v), h('div', { class: 'spacer' }), btn('Start my turn', () => send({ type: 'begin', by: turnId }), 'primary'), leaveMenu());
  }
  const tm = timerBox();
  if (!mine) {
    startTimer(v, tm.t, tm.f, (left) => { if (left < -3000) send({ type: 'timeout' }); });
    return wrap(roomBar(), head, errorBox(), tm.el, board(v.marks, v.players, canvasLabel(v)), legend(v),
      h('p', { class: 'muted', role: 'status' }, `${who} is drawing.`), drawingAsText(v), h('div', { class: 'spacer' }), leaveMenu());
  }
  const submit = () => {
    if (!hasDraft(d)) return;
    send(d.mode === 'line' ? { type: 'stroke', by: turnId, points: d.points } : { type: 'shape', by: turnId, shape: d.shape, x: d.x, y: d.y, size: d.size });
  };
  const done = btn('Done', submit, 'primary', hasDraft(d) ? {} : { disabled: true });
  const sync = () => { done.disabled = !hasDraft(d); };
  startTimer(v, tm.t, tm.f, (left) => { if (hasDraft(d) && left > -2000) submit(); else send({ type: 'timeout', by: turnId }); });
  const modeBtn = (m, label) => btn(label, () => { d.mode = m; render(); }, 'secondary', { 'aria-pressed': String(d.mode === m) });
  const tools = d.mode === 'sticker' ? h('div', { class: 'stack' },
    h('div', { class: 'shapes', role: 'group', 'aria-label': 'Sticker shape' }, SHAPES.map((sh) => h('button', { type: 'button', class: 'f-btn f-btn--secondary shape', 'aria-pressed': String(d.shape === sh), onclick: () => { d.shape = sh; render(); } }, shapeIcon(sh), h('span', {}, sh[0].toUpperCase() + sh.slice(1))))),
    h('div', { class: 'f-btn-row', role: 'group', 'aria-label': 'Sticker size' }, Object.keys(SIZES).map((z) => btn(z[0].toUpperCase() + z.slice(1), () => { d.size = z; render(); }, 'secondary', { 'aria-pressed': String(d.size === z) }))))
    : null;
  return wrap(roomBar(), head, errorBox(), tm.el,
    pad({ marks: v.marks, players: v.players, index: i, draft: d, onChange: sync, onConfirm: submit }),
    h('p', { class: 'muted', id: 'pad-help' }, d.mode === 'line' ? 'Draw one line without lifting your finger. Touching again starts the line over. Then tap Done. On a keyboard, tap Place a sticker and use the arrow keys.' : 'Tap the canvas to place the sticker, then tap Done. On a keyboard, move it with the arrow keys and press Enter.'),
    h('div', { class: 'f-btn-row' }, modeBtn('line', 'Draw a line'), modeBtn('sticker', 'Place a sticker')), tools, done,
    legend(v), drawingAsText(v), leaveMenu());
}

function voteBody(v, voterId, onLock) {
  const pick = S.ui.pick;
  const lock = btn('Lock in vote', () => onLock(pick), 'primary', pick ? {} : { disabled: true });
  return [board(v.marks, v.players, canvasLabel(v)),
    h('p', { class: 'muted' }, 'Tap the player you think is the imposter, then tap Lock in vote. You can’t change your vote after that.'),
    h('ul', { class: 'votes' }, v.players.filter((p) => p.id !== voterId).map((p) => {
      const lines = marksOf(v, p.id);
      return h('li', {}, h('button', { type: 'button', class: 'f-btn f-btn--secondary vote', 'aria-pressed': String(pick === p.id), onclick: () => { S.ui.pick = p.id; render(); } },
        h('span', { class: 'swatch', style: `background:${colorOf(idx(v, p.id))}`, 'aria-hidden': 'true' }, String(idx(v, p.id) + 1)),
        h('span', { class: 'vname' }, p.name, h('small', {}, lines.length ? lines.join('; ') : 'Added nothing'))));
    })), lock];
}

function voteScreen(v, meId, isLocal) {
  if (isLocal) {
    const voter = v.players.find((p) => !v.voted.includes(p.id));
    if (!S.ui.show) return passScreen(v, voter.name, () => { S.ui.show = true; render(); }, 'Start my vote', `Hand the phone to ${voter.name} to vote in secret. Everyone else, look away.`);
    return wrap(errorBox(), title(`${voter.name}, who is the imposter?`), ...voteBody(v, voter.id, (pick) => send({ type: 'vote', by: voter.id, target: pick })), drawingAsText(v));
  }
  if (v.voted.includes(meId)) {
    return wrap(roomBar(), errorBox(), title('Vote locked in'), h('p', { class: 'status', role: 'status' }, `${v.voted.length} of ${v.players.length} have voted.`),
      board(v.marks, v.players, canvasLabel(v)), h('div', { class: 'spacer' }), S.st.me.host ? btn('Skip waiting', () => send({ type: 'force' })) : null, leaveMenu());
  }
  return wrap(roomBar(), errorBox(), title('Who is the imposter?'), ...voteBody(v, meId, (pick) => send({ type: 'vote', target: pick })), drawingAsText(v), leaveMenu());
}

function guessScreen(v, meId, isLocal) {
  const suspect = nameOf(v, v.suspect);
  const text = field('guess-text', { type: 'text', maxlength: 40, autocomplete: 'off', autocapitalize: 'none' });
  const form = () => h('div', { class: 'stack' }, labelled('Your guess at the secret word', text, `The category is ${v.category}.`),
    btn('Lock in guess', () => send({ type: 'guess', by: v.suspect, text: text.value }), 'primary'),
    btn('Skip', () => send({ type: 'guess', by: v.suspect, text: '' })));
  const mineToGuess = isLocal || meId === v.suspect;
  if (isLocal && !S.ui.show) return passScreen(v, suspect, () => { S.ui.show = true; render(); }, 'Make my guess', `${suspect} got the most votes. Hand the phone to ${suspect}. Everyone else, look away.`);
  return wrap(roomBar(), errorBox(), title(mineToGuess ? 'You were caught' : `${suspect} was caught`),
    h('p', { class: 'lede' }, mineToGuess ? 'The crew found you. Guess the secret word to win anyway.' : `${suspect} is guessing the secret word.`),
    mineToGuess ? form() : h('p', { class: 'status', role: 'status' }, 'Waiting for the guess.'),
    h('div', { class: 'spacer' }), !isLocal && S.st.me.host && !mineToGuess ? btn('Skip waiting', () => send({ type: 'force' })) : null, leaveMenu());
}

function resultScreen(v, scores, isHost, isLocal) {
  const r = v.result, crew = r.winner === 'crew';
  const why = { caught: 'The crew caught the imposter, and the guess was wrong.', guessed: 'The crew caught the imposter, but the imposter guessed the word.', escaped: v.tally?.tie ? 'The vote was tied, so nobody was caught.' : 'The crew voted for the wrong player.' }[r.outcome];
  const order = [...v.players].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
  return wrap(roomBar(), errorBox(),
    h('section', { class: `card verdict${crew ? '' : ' imposter'}`, 'aria-label': 'Result' },
      h('p', { class: 'label' }, 'Result'), h('p', { class: 'role-big' }, crew ? 'Crew wins: imposter caught' : 'Imposter wins'), h('p', { class: 'lede' }, why)),
    h('dl', { class: 'facts' }, h('dt', {}, 'The word was'), h('dd', {}, v.word), h('dt', {}, 'The imposter was'), h('dd', {}, nameOf(v, v.imposter)),
      v.guess?.text ? [h('dt', {}, 'Their guess'), h('dd', {}, v.guess.text)] : null),
    title('Votes'),
    h('ul', { class: 'plain' }, v.players.map((p) => h('li', {}, `${p.name}: ${v.tally.counts[p.id]} ${v.tally.counts[p.id] === 1 ? 'vote' : 'votes'}${v.votes[p.id] ? `, voted for ${nameOf(v, v.votes[p.id])}` : ', did not vote'}`))),
    board(v.marks, v.players, canvasLabel(v)), drawingAsText(v),
    title('Scores'),
    h('ul', { class: 'scores' }, order.map((p) => h('li', { class: 'score' }, h('span', { class: 'score-name' }, p.name), h('span', { class: 'score-val' }, String(scores[p.id] || 0)),
      h('span', { class: 'score-tag' }, r.points[p.id] ? `+${r.points[p.id]} this round` : '')))),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      isLocal ? btn('Play again', () => { S.keepScores = true; startLocal(); }, 'primary') : isHost ? btn('Play again', () => send({ type: 'again' }), 'primary') : h('p', { class: 'status', role: 'status' }, 'Waiting for the Host to start another round.'),
      isLocal ? btn('Change players', () => { S.screen = 'setup'; S.mode = null; S.keepScores = false; render(); }) : null,
      btn('Imposter Night home', leave), link('All games', HOME)));
}

function play() {
  const isLocal = S.mode === 'local';
  const meId = isLocal ? null : S.st.me?.id;
  const v = isLocal ? E.viewFor(S.game, null) : S.st.game;
  if (!v) return wrap(roomBar(), h('p', { class: 'status', role: 'status' }, 'Getting the game ready.'));
  switch (v.phase) {
    case 'reveal': return revealScreen(v, meId, isLocal);
    case 'draw': return drawScreen(v, meId);
    case 'vote': return voteScreen(v, meId, isLocal);
    case 'guess': return guessScreen(v, meId, isLocal);
    default: return resultScreen(v, isLocal ? S.scores : Object.fromEntries(S.st.lobby.players.map((p) => [p.id, p.score])), !isLocal && !!S.st.me?.host, isLocal);
  }
}

const screens = {
  home, how, setup, join: joinScreen, lobby, play,
  wait: () => wrap(h('p', { class: 'status', role: 'status' }, 'Joining the room.'), errorBox(), btn('Back', leave)),
};
let lastKey = '';
function render() {
  clearInterval(S.timer);
  keepFocus(() => { app.replaceChildren(screens[S.screen]()); });
  // A new screen or phase starts at the top of the page; a redraw of the same one keeps the scroll.
  const key = `${S.screen}|${S.game?.phase}|${S.game?.turn}|${S.st?.game?.phase}|${S.st?.game?.turn}|${S.ui.show}`;
  if (key !== lastKey) { lastKey = key; window.scrollTo(0, 0); }
}

render();
rejoin();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
