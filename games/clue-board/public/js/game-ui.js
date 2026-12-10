// The play screens, drawn from a view (engine.viewOf via room.viewFor). The same code draws the Host's console, a player's
// phone, the TV screen and the one-phone game. api = { send(msg), local, buzzAs(unitId) }.
import { h, money, field, drafts, screen } from './dom.js';
import { buzz } from '../rooms/device.js';

const nameOf = (g, id) => g.units.find((u) => u.id === id)?.name ?? '';
const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
let peek = false; let peekKey = ''; // reset on every new clue, so the answer is never already showing // the Host's "show me the answer" toggle; off by default so a TV never shows it by accident

function scores(g, myUnit) {
  return h('ul', { class: 'scores', 'aria-label': 'Scores' }, g.units.map((u) => h('li', { class: `score${u.id === g.control ? ' control' : ''}` },
    h('span', { class: 'score-name' }, u.name, u.id === myUnit ? ' (you)' : ''),
    h('span', { class: 'score-val' }, money(u.score)),
    h('span', { class: 'score-tag' }, u.id === g.control && g.phase === 'board' ? 'Picks' : ''))));
}

function board(g, canPick, api) {
  return h('div', { class: 'board', role: 'group', 'aria-label': `Round ${g.round + 1} board` }, g.board.map((col, c) =>
    h('section', { class: 'cat' }, h('h3', { class: 'cat-name' }, col.name),
      h('div', { class: 'tiles' }, col.cells.map((cell, r) => {
        if (cell.used) return h('div', { class: 'tile used', 'aria-label': 'Played' });
        const label = `${col.name} for ${money(cell.value)}`;
        return canPick
          ? h('button', { type: 'button', class: 'tile', 'aria-label': label, onclick: () => api.send({ type: 'pick', col: c, row: r }) }, String(cell.value))
          : h('div', { class: 'tile', role: 'img', 'aria-label': label }, String(cell.value));
      })))));
}

const wagerForm = (id, range, note, onLock) => {
  const input = field(id, { type: 'number', inputmode: 'numeric', min: range.min, max: range.max, step: 5, value: range.min, 'aria-label': 'Wager' });
  return h('form', { class: 'wager', onsubmit: (e) => { e.preventDefault(); const n = Number(input.value); delete drafts[id]; onLock(n); } },
    h('label', { for: id }, note), input,
    h('div', { class: 'f-btn-row' }, btn(`Set to ${money(range.min)}`, () => { input.value = range.min; drafts[id] = String(range.min); }),
      btn(`Set to ${money(range.max)}`, () => { input.value = range.max; drafts[id] = String(range.max); }),
      h('button', { type: 'submit', class: 'f-btn f-btn--primary' }, 'Lock in wager')));
};

function answerBox(cur) {
  if (cur.revealed) return h('div', { class: 'answer shown' }, h('span', { class: 'label' }, 'Answer'), h('p', {}, cur.a));
  if (cur.a == null) return null;
  return h('div', { class: `answer${peek ? ' shown' : ''}` }, h('span', { class: 'label' }, 'Answer (Host only)'),
    h('p', {}, peek ? cur.a : ['Hidden. Tap ', h('strong', {}, 'Peek at answer'), ' to see it.']));
}

const clueCard = (cur, extra) => h('article', { class: 'clue' },
  h('p', { class: 'clue-meta' }, `${cur.category} for ${money(cur.value)}`), h('p', { class: 'clue-text' }, cur.q ?? 'Wager clue'), extra);

