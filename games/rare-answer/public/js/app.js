// Rare answer: the home screen, the solo daily (one play per UTC day), practice (unlimited, not saved) and the results.
// Rules live in RULES.md and js/engine.js; the timing, saving and share text live in js/daily.js. This file draws.
// The top bar and footer are static (index.html, filled by `npm run sync-kit`). Help is /help, behind the top bar's icon.
import { homeHtml, startMascot } from './home.js';
import { savedGame, backStack, guardLeave, mountMenu, confirmSheet, safeStorage } from './play.js';
import { utcDate, TIERS, PROMPT_COUNT, UNLISTED_LABEL } from './engine.js';
import * as D from './daily.js';

const app = document.getElementById('app');
const store = safeStorage();
const saved = savedGame({ key: 'rare-answer', version: 1 });
const bankReady = fetch('/data/prompts.json').then((r) => {
  if (!r.ok) throw new Error(`bank ${r.status}`);
  return r.json();
});

let bank = null;
let session = null; // the game on screen: a daily or a practice set; null on home
let mode = 'daily';
let typed = ''; // what is in the answer box, kept across redraws
let clockTimer = 0;
let clockEl = null;
let fillEl = null;
let busy = false; // a confirm sheet is open

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null));
  return el;
};

const TIER_NAME = (tier, status) => (status === 'unlisted' ? UNLISTED_LABEL : TIERS[tier] ? TIERS[tier].name : 'No points');
const POINTS_WORD = (n) => (n === 1 ? '1 point' : `${n} points`);
const today = () => utcDate();

const stack = backStack({ onBack: () => toHome() });
guardLeave({
  inProgress: () => session !== null && session.phase !== 'done',
  goHome: () => toHome(),
});

// ---- home ---------------------------------------------------------------------------------------------------------

function homeAction() {
  const date = today();
  const resumable = D.resumable(saved.load(), date);
  if (resumable) return { label: "Resume today's daily", act: 'resume', note: 'Pick up where you left off.' };
  if (D.readPlayed(store, date)) return { label: "See today's result", act: 'result', note: 'Come back tomorrow for a new set of seven.' };
  return { label: "Play today's daily", act: 'play', note: 'Seven prompts, 25 seconds each. One play a day.' };
}

function homeView() {
  const html = homeHtml({
    title: 'Rare answer',
    tagline: 'Seven prompts. Say something few others would.',
    players: 'Play alone. Rooms for 2 to 12 players are coming.',
    primary: homeAction(),
    secondary: [
      { label: 'Practice', act: 'practice', note: 'Random prompts, as many as you like. Not saved.' },
      { label: 'Start a room', act: 'room', attrs: 'disabled aria-disabled="true"', note: 'Coming soon' },
    ],
  });
  const main = document.adoptNode(new DOMParser().parseFromString(html, 'text/html').body.firstElementChild);
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === 'play') startDaily();
    else if (act === 'resume') resumeDaily();
    else if (act === 'result') showResult(D.readPlayed(store, today()));
    else if (act === 'practice') startPractice();
  });
  return main;
}

function toHome() {
  stopClock();
  session = null;
  show(homeView());
  stack.reset();
}

// ---- starting and resuming ------------------------------------------------------------------------------------------

async function loadBank() {
  if (!bank) bank = await bankReady;
  return bank;
}

async function startDaily() {
  if (!(await loadBank())) return;
  const date = today();
  saved.clear();
  mode = 'daily';
  session = D.dailySession({ bank, date, now: Date.now() });
  saved.save(session);
  enterGame();
}

async function resumeDaily() {
  await loadBank();
  const again = D.resumable(saved.load(), today());
  if (!again) return startDaily();
  mode = 'daily';
  session = again;
  enterGame();
}

async function startPractice() {
  await loadBank();
  mode = 'practice';
  session = D.practiceSession({ bank, now: Date.now() });
  enterGame();
}

function enterGame() {
  if (session.phase === 'done') return finish();
  stack.push('game');
  render();
  startClock();
}

// ---- drawing -------------------------------------------------------------------------------------------------------

function show(el) {
  app.replaceChildren(el);
  window.scrollTo(0, 0);
}

