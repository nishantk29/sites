// The play screens, drawn from a view (engine.viewOf via room.viewFor). The same code draws the Host's console, a player's
// phone, the TV screen and the one-phone game. api = { send(msg), local, buzzAs(unitId) }.
import { h, field, drafts, scene, pawn } from './dom.js';
import { buzz } from '../rooms/device.js';

const nameOf = (g, id) => g.units.find((u) => u.id === id)?.name ?? '';
const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
let shownClue = ''; // the question already on the screen, so only a new one rises in
let peek = false; let peekKey = ''; // reset on every new question, so the answer is never already showing; off by default so a TV never shows it by accident

const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;

// Everyone's score, and the climber's piece beside the name of whoever is on the ladder.
function scores(g, myUnit) {
  const live = g.phase !== 'over' && g.phase !== 'tie';
  return h('ul', { class: 'scores', 'aria-label': 'Scores', style: `--n:${Math.min(5, g.units.length)}` }, g.units.map((u) => h('li', { class: `score${u.id === g.control && live ? ' control' : ''}` },
    h('span', { class: 'score-name' }, u.name, u.id === myUnit ? ' (you)' : ''),
    h('span', { class: 'score-val', 'data-count': `s-${u.id}` }, String(u.score)),
    u.id === g.control && g.phase === 'board' ? [pawn(), h('span', { class: 'f-sr-only' }, 'Climbs')] : null)));
}

// The ladder being climbed, beside its question: what is in the pot, where the climber stands, what is above.
function climb(g) {
  const cur = g.cur;
  if (!cur || cur.row === null || cur.col == null) return null;
  const won = g.phase === 'choice' || ['banked', 'top'].includes(cur.last?.how);
  return h('ol', { class: 'tr-climb', 'aria-hidden': 'true' }, g.board[cur.col].cells.map((cell, r) => h('li', {
    class: `tr-rung${r < cur.row || (r === cur.row && won) ? ' is-won' : ''}${r === cur.row ? ' is-now' : ''}`,
  }, r === cur.row ? pawn() : null, String(cell.value))));
}

// Six ladders. Only the next rung of each can be picked; what is below it has been climbed.
function board(g, canPick, api) {
  return h('div', { class: 'board', role: 'group', 'aria-label': `Round ${g.round + 1} board` }, g.board.map((col, c) => {
    const next = col.cells.findIndex((x) => !x.used);
    return h('section', { class: 'cat' }, h('h3', { class: 'cat-name' }, col.name),
      h('div', { class: 'tiles' }, col.cells.map((cell, r) => {
        if (cell.used) return h('div', { class: 'tile used', role: 'img', 'aria-label': `Rung ${r + 1}, climbed` });
        const label = `${col.name}, rung ${r + 1}, ${points(cell.value)}`;
        if (r !== next) return h('div', { class: 'tile higher', role: 'img', 'aria-label': label }, String(cell.value));
        return canPick
          ? h('button', { type: 'button', class: 'tile', 'aria-label': label, onclick: () => api.send({ type: 'pick', col: c }) }, String(cell.value))
          : h('div', { class: 'tile', role: 'img', 'aria-label': label }, String(cell.value));
      })));
  }));
}

// The Host's look at the answer before it is shown to everyone.
const peeked = (cur) => (peek && cur.a != null ? h('p', { class: 'answer' }, h('span', { class: 'label' }, 'Answer (Host only)'), cur.a) : null);

function clueCard(g, extra) {
  const cur = g.cur;
  const key = `${g.round}:${cur.category}:${cur.row}`;
  const fresh = key !== shownClue; shownClue = key;
  return h('article', { class: 'clue' },
    h('div', { class: `clue-words${fresh ? ' is-new' : ''}${(cur.q || '').length > 80 ? ' is-long' : ''}` },
      h('p', { class: 'clue-meta' }, cur.row === null ? `Tie-break: ${cur.category}` : `${cur.category}, rung ${cur.row + 1} of 5, ${points(cur.value)}`),
      h('p', { class: 'clue-text' }, cur.q ?? 'Get ready to buzz.'),
      cur.revealed || g.phase === 'choice' ? h('p', { class: 'clue-answer' }, h('span', { class: 'label' }, 'Answer'), cur.a) : null,
      extra),
    climb(g));
}

