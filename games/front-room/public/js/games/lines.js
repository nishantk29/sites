// Line by Line: everyone draws a secret thing on their phone, then the TV plays each drawing back in the order it was
// drawn. The sooner you name it, the more it is worth, and the artist earns what the room earns on average. So draw
// the telling part first. Pure rules: no DOM, no clock of its own. The server calls tick() when `until` passes.
import { GROUPS } from './lines-bank.js';
import { shuffle, clamp, fail, table, standings, seat, unseat } from './util.js';

export const T = { draw: 80000, intro: 4000, replay: 16000, after: 6000, reveal: 8000, scores: 9000, grace: 1200 };
export const CHOICES = 6;
export const LIMIT = { strokes: 300, points: 3000 };
const GROUP_OF = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, items]) => items.map((it) => [it, g])));
const ALL = Object.keys(GROUP_OF);

// What a right answer is worth `ms` after the drawing starts: 1000 falling to 300 as it is drawn, then 250 once it is whole.
export function worth(ms) {
  if (ms > T.replay) return 250;
  return Math.round((1000 - 700 * clamp(ms / T.replay, 0, 1)) / 10) * 10;
}

// A drawing is a list of strokes: { c: colour 0 to 5, w: 0 thin or 1 bold, p: [x, y, x, y, ...] } on a 1000 by 1000 sheet.
export function cleanDrawing(input) {
  if (!Array.isArray(input) || input.length > LIMIT.strokes) return null;
  let points = 0;
  const out = [];
  for (const st of input) {
    if (!st || !Array.isArray(st.p) || st.p.length < 2 || st.p.length % 2) return null;
    points += st.p.length / 2;
    if (points > LIMIT.points) return null;
    if (!st.p.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)) return null;
    out.push({ c: clamp(st.c | 0, 0, 5), w: st.w ? 1 : 0, p: st.p });
  }
  return out;
}

function fresh(s, rng, taken = []) {
  const pool = ALL.filter((it) => !s.used.includes(it) && !taken.includes(it));
  return (pool.length ? pool : ALL)[Math.floor(rng() * (pool.length || ALL.length))];
}

function startRound(s, now, rng) {
  const prompts = {};
  for (const id of s.order) prompts[id] = fresh(s, rng, Object.values(prompts));
  return { ...s, phase: 'draw', round: s.round + 1, until: now + T.draw, prompts, swapped: {}, drawings: {}, queue: [], at: 0, show: null,
    used: [...s.used, ...Object.values(prompts)] };
}

export function start({ players, settings, rng, now }) {
  const s = { id: 'lines', phase: 'draw', until: null, round: 0, rounds: clamp(settings.rounds | 0 || 2, 1, 3),
    order: players.map((p) => p.id), names: Object.fromEntries(players.map((p) => [p.id, p.name])), scores: Object.fromEntries(players.map((p) => [p.id, 0])),
    used: [], best: null, n: 0 };
  return startRound(s, now, rng);
}

const everyoneDrew = (s) => s.order.every((id) => s.drawings[id]);
const guessers = (s) => s.order.filter((id) => id !== s.show.artist);

function beginShow(s, now, rng) {
  const artist = s.queue[s.at];
  const item = s.prompts[artist];
  const wrong = shuffle(GROUPS[GROUP_OF[item]].filter((it) => it !== item), rng).slice(0, CHOICES - 1);
  const startsAt = now + T.intro;
  return { ...s, phase: 'show', until: startsAt + T.replay + T.after, show: { artist, choices: shuffle([item, ...wrong], rng), startsAt, guesses: {} } };
}

function endRound(s, now) {
  return s.round >= s.rounds ? { ...s, phase: 'over', until: null, show: null } : { ...s, phase: 'scores', until: now + T.scores, show: null };
}

