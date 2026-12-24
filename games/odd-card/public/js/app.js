// The Odd Card: host UI. All rules live in engine.js; this file renders state and dispatches actions.
import * as E from './engine.js';
import { esc, icons, oddMascot, oddBubbles, SHORTLIST_NOTE, oddRoleLine, confetti } from './art.js';
import { faqResults } from './faq.js';
import { holdCard, holdEnd, initHold, ODD_TEXT } from './holdcard.js';
import * as P from './phones.js';
import * as Su from './setup.js';
import { parseDeepLink } from './deep-link.js';
import { homeHtml } from './home.js';
import { helpHTML, seatingHTML, afterSeatingRender, stepLaps, lapsWord } from './controls.js';
import { moveSeat } from './seat-order.js';
import { savedGame, resumeAction, backStack, guardLeave, mountMenu, settingsSheet } from './play.js';
import { MSG } from '../rooms/views.js';

const KEY = 'oddcard.v2';
const OLD_KEY = 'oddcard.v1'; // earlier format (eyes-open night, physical deck): only the setup is carried over
const $app = document.getElementById('app');
const $sheets = document.getElementById('sheets');
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const seats = n => Array.from({ length: n }, (_, i) => `Seat ${i + 1}`);
const PHASES = ['deal', 'pass', 'grid', 'table', 'clues', 'vote', 'tievote', 'reveal', 'guess', 'flip', 'score', 'over'];

const validNames = v => Array.isArray(v) && v.length >= E.MIN_PLAYERS && v.length <= E.MAX_PLAYERS && v.every(x => typeof x === 'string');
const validGame = g => !!g && validNames(g.names) && PHASES.includes(g.phase) && !!g.round && E.MODES.includes(g.round.mode) && Array.isArray(g.round.spies)
  && Array.isArray(g.scores) && Array.isArray(g.undo) && Number.isInteger(g.round.pass)
  && (g.seats === undefined || (Array.isArray(g.seats) && g.seats.length === g.names.length && new Set(g.seats).size === g.seats.length));

let S = { view: 'home', setup: { names: seats(5), target: E.DEFAULT_TARGET, mode: 'classic' }, game: null, anim: !lowEnd, haptics: true, wake: true };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && typeof saved === 'object') {
    S = { ...S, ...saved, setup: { ...S.setup, ...(saved.setup || {}) } };
  } else {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
    if (old && validNames(old.setup?.names)) S.setup = { ...S.setup, names: old.setup.names, target: old.setup.target || E.DEFAULT_TARGET };
    if (old && typeof old.anim === 'boolean') S.anim = old.anim;
  }
  localStorage.removeItem(OLD_KEY);
} catch { /* fresh start */ }
if (!validNames(S.setup.names)) S.setup.names = seats(5);
if (!E.MODES.includes(S.setup.mode)) S.setup.mode = 'classic';
// The game in progress is the kit's saved game (versioned, expires), saved after every move; a game saved the old way (inside
// oddcard.v2) is carried over once. A reload or an accidental close opens home, which offers Resume.
const saved = savedGame({ key: 'odd-card', version: 1 });
S.game = saved.load() ?? S.game;
if (!validGame(S.game)) S.game = null;
S.view = 'home';
const T = { sheet: null, q: '', animKey: '', revealed: false, gridOpen: false, tie: null }; // transient UI state; tie: seats picked as tied, while the Host marks a tie

const save = () => {
  try { const { game, view, ...rest } = S; localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* storage full or blocked */ }
  if (S.game) saved.save(S.game); else saved.clear();
};
const isFlat = () => mq.matches || !S.anim;
const G = () => S.game;

function dispatch(action) {
  const next = E.apply(S.game, action);
  if (next === S.game) return;
  S.game = next;
  T.revealed = false;
  T.tie = null;
  save();
  render();
  window.scrollTo(0, 0); // every move is a new step: start at the top, not wherever the last one left the page
}

// ---- small view helpers ------------------------------------------------
const lines = list => `<div class="lines">${list.map(l => `<p class="line"><b>${esc(l.text)}</b></p>`).join('')}</div>`;
const stage = (cls, inner) => `<div class="stack3"><section class="stage ${cls}">${inner}</section></div>`;
const nameOf = i => esc(G().names[i]);
const spiesText = g => g.round.spies.map(i => esc(g.names[i])).join(' and ');
const plural = (n, one, many) => (n === 1 ? one : many);

const wordGrid = (g, tap = false) => `<ul class="wgrid" aria-label="The six words">${g.round.grid.map(w => `<li>${tap ? `<button class="gw" data-act="gridguess" data-word="${esc(w)}">${esc(w)}</button>` : `<span class="gw">${esc(w)}</span>`}</li>`).join('')}</ul>`;
const gridBox = g => (g.round.mode === 'grid' ? `<details class="gridbox" data-grid${T.gridOpen ? ' open' : ''}><summary>Caught an Odd Card? The six words</summary><p class="note">${SHORTLIST_NOTE}</p>${wordGrid(g)}</details>` : '');