// On the final scores too: the last final judgement decides the winner, so it must stay undoable and fixable.
function hostTools(g, api) {
  const sel = h('select', { id: 'adj-unit', 'aria-label': 'Player' }, g.units.map((u) => h('option', { value: u.id }, u.name)));
  const amt = field('adj-amt', { type: 'number', inputmode: 'numeric', step: 100, placeholder: '-200', 'aria-label': 'Change in score' });
  return h('details', { class: 'tools' }, h('summary', {}, 'Host tools'),
    h('div', { class: 'stack' },
      g.canUndo ? btn('Undo last move', () => api.send({ type: 'undo' })) : null,
      h('form', { class: 'adjust', onsubmit: (e) => { e.preventDefault(); const d = Number(amt.value); if (d) { delete drafts['adj-amt']; api.send({ type: 'adjust', unit: sel.value, delta: d }); } } },
        sel, amt, h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Fix score')),
      g.phase === 'over' ? null : btn('End game', () => { if (confirm('End this game now? Everyone goes straight to the final scores.')) api.send({ type: 'end' }); }, 'danger')));
}

function buzzControls(g, st, api) {
  const cur = g.cur; const host = st.role === 'host'; const me = st.me?.unit;
  const status = cur.buzzed ? `${nameOf(g, cur.buzzed)} buzzed in first` : cur.open ? 'Buzzers are open' : 'Buzzers open after the Host reads the clue';
  const out = [h('p', { class: 'status', role: 'status' }, status)];
  if (cur.locked.length) out.push(h('p', { class: 'muted' }, `Got it wrong: ${cur.locked.map((u) => nameOf(g, u)).join(', ')}`));
  if (st.role === 'player' || st.role === 'screen') {
    if (st.role === 'player' && me) { // someone watching until the next game has no buzzer
      const mine = !cur.locked.includes(me) && cur.open;
      out.push(h('button', { type: 'button', class: 'f-btn f-btn--primary buzz', disabled: !mine, onclick: () => { buzz(30); api.send({ type: 'buzz' }); } },
        cur.locked.includes(me) ? 'You missed this one' : cur.buzzed === me ? 'Answer out loud' : cur.open ? 'Buzz in' : 'Wait for the Host'));
    }
    return out;
  }
  // the Host's controls
  if (!cur.open && !cur.buzzed) out.push(btn('Open buzzers', () => api.send({ type: 'open' }), 'primary'));
  if (cur.buzzed) out.push(h('div', { class: 'f-btn-row' }, btn('Right', () => api.send({ type: 'judge', correct: true }), 'primary'), btn('Wrong', () => api.send({ type: 'judge', correct: false }), 'danger')));
  if (api.local && cur.open) out.push(h('p', { class: 'muted' }, 'Tap the name of whoever called out first.'), h('div', { class: 'buzzers' }, g.units.filter((u) => !cur.locked.includes(u.id)).map((u) => btn(`${u.name} buzzed`, () => api.buzzAs(u.id)))));
  if (!cur.buzzed) out.push(btn('Reveal answer', () => api.send({ type: 'reveal' })));
  return out;
}

function clueScreen(g, st, api) {
  const cur = g.cur; const host = st.role === 'host';
  if (cur.dd && cur.wager === null) {
    const who = nameOf(g, g.control); const mine = st.me?.unit === g.control;
    return h('section', { class: 'clue' }, h('p', { class: 'clue-meta' }, cur.category), h('p', { class: 'clue-text' }, 'Wager clue'),
      h('p', { class: 'status', role: 'status' }, `${who} found a wager clue. Only ${who} plays it.`),
      host || mine ? wagerForm('dd-wager', cur.range, `Wager from ${money(cur.range.min)} to ${money(cur.range.max)}`, (n) => api.send({ type: 'dd_wager', wager: n }))
        : h('p', { class: 'muted' }, `${who} is choosing a wager.`));
  }
  if (cur.dd) {
    const out = [h('p', { class: 'status', role: 'status' }, `${nameOf(g, cur.buzzed)} wagered ${money(cur.wager)}`)];
    if (host) out.push(answerPeek(), h('div', { class: 'f-btn-row' }, btn('Right', () => api.send({ type: 'judge', correct: true }), 'primary'), btn('Wrong', () => api.send({ type: 'judge', correct: false }), 'danger')));
    return h('div', { class: 'stack' }, clueCard(cur, out), host ? answerBox(cur) : null);
  }
  return h('div', { class: 'stack' }, clueCard(cur, buzzControls(g, st, api)), host ? [answerPeek(), answerBox(cur)] : null);
}

function answerPeek() {
  return h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'aria-pressed': String(peek), onclick: (e) => { peek = !peek; document.dispatchEvent(new Event('cb-redraw')); } }, peek ? 'Hide answer' : 'Peek at answer');
}

