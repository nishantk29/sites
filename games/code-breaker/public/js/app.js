// Code Breaker UI. Three screens (home, play, result), one rules sheet. Game logic lives in engine.js.
import {
  DIFFICULTIES, DIFFICULTY_ORDER, DEFAULT_DIFFICULTY, MAX_HINTS, SYMBOLS, actionLog, applyHint, config, hintsLeft,
  knownAbsent, loadGame, revealedSlots, saveGame, startCase, submitGuess, symbolsFor, validateGuess,
} from './engine.js';
import { emptyPegSvg, feedbackLabel, feedbackRow, pegSvg } from './pegs.js';
import { difficultyLine, renderFaq } from './faq.js';

const root = document.documentElement;
const main = document.getElementById('main');
const toastEl = document.getElementById('toast');
const sheet = document.getElementById('rules-sheet');

// ---- storage that never throws (private mode, blocked cookies) ----
const memory = new Map();
const storage = (() => {
  try { localStorage.setItem('cb:probe', '1'); localStorage.removeItem('cb:probe'); return localStorage; } catch {
    return { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => { memory.set(k, String(v)); }, removeItem: (k) => { memory.delete(k); } };
  }
})();

// ---- motion: every duration is authored at 1x and multiplied by --dur-scale (2) ----
const dur = (ms) => (root.dataset.fx === 'off' ? 0 : ms * (parseFloat(getComputedStyle(root).getPropertyValue('--dur-scale')) || 2));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---- theme ----
const themeBtn = document.getElementById('theme-toggle');
function applyTheme(t) {
  root.setAttribute('data-theme', t);
  themeBtn.setAttribute('aria-pressed', String(t === 'light'));
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'light' ? '#F3EADA' : '#0B0B0D');
}
applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
themeBtn.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
  try { storage.setItem('cb:theme', next); } catch { /* ignore */ }
});

// ---- state ----
const state = {
  view: 'home',
  difficulty: (() => { const d = storage.getItem('cb:difficulty'); return DIFFICULTIES[d] ? d : DEFAULT_DIFFICULTY; })(),
  game: null,
  draft: [],
  selected: 0,
  popSlot: -1,
  freshRow: false,
  timer: 0,
};

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

// ---- draft row ----
function resetDraft() {
  const c = config(state.game.difficulty);
  const locked = revealedSlots(state.game);
  state.draft = Array.from({ length: c.slots }, (_, i) => (i in locked ? locked[i] : null));
  state.selected = firstOpen(0);
  state.popSlot = -1;
}
const isLocked = (i) => i in revealedSlots(state.game);
function firstOpen(from) {
  const n = state.draft.length;
  for (let k = 0; k < n; k++) { const i = (from + k) % n; if (state.draft[i] === null && !isLocked(i)) return i; }
  for (let k = 0; k < n; k++) { const i = (from + k) % n; if (!isLocked(i)) return i; }
  return -1;
}
const draftFull = () => state.draft.every((s) => s !== null);

// ---- views ----
function levelCard(id) {
  const c = DIFFICULTIES[id];
  return `<label class="level"><input type="radio" name="level" value="${id}" data-act="pick"${state.difficulty === id ? ' checked' : ''}>
    <span class="level-body"><span class="level-name">${c.name}<small>${c.label}</small></span><span class="level-meta">${difficultyLine(c)}</span></span></label>`;
}

/* Dial, the safe mascot. Its pose follows the game: idle, happy on a win, oops on a loss. A tap makes it wiggle. */
function dial(mood = 'idle') {
  return `<svg class="cb-mascot" data-mood="${mood}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <rect class="cb-body" x="18" y="14" width="84" height="92" rx="20"/>
        <rect class="cb-door" x="30" y="26" width="60" height="68" rx="12"/>
        <circle class="cb-dial" cx="60" cy="54" r="15"/>
        <path class="cb-needle" d="M60 54V42" stroke-linecap="round"/>
        <ellipse class="cb-eye" cx="48" cy="82" rx="4.2" ry="5"/>
        <ellipse class="cb-eye" cx="72" cy="82" rx="4.2" ry="5"/>
        <rect class="cb-foot" x="26" y="104" width="16" height="8" rx="4"/>
        <rect class="cb-foot" x="78" y="104" width="16" height="8" rx="4"/>
      </svg>`;
}

