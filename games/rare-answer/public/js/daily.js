// Solo daily and practice as pure functions: no DOM, no clock of its own (every call takes `now`), so node can test it.
// The screens live in app.js. Times are stored as deadlines, never as "seconds left", so a reload cannot buy time.
import { dailyPrompts, randomPrompts, matchAnswer, resolveSuggestion, checkBasics, TIERS, PROMPT_COUNT, UNLISTED_TIER, UNLISTED_LABEL } from './engine.js';

export const PREVIEW_MS = 3000;
export const ANSWER_MS = 25000;
export const SHARE_URL = 'rareanswer.hatethespurs.com';

// Index is the tier. 0 is a blank or timed-out answer (no points). Emoji only ever go in the copied text, never on the page.
export const TIER_SYMBOL = ['⬛', '🟩', '🟦', '🟨', '🟧', '🟥', '🟪'];

export function dayKey(date) {
  return `rare-answer:daily:${date}`;
}

// mode: 'daily' (saved, one per UTC date) or 'practice' (never saved). ids: the prompt ids in order.
export function newSession({ mode, date = null, prompts, now }) {
  return {
    v: 1,
    mode,
    date,
    ids: prompts.map((p) => p.id),
    index: 0,
    results: [],
    phase: 'preview', // preview | answer | flash | done
    deadlineAt: now + PREVIEW_MS,
    paused: null, // ms left on the answer timer while a confirm sheet is open
  };
}

export function dailySession({ bank, date, now }) {
  return newSession({ mode: 'daily', date, prompts: dailyPrompts(bank.prompts, date), now });
}

export function practiceSession({ bank, now, rnd = Math.random }) {
  return newSession({ mode: 'practice', prompts: randomPrompts(bank.prompts, rnd), now });
}

export function promptAt(session, bank) {
  const id = session.ids[session.index];
  return bank.prompts.find((p) => p.id === id) || null;
}

// The saved session only resumes on the same UTC date. A save from another day is a different set: drop it.
export function resumable(saved, date) {
  if (!saved || saved.mode !== 'daily' || saved.date !== date || saved.v !== 1) return null;
  if (!Array.isArray(saved.ids) || saved.ids.length !== PROMPT_COUNT) return null;
  return saved;
}

// One result for one prompt. raw is what the player typed (already past checkBasics), confirmed is the
// engine result after any "Did you mean" answer. Timeouts and blanks score 0.
export function entryFor(prompt, raw, result = null) {
  const typed = String(raw ?? '').trim();
  const base = { promptId: prompt.id, typed };
  if (!result) return { ...base, status: 'blank', answer: '', tier: 0, points: 0, unverified: false };
  if (result.status === 'match') {
    return { ...base, status: 'match', answer: result.answer, tier: result.tier, points: result.points, unverified: false };
  }
  if (result.status === 'unlisted') {
    return { ...base, status: 'unlisted', answer: typed, tier: UNLISTED_TIER, points: TIERS[UNLISTED_TIER].points, unverified: true };
  }
  return { ...base, status: 'blank', answer: '', tier: 0, points: 0, unverified: false };
}

// What the timer does at zero: a valid typed answer is submitted; a typo that was never confirmed is a blank (0).
export function timeoutEntry(prompt, typed) {
  const basics = checkBasics(typed);
  if (!basics.ok) return { ...entryFor(prompt, ''), status: 'timeout' };
  const m = matchAnswer(prompt, typed);
  if (m.status === 'suggest') return { ...entryFor(prompt, ''), status: 'timeout' };
  return { ...entryFor(prompt, typed, m), status: 'timeout' };
}

// Checks what the player typed on Lock in. Returns { kind: 'invalid', reason } | { kind: 'suggest', suggestion, result }
// | { kind: 'ok', result }. A suggestion is never scored until the player says Yes (confirmed(result)).
export function checkTyped(prompt, raw) {
  const basics = checkBasics(raw);
  if (!basics.ok) return { kind: 'invalid', reason: basics.reason };
  const m = matchAnswer(prompt, raw);
  if (m.status === 'suggest') return { kind: 'suggest', suggestion: m.suggestion, result: m };
  return { kind: 'ok', result: m };
}

