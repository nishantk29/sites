// Odd One Out rules: pure functions, no DOM and no network. The one-phone game and the online room both run on this file.
// A game is a plain object that these functions change in place. See RULES.md for the rules in words.
import { PUZZLES } from './puzzles.js';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const ROUNDS_MIN = 1;
export const ROUNDS_MAX = 30;
export const ROUNDS_DEFAULT = 10;
export const POINTS = { right: 1, speed: [3, 2, 1], reason: 2 };
export const REASON_MAX = 80;

export const cryptoRng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export function shuffle(list, rng = cryptoRng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const clampRounds = (n, max = ROUNDS_MAX) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(Math.min(ROUNDS_MAX, max), Math.max(ROUNDS_MIN, v)) : ROUNDS_DEFAULT;
};

// Picks `rounds` different puzzles and a fresh left-to-right order for each, so the odd one lands anywhere.
export function deal(rounds, rng = cryptoRng, puzzles = PUZZLES) {
  const n = clampRounds(rounds, puzzles.length);
  return shuffle(puzzles.map((_, i) => i), rng).slice(0, n).map((pid) => ({ pid, order: shuffle([0, 1, 2, 3], rng) }));
}

export function createGame({ players, rounds = ROUNDS_DEFAULT, rng = cryptoRng, puzzles = PUZZLES }) {
  const list = players.map((p) => ({ id: p.id, name: p.name }));
  if (list.length < MIN_PLAYERS || list.length > MAX_PLAYERS) return { error: `Odd One Out needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players.` };
  const g = { players: list, rounds: deal(rounds, rng, puzzles), round: 0, phase: 'pick', scores: {}, last: null, startedAt: null };
  for (const p of list) g.scores[p.id] = 0;
  resetRound(g);
  return g;
}

function resetRound(g) { g.answers = {}; g.reasons = {}; g.likes = {}; g.sent = 0; g.keys = 0; }

// The round as the table sees it: the four items in this round's order, and where the odd one landed.
export function roundOf(g, puzzles = PUZZLES, r = g.round) {
  const { pid, order } = g.rounds[r];
  const p = puzzles[pid];
  return { items: order.map((i) => p.items[i]), odd: order.indexOf(p.odd), why: p.why };
}

const byId = (g, id) => g.players.find((p) => p.id === id);
const ok = () => ({ ok: true });
const err = (error) => ({ error });

export function answer(g, id, pick, ms) {
  if (g.phase !== 'pick') return err('This round is no longer taking answers.');
  if (!byId(g, id)) return err('Join the game first.');
  if (g.answers[id]) return err('You already answered.');
  if (!Number.isInteger(pick) || pick < 0 || pick > 3) return err('Pick one of the four.');
  g.answers[id] = { pick, ms: Math.max(0, Math.round(Number(ms) || 0)), n: g.sent++ };
  if (g.players.every((p) => g.answers[p.id])) g.phase = 'discuss';
  return ok();
}

// Moves on without the players who haven't answered (they score nothing this round).
export function revealNow(g) {
  if (g.phase !== 'pick') return err('The round is not taking answers.');
  g.phase = 'discuss';
  return ok();
}

export function setReason(g, id, text) {
  if (g.phase !== 'discuss') return err('Reasons are open after the answers are in.');
  if (!byId(g, id)) return err('Join the game first.');
  const t = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, REASON_MAX);
  if (!t) { delete g.reasons[id]; for (const k of Object.keys(g.likes)) if (g.likes[k] === id) delete g.likes[k]; return ok(); }
  g.reasons[id] = { key: g.reasons[id]?.key || `r${g.keys++}`, text: t };
  return ok();
}

// One like each. Liking the same reason again takes it back; you can't like your own.
export function like(g, id, key) {
  if (g.phase !== 'discuss') return err('Likes are open after the answers are in.');
  if (!byId(g, id)) return err('Join the game first.');
  const target = Object.keys(g.reasons).find((k) => g.reasons[k].key === key);
  if (!target) return err('No such reason.');
  if (target === id) return err('You can’t like your own reason.');
  if (g.likes[id] === target) delete g.likes[id]; else g.likes[id] = target;
  return ok();
}

export function likeCounts(g) {
  const c = {};
  for (const t of Object.values(g.likes)) c[t] = (c[t] || 0) + 1;
  return c;
}

// Everyone tied for the most likes (at least one like). The table's pick in one-phone mode is passed in instead.
export function topLiked(g) {
  const c = likeCounts(g); const max = Math.max(0, ...Object.values(c));
  return max ? Object.keys(c).filter((id) => c[id] === max) : [];
}

export function finishRound(g, bestIds = topLiked(g), puzzles = PUZZLES) {
  if (g.phase !== 'discuss') return err('The round is not ready to score.');
  const r = roundOf(g, puzzles);
  const right = g.players.filter((p) => g.answers[p.id]?.pick === r.odd).sort((a, b) => g.answers[a.id].ms - g.answers[b.id].ms || g.answers[a.id].n - g.answers[b.id].n);
  const best = new Set(bestIds.filter((id) => byId(g, id)));
  const rows = g.players.map((p) => {
    const a = g.answers[p.id] || null;
    const correct = !!a && a.pick === r.odd;
    const speed = correct ? POINTS.speed[right.indexOf(p)] || 0 : 0;
    const reason = best.has(p.id) ? POINTS.reason : 0;
    const points = (correct ? POINTS.right : 0) + speed + reason;
    g.scores[p.id] += points;
    return { id: p.id, name: p.name, pick: a ? a.pick : null, ms: a ? a.ms : null, correct, speed, reason, points, text: g.reasons[p.id]?.text || '', likes: likeCounts(g)[p.id] || 0, best: best.has(p.id) };
  });
  g.last = { round: g.round, odd: r.odd, why: r.why, items: r.items, rows };
  g.phase = 'result';
  return ok();
}

export function next(g) {
  if (g.phase !== 'result') return err('Score the round first.');
  if (g.round + 1 < g.rounds.length) { g.round++; g.phase = 'pick'; resetRound(g); } else g.phase = 'final';
  return ok();
}

// Highest score first; equal scores share a rank (1, 1, 3) and keep seat order.
export function standings(g) {
  const list = g.players.map((p) => ({ id: p.id, name: p.name, score: g.scores[p.id] }));
  list.sort((a, b) => b.score - a.score);
  list.forEach((s, i) => { s.rank = i > 0 && s.score === list[i - 1].score ? list[i - 1].rank : i + 1; });
  return list;
}