function revealScreen(g, st, api) {
  const cur = g.cur; const host = st.role === 'host';
  const lines = cur.history.map((x) => `${nameOf(g, x.unit)} ${x.correct ? 'was right and wins' : 'was wrong and loses'} ${money(Math.abs(x.delta))}`);
  const last = g.board.every((c) => c.cells.every((x) => x.used));
  // What NEXT leads to: the board, round 2, the final (only players above $0 play it), or straight to the scores.
  const next = !last ? 'Back to board' : g.round + 1 < g.rounds ? 'Next: Round 2' : g.units.some((u) => u.score > 0) ? 'Next: Final clue' : 'Next: Final scores';
  return h('div', { class: 'stack' }, clueCard(cur, null), answerBox({ ...cur, revealed: true }),
    h('p', { class: 'status', role: 'status' }, lines.length ? `${lines.join('. ')}.` : 'Nobody got it.'),
    host ? btn(next, () => api.send({ type: 'next' }), 'primary') : h('p', { class: 'muted' }, 'Waiting for the Host.'));
}

// A final wager the Host set or changed is never secret: every screen lists it.
function overridesNote(g) {
  const list = g.final.overrides || [];
  if (!list.length) return null;
  return h('ul', { class: 'results', 'aria-label': 'Wagers set by the Host' }, list.map((o) => h('li', {}, `The Host set ${nameOf(g, o.unit)}’s wager to ${money(o.wager)}.`)));
}

// In a room the Host can set or fix a player's final wager. Everyone sees that it happened and the amount.
function overrideForm(g, api) {
  const f = g.final;
  const sel = h('select', { id: 'fw-unit', 'aria-label': 'Player' }, f.eligible.map((id) => h('option', { value: id }, nameOf(g, id))));
  const amt = field('fw-amt', { type: 'number', inputmode: 'numeric', min: 0, step: 100, placeholder: '0', 'aria-label': 'Wager' });
  return h('details', { class: 'tools' }, h('summary', {}, 'Set a player’s wager'),
    h('p', { class: 'muted' }, 'Use this if someone can’t reach their phone or typed the wrong amount. Every player sees the change.'),
    h('form', { class: 'adjust', onsubmit: (e) => { e.preventDefault(); const n = Number(amt.value); delete drafts['fw-amt']; api.send({ type: 'final_wager', unit: sel.value, wager: n }); } },
      sel, amt, h('button', { type: 'submit', class: 'f-btn f-btn--secondary' }, 'Set wager')));
}

function finalScreen(g, st, api) {
  const f = g.final; const host = st.role === 'host'; const me = st.me?.unit;
  if (g.phase === 'final-wager') {
    const mine = me && f.eligible.includes(me);
    const firstWaiting = f.waiting[0];
    const body = [h('p', { class: 'clue-meta' }, 'Final clue'), h('p', { class: 'clue-text' }, f.category),
      h('p', { class: 'status', role: 'status' }, f.waiting.length ? `Waiting for a wager from ${f.waiting.map((u) => nameOf(g, u)).join(', ')}` : 'All wagers are in')];
    if (api.local && firstWaiting) {
      const u = g.units.find((x) => x.id === firstWaiting);
      body.push(h('p', { class: 'muted' }, `Pass the phone to ${u.name}. Everyone else, look away.`),
        wagerForm(`fw-${u.id}`, { min: 0, max: u.score }, `${u.name}, your secret wager, from $0 to ${money(u.score)}`, (n) => api.send({ type: 'final_wager', unit: u.id, wager: n })));
    } else if (st.role === 'player') {
      if (!mine) body.push(h('p', { class: 'muted' }, 'You’re sitting out the final. Only players with more than $0 play it.'));
      else if (f.mine !== null) body.push(h('p', { class: 'muted' }, 'Your wager is locked in. Nobody sees it until the Host judges your answer.'));
      else body.push(wagerForm('fw', { min: 0, max: f.max }, `Your secret wager, from $0 to ${money(f.max)}`, (n) => api.send({ type: 'final_wager', wager: n })));
    }
    body.push(overridesNote(g));
    if (host && !api.local && f.waiting.length) body.push(h('p', { class: 'muted' }, 'If you start without them, anyone still waiting wagers $0.'), btn('Start without them', () => api.send({ type: 'final_force' })));
    if (host && !api.local) body.push(overrideForm(g, api));
    return h('article', { class: 'clue stack' }, body);
  }
  if (g.phase === 'final-clue') {
    const cur = { a: f.a, revealed: false };
    return h('div', { class: 'stack' }, h('article', { class: 'clue' }, h('p', { class: 'clue-meta' }, `Final clue: ${f.category}`), h('p', { class: 'clue-text' }, f.q),
      h('p', { class: 'status', role: 'status' }, 'Write your answer on paper. Show it when the Host asks.')),
      overridesNote(g),
      host ? [answerPeek(), answerBox(cur), btn('Judge answers', () => api.send({ type: 'final_judging' }), 'primary'), api.local ? null : overrideForm(g, api)] : null);
  }
  // final-judge
  const who = f.next ? nameOf(g, f.next) : null;
  return h('div', { class: 'stack' }, h('article', { class: 'clue' }, h('p', { class: 'clue-meta' }, `Final clue: ${f.category}`), h('p', { class: 'clue-text' }, f.q)),
    answerBox({ a: f.a, revealed: true }),
    overridesNote(g),
    f.results.length ? h('ul', { class: 'results' }, f.results.map((r) => h('li', {}, `${nameOf(g, r.unit)} wagered ${money(r.wager)} and was ${r.correct ? 'right' : 'wrong'}`))) : null,
    who ? h('p', { class: 'status', role: 'status' }, `${who} wagered ${money(f.nextWager)}.${host ? ' Is their answer right?' : ''}`) : null,
    host && who ? h('div', { class: 'f-btn-row' }, btn('Right', () => api.send({ type: 'final_judge', correct: true }), 'primary'), btn('Wrong', () => api.send({ type: 'final_judge', correct: false }), 'danger'))
      : h('p', { class: 'muted' }, 'The Host is judging.'));
}