// ---- screens -----------------------------------------------------------
// The home screen is the Game Night one-home template (packages/game-kit/home.js): the hero, then one action panel.
// The rules are not on this page; they live on /help, and the in-game Rules & FAQ sheet is in the Host menu.
function homeHTML() {
  const g = G();
  const lastRoom = P.lastRoom();
  const resume = resumeAction(saved, { note: g ? `Round ${g.round.no}, ${g.names.length} players` : '' });
  const live = !!resume && !!g && g.phase !== 'over';
  const rows = [
    { label: 'Host a game', act: 'host', note: 'Everyone plays on their own phone. You get a room code to share.' },
    { label: 'Join a game', act: 'phones', note: 'Type the room code or scan the QR code.' },
    { label: 'Play on one phone', act: 'play', note: 'Pass one phone around the table. The Host sets the round up.' },
  ];
  const rejoin = lastRoom ? { label: 'Rejoin', act: 'rejoin', note: `Room ${esc(lastRoom)}` } : null;
  // Resume and Rejoin come first when there is something to pick up; Host a game is the primary otherwise.
  const [primary, ...rest] = [...(live ? [resume] : []), ...(rejoin ? [rejoin] : []), ...rows];
  return homeHtml({
    title: 'The Odd Card',
    tagline: 'Everyone knows the secret word except the Odd Card. Find out who it is.',
    players: 'For 4 to 12 players',
    mascot: oddMascot(),
    primary,
    secondary: rest,
  });
}

function dealBody(g) {
  const r = g.round;
  const tb = g.tiebreak ? `<p class="note"><b>Tiebreak round.</b> ${g.tiebreak.map(i => nameOf(i)).join(' and ')} are tied on top. Everyone still plays.</p>` : '';
  const k = r.spyCount;
  return stage('felt', `<span class="eyebrow">Round ${r.no}, ${E.modeName(r.mode).toLowerCase()}</span>${tb}
    <h1 class="mid">Pass the phone around the table</h1>
    <ol class="steps"><li>Each player looks at a secret card. The screen shows whose turn it is.</li>
    <li>Press and hold the card to look. Let go to hide it, then tap the button below to pass it on.</li>
    <li>${g.names.length} players, ${k} Odd ${plural(k, 'Card', 'Cards')}. The Odd Card sees only the category.${r.mode === 'grid' ? ' If caught, they pick the word from six.' : ''}</li></ol>`);
}

function passBody(g) {
  const r = g.round;
const who = E.passSeat(g);
    return `<div class="cardslot"><p class="cardfor">Pass the phone to <b>${nameOf(who)}</b> (${r.pass + 1} of ${g.names.length})</p>${holdCard('pass')}</div>`
    + stage('spy', `<p class="note">Only ${nameOf(who)} looks. Press and hold the card to see it. Let go to hide it, then tap the button below.</p>`);
}

function gridBody(g) {
  const r = g.round;
  return stage('felt', `<span class="eyebrow">Round ${r.no}</span><h1 class="mid">${esc(r.category)}</h1>${lines(E.cueFor(g))}${wordGrid(g)}
    <p class="note">${SHORTLIST_NOTE}</p>`);
}

function tableBody(g) {
  const r = g.round;
  const tb = `<span class="eyebrow">Round ${r.no}, deal only</span>`;
  if (!r.tableRevealed) return stage('felt', `${tb}<h1 class="mid">Play it out at the table</h1>${lines(E.cueFor(g))}
    <p class="note">The cards are dealt. Give clues and vote at the table. The app keeps no score. When you’re done, the Host taps <b>Reveal the cards</b>.</p>${gridBox(g)}`);
  return stage('teal', `${tb}<h1 class="mid">The cards</h1><p class="note">${oddRoleLine(r.spies.length, spiesText(g), r.word, r.category)}</p>`);
}

function cluesBody(g) {
  const r = g.round, n = g.names.length, seat = E.clueSeat(r, n, r.turn);
  const laps = E.roundLaps(g), turns = E.clueTurns(g), lap = Math.floor(r.turn / n) + 1;
  const first = (lap - 1) * n;
  const order = Array.from({ length: n }, (_, i) => first + i).map(t => `<li${t === r.turn ? ' class="now" aria-current="true"' : t < r.turn ? ' class="done"' : ''}>${nameOf(E.clueSeat(r, n, t))}</li>`).join('');
  return stage('teal', `<span class="eyebrow">${laps === 1 ? 'Clues' : `Clues, lap ${lap} of ${laps}`}</span><p class="angle">This lap, every clue is <b>${E.angleFor(r, lap - 1)}</b></p><div class="big">${nameOf(seat)}</div>${lines(E.cueFor(g))}
    <p class="note">One word that fits the secret word. Don’t say the word itself.</p><ol class="turns" aria-label="Order this lap">${order}</ol>
    <div class="row2"><button class="pbtn" data-act="morelap" ${laps >= E.MAX_LAPS ? 'disabled' : ''}>One more lap</button><button class="pbtn" data-act="tovote">Go to the vote</button></div>`);
}