function render() {
  if (!session) return;
  if (session.phase === 'done') return finish();
  const prompt = D.promptAt(session, bank);
  const counter = `Prompt ${session.index + 1} of ${PROMPT_COUNT}`;
  const side = h('div', { class: 'f-pane f-pane--side' });
  const lead = h('div', { class: 'f-pane f-pane--lead' });
  const bar = h('div', { class: 'f-playbar' }, h('p', { class: 'f-text' }, counter));
  mountMenu({
    mount: bar,
    config: { items: ['home', 'help'], labels: {} },
    ctx: () => ({ inProgress: session !== null && session.phase !== 'done', roundOver: false }),
    on: { home: () => toHome(), help: () => { location.assign('/help'); } },
    stack,
  });
  lead.append(bar);

  clockEl = h('p', { class: 'f-text rare-clock', 'aria-live': 'off' });
  fillEl = h('span', { class: 'rare-bar__fill' });
  const barEl = h('div', { class: 'rare-bar', role: 'progressbar', 'aria-label': 'Time left', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fillEl);

  if (session.phase === 'preview') {
    lead.append(
      h('p', { class: 'f-text' }, 'Category'),
      h('p', { class: 'f-h1 rare-category' }, prompt.category.replace(/^./, (c) => c.toUpperCase())),
      h('p', { class: 'f-text' }, 'The prompt appears when this ends.'),
    );
    side.append(clockEl, barEl, h('p', { class: 'f-text' }, 'Get ready. Type your answer when the prompt appears.'));
  } else if (session.phase === 'answer') {
    lead.append(h('h2', { class: 'f-h2 rare-prompt' }, prompt.text));
    const input = h('input', {
      class: 'f-input', id: 'answer', name: 'answer', type: 'text', autocomplete: 'off', autocapitalize: 'off',
      spellcheck: 'false', 'aria-describedby': 'answer-help answer-error', value: typed,
    });
    input.addEventListener('input', () => { typed = input.value; });
    const error = h('p', { class: 'f-notice f-notice--error', id: 'answer-error', role: 'alert', hidden: true });
    const form = h('form', { class: 'f-pane rare-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); lock(input, error); } },
      h('div', { class: 'f-field' },
        h('label', { class: 'f-label', for: 'answer' }, 'Your answer'),
        input,
        h('p', { class: 'f-text', id: 'answer-help' }, '2 to 40 characters. Enter locks it in.')),
      error,
      h('div', { class: 'f-btn-row' }, h('button', { class: 'f-btn f-btn--primary', type: 'submit' }, 'Lock in answer')));
    side.append(clockEl, barEl, form);
    queueMicrotask(() => input.focus({ preventScroll: true }));
  } else if (session.phase === 'flash') {
    const last = session.results[session.results.length - 1];
    lead.append(h('h2', { class: 'f-h2 rare-prompt' }, prompt.text));
    lead.append(h('p', { class: 'f-h1 rare-flash', role: 'status' }, last.points === 0 ? 'No points' : `${TIER_NAME(last.tier, last.status)}, ${POINTS_WORD(last.points)}`));
    lead.append(h('p', { class: 'f-text' }, flashLine(last)));
    const last6 = session.index === PROMPT_COUNT - 1;
    side.append(
      h('div', { class: 'f-btn-row' }, h('button', { class: 'f-btn f-btn--primary', type: 'button', onclick: () => advance() }, last6 ? 'See results' : 'Next prompt')),
    );
  }
  show(h('main', { class: 'f-wrap f-wrap--play rare-game', id: 'main' }, lead, side));
  updateClock();
}

function flashLine(entry) {
  if (entry.status === 'timeout') return 'Time ran out. Nothing was typed in time, so this prompt scores 0.';
  if (entry.status === 'unlisted') return `"${entry.answer}" is not in our list yet, so it scores a fixed ${POINTS_WORD(entry.points)} and is unverified.`;
  if (entry.status === 'match') return `${entry.answer} is on our list.`;
  return 'No answer. This prompt scores 0.';
}

function updateClock() {
  if (!clockEl || !session) return;
  const { seconds, fraction } = D.secondsLeft(session, Date.now());
  if (session.phase === 'preview') clockEl.textContent = `The prompt starts in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
  else if (session.phase === 'answer') clockEl.textContent = `${seconds} ${seconds === 1 ? 'second' : 'seconds'} left.`;
  if (fillEl) fillEl.style.width = `${Math.round(fraction * 100)}%`;
}

// ---- the clock -----------------------------------------------------------------------------------------------------

function startClock() {
  stopClock();
  clockTimer = setInterval(onTick, 200);
}

function stopClock() {
  if (clockTimer) clearInterval(clockTimer);
  clockTimer = 0;
}

function onTick() {
  if (!session || busy) return;
  const before = session.phase;
  const next = D.tick(session, Date.now(), bank, typed);
  if (next === session) return updateClock();
  session = next;
  if (session.phase === 'answer' && before === 'preview') typed = '';
  persist();
  render();
}

// ---- answering -----------------------------------------------------------------------------------------------------

const BASICS_MESSAGE = {
  empty: 'Type an answer, or let the clock run out.',
  too_short: 'An answer needs at least 2 characters.',
  too_long: 'Keep the answer to 40 characters or fewer.',
  no_letters: 'Use letters or numbers.',
};

async function lock(input, error) {
  if (!session || session.phase !== 'answer' || busy) return;
  const prompt = D.promptAt(session, bank);
  const raw = input.value;
  const check = D.checkTyped(prompt, raw);
  if (check.kind === 'invalid') {
    error.textContent = BASICS_MESSAGE[check.reason];
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  if (check.kind === 'suggest') {
    busy = true;
    session = D.pause(session, Date.now());
    const yes = await confirmSheet({
      title: `Did you mean ${check.suggestion}?`,
      body: `You typed "${raw.trim()}". Yes scores ${check.suggestion}. No lets you type it again.`,
      ok: 'Yes',
      cancel: 'No',
      stack,
    });
    busy = false;
    session = D.resume(session, Date.now());
    if (!session || session.phase !== 'answer') return render();
    if (!yes) {
      typed = raw;
      render();
      return;
    }
    return submit(D.confirmedEntry(prompt, raw, check.result));
  }
  submit(D.entryFor(prompt, raw, check.result));
}

function submit(entry) {
  session = D.record(session, entry);
  persist();
  stopClock();
  typed = '';
  render();
  startClock();
}

function advance() {
  session = D.next(session, Date.now());
  persist();
  if (session.phase === 'done') return finish();
  render();
  startClock();
}

function persist() {
  if (mode === 'daily' && session) saved.save(session);
}

// ---- the end -------------------------------------------------------------------------------------------------------

function finish() {
  stopClock();
  if (mode === 'daily') {
    D.writePlayed(store, session);
    saved.clear();
  }
  showResult({
    mode,
    date: session.date,
    tiers: session.results.map((r) => r.tier),
    points: session.results.map((r) => r.points),
    results: session.results,
  });
  session = null;
}

// showResult takes a played record (tiers and points) or a finished session (with the prompt text it was played with).
function showResult(rec) {
  if (!rec) return toHome();
  const results = rec.results || rec.tiers.map((tier, i) => ({ tier, points: rec.points[i], status: rec.unlisted?.[i] ? 'unlisted' : undefined }));
  const total = D.total(results);
  const isPractice = rec.mode === 'practice';
  const sharing = D.shareText({ mode: isPractice ? 'practice' : 'daily', date: rec.date, results });
  const copyStatus = h('p', { class: 'f-text', role: 'status', 'aria-live': 'polite' });
  const fallback = h('textarea', { class: 'f-textarea rare-share-text', readonly: true, rows: 4, 'aria-label': 'Result text to copy' }, sharing);
  const copy = h('button', { class: 'f-btn f-btn--secondary', type: 'button' }, 'Copy result');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(sharing);
      copyStatus.textContent = 'Copied.';
    } catch {
      copyStatus.textContent = 'Copy did not work here. Select the text below and copy it.';
      fallback.hidden = false;
      fallback.select();
    }
  });
  fallback.hidden = true;
  const heading = isPractice ? 'Practice result' : "Today's result";
  const tiers = h('ol', { class: 'rare-tiers', 'aria-label': 'Points per prompt' },
    results.map((r, i) => h('li', { class: 'rare-tier' },
      h('span', { class: 'rare-tier__n' }, String(i + 1)),
      h('span', { class: 'rare-tier__name' }, D.tierLabel(r.tier, r.status === 'unlisted')),
      h('span', { class: 'rare-tier__pts' }, POINTS_WORD(r.points)))));
  const rows = results.filter((r) => r.text).map((r) => h('li', { class: 'rare-row' },
    h('p', { class: 'f-text rare-row__prompt' }, r.text),
    h('p', { class: 'f-text' }, r.answer ? `${r.answer}: ${TIER_NAME(r.tier, r.status)}, ${POINTS_WORD(r.points)}` : `No answer: 0 points`)));
  const back = h('button', { class: 'f-btn f-btn--primary', type: 'button' }, 'Back to home');
  back.addEventListener('click', () => toHome());
  const again = isPractice ? h('button', { class: 'f-btn f-btn--secondary', type: 'button' }, 'New practice set') : null;
  again?.addEventListener('click', () => startPractice());
  const note = isPractice
    ? 'Practice results are not saved.'
    : 'Come back tomorrow for a new set of seven.';
  show(h('main', { class: 'f-wrap rare-results', id: 'main', tabindex: '-1' },
    h('h1', { class: 'f-h1' }, heading),
    h('p', { class: 'f-h1 rare-total' }, `${total} ${total === 1 ? 'point' : 'points'}`),
    tiers,
    h('p', { class: 'f-text' }, note),
    rows.length ? h('ol', { class: 'rare-rows' }, rows) : null,
    h('section', { class: 'f-box rare-share', 'aria-labelledby': 'share-h' },
      h('h2', { class: 'f-h3', id: 'share-h' }, 'Share'),
      h('p', { class: 'f-text' }, 'Shows your tiers only. No prompts or answers.'),
      fallback,
      copyStatus),
    h('div', { class: 'f-btn-row' }, copy, again, back)));
  stack.reset();
}

// ---- boot ----------------------------------------------------------------------------------------------------------

startMascot();
show(homeView());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
