// Last Word: the TV shows the start of a sentence, everyone finishes it on their phone, then the room picks the ending
// it likes best without knowing whose is whose. Pure rules: no DOM, no clock of its own. The server calls tick() when
// `until` passes.
import { OPENERS } from './words-bank.js';
import { shuffle, pick, clamp, fail, table, standings, seat, unseat } from './util.js';

export const T = { write: 50000, vote: 25000, reveal: 10000, grace: 1200 };
export const MAX_CHARS = 60;
export const PTS = { vote: 100, best: 200, taste: 50 };
export const LENGTHS = [3, 5, 7]; // openers in a game, for the lobby's 1, 2 or 3 rounds

// What someone typed, tidied: one line, single spaces, no invisible characters. Empty when there is nothing to read.
export function cleanEnding(input) {
  if (typeof input !== 'string') return '';
  const text = input.slice(0, 1000).replace(/\s+/g, ' ').replace(/[\p{Cc}\u200B\u2028-\u202E\u2060-\u2069\uFEFF]/gu, '').trim();
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text) ? text : '';
}
// Two endings are the same line when only capitals and punctuation differ. One that is all punctuation stays itself.
const sameKey = (text) => text.toLowerCase().replace(/\p{P}/gu, '').replace(/\s+/g, ' ').trim() || text;

function startRound(s, now, rng) {
  const left = OPENERS.filter((o) => !s.used.includes(o));
  const opener = pick(left.length ? left : OPENERS, rng);
  return { ...s, phase: 'write', round: s.round + 1, ends: now + T.write, until: now + T.write, opener, used: [...s.used, opener],
    playing: [...s.order], endings: {}, changing: {}, lines: [], votes: {}, result: null };
}

export function start({ players, settings, rng, now }) {
  const s = { id: 'words', phase: 'write', until: null, round: 0, rounds: LENGTHS[clamp(settings.rounds | 0 || 2, 1, 3) - 1],
    order: players.map((p) => p.id), names: Object.fromEntries(players.map((p) => [p.id, p.name])), scores: Object.fromEntries(players.map((p) => [p.id, 0])),
    used: [], best: null, n: 0 };
  return startRound(s, now, rng);
}

const handedIn = (s, id) => !!s.endings[id] && !s.changing[id];
const everyoneWrote = (s) => s.playing.every((id) => handedIn(s, id));
const everyoneVoted = (s) => s.playing.every((id) => s.votes[id] !== undefined);
const hurry = (s, now) => ({ ...s, until: Math.min(s.until, now + T.grace) });

// The endings as the room will see them: matching ones become one line with several authors, in a shuffled order.
function gather(s, rng) {
  const lines = new Map();
  for (const id of s.playing) {
    const text = s.endings[id];
    if (!text) continue;
    const key = sameKey(text);
    if (!lines.has(key)) lines.set(key, { text, authors: [], names: [] });
    const line = lines.get(key);
    line.authors.push(id); line.names.push(s.names[id]); // the name is kept here, so a line stays signed if its author leaves
  }
  return shuffle([...lines.values()], rng);
}

// Count the votes: 100 each, 200 more for the best line, 50 for having picked it.
function settle(s, now) {
  const counts = s.lines.map((_, i) => Object.values(s.votes).filter((v) => v === i).length);
  const top = Math.max(0, ...counts);
  const won = (i) => top > 0 && counts[i] === top;
  const gains = Object.fromEntries(s.playing.map((id) => {
    const mine = s.lines.findIndex((l) => l.authors.includes(id));
    const votes = mine < 0 ? 0 : counts[mine];
    const best = mine >= 0 && won(mine);
    const taste = s.votes[id] !== undefined && won(s.votes[id]);
    return [id, { votes, best, taste, pts: votes * PTS.vote + (best ? PTS.best : 0) + (taste ? PTS.taste : 0) }];
  }));
  const scores = { ...s.scores };
  for (const [id, g] of Object.entries(gains)) if (id in scores) scores[id] += g.pts;
  const lines = s.lines.map((l, i) => ({ text: l.text, by: l.names, votes: counts[i], best: won(i) })).sort((a, b) => b.votes - a.votes);
  const best = top > (s.best?.votes || 0) ? { opener: s.opener, ending: lines[0].text, by: lines[0].by, votes: top } : s.best;
  return { ...s, phase: 'reveal', until: now + T.reveal, scores, best, result: { lines, gains } };
}

