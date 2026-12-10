// Online rooms: everyone on their own phone. The Host's phone creates a room and shares the 6-letter code; the room lives
// in a Durable Object (src/worker.js) and runs the same rules as the one-phone game (engine.js through room.js).
// Each phone is sent only what it may see: the four items and its own pick until the answers are in.
import { h, field, drafts } from './dom.js';
import * as E from './engine.js';
import { connect } from './net.js';
import { session } from './store.js';
import { btn, link, title, note, tiles, roundBar, standingsList, resultView, winnerLine, LETTERS } from './ui.js';

const O = { screen: 'menu', code: '', host: false, hostKey: null, id: null, token: null, st: null, conn: null, net: 'online', error: '', busy: false };
let ctx = { render: () => {}, home: () => {} };

export function startOnline(c, mode, code = '') {
  ctx = c;
  O.error = ''; O.busy = false; O.screen = mode; // 'host' | 'join'
  if (code) drafts['o-code'] = code.toUpperCase();
}

export function resumeOnline(c) {
  ctx = c;
  const s = session.load();
  if (!s) return false;
  O.code = s.code; O.host = !!s.host; O.hostKey = s.hostKey || null; O.id = s.playerId; O.token = s.token;
  O.screen = 'room'; O.st = null; open({ type: 'hello', playerId: s.playerId, token: s.token });
  return true;
}

function leave(clear = true) {
  O.conn?.close(); O.conn = null; O.st = null; O.id = null; O.token = null; O.hostKey = null;
  if (clear) session.clear();
}

// `hello` is resent on every reconnect, so a phone that slept rejoins with its token and gets the current state.
function open(first) {
  O.conn?.close();
  let hello = first;
  O.conn = connect({
    code: O.code,
    hello: () => hello,
    onStatus: (s) => { O.net = s; ctx.render(); },
    onState: (m) => { O.st = m; O.error = ''; ctx.render(); },
    onJoined: (m) => {
      O.id = m.playerId; O.token = m.token; O.host = !!m.host;
      hello = { type: 'hello', playerId: m.playerId, token: m.token };
      session.save({ code: O.code, playerId: m.playerId, token: m.token, host: O.host, hostKey: O.hostKey });
    },
    onError: (e) => { O.error = e; ctx.render(); },
    onFatal: (m) => { leave(m.clear !== false); ctx.home(m.error); },
  });
}

const send = (m) => O.conn?.send(m);
const NO_SIGNAL = 'Rooms need a connection. Check your signal, or pass the phone instead.';

async function create() {
  const name = String(drafts['o-name'] || '').trim();
  if (!name) { O.error = 'Type a name to join.'; return ctx.render(); }
  O.error = ''; O.busy = true; ctx.render();
  try {
    const r = await fetch('/api/create', { method: 'POST' });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Couldn’t create a room.');
    O.code = d.code; O.host = true; O.hostKey = d.hostKey; O.screen = 'room'; O.st = null;
    open({ type: 'hello', join: name, hostKey: d.hostKey });
  } catch (e) { O.error = e instanceof TypeError ? NO_SIGNAL : e.message; }
  O.busy = false; ctx.render();
}

async function joinRoom() {
  const code = String(drafts['o-code'] || '').trim().toUpperCase();
  const name = String(drafts['o-name'] || '').trim();
  if (!/^[A-Z]{6}$/.test(code)) { O.error = 'Room codes are 6 letters.'; return ctx.render(); }
  if (!name) { O.error = 'Type a name to join.'; return ctx.render(); }
  O.error = ''; O.busy = true; ctx.render();
  try {
    const d = await (await fetch(`/api/room/${code}`)).json();
    if (!d.exists) { O.error = 'No room with that code. Check it and try again.'; }
    else { O.code = code; O.host = false; O.hostKey = null; O.screen = 'room'; O.st = null; open({ type: 'hello', join: name }); }
  } catch { O.error = NO_SIGNAL; }
  O.busy = false; ctx.render();
}

const errorBox = () => (O.error ? h('p', { class: 'error', role: 'alert' }, O.error) : null);