function poke(el) {
  const rest = el.dataset.rest || el.dataset.mood;
  el.dataset.rest = rest;
  el.dataset.mood = 'poke';
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.dataset.mood = rest; }, dur(380));
}

function renderHome() {
  const saved = loadGame(storage);
  const sc = saved && config(saved.difficulty);
  const heroPegs = [0, 1, 2, 3].map((id, i) => `<span class="hero-peg" style="--i:${i}">${pegSvg(id, { size: 52 })}</span>`).join('');
  main.innerHTML = `<section class="home" aria-labelledby="home-title">
    <div class="hero">${dial()}
      <div class="hero-pegs" aria-hidden="true">${heroPegs}</div>
      <h1 id="home-title" class="hero-title">Code Breaker</h1>
      <p class="lede">Crack the vault code from the clues. Pick a rank, start a case. Every case is a fresh code.</p></div>
    <fieldset class="levels"><legend>Choose your rank</legend>${DIFFICULTY_ORDER.map(levelCard).join('')}</fieldset>
    <div class="home-actions">
      ${saved ? `<button class="f-btn f-btn--primary cb-wide" type="button" data-act="resume">Resume case</button>
        <button class="f-btn f-btn--secondary cb-wide" type="button" data-act="start">Start a new case</button>
        <p class="note">Case in progress: ${sc.name}, guess ${saved.guesses.length + 1} of ${sc.guesses}.</p>`
    : '<button class="f-btn f-btn--primary cb-wide" type="button" data-act="start">Start new case</button>'}
    </div></section>`;
}

function fbHtml(g, slots) {
  return `<span class="fb" style="--cols:${Math.ceil(slots / 2)}" role="img" aria-label="${feedbackLabel(g.exact, g.misplaced)}">${feedbackRow(g.exact, g.misplaced, slots)}</span>`;
}

function boardHtml() {
  const g = state.game, c = config(g.difficulty);
  const rows = g.guesses.map((r, i) => {
    const fresh = state.freshRow && i === g.guesses.length - 1;
    return `<li class="row${fresh ? ' row--fresh' : ''}" aria-label="Guess ${i + 1}"><span class="row-n">${i + 1}</span>
      <span class="row-pegs">${r.guess.map((s, k) => `<span class="rpeg" style="--k:${k}">${pegSvg(s, { size: 36 })}</span>`).join('')}</span>${fbHtml(r, c.slots)}</li>`;
  }).join('');
  if (g.status !== 'playing') return rows;
  const slots = state.draft.map((s, i) => {
    const locked = isLocked(i), sel = i === state.selected && !locked;
    const name = s === null ? 'empty' : `${SYMBOLS[s].name} ${SYMBOLS[s].letter}`;
    return `<button type="button" class="slot${sel ? ' is-sel' : ''}${locked ? ' is-locked' : ''}${i === state.popSlot ? ' pop' : ''}" data-act="slot" data-i="${i}"
      aria-label="Slot ${i + 1}, ${name}${locked ? ', revealed by hint' : ''}" aria-pressed="${sel}"${locked ? ' aria-disabled="true"' : ''}>${s === null ? emptyPegSvg(40) : pegSvg(s, { size: 40 })}${locked ? '<span class="lock" aria-hidden="true">Hint</span>' : ''}</button>`;
  }).join('');
  return `${rows}<li class="row row--active" aria-label="Guess ${g.guesses.length + 1}, your turn"><span class="row-n">${g.guesses.length + 1}</span><span class="row-slots">${slots}</span><span class="fb fb--ghost" aria-hidden="true"></span></li>`;
}