function voteBody(g) {
  if (T.tie) { // the Host marks who is tied for the most fingers; the dealer then picks one of them
    const n = T.tie.length;
    return stage('gold', `<span class="eyebrow">Tie vote</span><div class="lines"><p class="line"><b>Who is tied for the most fingers?</b></p></div>
      <p class="note"><b>Host:</b> tap everyone in the tie, then tap <b>Next</b>. ${nameOf(E.dealerOf(g))} gave the first clue, so they pick who is accused.</p>
      <div class="players">${E.seatsOf(g).map(i => `<button class="pbtn${T.tie.includes(i) ? ' on' : ''}" data-act="tiepick" data-seat="${i}" aria-pressed="${T.tie.includes(i)}">${esc(g.names[i])}</button>`).join('')}</div>
      <div class="row2"><button class="pbtn" data-act="tiecancel">Back</button><button class="pbtn" data-act="tiedone" ${n < 2 ? 'disabled' : ''}>${n < 2 ? 'Pick 2 or more' : `Next: ${n} tied`}</button></div>`);
  }
  return stage('gold', `<span class="eyebrow">Vote</span>${lines(E.cueFor(g))}<p class="note"><b>Host:</b> tap the player with the most fingers pointing at them. If two or more are tied for the most, tap <b>Tie</b>.</p>
    <div class="players">${E.seatsOf(g).map(i => `<button class="pbtn" data-act="vote" data-seat="${i}">${esc(g.names[i])}</button>`).join('')}<button class="pbtn tie" data-act="tie">Tie</button></div>`);
}

function tieVoteBody(g) {
  const d = E.dealerOf(g);
  return stage('gold', `<span class="eyebrow">Tie vote</span><div class="big">${nameOf(d)}</div>${lines(E.cueFor(g))}
    <p class="note">Pass the phone to ${nameOf(d)}. They tap one of the tied players.</p>
    <div class="players">${g.round.tied.map(i => `<button class="pbtn" data-act="breaktie" data-seat="${i}">${esc(g.names[i])}</button>`).join('')}</div>`);
}

function revealBody(g) {
  const r = g.round;
  if (r.accused === null) return stage('teal', `<span class="eyebrow">Reveal</span><div class="big">No one</div>${lines(E.cueFor(g))}`);
  const odd = r.spies.includes(r.accused);
  const tie = r.tied ? `<p class="note">Tie vote. ${nameOf(E.dealerOf(g))} picked ${nameOf(r.accused)}.</p>` : '';
  return stage(odd ? 'felt' : 'red', `<span class="eyebrow">Reveal</span><div class="big">${nameOf(r.accused)}</div>
    <p class="mid">${odd ? 'Odd Card' : 'Word Holder'}</p>${tie}${lines(E.cueFor(g))}`);
}

function guessBody(g) {
  const r = g.round;
  const check = r.mode === 'grid' ? `${wordGrid(g, true)}<p class="note">You get one tap. The app checks it.</p>`
    : `<p class="note"><b>Host:</b> did ${nameOf(r.accused)} say the secret word? Anyone else can press and hold the card to check. Then tap <b>Right</b> or <b>Wrong</b>.</p>${holdCard('word', 'Secret word. Press and hold to check it.')}`;
  return stage('spy', `<span class="eyebrow">Guess</span><div class="big">${nameOf(r.accused)}</div>${lines(E.cueFor(g))}${check}`);
}

function flipBody(g) {
  const r = g.round;
  const guess = r.mode === 'grid' && r.guess ? ` ${nameOf(r.accused)} tapped <b>${esc(r.guess)}</b>.` : '';
  return stage('felt', `<span class="eyebrow">Round ${r.no} result</span>${lines(E.cueFor(g))}
    <p class="note">${oddRoleLine(r.spies.length, spiesText(g), r.word, r.category)}${guess}</p>`);
}

function scoreBody(g) {
  const r = g.round;
  const prev = g.scores.map((s, i) => s - r.delta[i]);
  const top = Math.max(g.target, ...g.scores);
  const order = g.names.map((_, i) => i).sort((a, b) => g.scores[b] - g.scores[a] || a - b);
  const rows = order.map(i => `<div class="srow"><span class="nm"><span class="nt">${esc(g.names[i])}</span>${r.spies.includes(i) ? '<span>Odd Card</span>' : ''}</span>
    <span class="pts"><span class="cnt" data-i="${i}" data-from="${prev[i]}" data-to="${g.scores[i]}">${g.scores[i]}</span>${r.delta[i] ? `<span class="gain">+${r.delta[i]}</span>` : ''}</span>
    <span class="track"><span class="fill" data-i="${i}" data-from="${prev[i] / top}" data-to="${g.scores[i] / top}" style="transform:scaleX(${g.scores[i] / top})"></span></span></div>`).join('');
  return stage('felt', `<span class="eyebrow">Scores after round ${r.no}</span><p class="mid">${E.OUTCOME_TEXT[r.outcome]}</p>
    <p class="note">First to ${g.target} wins. Odd ${plural(r.spies.length, 'Card', 'Cards')}: <b>${spiesText(g)}</b>.</p><div class="score">${rows}</div>`);
}