function entry(mode) {
  const hosting = mode === 'host';
  return h('main', { class: 'wrap' },
    title(hosting ? 'Host a game' : 'Join a game'),
    note(hosting ? 'You get a room code to share. You play too, and you run the rounds.' : 'Ask the Host for the 6-letter room code.'),
    h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); (hosting ? create : joinRoom)(); } },
      hosting ? null : h('div', { class: 'pair' }, h('label', { for: 'o-code' }, 'Room code'),
        field('o-code', { type: 'text', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' })),
      h('div', { class: 'pair' }, h('label', { for: 'o-name' }, 'Your name'),
        field('o-name', { type: 'text', maxlength: 20, autocomplete: 'nickname' })),
      errorBox(),
      h('button', { type: 'submit', class: 'f-btn f-btn--primary', ...(O.busy ? { disabled: true } : {}) }, hosting ? 'Host a game' : 'Join')),
    h('div', { class: 'spacer' }),
    btn('Back', () => { O.error = ''; ctx.home(); }));
}

function lobby(st) {
  const { code, players, settings } = st.lobby, host = st.me.host;
  const url = `${location.origin}/?join=${code}`;
  return h('main', { class: 'wrap' },
    title('Waiting room'),
    h('div', { class: 'codebox' }, h('p', { class: 'muted' }, 'Room code'), h('p', { class: 'code', 'aria-label': code.split('').join(' ') }, code),
      h('p', { class: 'muted' }, url)),
    h('ul', { class: 'plist', 'aria-label': 'Players' }, players.map((p) => h('li', { class: 'prow' },
      h('span', { class: 'pname' }, p.name, p.id === st.me.id ? ' (you)' : ''),
      h('span', { class: 'pdetail' }, [p.host ? 'Host' : null, p.connected ? null : 'away'].filter(Boolean).join(', ')),
      host && !p.host ? btn('Remove', () => send({ type: 'kick', id: p.id }), 'secondary', { 'aria-label': `Remove ${p.name}` }) : null))),
    h('div', { class: 'pair' },
      h('label', { for: 'o-rounds' }, 'Number of rounds'),
      host
        ? field('o-rounds', { type: 'number', inputmode: 'numeric', min: E.ROUNDS_MIN, max: E.ROUNDS_MAX, step: 1, value: settings.rounds, 'aria-describedby': 'o-rounds-help',
            onchange: (e) => send({ type: 'settings', rounds: Number(e.target.value) }) })
        : h('input', { id: 'o-rounds', type: 'number', value: settings.rounds, readonly: true, 'aria-describedby': 'o-rounds-help' }),
      note(host ? `Each round is one puzzle. Ten rounds takes about ten minutes. You can play ${E.ROUNDS_MIN} to ${E.ROUNDS_MAX}.` : 'The Host sets how many rounds you play.', { id: 'o-rounds-help' })),
    errorBox(),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      host ? btn('Start game', () => send({ type: 'start' }), 'primary', players.length < E.MIN_PLAYERS ? { disabled: true } : {}) : note('Waiting for the Host to start.', { role: 'status' }),
      host && players.length < E.MIN_PLAYERS ? note(`You need at least ${E.MIN_PLAYERS} players.`) : null,
      btn(host ? 'End game' : 'Leave game', () => { leave(); ctx.home(); }, 'danger')));
}

function pickPhase(st, g) {
  const mine = g.myPick;
  return h('main', { class: 'wrap' },
    roundBar(g.round, g.rounds),
    h('h2', { class: 'screen-title' }, mine == null ? 'Tap the one that doesn’t belong' : 'Locked in'),
    tiles(g.items, mine == null ? { onPick: (i) => send({ type: 'answer', pick: i }) } : { picked: mine }),
    h('p', { class: 'status', role: 'status' }, `${g.answered.length} of ${st.lobby.players.length} answered`),
    errorBox(),
    h('div', { class: 'spacer' }),
    st.me.host ? h('div', { class: 'stack' }, btn('Reveal now', () => send({ type: 'reveal' }), 'secondary'),
      note('Moves on without anyone who hasn’t answered yet.')) : null);
}