export function confirmedEntry(prompt, raw, suggestResult) {
  return entryFor(prompt, raw, resolveSuggestion(suggestResult));
}

// Ticks the clock. Preview ends into answering (the answer clock starts at the preview's deadline, not at the tick).
// At zero during answering the prompt is recorded with timeoutEntry. Returns the session unchanged otherwise.
export function tick(session, now, bank, typed = '') {
  if (session.phase === 'preview' && session.deadlineAt != null && now >= session.deadlineAt) {
    return { ...session, phase: 'answer', deadlineAt: session.deadlineAt + ANSWER_MS };
  }
  if (session.phase === 'answer' && session.paused == null && session.deadlineAt != null && now >= session.deadlineAt) {
    const prompt = promptAt(session, bank);
    return record(session, timeoutEntry(prompt, typed));
  }
  return session;
}

// { seconds, fraction } left on the current clock; fraction drives the bar (no CSS transition, so no motion to reduce).
export function secondsLeft(session, now) {
  if (session.phase !== 'preview' && session.phase !== 'answer') return { seconds: 0, fraction: 0 };
  const ms = session.paused != null ? session.paused : (session.deadlineAt ?? now) - now;
  const span = session.phase === 'preview' ? PREVIEW_MS : ANSWER_MS;
  return { seconds: Math.max(0, Math.ceil(ms / 1000)), fraction: Math.max(0, Math.min(1, ms / span)) };
}

export function pause(session, now) {
  if (session.phase !== 'answer' || session.paused != null || session.deadlineAt == null) return session;
  return { ...session, paused: Math.max(0, session.deadlineAt - now), deadlineAt: null };
}

export function resume(session, now) {
  if (session.paused == null) return session;
  return { ...session, deadlineAt: now + session.paused, paused: null };
}

export function record(session, entry) {
  return { ...session, results: [...session.results, entry], phase: 'flash', deadlineAt: null, paused: null };
}

// From the result flash to the next prompt, or the results screen after the seventh.
export function next(session, now) {
  if (session.results.length >= PROMPT_COUNT) return { ...session, phase: 'done', deadlineAt: null };
  return { ...session, index: session.index + 1, phase: 'preview', deadlineAt: now + PREVIEW_MS, paused: null };
}

export function total(results) {
  return results.reduce((sum, r) => sum + r.points, 0);
}

// The copyable share text: no prompts, no answers. Tiers only, in play order.
export function shareText({ mode, date, results }) {
  const head = mode === 'practice' ? 'Rare answer (practice)' : `Rare answer ${date}`;
  return `${head}: ${total(results)} points\n${results.map((r) => TIER_SYMBOL[r.tier] ?? TIER_SYMBOL[0]).join(' ')}\n${SHARE_URL}`;
}

// What is kept for the day once the daily is finished: the total and each tier, no answers.
export function playedRecord(session) {
  return { v: 1, date: session.date, total: total(session.results), tiers: session.results.map((r) => r.tier), points: session.results.map((r) => r.points), unlisted: session.results.map((r) => r.status === 'unlisted') };
}

// The name shown beside a prompt's points on the results screen. Tier 0 is a blank or timed-out answer.
export function tierLabel(tier, unlisted = false) {
  if (unlisted) return UNLISTED_LABEL;
  return TIERS[tier] ? TIERS[tier].name : 'No answer';
}

export function readPlayed(storage, date) {
  if (!storage) return null;
  try {
    const rec = JSON.parse(storage.getItem(dayKey(date)));
    return rec && rec.v === 1 && rec.date === date ? rec : null;
  } catch {
    return null;
  }
}

export function writePlayed(storage, session) {
  if (!storage) return false;
  try {
    storage.setItem(dayKey(session.date), JSON.stringify(playedRecord(session)));
    return true;
  } catch {
    return false;
  }
}