function gameHTML() {
  const g = G(), r = g.round, p = g.phase;
  const body = { deal: dealBody, pass: passBody, grid: gridBody, clues: cluesBody, table: tableBody, vote: voteBody, tievote: tieVoteBody, reveal: (g) => `${oddMascot(g.round.accused !== null && g.round.spies.includes(g.round.accused) ? 'reveal' : 'idle')}${revealBody(g)}`, guess: guessBody, flip: flipBody, score: scoreBody, over: scoreBody }[p](g);
  let dock = '';
  const next = (label, cls = '', dis = false) => `<button class="next ${cls}" data-act="next" ${dis ? 'disabled' : ''}>${label}</button>`;
  if (p === 'deal') dock = next('Start passing');
  else if (p === 'pass') dock = next(r.pass === g.names.length - 1 ? (E.playOf(g) === 'deal' ? 'Go to the table' : 'Start clues') : `Next: ${esc(g.names[E.passSeat(g, r.pass + 1)])}`, '', !T.revealed);
  else if (p === 'grid') dock = next('Start clues');
  else if (p === 'table') dock = next(r.tableRevealed ? `Next: Round ${r.no + 1}` : 'Reveal the cards');
  else if (p === 'clues') dock = next(r.turn === E.clueTurns(g) - 1 ? 'Go to vote' : `Next: ${esc(g.names[E.clueSeat(r, g.names.length, r.turn + 1)])}`);
  else if (p === 'reveal') dock = next(r.accused !== null && r.spies.includes(r.accused) ? 'Next: Odd Card guess' : 'Show the result');
  else if (p === 'guess' && r.mode === 'classic') dock = `<div class="row2"><button class="next teal" data-act="guess" data-right="1">Right</button><button class="next red" data-act="guess" data-right="0">Wrong</button></div>`;
  else if (p === 'flip') dock = next('Show scores');
  else if (p === 'score') dock = next(g.win.status === 'win' ? 'Show the winner' : g.win.status === 'tie' ? 'Next: Tiebreak round' : `Next: Round ${r.no + 1}`);
  return `<main id="main" class="wrap"><div class="bar"><span class="pill gold">Round ${r.no}</span>${E.playOf(g) === 'deal' ? '<span class="pill">Deal only</span>' : `<span class="pill">First to ${g.target}</span>`}</div><div class="screen">${body}</div>${dock ? `<div class="dock">${dock}</div>` : ''}</main>`;
}

// ---- sheets ------------------------------------------------------------
// Every sheet is the kit's (a <dialog> from play.js): Settings, seat order, round history and the rules. Back closes it first.
// The winner screen and the pass-the-phone screen are not sheets: they are the game.
const nodes = html => { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.childNodes]; };
let sheet = null; // the open sheet: { live, refill }
function openSheet(title, html, { note = '', done = 'Done', live = false } = {}) {
  if (sheet) return;
  const s = settingsSheet({ title, note, body: () => nodes(html()), done, stack });
  sheet = { live, refill: s.refill };
  s.then(() => { sheet = null; });
}
const inRoom = () => P.active() && !!P.view();

function seatingBody() {
  const intro = (host) => (host ? helpHTML('app-help-sheet', 'Clue turns and passing the phone go round the table in this order. Move people to match how everyone is sitting.', 'The player whose turn it is keeps their turn. Clues already given stand, and players who have not had their turn this lap follow the new order.', 'seat order') : '<p class="f-help">Clue turns go round the table in this order. Only the Host can change it.</p>');
  if (inRoom()) { const v = P.view(), host = v.me.host && v.phase !== 'ended'; return `${intro(host)}${seatingHTML(v.players, { attr: host ? 'data-pa="seatmove"' : '', who: v.me.id })}`; }
  const g = G();
  if (!g) return '<p class="f-help">No game yet.</p>';
  return `${intro(true)}${seatingHTML(E.seatsOf(g).map(i => ({ id: String(i), name: g.names[i] })), { attr: 'data-act="seatmove"' })}`;
}

const prefsBody = () => {
  const sw = (act, label, on) => `<div class="rm-pref"><input type="checkbox" id="pref-${act}" data-act="${act}" ${on ? 'checked' : ''}><label for="pref-${act}">${label}</label></div>`;
  return `<p class="grp">This phone</p>${sw('anim', 'Animations', S.anim)}${sw('haptics', 'Vibration', S.haptics)}${sw('wake', 'Keep screen on', S.wake)}
    <p class="f-help">Animations follow your phone’s reduced motion setting too. Vibration and keeping the screen on only work in some browsers.</p>`;
};
// Settings in the middle of a game: laps and the target score, from the next round (room.js and engine.js, "SETTINGS").
function settingsBody() {
  const room = inRoom(), cur = room ? P.view().settings : E.settingsOf(G());
  const step = (id, label, a, b, value, unit, lo, hi) => `<p class="grp" id="${id}-h">${label}</p><div class="f-stepper" role="group" aria-labelledby="${id}-h"><button type="button" class="f-stepper__btn" ${a} aria-label="Fewer ${label.toLowerCase()}" ${lo ? 'disabled' : ''}>−</button><output class="f-stepper__value" aria-live="polite">${value} ${unit}</output><button type="button" class="f-stepper__btn" ${b} aria-label="More ${label.toLowerCase()}" ${hi ? 'disabled' : ''}>+</button></div>`;
  const lapAttr = by => (room ? `data-pa="${by < 0 ? 'lminus' : 'lplus'}"` : `data-act="glaps" data-by="${by}"`);
  const tgtAttr = by => (room ? `data-pa="${by < 0 ? 'tminus' : 'tplus'}"` : `data-act="gtarget" data-by="${by}"`);
  const deal = (room ? cur.play : E.playOf(G())) === 'deal';
  return `${deal ? '<p class="f-help">This game is deal only: the app keeps no clue laps or score.</p>' : `${step('set-laps', 'Clue laps', lapAttr(-1), lapAttr(1), cur.laps, lapsWord(cur.laps), cur.laps <= E.MIN_LAPS, cur.laps >= E.MAX_LAPS)}
    ${helpHTML('set-laps-help', 'How many times the clues go round the table.', 'A lap is one clue from every player. During the clues you can also add a lap or go to the vote early.', 'clue laps')}
    ${step('set-target', 'Play to', tgtAttr(-1), tgtAttr(1), cur.target, 'points', cur.target <= E.MIN_TARGET, cur.target >= E.MAX_TARGET)}
    ${helpHTML('set-target-help', 'The first player to reach this score wins the game.', `The range is ${E.MIN_TARGET} to ${E.MAX_TARGET} points.`, 'the target score')}`}${prefsBody()}`;
}
const openSettings = () => openSheet('Settings', settingsBody, { note: 'Laps and the target score apply from the next round. The round you are playing keeps its rules.', live: true });
const openPhone = () => openSheet('This phone', prefsBody, { live: true });
const openSeating = () => openSheet('Seat order', seatingBody, { live: true });
const openFaq = () => openSheet('How to play', () => `<div class="search"><svg class="mag" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6"/><path d="M13 13l5 5"/></svg>
    <input id="faqq" type="search" placeholder="Search the rules" value="${esc(T.q)}" aria-label="Search the rules" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="clear" data-act="clearq" aria-label="Clear search" ${T.q ? '' : 'hidden'}>${icons.close()}</button></div>
    <div class="sbody" id="faqres">${faqResults(T.q)}</div>`, { done: 'Close' });