// One step forward. The server calls this when `until` has passed; the Host's Skip calls it early.
export function tick(s, { now, rng }) {
  if (s.phase === 'write') {
    const next = { ...s, lines: gather(s, rng) };
    return next.lines.length < 2 ? settle(next, now) : { ...next, phase: 'vote', until: now + T.vote };
  }
  if (s.phase === 'vote') return settle(s, now);
  if (s.phase === 'reveal') return s.round >= s.rounds ? { ...s, phase: 'over', until: null } : startRound(s, now, rng);
  return s;
}

export function act(s, a, { now, rng }) {
  const me = a.by;
  if (a.type === 'skip') return a.host ? { state: s.phase === 'over' ? s : tick(s, { now, rng }) } : fail('Only the Host can skip ahead.');
  if (!s.order.includes(me) || !s.playing.includes(me)) return fail('You play from the next opener.');

  if (s.phase === 'write') {
    if (a.type === 'done') {
      const text = cleanEnding(a.text);
      if (!text) return fail('Type an ending first.');
      if (text.length > MAX_CHARS) return fail(`Keep it to ${MAX_CHARS} characters.`);
      const next = { ...s, endings: { ...s.endings, [me]: text }, changing: { ...s.changing, [me]: false } };
      return { state: everyoneWrote(next) ? hurry(next, now) : next };
    }
    // Changing it: the room waits again, up to the usual time, and the old ending counts until a new one arrives.
    if (a.type === 'edit') return { state: s.endings[me] ? { ...s, changing: { ...s.changing, [me]: true }, until: s.ends } : s };
  }

  if (s.phase === 'vote' && a.type === 'vote') {
    if (!Number.isInteger(a.pick) || a.pick < 0 || a.pick >= s.lines.length) return fail('Pick one of the endings.');
    if (s.lines[a.pick].authors.includes(me)) return fail('That one is yours. Pick another.');
    const next = { ...s, votes: { ...s.votes, [me]: a.pick } };
    return { state: everyoneVoted(next) ? hurry(next, now) : next };
  }
  return fail('Not now.');
}

// Someone joins mid-game: they have a seat at once and play from the next opener.
export function join(s, p) { return { state: seat(s, p) }; }

export function leave(s, id, { now }) {
  if (!s.order.includes(id)) return { state: s };
  let next = unseat(s, id);
  next.playing = s.playing.filter((x) => x !== id);
  if (next.order.length < 2) return { state: { ...next, phase: 'over', until: null } };
  if (s.phase === 'write') {
    next.endings = { ...s.endings }; delete next.endings[id];
    if (everyoneWrote(next)) next = hurry(next, now);
  } else if (s.phase === 'vote') {
    // Their ending is already on the TV, so it stays; their vote goes.
    next.votes = { ...s.votes }; delete next.votes[id];
    if (everyoneVoted(next)) next = hurry(next, now);
  }
  return { state: next };
}

export const isOver = (s) => s.phase === 'over';

// What the TV may show. Never an ending while they are being written, never whose is whose until the votes are counted.
export function screen(s) {
  const v = { id: 'words', phase: s.phase, until: s.until, round: s.round, rounds: s.rounds, players: table(s), n: s.n };
  if (s.phase !== 'over') v.opener = s.opener;
  if (s.phase === 'write') v.write = { done: s.playing.filter((id) => handedIn(s, id)), playing: s.playing, ms: T.write };
  if (s.phase === 'vote') v.vote = { lines: s.lines.map((l) => l.text), voted: s.playing.filter((id) => s.votes[id] !== undefined).length, voters: s.playing.length, ms: T.vote };
  if (s.phase === 'reveal') v.reveal = { lines: s.result.lines };
  if (s.phase === 'reveal' || s.phase === 'over') v.standings = standings(s);
  if (s.phase === 'over' && s.best) v.best = s.best;
  return v;
}

// What one phone may see on top of the TV's view: its own ending, which line is its own, its vote and what it earned.
export function view(s, id) {
  if (!id || !s.order.includes(id)) return { watching: true };
  const me = { score: s.scores[id] };
  if (s.phase !== 'over' && !s.playing.includes(id)) return { ...me, late: true };
  if (s.phase === 'write') Object.assign(me, { ending: s.endings[id] || '', done: handedIn(s, id) });
  if (s.phase === 'vote') Object.assign(me, { mine: s.lines.findIndex((l) => l.authors.includes(id)), pick: s.votes[id] ?? null });
  if (s.phase === 'reveal') me.gain = s.result.gains[id];
  if (s.phase === 'over') me.place = standings(s).find((r) => r.id === id)?.place;
  return me;
}

export const game = { id: 'words', name: 'Last Word', min: 3, max: 8, start, act, tick, join, leave, isOver, screen, view };
