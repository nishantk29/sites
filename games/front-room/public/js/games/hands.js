// Show of Hands: a statement about the players goes up, everyone secretly says yes or no, then everyone guesses how many
// hands are up. Pure rules: no DOM, no clock of its own. The server calls tick() when `until` passes.
import { STATEMENTS } from './hands-bank.js';
import { shuffle, clamp, fail, table, standings, seat, unseat } from './util.js';

export const T = { answer: 20000, guess: 20000, reveal: 9000, grace: 1200 };
export const LENGTH = { 1: 5, 2: 8, 3: 11 }; // the lobby's rounds setting, in statements
export const PTS = { exact: 300, near: 100, odd: 100 };

// The reveal counts one hand at a time. The TV and every phone work it out from the same clock, so no phone gives the
// number away while the TV is still counting.
export const COUNT = { wait: 700, each: 320, rest: 800 };
export const handsUp = (ms, yes) => clamp(Math.floor((ms - COUNT.wait) / COUNT.each) + 1, 0, yes);
export const counted = (ms, yes) => ms >= COUNT.wait + COUNT.each * yes + COUNT.rest;

// `playing` is who was here when the statement went up; anyone who joins later waits for the next one.
const ask = (s, now) => ({ ...s, phase: 'answer', until: now + T.answer, round: s.round + 1, playing: [...s.order], answers: {}, hands: null, guesses: {}, results: null });

export function start({ players, settings, rng, now }) {
  const rounds = LENGTH[clamp(settings.rounds | 0 || 2, 1, 3)];
  return ask({ id: 'hands', round: 0, rounds, deck: shuffle(STATEMENTS, rng).slice(0, rounds), history: [], n: 0,
    order: players.map((p) => p.id), names: Object.fromEntries(players.map((p) => [p.id, p.name])), scores: Object.fromEntries(players.map((p) => [p.id, 0])) }, now);
}

const statement = (s) => s.deck[s.round - 1];
const next = (s, now) => (s.round >= s.rounds ? { ...s, phase: 'over', until: null } : ask(s, now));
const hurry = (s, done, now) => (s.playing.every((id) => id in done) ? { ...s, until: Math.min(s.until, now + T.grace) } : s);

// The answers are fixed here, names and all, so the number being guessed stays the same even if someone leaves.
function askCount(s, now) {
  const hands = s.playing.filter((id) => id in s.answers).map((id) => ({ id, name: s.names[id], yes: s.answers[id] }));
  if (!hands.length) return next(s, now); // nobody answered: there is nothing to guess
  return { ...s, phase: 'guess', until: now + T.guess, hands };
}

function settle(s, now) {
  const of = s.hands.length, yes = s.hands.filter((x) => x.yes).length;
  const lone = of >= 3 && (yes === 1 || yes === of - 1) ? s.hands.find((x) => x.yes === (yes === 1)).id : null;
  const scores = { ...s.scores };
  const results = s.playing.map((id) => {
    const guess = s.guesses[id] ?? null;
    const off = guess === null ? null : Math.abs(guess - yes);
    const odd = id === lone;
    const pts = (off === 0 ? PTS.exact : off === 1 ? PTS.near : 0) + (odd ? PTS.odd : 0);
    scores[id] += pts;
    return { id, name: s.names[id], guess, off, odd, pts };
  });
  return { ...s, phase: 'reveal', until: now + T.reveal, scores, results, history: [...s.history, { statement: statement(s), yes, of }] };
}

// One step forward. The server calls this when `until` has passed; the Host's Skip calls it early.
export function tick(s, { now }) {
  if (s.phase === 'answer') return askCount(s, now);
  if (s.phase === 'guess') return settle(s, now);
  if (s.phase === 'reveal') return next(s, now);
  return s;
}

export function act(s, a, { now, rng }) {
  const me = a.by;
  if (a.type === 'skip') return a.host ? { state: tick(s, { now, rng }) } : fail('Only the Host can skip ahead.');
  if (!s.playing.includes(me)) return fail('You play from the next statement.');
  if (s.phase === 'answer' && a.type === 'answer') {
    if (typeof a.yes !== 'boolean') return fail('Tap Yes or No.');
    const answers = { ...s.answers, [me]: a.yes };
    return { state: hurry({ ...s, answers }, answers, now) };
  }
  if (s.phase === 'guess' && a.type === 'guess') {
    if (!Number.isInteger(a.count) || a.count < 0 || a.count > s.hands.length) return fail('Pick one of the numbers.');
    const guesses = { ...s.guesses, [me]: a.count };
    return { state: hurry({ ...s, guesses }, guesses, now) };
  }
  return fail('Not now.');
}

// Someone joins mid-game: they watch this statement and play from the next.
export const join = (s, p) => ({ state: seat(s, p) });

export function leave(s, id, { now }) {
  if (!s.order.includes(id)) return { state: s };
  const left = { ...unseat(s, id), playing: s.playing.filter((x) => x !== id) };
  if (left.order.length < 2) return { state: { ...left, phase: 'over', until: null } };
  if (s.phase === 'answer') { left.answers = { ...s.answers }; delete left.answers[id]; return { state: hurry(left, left.answers, now) }; }
  if (s.phase === 'guess') { left.guesses = { ...s.guesses }; delete left.guesses[id]; return { state: hurry(left, left.guesses, now) }; }
  return { state: left };
}

export const isOver = (s) => s.phase === 'over';

// What the TV may show. Before the reveal: who has answered or guessed, never what.
export function screen(s) {
  const v = { id: 'hands', phase: s.phase, until: s.until, round: s.round, rounds: s.rounds, players: table(s), n: s.n };
  if (s.phase === 'over') return { ...v, standings: standings(s), history: s.history };
  Object.assign(v, { statement: statement(s), playing: s.playing });
  if (s.phase === 'answer') v.done = Object.keys(s.answers);
  if (s.phase === 'guess') Object.assign(v, { of: s.hands.length, done: Object.keys(s.guesses) });
  if (s.phase === 'reveal') Object.assign(v, { of: s.hands.length, yes: s.hands.filter((x) => x.yes).length, hands: s.hands, results: s.results });
  return v;
}

// What one phone may see on top of the TV's view: its own answer, its own guess, what it earned.
export function view(s, id) {
  if (!id || !s.order.includes(id)) return { watching: true };
  const me = { score: s.scores[id] };
  if (s.phase === 'over') return { ...me, place: standings(s).find((r) => r.id === id)?.place };
  me.playing = s.playing.includes(id);
  if (!me.playing) return me;
  me.answer = s.answers[id] ?? null;
  if (s.phase !== 'answer') me.guess = s.guesses[id] ?? null;
  if (s.phase === 'reveal') me.result = s.results.find((r) => r.id === id);
  return me;
}

export const game = { id: 'hands', name: 'Show of Hands', min: 3, max: 8, start, act, tick, join, leave, isOver, screen, view };