function openHistory() {
  openSheet('Round history', () => {
    const g = G();
    const items = g ? [...g.history].reverse().map(h => `<div class="hist"><span class="w">Round ${h.no}: ${esc(h.word)}</span> <span class="pill">${esc(h.category)}</span><br>
      <b>Odd ${h.spies.length > 1 ? 'Cards' : 'Card'}:</b> ${h.spies.map(esc).join(', ')}. <b>Accused:</b> ${h.accused === null ? 'no one' : esc(h.accused)}${h.tied ? ` (tie vote between ${h.tied.map(esc).join(', ')})` : ''}<br>${E.OUTCOME_TEXT[h.outcome]}<br>
      <b>Points:</b> ${g.names.map((n, i) => h.delta[i] ? `${esc(n)} +${h.delta[i]}` : '').filter(Boolean).join(', ') || 'none'}${h.tiebreak ? `<br><b>Tiebreak round</b> (${h.tiebreak.map(esc).join(', ')})` : ''}</div>`).join('') : '';
    return items || '<p class="f-help">No rounds played yet.</p>';
  });
}

function winPopup() {
  const g = G(), r = g.round;
  const leaders = g.win.leaders;
  const spyWon = leaders.every(i => r.spies.includes(i));
  const names = leaders.map(i => esc(g.names[i])).join(' and ');
  const pts = g.scores[leaders[0]];
  const reveal = g.names.map((n, i) => {
    const spy = r.spies.includes(i);
    return `<div class="rv${leaders.includes(i) ? ' me' : ''}"><span class="nm">${esc(n)}</span><span class="tag ${spy ? 'black' : 'red'}">${spy ? 'Odd Card' : 'Word Holder'}${r.delta[i] ? ` +${r.delta[i]}` : ''}</span><span class="tot">${g.scores[i]}</span></div>`;
  }).join('');
  const paper = isFlat() ? '' : confetti();
  return `<div class="win ${spyWon ? 'spy' : 'agent'}" role="dialog" aria-modal="true" aria-label="Game over">${paper}<div class="win-in">
    <span class="eyebrow">Game over after round ${r.no}</span>
    <h1 class="headline">${names} win${leaders.length > 1 ? '' : 's'}!</h1>
    <p class="reason">${esc(g.names[leaders[0]])} reached ${pts} points (target ${g.target}). ${E.OUTCOME_TEXT[r.outcome]} The word was <b>${esc(r.word)}</b>.</p>
    <div class="reveal">${reveal}</div>
    <button class="next" data-act="again" style="margin-top:8px">Play again</button>
    <button class="mbtn" data-act="winhome" style="justify-content:center">Game home</button></div></div>`;
}

function sheetsHTML() {
  const g = G();
  if (S.view === 'setup' && !P.active()) return Su.sheetHTML();
  if (P.active()) return P.overHTML(isFlat());
  if (S.view === 'game' && g && g.phase === 'over') return winPopup();
  return '';
}