function trayHtml() {
  const g = state.game;
  const out = knownAbsent(g);
  const c = config(g.difficulty);
  const used = new Set(state.draft.filter((s) => s !== null));
  const palette = symbolsFor(g.difficulty).map((s) => {
    const blocked = !c.duplicates && used.has(s.id);
    return `<button type="button" class="peg-btn${out.has(s.id) ? ' is-out' : ''}" data-act="peg" data-sym="${s.id}"${blocked ? ' aria-disabled="true"' : ''}
      aria-label="${s.name}, letter ${s.letter}, ${s.shape}${out.has(s.id) ? ', ruled out' : ''}${blocked ? ', already in this row' : ''}" title="${s.name} (${s.letter}) · key ${s.id + 1}">${pegSvg(s.id, { size: 44 })}<span class="peg-key" aria-hidden="true">${s.id + 1}</span></button>`;
  }).join('');
  const empty = state.draft.filter((s) => s === null).length;
  const msg = empty ? `Fill ${plural(empty, 'more slot')}.` : 'Ready. Submit your guess.';
  const left = hintsLeft(g);
  return `<div class="palette" data-n="${c.symbols}" role="group" aria-label="Choose a peg">${palette}</div>
    <p class="tray-msg" id="tray-msg" aria-live="polite">${msg}</p>
    <button class="f-btn f-btn--primary cb-wide" type="button" data-act="submit"${draftFull() ? '' : ' disabled'}>Submit guess</button>
    <div class="tray-row"><button class="f-btn f-btn--secondary" type="button" data-act="undo">Undo</button>
      <button class="f-btn f-btn--secondary" type="button" data-act="clear">Clear</button>
      <button class="f-btn f-btn--secondary" type="button" data-act="hint"${left ? '' : ' disabled'} aria-label="Hint, ${plural(left, 'hint')} left">Hint (${left})</button></div>`;
}

const miniPegs = (arr) => `<span class="mini-pegs">${arr.map((s) => `<span class="mini">${pegSvg(s, { size: 24 })}</span>`).join('')}</span>`;

export function logHtml(game, { newestFirst = false } = {}) {
  const c = config(game.difficulty);
  const log = actionLog(game);
  const poss = (n) => `<li class="log-poss">${n === 1 ? '1 code still fits all the clues.' : `${n.toLocaleString('en-US')} codes still fit all the clues.`}</li>`;
  const items = log.map((e) => {
    if (e.type === 'open') return `<li class="log-item log-open"><span class="log-tag">Opened</span><p>${esc(e.text)}</p></li>`;
    if (e.type === 'end') return `<li class="log-item log-end log-end--${e.result}"><span class="log-tag">${e.result === 'won' ? 'Closed' : 'Unsolved'}</span><p>${esc(e.text)}</p></li>`;
    if (e.type === 'hint') return `<li class="log-item log-hint"><span class="log-tag">Hint ${e.n}</span><p>${esc(e.text)}</p><ul class="log-notes">${poss(e.possibilities)}</ul></li>`;
    return `<li class="log-item log-guess"><div class="log-top"><span class="log-tag">Guess ${e.n}</span>${miniPegs(e.guess)}${fbHtml(e, c.slots)}</div>
      <ul class="log-notes">${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}${e.exact === c.slots ? '' : poss(e.possibilities)}</ul></li>`;
  });
  if (newestFirst) { const open = items.shift(); items.reverse(); items.push(open); }
  return `<section class="casefile" aria-labelledby="cf-title"><h2 id="cf-title">Case file</h2><ol class="log">${items.join('')}</ol></section>`;
}

function renderPlay() {
  const g = state.game, c = config(g.difficulty);
  main.innerHTML = `<section class="play" aria-labelledby="case-title">
    <div class="case-head"><p class="eyebrow">${c.label} · ${c.name}</p><h1 id="case-title" class="case-title">${esc(g.dossier.codename)}</h1>
      <p class="vault">${esc(g.dossier.vault)}. <span>${esc(g.dossier.brief)}</span></p>
      <p class="case-stats"><span>Guess <b id="stat-guess">${Math.min(g.guesses.length + 1, c.guesses)}</b> of ${c.guesses}</span><span>Hints used <b id="stat-hints">${g.hints.length}</b> of ${MAX_HINTS}</span></p></div>
    <ol class="board" id="board" aria-label="Your guesses">${boardHtml()}</ol>
    <div id="casefile-wrap">${logHtml(g, { newestFirst: true })}</div>
    ${g.status === 'playing' ? `<div class="tray" id="tray">${trayHtml()}</div>` : '<p class="tray-msg tray-end" role="status">Checking the lock…</p>'}
  </section>`;
}

