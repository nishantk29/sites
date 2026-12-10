// One phone, passed around the table. The phone shows a "pass to" screen, the next player taps Ready, sees the four items
// and taps the odd one. The tap hides itself, so nobody sees anybody's pick. After everyone has tapped, the phone shows
// the answer, the table argues why, picks the best reason out loud, and the phone scores the round. Works offline.
import { h, field, drafts } from './dom.js';
import * as E from './engine.js';
import { PUZZLES } from './puzzles.js';
import { btn, link, title, note, tiles, roundBar, standingsList, resultView, winnerLine, secs, LETTERS } from './ui.js';
import { table as store } from './store.js';

// The table's state: the saved names and rounds, the running game and where the phone is in the pass.
const T = { names: [], rounds: E.ROUNDS_DEFAULT, g: null, step: 'setup', turn: 0, best: null, error: '', t0: 0, timer: null };
let ctx = { render: () => {}, home: () => {} };

export function startTable(c) {
  ctx = c;
  const saved = store.load();
  T.names = Array.isArray(saved.names) ? saved.names.slice(0, E.MAX_PLAYERS) : [];
  T.rounds = E.clampRounds(saved.rounds, PUZZLES.length);
  T.g = null; T.step = 'setup'; T.error = ''; drafts['t-name'] = ''; drafts['t-rounds'] = String(T.rounds);
}

const save = () => store.save({ names: T.names, rounds: T.rounds });
const stopTimer = () => { clearInterval(T.timer); T.timer = null; };
// Players answer in a rotating order: the first to go changes every round.
const order = () => { const p = T.g.players; const k = T.g.round % p.length; return [...p.slice(k), ...p.slice(0, k)]; };
const me = () => order()[T.turn];

function addName() {
  const name = String(drafts['t-name'] || '').replace(/\s+/g, ' ').trim().slice(0, 20);
  if (!name) { T.error = 'Type a name to add.'; return ctx.render(); }
  if (T.names.some((n) => n.toLowerCase() === name.toLowerCase())) { T.error = 'Someone already has that name.'; return ctx.render(); }
  if (T.names.length >= E.MAX_PLAYERS) { T.error = `The table holds ${E.MAX_PLAYERS} players.`; return ctx.render(); }
  T.names.push(name); drafts['t-name'] = ''; T.error = ''; save(); ctx.render();
}

function start() {
  const rounds = E.clampRounds(drafts['t-rounds'], PUZZLES.length);
  T.rounds = rounds; drafts['t-rounds'] = String(rounds); save();
  const g = E.createGame({ players: T.names.map((name, i) => ({ id: `p${i + 1}`, name })), rounds });
  if (g.error) { T.error = g.error; return ctx.render(); }
  T.g = g; T.step = 'handoff'; T.turn = 0; T.error = ''; ctx.render();
}

function ready() { T.step = 'pick'; T.t0 = performance.now(); ctx.render(); }

function pick(i) {
  const ms = performance.now() - T.t0;
  stopTimer();
  E.answer(T.g, me().id, i, ms);
  if (T.g.phase === 'discuss') { T.step = 'discuss'; T.best = null; } else { T.turn++; T.step = 'handoff'; }
  ctx.render();
}

function score() {
  E.finishRound(T.g, T.best ? [T.best] : []);
  T.step = 'result'; ctx.render();
}

function advance() {
  E.next(T.g);
  T.turn = 0; T.step = T.g.phase === 'final' ? 'final' : 'handoff'; ctx.render();
}

function endNow() { stopTimer(); T.g.phase = 'final'; T.step = 'final'; ctx.render(); }

function setup() {
  const n = T.names.length;
  return h('main', { class: 'wrap' },
    title('Pass the phone'),
    note('Everyone takes turns on this one phone. Add the players, pick how many rounds, and start.'),
    h('form', { class: 'addrow', onsubmit: (e) => { e.preventDefault(); addName(); } },
      h('label', { class: 'sr', for: 't-name' }, 'Player name'),
      field('t-name', { type: 'text', maxlength: 20, autocomplete: 'off', placeholder: 'Player name', enterkeyhint: 'done' }),
      h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Add player')),
    h('ul', { class: 'plist', 'aria-label': 'Players' }, T.names.map((name, i) => h('li', { class: 'prow' },
      h('span', { class: 'pname' }, name),
      btn('Remove', () => { T.names.splice(i, 1); save(); ctx.render(); }, 'secondary', { 'aria-label': `Remove ${name}` })))),
    n < E.MIN_PLAYERS ? note(`Add at least ${E.MIN_PLAYERS} players. The table holds up to ${E.MAX_PLAYERS}.`) : null,
    h('div', { class: 'pair' },
      h('label', { for: 't-rounds' }, 'Number of rounds'),
      field('t-rounds', { type: 'number', inputmode: 'numeric', min: E.ROUNDS_MIN, max: Math.min(E.ROUNDS_MAX, PUZZLES.length), step: 1, 'aria-describedby': 't-rounds-help' }),
      note(`Each round is one puzzle. Ten rounds takes about ten minutes with four players. You can play ${E.ROUNDS_MIN} to ${E.ROUNDS_MAX}.`, { id: 't-rounds-help' })),
    T.error ? h('p', { class: 'error', role: 'alert' }, T.error) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      btn('Start game', start, 'primary', n < E.MIN_PLAYERS ? { disabled: true } : {}),
      btn('Back', () => { stopTimer(); ctx.home(); })));
}