// ---- the Host menu (play.js mountMenu), on every in-game screen -------------------------------------------------------------
// One phone: the Host runs everything. In a room: the Host gets every item, the other players Game home, How to play, the seat order,
// this phone's settings and Leave game. Only items that do something now are shown.
const phaseNow = () => (inRoom() ? P.view().phase : G()?.phase);
const menuConfig = () => {
  const room = inRoom(), host = room ? P.isHostNow() : true, phase = phaseNow();
  return {
    room,
    items: ['home', 'settings', 'newRound', 'help', 'end'],
    labels: { newRound: 'Play again', home: 'Game home' },
    hints: { home: room ? 'Leave the game screen. Your seat is kept' : 'Your game is saved', settings: 'Laps and target, from the next round', newRound: 'Same players', help: 'Rules and FAQ' },
    confirm: {
      home: room ? { title: 'Leave the game screen?', body: 'Your seat is kept. Open the game again to come back to it.', ok: 'Leave', cancel: 'Keep playing' } : undefined,
      end: { body: room ? 'The game ends for everyone. Scores are lost.' : 'Scores are lost. This can’t be undone.' },
      leave: { title: 'Leave this game?', body: 'You leave the room for good.', ok: 'Leave', cancel: 'Keep playing', danger: true },
    },
    extra: [
      { id: 'seats', label: 'Seat order', hint: host ? 'Who sits where' : 'Clue turn order', all: true },
      ...(host && phase === 'clues' ? [{ id: 'morelap', label: 'One more lap', hint: 'Add a lap of clues' }] : []),
      ...(!room && G() && E.canUndo(G()) ? [{ id: 'undo', label: 'Undo', hint: 'Take back the last step' }] : []),
      ...(!room && G() && E.playOf(G()) !== 'deal' ? [{ id: 'history', label: 'Round history', hint: 'What happened so far' }] : []),
      ...(room && !host ? [{ id: 'phone', label: 'This phone', hint: 'Animations, vibration, screen on', all: true }] : []),
      ...(room ? [{ id: 'leave', label: 'Leave game', hint: 'You leave the room for good', all: true, confirm: true }] : []),
    ],
  };
}
const menuCtx = () => ({ host: inRoom() ? P.isHostNow() : true, inProgress: true, roundOver: phaseNow() === 'over' });
const menuOn = () => ({
  home: () => stack.reset().then(goHome),
  settings: openSettings,
  newRound: () => (inRoom() ? P.sendMsg({ type: 'again' }) : actions.again()),
  help: openFaq,
  end: () => { if (inRoom()) { P.sendMsg({ type: 'end' }); } else { S.game = null; save(); stack.reset().then(() => { S.view = 'home'; render(); }); } },
  seats: openSeating,
  morelap: () => (inRoom() ? P.sendMsg({ type: 'moreLap' }) : dispatch({ type: 'MORE_LAP' })),
  undo: () => dispatch({ type: 'UNDO' }),
  history: openHistory,
  phone: openPhone,
  leave: () => { P.leave(); },
});
// After each paint of a play screen: the kit's Menu button, at the end of the play bar.
function mountPlayMenu() {
  const bar = $app.querySelector('.bar');
  const play = (S.view === 'game' && G() && !P.active()) || (inRoom() && P.view().phase !== 'lobby');
  if (bar && play) mountMenu({ mount: bar, config: menuConfig(), ctx: menuCtx, on: menuOn(), stack });
}

// ---- render ------------------------------------------------------------
// Entrances play once per mount: the same stage, sheet, scrim or win screen (same classes, same label) keeps still.
const ENTER_SEL = '.stage, .scrim, .sheet, .win, .headline, .srow .gain, .scrim2, .su-sheet';
const enterKey = (el) => `${el.parentElement === $sheets ? 's' : 'a'}|${el.className.replace(/\bis-settled\b/, '').trim()}|${el.getAttribute('aria-label') || ''}|${el.matches('.headline, .srow .gain') ? el.textContent.trim().slice(0, 40) : el.matches('.stage') ? (el.querySelector('h1, h2, h3')?.textContent || '').trim().slice(0, 40) : ''}`;
const enterKeys = () => new Set([...$app.querySelectorAll(ENTER_SEL), ...$sheets.querySelectorAll(ENTER_SEL)].map(enterKey));
function settle(before) {
  if (!before.size) return;
  for (const el of [...$app.querySelectorAll(ENTER_SEL), ...$sheets.querySelectorAll(ENTER_SEL)]) if (before.has(enterKey(el))) el.classList.add('is-settled');
}

let setupShown = ''; // the setup page as last painted, so a repaint that changes nothing on it doesn't replace it
let formShown = ''; // the host or join form as last painted: a form stays as it is, with what is typed in it, until its inputs change

// Fields a repaint must not lose: typed text and the caret in a field with an id (Add player, the answer to a guess), and the focus.
function keepFields() {
  const a = document.activeElement;
  const fields = [...$app.querySelectorAll('input[id], textarea[id]')].map(el => ({ id: el.id, value: el.value, from: el.selectionStart, to: el.selectionEnd, focus: el === a }));
  return fields.length ? fields : null;
}
function restoreFields(kept) {
  for (const f of kept || []) {
    const el = document.getElementById(f.id);
    if (!el || !$app.contains(el)) continue;
    if (el.value !== f.value && !el.defaultValue) el.value = f.value;
    if (f.focus) { el.focus({ preventScroll: true }); try { el.setSelectionRange(f.from, f.to); } catch { /* not a text field */ } }
  }
}
// The kit's host and join forms are DOM nodes with state of their own, so they are not rebuilt unless something they show changed.

