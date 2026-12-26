// The latest round and every match still to play. What each result did to the title and to relegation is found by playing the
// season out with that one match and without it. Each prediction is saved with the time it was made, and once its match is two
// hours from kicking off it is never touched again, so the record of how they did is honest.
import { fit, odds, playOut } from '../public/js/model.js';

const RUNS = 20000, SEED = 1888, HOLD = 2 * 36e5; // milliseconds before kick-off after which a prediction is final
const per100 = (o) => { const w = Math.round(o.w * 100), l = Math.round(o.l * 100); return [w, 100 - w - l, l]; };

/** The latest round: the highest week with at least half its matches played, and any postponed match played since it began. */
export function latest(fixtures) {
  const done = fixtures.filter((f) => f.score), weeks = [...new Set(done.map((f) => f.week))].sort((a, b) => b - a);
  const week = weeks.find((w) => done.filter((f) => f.week === w).length >= fixtures.filter((f) => f.week === w).length / 2) ?? weeks[0];
  const from = done.filter((f) => f.week === week).map((f) => f.date).sort()[0];
  return { week, matches: done.filter((f) => f.week === week || (f.week < week && f.date >= from)).sort((a, b) => a.kick.localeCompare(b.kick)) };
}

/** Is it time to refresh? Yes when there are results the site does not have and the round they belong to is over. */
export function due(fixtures, known, today) {
  const day = (n) => new Date(Date.parse(today) + n * 864e5).toISOString().slice(0, 10);
  const fresh = fixtures.filter((f) => f.score && !known.has(`${f.h}|${f.a}`)), weeks = new Set(fresh.map((f) => f.week));
  const late = fixtures.filter((f) => !f.score && f.date <= day(-3)), on = fixtures.filter((f) => !f.score && weeks.has(f.week) && f.date >= day(-2) && f.date <= day(3));
  if (!fresh.length) return { go: false, why: late.length ? `behind: no result yet for ${late.map((f) => `${f.h} v ${f.a} (${f.date})`).join(', ')}` : 'nothing new' };
  if (on.length) return { go: false, why: `the round is still being played: ${on.length} to come` };
  return { go: true, why: `${fresh.length} new results`, late };
}

/** With no new results, the weekly player numbers can still be newer than the site's. They wait for a round to end too. */
export function fresher(answer, theirs, ours) {
  return answer.go || /still being played/.test(answer.why) || !(theirs > (ours || '')) ? answer : { ...answer, go: true, why: `player numbers up to ${theirs}` };
}

/** The score to expect: the likeliest one among those that give the likeliest outcome. */
export function likely(hm, am) {
  const p = (m) => { const out = [Math.exp(-m)]; for (let k = 1; k < 9; k++) out.push((out[k - 1] * m) / k); return out; }, H = p(hm), A = p(am), o = odds(hm, am);
  const want = o.w >= o.l ? (o.w >= o.d ? 1 : 0) : o.l >= o.d ? -1 : 0; let best = [0, 0], top = -1;
  H.forEach((x, i) => A.forEach((y, j) => { if (Math.sign(i - j) === want && x * y > top) { top = x * y; best = [i, j]; } }));
  return best;
}
const predict = (r, h, a) => { const hm = r.base * r.home * r.att.get(h) * r.def.get(a), am = r.base * r.att.get(a) * r.def.get(h); return { p: per100(odds(hm, am)), s: likely(hm, am) }; };

// fixtures: [{ week, kick, date, tbc, h, a, score: [goals, goals] or null }] with club names. games: what fit() takes.
export function rounds({ fixtures, games, clubs, docked, today, now, old, season, id, extra }) {
  const played = fixtures.filter((f) => f.score).map((f) => ({ h: f.h, a: f.a, hg: f.score[0], ag: f.score[1] })), last = latest(fixtures);
  const within = (gone) => (g) => !gone.some((f) => f.h === g.h && f.a === g.a && g.d > today - 330);
  const chances = (gone, ratings) => {
    const title = new Map(clubs.map((c) => [c, 0])), down = new Map(clubs.map((c) => [c, 0]));
    playOut({ clubs, played: played.filter((g) => !gone.some((f) => f.h === g.h && f.a === g.a)), docked, ratings, runs: RUNS, seed: SEED,
      each: (order) => { title.set(clubs[order[0]], title.get(clubs[order[0]]) + 1); for (const i of order.slice(-3)) down.set(clubs[i], down.get(clubs[i]) + 1); } });
    const in100 = (m, c) => Math.round((m.get(c) / RUNS) * 100);
    return { title: (c) => in100(title, c), down: (c) => in100(down, c) };
  };
  const ratings = fit(games, today), then = fit(games.filter(within(last.matches)), today), after = chances([], ratings), before = chances(last.matches, then);
  const saved = new Map((old?.season === season ? old.matches : []).map((m) => [`${m.h}|${m.a}`, m]));

  const matches = last.matches.map((f) => {
    const mine = saved.get(`${id(f.h)}|${id(f.a)}`), said = mine?.at ? mine : predict(then, f.h, f.a), without = chances([f], fit(games.filter(within([f])), today)), moved = [];
    for (const c of [f.h, f.a]) for (const kind of ['title', 'down']) { const a = without[kind](c), b = after[kind](c); if (a !== b && Math.max(a, b) > 1) moved.push([kind, id(c), a, b]); }
    return { d: f.date, h: id(f.h), a: id(f.a), g: f.score, p: said.p, s: said.s, at: mine?.at || null, moved, ...extra(f) };
  });
  const chance = (m) => m.p[m.g[0] > m.g[1] ? 0 : m.g[0] === m.g[1] ? 1 : 2];
  const swing = (kind) => clubs.map((c) => [id(c), before[kind](c), after[kind](c)]).filter((x) => x[1] !== x[2] && Math.max(x[1], x[2]) > 1).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 6);
  const round = { week: last.week, matches, surprise: matches.reduce((b, m, i) => (chance(m) < chance(matches[b]) ? i : b), 0), title: swing('title'), down: swing('down'),
    missing: fixtures.filter((f) => f.week === last.week && !f.score).map((f) => [id(f.h), id(f.a), f.date]) };

  const list = fixtures.map((f) => {
    const mine = saved.get(`${id(f.h)}|${id(f.a)}`), open = !f.score && Date.parse(f.kick) - now > HOLD, base = { w: f.week, k: f.kick, tbc: f.tbc ? 1 : 0, h: id(f.h), a: id(f.a) };
    if (open) return { ...base, ...predict(ratings, f.h, f.a), at: new Date(now).toISOString() };
    // A match moved to an earlier day can turn a saved prediction into one made too late.
    const at = mine?.at && Date.parse(mine.at) < Date.parse(f.kick) && mine.at.slice(0, 10) <= f.date ? mine.at : null;
    if (mine) return { ...mine, w: f.week, at, ...(f.score && { g: f.score }) };
    return f.score ? null : { ...base, ...predict(ratings, f.h, f.a), at: null }; // too late to count, still worth showing
  }).filter(Boolean).sort((x, y) => x.k.localeCompare(y.k) || x.h - y.h);
  return { round, predictions: { season, matches: list } };
}