function handoff() {
  const g = T.g, p = me();
  return h('main', { class: 'wrap center' },
    roundBar(g.round + 1, g.rounds.length),
    h('p', { class: 'muted' }, `Player ${T.turn + 1} of ${g.players.length}`),
    h('h2', { class: 'big' }, `Pass the phone to ${p.name}`),
    note('Everyone else, look away. The clock starts when you tap ready.'),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' }, btn('I’m ready', ready, 'primary'), btn('End game', endNow, 'danger')));
}

function pickScreen() {
  const g = T.g, p = me(), r = E.roundOf(g);
  const clock = h('p', { class: 'timer', 'aria-hidden': 'true' }, '0.0 s');
  stopTimer();
  T.timer = setInterval(() => { clock.textContent = secs(performance.now() - T.t0); }, 100);
  return h('main', { class: 'wrap' },
    h('div', { class: 'topline' }, roundBar(g.round + 1, g.rounds.length), clock),
    h('h2', { class: 'screen-title' }, `${p.name}, tap the one that doesn’t belong`),
    tiles(r.items, { onPick: pick }));
}

function discuss() {
  const g = T.g, r = E.roundOf(g);
  return h('main', { class: 'wrap' },
    roundBar(g.round + 1, g.rounds.length),
    h('h2', { class: 'screen-title' }, 'The odd one out'),
    tiles(r.items, { odd: r.odd }),
    h('p', { class: 'why' }, r.why),
    h('ul', { class: 'results', 'aria-label': 'Who picked what' }, g.players.map((p) => {
      const a = g.answers[p.id];
      return h('li', { class: 'prow' }, h('span', { class: 'pname' }, p.name),
        h('span', { class: 'pdetail' }, a ? `${a.pick === r.odd ? 'Right' : `Picked ${LETTERS[a.pick]}`}, ${secs(a.ms)}` : 'No answer'));
    })),
    h('section', { class: 'stack', 'aria-label': 'Best reason' },
      h('h3', { class: 'sub' }, 'Why doesn’t it belong?'),
      note(`Take turns saying your reason out loud, then decide together who gave the best one. They get ${E.POINTS.reason} extra points.`),
      h('div', { class: 'choices' }, g.players.map((p) => btn(p.name, () => { T.best = T.best === p.id ? null : p.id; ctx.render(); }, 'secondary', { 'aria-pressed': T.best === p.id ? 'true' : 'false' })))),
    h('div', { class: 'spacer' }),
    btn('Score the round', score, 'primary'));
}

function result() {
  const g = T.g, last = g.last, more = g.round + 1 < g.rounds.length;
  return h('main', { class: 'wrap' },
    roundBar(g.round + 1, g.rounds.length),
    h('h2', { class: 'screen-title' }, 'Round scores'),
    resultView(last),
    standingsList(E.standings(g)),
    h('div', { class: 'spacer' }),
    btn(more ? `Next: round ${g.round + 2}` : 'Show the winner', advance, 'primary'));
}

function final() {
  const list = E.standings(T.g);
  return h('main', { class: 'wrap' },
    h('h2', { class: 'screen-title' }, 'Final scores'),
    h('p', { class: 'lede' }, winnerLine(list)),
    standingsList(list, { heading: 'Standings' }),
    h('div', { class: 'spacer' }),
    h('div', { class: 'stack' },
      btn('Play again', () => { T.g = null; T.step = 'setup'; drafts['t-rounds'] = String(T.rounds); ctx.render(); }, 'primary'),
      link('All games', 'https://gamenight.hatethespurs.com/')));
}

export function tableScreen() {
  if (T.step !== 'pick') stopTimer();
  if (T.step === 'setup') { if (!('t-rounds' in drafts)) drafts['t-rounds'] = String(T.rounds); return setup(); }
  return { handoff, pick: pickScreen, discuss, result, final }[T.step]();
}