function render() {
  if (P.active() && P.busy()) { P.defer(); return; } // a card is showing under a finger: update when it's let go
  if (S.view === 'setup' && !P.active() && Su.composingNow()) return; // a word is being typed: paint when it's done
  holdEnd();
  document.documentElement.classList.toggle('flat', isFlat());
  const active = P.active();
  const inSetup = !active && S.view === 'setup';
  document.body.classList.toggle('v2', inSetup);
  if (inSetup) Su.captureFocus();
  const shown = enterKeys(); // entrances already on screen do not replay on this repaint
  const fk = P.formKey();
  if (fk && fk === formShown && $app.querySelector('.rm-entry')) { sheet?.live && sheet.refill(); backSync(); return; }
  formShown = fk || '';
  const page = active ? P.html() : inSetup ? Su.html() : S.view === 'game' && G() ? gameHTML() : homeHTML();
  const kept = typeof page === 'string' ? null : keepFields();
  if (typeof page !== 'string') $app.replaceChildren(page);
  else if (!(inSetup && page === setupShown && $app.querySelector('main.su'))) $app.innerHTML = page;
  setupShown = inSetup && typeof page === 'string' ? page : '';
  restoreFields(kept);
  $sheets.innerHTML = sheetsHTML();
  settle(shown);
  if (sheet?.live) sheet.refill();
  mountPlayMenu();
  if (inSetup) Su.afterRender(); else afterSeatingRender();
  document.body.classList.toggle('open', !!$sheets.firstChild);
  if (S.view === 'game' && G() && ['score', 'over'].includes(G().phase)) animateScore();
  wake();
  backSync();
  const focusMe = $app.querySelector('#rm-host-name, #rm-join-code, #rm-join-name');
  if (focusMe && !document.activeElement?.closest?.('#app') && fk) focusMe.focus({ preventScroll: true });
}

function animateScore() {
  const g = G(), key = `${g.roundNo}:${g.scores.join(',')}`;
  if (T.animKey === key || isFlat()) { T.animKey = key; return; }
  T.animKey = key;
  const cnts = [...$app.querySelectorAll('.cnt')], fills = [...$app.querySelectorAll('.fill')];
  cnts.forEach(c => (c.textContent = c.dataset.from));
  fills.forEach(f => { f.style.transition = 'none'; f.style.transform = `scaleX(${f.dataset.from})`; });
  void $app.offsetWidth;
  requestAnimationFrame(() => {
    fills.forEach(f => { f.style.transition = ''; f.style.transform = `scaleX(${f.dataset.to})`; });
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 400);
      cnts.forEach(c => (c.textContent = Math.round(+c.dataset.from + (+c.dataset.to - +c.dataset.from) * k)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => cnts.forEach(c => (c.textContent = c.dataset.to)), 450);
  });
}

// ---- events ------------------------------------------------------------
const startGame = (names, { mode, target, laps, play, seats }) => {
  S.game = E.createGame({ names, target, mode, laps, play, seats });
  S.view = 'game';
  T.revealed = false; T.animKey = ''; T.gridOpen = false;
};

// ---- moving between screens (play.js backStack) ----------------------------------------------------------------------
// Home, Host a game, Join a game, Play on one phone and Resume each open one history entry, so Back returns to the screen
// before. In a room's game Back opens the Host menu (so it never drops the room); everywhere else it goes home, and a game or
// a seat in progress stays (home offers Resume or Rejoin).
const stack = backStack({ onBack: (depth) => backTo(depth) });
const enter = (screen, fn) => stack.reset().then(() => { stack.push(screen); fn(); save(); render(); });
function closeSheets() {
  for (const d of document.querySelectorAll('dialog.f-sheet[open]')) { d.close(); d.remove(); }
  sheet = null;
}
function goHome() {
  if (P.active()) P.exit();
  closeSheets();
  Su.leaveView();
  S.view = 'home';
  render();
}
function backTo() {
  if (P.active() && P.inGame() && P.view().phase !== 'ended') { stack.push('room'); document.querySelector('.f-nav-btn, .f-menu-btn')?.click(); return; }
  goHome();
}
// The setup's own layers (the presets page and its sheets) hold one history entry while they are open.
let suRelease = null;
function backSync() {
  const open = S.view === 'setup' && !P.active() && Su.hasLayer();
  if (open && !suRelease) suRelease = stack.layer(() => { suRelease = null; Su.closeLayer(); render(); });
  else if (!open && suRelease) { const r = suRelease; suRelease = null; r(); }
}

const actions = {
  host() { enter('host', () => P.openHost()); },
  phones() { enter('join', () => P.open()); },
  rejoin() { const c = P.lastRoom(); enter('room', () => P.open(c)); },
  play() { enter('setup', () => { S.view = 'setup'; Su.enter(); }); },
  resume() { enter('game', () => { S.view = 'game'; }); },
  anim() { S.anim = !S.anim; },
  haptics() { S.haptics = !S.haptics; },
  wake() { S.wake = !S.wake; },
  glaps(el) { const g = G(), next = E.apply(g, { type: 'SETTINGS', laps: stepLaps(E.settingsOf(g).laps, +el.dataset.by) }); if (next !== g) S.game = next; },
  gtarget(el) { const g = G(), next = E.apply(g, { type: 'SETTINGS', target: E.settingsOf(g).target + +el.dataset.by }); if (next !== g) S.game = next; },
  seatmove(el) { // a reseat is not a game step: it keeps the player's turn, so the card in hand stays revealed and Undo is untouched
    const g = G(), i = +el.dataset.seatId, ring = moveSeat(E.seatsOf(g), i, +el.dataset.dir);
    const next = E.apply(g, { type: 'RESEAT', seats: ring });
    if (next !== g) S.game = next;
  },
  again() { const g = G(), cur = E.settingsOf(g); startGame(g.names, { mode: g.mode, target: cur.target, laps: cur.laps, play: E.playOf(g), seats: g.seats }); },
  winhome() { S.game = null; stack.reset().then(() => { S.view = 'home'; render(); }); },
  clearq() { T.q = ''; const i = document.getElementById('faqq'); i.value = ''; document.getElementById('faqres').innerHTML = faqResults(''); i.focus(); document.querySelector('.search .clear').hidden = true; return 'done'; },
  next() { dispatch({ type: 'NEXT' }); return 'done'; },
  gridguess(el) { dispatch({ type: 'GUESS', word: el.dataset.word }); return 'done'; },
  vote(el) { dispatch({ type: 'VOTE', seat: +el.dataset.seat }); return 'done'; },
  tie() { T.tie = []; },
  tiepick(el) { const i = +el.dataset.seat; T.tie = T.tie.includes(i) ? T.tie.filter(x => x !== i) : [...T.tie, i]; },
  tiecancel() { T.tie = null; },
  tiedone() { dispatch({ type: 'VOTE', tied: T.tie }); return 'done'; },
  breaktie(el) { dispatch({ type: 'BREAK_TIE', seat: +el.dataset.seat }); return 'done'; },
  morelap() { dispatch({ type: 'MORE_LAP' }); return 'done'; },
  tovote() { dispatch({ type: 'TO_VOTE' }); return 'done'; },
  guess(el) { dispatch({ type: 'GUESS', right: el.dataset.right === '1' }); return 'done'; },
};