function reasonForm(g) {
  const mine = g.reasons.find((r) => r.mine);
  return h('form', { class: 'addrow', onsubmit: (e) => { e.preventDefault(); send({ type: 'reason', text: drafts['o-reason'] || '' }); } },
    h('label', { class: 'sr', for: 'o-reason' }, 'Your reason'),
    field('o-reason', { type: 'text', maxlength: E.REASON_MAX, autocomplete: 'off', placeholder: 'Why doesn’t it belong?' }),
    h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, mine ? 'Update reason' : 'Post reason'));
}

function discussPhase(st, g) {
  return h('main', { class: 'wrap' },
    roundBar(g.round, g.rounds),
    h('h2', { class: 'screen-title' }, 'The odd one out'),
    tiles(g.items, { odd: g.odd, picked: g.myPick }),
    h('p', { class: 'why' }, g.why),
    h('ul', { class: 'results', 'aria-label': 'Who picked what' }, g.picks.map((p) => h('li', { class: 'prow' }, h('span', { class: 'pname' }, p.name),
      h('span', { class: 'pdetail' }, p.pick == null ? 'No answer' : p.pick === g.odd ? 'Right' : `Picked ${LETTERS[p.pick]}`)))),
    h('section', { class: 'stack', 'aria-label': 'Reasons' },
      h('h3', { class: 'sub' }, 'Why doesn’t it belong?'),
      note(`Post a short reason, then like the one you think is best. You can’t like your own. The most-liked reason earns ${E.POINTS.reason} extra points, and the names stay hidden until scoring.`),
      reasonForm(g),
      g.reasons.length ? h('ul', { class: 'choices', 'aria-label': 'Reasons so far' }, g.reasons.map((r) => h('li', {},
        r.mine ? h('p', { class: 'ptext mine' }, `Your reason: “${r.text}”`)
          : btn(`“${r.text}”`, () => send({ type: 'like', key: r.key }), 'secondary', { 'aria-pressed': r.liked ? 'true' : 'false' })))) : note('No reasons yet.')),
    errorBox(),
    h('div', { class: 'spacer' }),
    st.me.host ? btn('Score the round', () => send({ type: 'finish' }), 'primary') : note('The Host scores the round when the table is done.', { role: 'status' }));
}

function resultPhase(st, g) {
  const more = g.round < g.rounds;
  return h('main', { class: 'wrap' },
    roundBar(g.round, g.rounds),
    h('h2', { class: 'screen-title' }, 'Round scores'),
    tiles(g.items, { odd: g.last.odd }),
    resultView(g.last),
    standingsList(g.standings),
    errorBox(),
    h('div', { class: 'spacer' }),
    st.me.host ? btn(more ? `Next: round ${g.round + 1}` : 'Show the winner', () => send({ type: 'next' }), 'primary') : note('Waiting for the Host.', { role: 'status' }));
}

function finalPhase(st, g) {
  const host = st.me.host;
  return h('main', { class: 'wrap' },
    title('Final scores'),
    h('p', { class: 'lede' }, winnerLine(g.standings)),
    standingsList(g.standings, { heading: 'Standings' }),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      host ? btn('Play again', () => send({ type: 'again' }), 'primary') : note('The Host can start another game.', { role: 'status' }),
      btn(host ? 'End game' : 'Leave game', () => { leave(); ctx.home(); }, 'secondary'),
      link('All games', 'https://gamenight.hatethespurs.com/')));
}

const waiting = (text) => h('main', { class: 'wrap' }, title('Connecting'), note(text, { role: 'status' }), errorBox(),
  h('div', { class: 'spacer' }), btn('Back', () => { leave(); ctx.home(); }));

export function onlineScreen() {
  if (O.screen === 'host' || O.screen === 'join') return entry(O.screen);
  const st = O.st;
  if (!st || !st.me) return waiting(O.net === 'offline' ? 'Reconnecting to the room.' : 'Joining the room.');
  const body = st.phase === 'lobby' || !st.game ? lobby(st)
    : { pick: pickPhase, discuss: discussPhase, result: resultPhase, final: finalPhase }[st.game.phase](st, st.game);
  if (O.net === 'offline') body.prepend(h('p', { class: 'error', role: 'status' }, 'Offline. Trying to reconnect.'));
  return body;
}

export const onlineInGame = () => !!(O.st && O.st.phase === 'play');