// Score the drawing on show. Everyone who named it earns what it was worth when they tapped; the artist earns the average.
function settle(s, now) {
  const { artist, choices, startsAt, guesses } = s.show;
  const item = s.prompts[artist];
  const scores = { ...s.scores };
  let best = s.best, sum = 0;
  const results = guessers(s).map((id) => {
    const g = guesses[id];
    const right = !!g && choices[g.pick] === item;
    const pts = right ? worth(g.ms) : 0;
    scores[id] += pts; sum += pts;
    if (right && (!best || g.ms < best.ms)) best = { artist, item, by: id, ms: g.ms, drawing: s.drawings[artist] };
    return { id, right, said: g ? choices[g.pick] : null, ms: g ? g.ms : null, pts };
  });
  const artistPts = results.length ? Math.round(sum / results.length / 10) * 10 : 0;
  if (artist in scores) scores[artist] += artistPts;
  return { ...s, phase: 'reveal', until: now + T.reveal, scores, best, show: { ...s.show, item, results, artistPts } };
}

// One step forward. The server calls this when `until` has passed; the Host's Skip calls it early.
export function tick(s, { now, rng }) {
  if (s.phase === 'draw') {
    const queue = shuffle(s.order.filter((id) => s.drawings[id]?.length), rng);
    if (!queue.length) return endRound({ ...s, queue }, now);
    return beginShow({ ...s, queue, at: 0 }, now, rng);
  }
  if (s.phase === 'show') return settle(s, now);
  if (s.phase === 'reveal') return s.at + 1 < s.queue.length ? beginShow({ ...s, at: s.at + 1 }, now, rng) : endRound(s, now);
  if (s.phase === 'scores') return startRound(s, now, rng);
  return s;
}

export function act(s, a, { now, rng }) {
  const me = a.by;
  if (a.type === 'skip') return a.host ? { state: s.phase === 'over' ? s : tick(s, { now, rng }) } : fail('Only the Host can skip ahead.');
  if (!s.order.includes(me)) return fail('You play from the next round.');

  if (s.phase === 'draw') {
    if (a.type === 'swap') {
      if (s.swapped[me]) return fail('You can swap once a round.');
      if (s.drawings[me]) return fail('You already handed this one in.');
      const next = fresh(s, rng, Object.values(s.prompts));
      return { state: { ...s, prompts: { ...s.prompts, [me]: next }, swapped: { ...s.swapped, [me]: true }, used: [...s.used, next] } };
    }
    if (a.type === 'done') {
      const drawing = cleanDrawing(a.drawing);
      if (!drawing) return fail('That drawing did not arrive. Try again.');
      if (!drawing.length && !a.auto) return fail('Draw something first.');
      const next = { ...s, drawings: { ...s.drawings, [me]: drawing } };
      return { state: everyoneDrew(next) ? { ...next, until: Math.min(next.until, now + T.grace) } : next };
    }
    if (a.type === 'edit') {
      if (!s.drawings[me]) return { state: s };
      const drawings = { ...s.drawings }; delete drawings[me];
      return { state: { ...s, drawings, until: Math.max(s.until, now + 10000) } };
    }
  }

  if (s.phase === 'show' && a.type === 'guess') {
    if (me === s.show.artist) return fail('This one is yours. Watch them guess.');
    if (s.show.guesses[me]) return fail('You already answered.');
    if (!Number.isInteger(a.pick) || a.pick < 0 || a.pick >= s.show.choices.length) return fail('Pick one of the answers.');
    if (now < s.show.startsAt) return fail('Wait for the first line.');
    const guesses = { ...s.show.guesses, [me]: { pick: a.pick, ms: now - s.show.startsAt } };
    const all = guessers(s).every((id) => guesses[id]);
    return { state: { ...s, show: { ...s.show, guesses }, until: all ? Math.min(s.until, now + T.grace) : s.until } };
  }
  return fail('Not now.');
}