function renderResult() {
  const g = state.game, c = config(g.difficulty), won = g.status === 'won';
  const reveal = g.secret.map((s, i) => `<span class="reveal-peg" style="--i:${i}">${pegSvg(s, { size: 56 })}</span>`).join('');
  main.innerHTML = `<section class="result result--${g.status}" aria-labelledby="result-title">
    ${dial(won ? 'happy' : 'oops')}
    <p class="eyebrow">${c.label} · ${c.name}</p>
    <h1 id="result-title" class="result-title">${won ? 'Case closed' : 'The vault held'}</h1>
    <p class="lede">${won ? `You cracked it in ${g.guesses.length} of ${c.guesses} guesses.` : `Out of guesses. Here is the code.`} ${g.hints.length ? `${plural(g.hints.length, 'hint')} used.` : 'No hints used.'}</p>
    <div class="reveal" role="img" aria-label="The code: ${g.secret.map((s) => SYMBOLS[s].name).join(', ')}">${reveal}</div>
    <div class="dossier"><p class="dossier-name">${esc(g.dossier.codename)}</p><p class="vault">${esc(g.dossier.vault)}. ${esc(g.dossier.brief)}</p></div>
    <div class="result-actions"><button class="f-btn f-btn--primary cb-wide" type="button" data-act="again">New ${c.name} case</button>
      <button class="f-btn f-btn--secondary cb-wide" type="button" data-act="home">Change difficulty</button></div>
    ${logHtml(g)}
  </section>`;
}

function render({ focus = true } = {}) {
  clearTimeout(state.timer);
  root.dataset.view = state.view;
  if (state.view === 'home') renderHome();
  else if (state.view === 'play') renderPlay();
  else renderResult();
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  if (state.view === 'play') requestAnimationFrame(scrollActive);
}

function scrollActive() {
  const row = main.querySelector('.row--active');
  if (row) row.scrollIntoView({ block: 'center', behavior: dur(1) ? 'smooth' : 'auto' });
}

// Redraw just the board and tray so a tap on a peg keeps focus where it was.
function refreshPlay() {
  const active = document.activeElement;
  const keep = active && active.closest && active.closest('#tray') ? (active.dataset.act === 'peg' ? `[data-sym="${active.dataset.sym}"]` : `[data-act="${active.dataset.act}"]`) : null;
  document.getElementById('board').innerHTML = boardHtml();
  const tray = document.getElementById('tray');
  if (tray) tray.innerHTML = trayHtml();
  state.popSlot = -1;
  if (keep) { const el = tray && tray.querySelector(keep); if (el && !el.disabled) el.focus({ preventScroll: true }); }
}

// ---- actions ----
function begin(difficulty) {
  state.difficulty = difficulty;
  try { storage.setItem('cb:difficulty', difficulty); } catch { /* ignore */ }
  state.game = startCase({ difficulty, storage });
  saveGame(storage, state.game);
  state.view = 'play';
  state.freshRow = false;
  resetDraft();
  render();
}

function goHome() {
  state.view = 'home';
  state.game = null;
  if (location.pathname !== '/' || location.search || location.hash) history.replaceState(null, '', '/');
  render();
}

function placePeg(id) {
  const g = state.game, c = config(g.difficulty);
  if (g.status !== 'playing') return;
  if (!c.duplicates && state.draft.includes(id)) { toast(`${SYMBOLS[id].name} is already in this row. Rookie cases never repeat a peg.`); return; }
  let i = state.selected;
  if (i < 0 || isLocked(i)) i = firstOpen(0);
  if (i < 0) return;
  state.draft[i] = id;
  state.popSlot = i;
  state.selected = firstOpen(i + 1);
  refreshPlay();
}

function selectSlot(i) {
  if (isLocked(i)) { toast('That slot was revealed by a hint. It is locked in.'); return; }
  if (state.draft[i] !== null && state.selected === i) state.draft[i] = null;
  state.selected = i;
  refreshPlay();
}

function undo() {
  for (let i = state.draft.length - 1; i >= 0; i--) {
    if (state.draft[i] !== null && !isLocked(i)) { state.draft[i] = null; state.selected = i; break; }
  }
  refreshPlay();
}