// On the final scores too: the last final judgement decides the winner, so it must stay undoable and fixable.
function hostTools(g, api) {
  const sel = h('select', { id: 'adj-unit', 'aria-label': 'Player' }, g.units.map((u) => h('option', { value: u.id }, u.name)));
  const amt = field('adj-amt', { type: 'number', inputmode: 'numeric', step: 1, placeholder: '-2', 'aria-label': 'Change in score' });
  return h('details', { class: 'tools' }, h('summary', {}, 'Host tools'),
    h('div', { class: 'stack' },
      g.canUndo ? btn('Undo last move', () => api.send({ type: 'undo' })) : null,
      h('form', { class: 'adjust', onsubmit: (e) => { e.preventDefault(); const d = Number(amt.value); if (d) { delete drafts['adj-amt']; api.send({ type: 'adjust', unit: sel.value, delta: d }); } } },
        sel, amt, h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Fix score')),
      g.phase === 'over' ? null : btn('End game', () => { if (confirm('End this game now? Everyone goes straight to the final scores.')) api.send({ type: 'end' }); }, 'danger')));
}

function answerPeek() {
  return h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': String(peek), onclick: () => { peek = !peek; document.dispatchEvent(new Event('cb-redraw')); } }, peek ? 'Hide answer' : 'Peek at answer');
}

const judgeRow = (api) => h('div', { class: 'f-btn-row' }, btn('Right', () => api.send({ type: 'judge', correct: true }), 'primary'), btn('Wrong', () => api.send({ type: 'judge', correct: false }), 'danger'));

// Each phase gives the scene (the question, with one line on what is happening) and the buttons under it.

// The climber is answering: no buzzers, the Host judges what they say.
function climbing(g, st, api) {
  const cur = g.cur; const who = nameOf(g, g.control); const mine = st.me?.unit === g.control;
  const line = h('p', { class: 'status', role: 'status' }, `${mine ? 'Your' : `${who}’s`} turn. ${cur.pot ? `${points(cur.pot)} in the pot, all on this answer.` : 'Answer out loud.'}`);
  return { stage: clueCard(g, line), ground: st.role === 'host' ? [peeked(cur), judgeRow(api), answerPeek()] : null };
}

// A missed rung, or a tie-break: buzzers.
function buzzing(g, st, api) {
  const cur = g.cur; const host = st.role === 'host'; const me = st.me?.unit; const tie = g.phase === 'tie';
  const prize = tie ? 'the win' : points(cur.pot + cur.value);
  const line = [tie ? null : h('p', { class: 'muted' }, `${nameOf(g, g.control)} missed it.`),
    h('p', { class: 'status', role: 'status' }, cur.buzzed ? `${nameOf(g, cur.buzzed)} buzzed in first, for ${prize}` : cur.open ? `Buzzers are open, for ${prize}` : `${cur.tied.map((u) => nameOf(g, u)).join(' and ')} are tied. Buzzers open after the Host reads the question.`)];
  const can = (u) => (tie ? cur.tied.includes(u) : u !== g.control) && !cur.locked.includes(u);
  const out = [];
  if (st.role === 'player' && me) { // someone watching until the next game has no buzzer
    out.push(h('button', { type: 'button', class: 'f-btn f-btn--primary buzz', disabled: !(cur.open && can(me)), onclick: () => { buzz(30); api.send({ type: 'buzz' }); } },
      !can(me) ? 'Not your buzz' : cur.buzzed === me ? 'Answer out loud' : cur.open ? 'Buzz in' : 'Wait for the Host'));
  }
  if (host) {
    out.push(peeked(cur));
    if (tie && !cur.open && !cur.buzzed) out.push(btn('Open buzzers', () => api.send({ type: 'open' }), 'primary'));
    if (cur.buzzed) out.push(judgeRow(api));
    if (api.local && cur.open) out.push(h('p', { class: 'muted' }, 'Tap the name of whoever called out first.'), h('div', { class: 'buzzers' }, g.units.filter((u) => can(u.id)).map((u) => btn(`${u.name} buzzed`, () => api.buzzAs(u.id), 'primary'))));
    out.push(h('div', { class: 'f-btn-row' }, answerPeek(), cur.buzzed ? null : btn(tie ? 'Share the win' : 'Reveal answer', () => api.send({ type: 'reveal' }))));
  }
  return { stage: clueCard(g, line), ground: out.length ? out : null };
}

// Right answer: bank the pot, or risk it on the next rung.
function choosing(g, st, api) {
  const cur = g.cur; const who = nameOf(g, g.control); const can = st.role === 'host' || st.me?.unit === g.control;
  const next = g.board[cur.col].cells[cur.row + 1];
  const top = cur.row + 1 === g.board[cur.col].cells.length - 1;
  return { stage: clueCard(g, h('p', { class: 'pot', role: 'status' }, h('strong', { 'data-count': 'pot' }, String(cur.pot)), ` ${cur.pot === 1 ? 'point' : 'points'} in ${who}’s pot`)),
    ground: can ? [btn(`Bank ${points(cur.pot)}`, () => api.send({ type: 'bank' }), 'primary'), btn(`Climb for ${points(next.value)} more${top ? ', and double it all' : ''}`, () => api.send({ type: 'climb' }))]
      : h('p', { class: 'muted' }, `${who} is choosing: bank it or climb.`) };
}

const OUTCOME = {
  banked: (who, n) => `${who} banked ${points(n)}.`,
  top: (who, n) => `${who} reached the top rung. Double: ${points(n)}.`,
  stolen: (who, n) => `${who} took ${points(n)}.`,
  missed: (who, n) => (n ? `${who} missed it, and ${points(n)} are gone.` : `${who} missed it. Nobody scores.`),
};

function revealScreen(g, st, api) {
  const cur = g.cur; const host = st.role === 'host';
  const last = g.board.every((c) => c.cells.every((x) => x.used));
  const best = Math.max(...g.units.map((u) => u.score));
  const next = !last ? 'Next turn' : g.round + 1 < g.rounds ? 'Next: Round 2' : best > 0 && g.units.filter((u) => u.score === best).length > 1 ? 'Next: Tie-break' : 'Next: Final scores';
  return { stage: clueCard(g, h('p', { class: 'status', role: 'status' }, cur.last ? OUTCOME[cur.last.how](nameOf(g, cur.last.unit), cur.last.points) : '')),
    ground: host ? btn(next, () => api.send({ type: 'next' }), 'primary') : h('p', { class: 'muted' }, 'Waiting for the Host.') };
}

function overScreen(g, st, api) {
  const ranked = [...g.units].sort((a, b) => b.score - a.score);
  const win = ranked.filter((u) => g.winners.includes(u.id)).map((u) => u.name).join(' and ');
  const line = g.winners.length ? `${win} ${g.winners.length > 1 ? 'tie' : 'wins'}` : 'Nobody wins';
  // The final ladder: the winner on the top rung.
  return { stage: [h('div', { class: 'tr-final' }, h('p', { class: 'clue-meta' }, 'Final scores'), h('p', { class: 'clue-text', role: 'status' }, line),
    g.winners.length ? null : h('p', { class: 'muted' }, 'Nobody scored, so there is no winner.')),
  h('ol', { class: 'tr-ladder ranks' }, ranked.map((u) => h('li', { class: g.winners.includes(u.id) ? 'is-top' : '' }, h('span', {}, u.name), h('strong', {}, String(u.score)))))],
  ground: [st.role === 'host' ? btn('Play again', () => api.send({ type: 'again' }), 'primary') : h('p', { class: 'muted' }, 'Waiting for the Host.'),
    api.home ? btn('Top Rung home', api.home) : null] };
}

// top: the room bar and notes app.js adds above the game; side: what it adds under the scores.
export function gameScreen(st, api, { top = [], side = [] } = {}) {
  const g = st.game; const host = st.role === 'host'; const me = st.me?.unit;
  const canPick = g.phase === 'board' && (host || (me && me === g.control));
  const key = g.cur ? `${g.round}:${g.cur.col}:${g.cur.row}` : 'none';
  if (key !== peekKey) { peek = false; peekKey = key; }
  let part;
  if (g.phase === 'board') {
    const who = nameOf(g, g.control);
    part = { stage: [h('div', { class: 'tr-line' }, h('p', { class: 'status', role: 'status' }, canPick && !host ? 'Your turn. Pick a ladder to climb.' : host ? `${who}’s turn. ${api.local ? 'Tap the ladder they choose.' : 'You can tap it for them.'}` : `${who} is picking a ladder`),
        g.rounds > 1 ? h('p', { class: 'round' }, `Round ${g.round + 1} of ${g.rounds}`) : null),
      board(g, canPick, api)] };
  } else if (g.phase === 'clue') part = climbing(g, st, api);
  else if (g.phase === 'steal' || g.phase === 'tie') part = buzzing(g, st, api);
  else if (g.phase === 'choice') part = choosing(g, st, api);
  else if (g.phase === 'reveal') part = revealScreen(g, st, api);
  else part = overScreen(g, st, api);
  if (g.phase === 'board' || g.phase === 'over') shownClue = '';
  const more = [host ? hostTools(g, api) : null, side].flat().filter(Boolean);
  return scene([top.length ? h('div', { class: 'tr-top' }, top) : null, g.phase === 'over' ? null : scores(g, me), part.stage], st.role === 'screen' ? null : part.ground,
    { cls: `game is-${g.phase} role-${st.role}`, more: more.length ? more : null });
}