// Someone joins mid-game: they guess straight away and draw from the next round (or this one, if there is time).
export function join(s, p, { now, rng }) {
  let next = seat(s, p);
  if (s.phase === 'draw' && s.until - now > 25000) {
    const item = fresh(s, rng, Object.values(s.prompts));
    next = { ...next, prompts: { ...next.prompts, [p.id]: item }, used: [...next.used, item] };
  }
  return { state: next };
}

export function leave(s, id, { now }) {
  if (!s.order.includes(id)) return { state: s };
  let next = unseat(s, id);
  if (next.order.length < 2) return { state: { ...next, phase: 'over', until: null, show: null } };
  if (s.phase === 'draw') {
    const drawings = { ...s.drawings }; delete drawings[id];
    next = { ...next, drawings };
    if (everyoneDrew(next)) next.until = Math.min(next.until, now + T.grace);
  } else if (s.phase === 'show' || s.phase === 'reveal') {
    // A drawing already on the TV stays; one still waiting goes.
    const keep = s.queue.filter((q, i) => i <= s.at || q !== id);
    next = { ...next, queue: keep };
    if (s.phase === 'show' && id !== s.show.artist) {
      const guesses = { ...s.show.guesses }; delete guesses[id];
      next.show = { ...s.show, guesses };
      if (guessers(next).every((g) => guesses[g])) next.until = Math.min(next.until, now + T.grace);
    }
  }
  return { state: next };
}

export const isOver = (s) => s.phase === 'over';

// What the TV may show. Never the answer while a drawing is still being guessed. `lean` leaves the strokes out (a phone
// with a TV in the room does not need them).
export function screen(s, { lean = false } = {}) {
  const v = { id: 'lines', phase: s.phase, until: s.until, round: s.round, rounds: s.rounds, players: table(s), n: s.n };
  if (s.phase === 'draw') v.draw = { done: s.order.filter((id) => s.drawings[id]), ms: T.draw };
  if (s.phase === 'show' || s.phase === 'reveal') {
    const sh = s.show;
    v.show = { artist: sh.artist, artistName: s.names[sh.artist] || 'Someone', startsAt: sh.startsAt, replay: T.replay, after: T.after, at: s.at + 1, of: s.queue.length,
      locked: Object.keys(sh.guesses), guessers: guessers(s).length, drawing: lean ? null : s.drawings[sh.artist] };
    if (s.phase === 'reveal') v.reveal = { item: sh.item, results: sh.results.map((r) => ({ ...r, name: s.names[r.id] || '' })), artistPts: sh.artistPts };
  }
  if (s.phase === 'scores' || s.phase === 'over') v.standings = standings(s);
  if (s.phase === 'over' && s.best) v.best = { ...s.best, artistName: s.names[s.best.artist] || 'Someone', byName: s.names[s.best.by] || 'someone', drawing: lean ? null : s.best.drawing };
  return v;
}

// What one phone may see on top of the TV's view: its own secret thing to draw, its own answer.
export function view(s, id) {
  if (!id || !s.order.includes(id)) return { watching: true };
  const me = { score: s.scores[id] };
  if (s.phase === 'draw') Object.assign(me, { prompt: s.prompts[id] || null, canSwap: !s.swapped[id], done: !!s.drawings[id], drawing: s.drawings[id] || null });
  if (s.phase === 'show' || s.phase === 'reveal') {
    const sh = s.show;
    me.artist = sh.artist === id;
    if (me.artist) me.prompt = s.prompts[id];
    else { me.choices = sh.choices; me.pick = sh.guesses[id]?.pick ?? null; }
    if (s.phase === 'reveal') {
      const r = sh.results.find((x) => x.id === id);
      me.gain = me.artist ? sh.artistPts : r?.pts ?? 0;
      me.right = me.artist ? null : !!r?.right;
    }
  }
  if (s.phase === 'scores' || s.phase === 'over') me.place = standings(s).find((r) => r.id === id)?.place;
  return me;
}

export const game = { id: 'lines', name: 'Line by Line', min: 2, max: 8, start, act, tick, join, leave, isOver, screen, view };