function clearRow() { resetDraft(); refreshPlay(); }

function submit() {
  const g = state.game;
  if (g.status !== 'playing' || !draftFull()) return;
  const v = validateGuess(g.difficulty, state.draft);
  if (!v.ok) { toast(v.error); return; }
  state.game = submitGuess(g, state.draft);
  saveGame(storage, state.game);
  state.freshRow = true;
  const over = state.game.status !== 'playing';
  if (!over) resetDraft();
  render({ focus: false });
  if (over) {
    const game = state.game;
    state.timer = setTimeout(() => { if (state.view === 'play' && state.game === game) { state.view = 'result'; render(); } }, dur(900) + 200);
  }
  state.freshRow = false;
}

function hint() {
  const g = state.game;
  const r = applyHint(g);
  if (r.error) { toast(r.error); return; }
  state.game = r.game;
  saveGame(storage, state.game);
  const s = SYMBOLS[r.hint.symbol];
  toast(r.hint.kind === 'eliminate' ? `Hint: ${s.name} (${s.letter}) is not in the code.` : `Hint: slot ${r.hint.slot + 1} is ${s.name} (${s.letter}).`);
  if (r.hint.kind === 'reveal') {
    if (!config(g.difficulty).duplicates) state.draft = state.draft.map((x, i) => (x === r.hint.symbol && i !== r.hint.slot && !isLocked(i) ? null : x));
    state.draft[r.hint.slot] = r.hint.symbol;
    state.selected = firstOpen(0);
  }
  document.getElementById('stat-hints').textContent = String(r.game.hints.length);
  document.getElementById('casefile-wrap').innerHTML = logHtml(r.game, { newestFirst: true });
  refreshPlay();
}

main.addEventListener('click', (e) => {
  const dialEl = e.target.closest('.cb-mascot');
  if (dialEl) { poke(dialEl); return; }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  switch (el.dataset.act) {
    case 'pick': state.difficulty = el.value; try { storage.setItem('cb:difficulty', el.value); } catch { /* ignore */ } return;
    case 'start': return begin(state.difficulty);
    case 'resume': { const g = loadGame(storage); if (!g) return render(); state.game = g; state.difficulty = g.difficulty; state.view = 'play'; resetDraft(); return render(); }
    case 'again': return begin(state.game.difficulty);
    case 'home': return goHome();
    case 'peg': if (el.getAttribute('aria-disabled') === 'true') { const s = SYMBOLS[Number(el.dataset.sym)]; toast(`${s.name} is already in this row. Rookie cases never repeat a peg.`); return; } return placePeg(Number(el.dataset.sym));
    case 'slot': return selectSlot(Number(el.dataset.i));
    case 'undo': return undo();
    case 'clear': return clearRow();
    case 'submit': return submit();
    case 'hint': return hint();
    default: return undefined;
  }
});

document.addEventListener('click', (e) => {
  const home = e.target.closest('[data-home]');
  if (home && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (sheet.open) sheet.close(); goHome(); return; }
  if (e.target.closest('[data-rules]')) { e.preventDefault(); openRules(); }
});

// ---- rules sheet ----
document.getElementById('rules-body').innerHTML = renderFaq();
function openRules() { if (!sheet.open) sheet.showModal(); }
document.getElementById('rules-btn').addEventListener('click', openRules);
document.getElementById('rules-close').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

// ---- keyboard ----
const KEY_PEG = Object.fromEntries(SYMBOLS.flatMap((s) => [[String(s.id + 1), s.id], [s.letter.toLowerCase(), s.id]]));
document.addEventListener('keydown', (e) => {
  if (state.view !== 'play' || sheet.open || e.metaKey || e.ctrlKey || e.altKey || state.game.status !== 'playing') return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) return;
  const k = e.key.toLowerCase();
  if (k in KEY_PEG && KEY_PEG[k] < config(state.game.difficulty).symbols) { e.preventDefault(); placePeg(KEY_PEG[k]); }
  else if (k === 'backspace') { e.preventDefault(); undo(); }
  else if (k === 'enter' && e.target === document.body) { e.preventDefault(); submit(); }
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

render({ focus: false });