function overScreen(g, st, api) {
  const ranked = [...g.units].sort((a, b) => b.score - a.score);
  const win = ranked.filter((u) => g.winners.includes(u.id)).map((u) => u.name).join(' and ');
  const line = g.winners.length ? `${win} ${g.winners.length > 1 ? 'tie' : 'wins'}` : 'Nobody wins';
  return h('div', { class: 'stack' }, h('article', { class: 'clue' }, h('p', { class: 'clue-meta' }, 'Game over'), h('p', { class: 'clue-text' }, line),
    g.winners.length ? null : h('p', { class: 'muted' }, 'Nobody ended above $0, so there is no winner.')),
    h('ol', { class: 'ranks' }, ranked.map((u) => h('li', {}, h('span', {}, u.name), h('strong', {}, money(u.score))))),
    st.role === 'host' ? btn('Play again', () => api.send({ type: 'again' }), 'primary') : h('p', { class: 'muted' }, 'Waiting for the Host.'),
    api.home ? btn('Clue Board home', api.home) : null);
}

// top: the room bar and notes app.js adds above the game; side: what it adds under the scores.
export function gameScreen(st, api, { top = [], side = [] } = {}) {
  const g = st.game; const host = st.role === 'host'; const me = st.me?.unit;
  const canPick = g.phase === 'board' && (host || (me && me === g.control));
  const key = g.cur ? `${g.round}:${g.cur.col}:${g.cur.row}` : g.phase.startsWith('final') ? 'final' : 'none';
  if (key !== peekKey) { peek = false; peekKey = key; }
  let body;
  if (g.phase === 'board') {
    const who = nameOf(g, g.control);
    body = h('div', { class: 'stack' }, h('p', { class: 'status', role: 'status' }, canPick && !host ? 'You’re in control. Pick a clue.' : host ? `${who} picks a clue. ${api.local ? 'Tap the one they choose.' : 'You can tap it for them.'}` : `${who} picks a clue`),
      board(g, canPick, api));
  } else if (g.phase === 'dd-wager' || g.phase === 'clue') body = clueScreen(g, st, api);
  else if (g.phase === 'reveal') body = revealScreen(g, st, api);
  else if (g.phase === 'over') body = overScreen(g, st, api);
  else body = finalScreen(g, st, api);
  return screen([h('p', { class: 'round' }, g.phase.startsWith('final') ? 'Final round' : g.phase === 'over' ? 'Final scores' : `Round ${g.round + 1} of ${g.rounds}`), body],
    [scores(g, me), host ? hostTools(g, api) : null, side], { play: true, top: top.length ? top : null, cls: `game role-${st.role}` });
}