// one-shot mascot motion: add a class, remove it when the animation ends, so it never loops
function pulse(el, cls) {
  el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}
// the scenery behind the page: speech bubbles, the one-word clues (decorative, hidden from assistive tech)
document.body.insertAdjacentHTML('afterbegin', `<div class="bg-scene" aria-hidden="true">${oddBubbles()}</div>`);
setInterval(() => document.querySelectorAll('.od-mascot:not(.blink)').forEach((m) => pulse(m, 'blink')), 4200);

document.addEventListener('click', e => {
  const m = e.target.closest('.od-mascot');
  if (m) { pulse(m, 'poke'); return; }
  const el = e.target.closest('[data-act]');
  if (!el || !actions[el.dataset.act]) return;
  if (actions[el.dataset.act](el) !== 'done') { save(); render(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'faqq') {
    T.q = t.value;
    document.getElementById('faqres').innerHTML = faqResults(T.q);
    document.querySelector('.search .clear').hidden = !T.q;
  }
});

// ---- press-and-hold card: shared with Phones mode (holdcard.js) ----------
// The text is looked up here, in memory, only while a card is held; it is never in the page otherwise.
function secretFor(key) {
  const g = G();
  if (key === 'pass' && g) { const r = g.round; return { small: `Category: ${r.category}`, title: r.spies.includes(E.passSeat(g)) ? ODD_TEXT : r.word }; }
  if (key === 'word' && g) return { small: `Category: ${g.round.category}`, title: g.round.word };
  return P.secretFor(key);
}
initHold({
  haptics: () => S.haptics,
  secretFor,
  onReveal(key) { P.markRevealed(key); if (key === 'pass' && !T.revealed) { T.revealed = true; const b = document.querySelector('.dock [data-act="next"]'); if (b) b.disabled = false; } },
});
document.addEventListener('toggle', e => { if (e.target.matches?.('[data-grid]')) T.gridOpen = e.target.open; }, true);

// ---- screen wake lock during play ----------------------------------------
let lock = null;
async function wake() {
  const want = S.wake && ((S.view === 'game' && !!G()) || P.wantsWake()) && document.visibilityState === 'visible';
  if (!want) { try { await lock?.release(); } catch { /* already released */ } lock = null; return; }
  if (lock || !navigator.wakeLock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { wake(); });

mq.addEventListener?.('change', render);
Su.init({ render, legacy: S.setup, home: () => stack.reset().then(goHome), startLocal: (names, settings) => { startGame(names, settings); save(); enter('game', () => {}); } });
P.init({ render, haptics: () => S.haptics, stack, faq: openFaq, phoneSheet: openPhone, onLeft() { S.view = 'home'; stack.reset(); } });
// Leaving a game in progress from the header logo or the Game Night link asks first; the game is saved, so home offers Resume.
guardLeave({
  inProgress: () => (S.view === 'game' && !!G() && G().phase !== 'over' && !P.active()) || (P.active() && P.inGame() && P.view().phase !== 'ended'),
  isHost: () => P.active() && P.isHostNow(),
  endForAll: () => P.sendMsg({ type: 'end' }),
  goHome: () => stack.reset().then(goHome),
});
// A deep link (#/faq, #/presets, #/join/CODE...) opens the page it names. The hash is dropped once read, so a reload restores normally.
const dropHash = () => { try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* sandboxed */ } };
function applyLink(link) {
  if (link.to === 'faq') { openFaq(); return; }
  S.view = 'setup'; Su.enter(); stack.push('setup');
  Su.showPresets();
}
const link = parseDeepLink(location.hash);
if (link) dropHash();
const room = link?.to === 'room' ? link.code : new URLSearchParams(location.search).get('room');
if (room && /^[A-Za-z]{6}$/.test(room)) P.open(room.toUpperCase()); // a join link goes straight to the join screen
else {
  render();
  if (link) { applyLink(link); render(); }
}
addEventListener('hashchange', () => {
  const l = parseDeepLink(location.hash);
  if (!l) return;
  dropHash();
  if (l.to === 'room') { P.open(l.code); return; }
  applyLink(l); save(); render();
});
