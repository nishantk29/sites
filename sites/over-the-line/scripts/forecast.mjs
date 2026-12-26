// The rest of this season, played out 10,000 times (public/js/model.js has the arithmetic, scripts/backtest.mjs its record).
import { fit, playOut, poisson, normal, rng, SETTINGS } from '../public/js/model.js';

const RUNS = 10000, SEED = 1886;
const permille = (n) => Math.round((n / RUNS) * 1000);

// the matches the ratings are fitted to, and the day they are fitted for
export function fitted({ results, club, through }) {
  const today = Date.parse(through) / 864e5 + 1;
  return { today, games: results.filter((r) => +r.Tier <= 2).map((r) => ({ d: Date.parse(r.Date) / 864e5, h: club(r.HomeTeam), a: club(r.AwayTeam), hg: +r.hGoal, ag: +r.aGoal })).filter((g) => g.d > today - 1095) };
}

export function forecast({ results, teams, club, matches, docked, now, through, goals, players }) {
  const { today, games } = fitted({ results, club, through });
  const ratings = fit(games, today);
  const M = matches[now], ids = [...new Set(M.filter((_, i) => i % 8 === 1 || i % 8 === 2))].sort((a, b) => a - b), clubs = ids.map((i) => teams[i]);
  const played = [];
  for (let i = 0; i < M.length; i += 8) played.push({ h: teams[M[i + 1]], a: teams[M[i + 2]], hg: M[i + 3], ag: M[i + 4] });
  const lost = Object.fromEntries(docked.filter((d) => d[0] === now).map((d) => [teams[d[1]], d[2]]));
  const n = clubs.length, pos = clubs.map(() => Array(n).fill(0)), pts = clubs.map(() => ({})), above = clubs.map(() => Array(n).fill(0));
  playOut({ clubs, played, docked: lost, ratings, runs: RUNS, seed: SEED, each: (order, points) => {
    order.forEach((c, p) => { pos[c][p]++; pts[c][points[c]] = (pts[c][points[c]] || 0) + 1; for (let q = p + 1; q < n; q++) above[c][order[q]]++; });
  } });
  const spread = (h) => { const k = Object.keys(h).map(Number), lo = Math.min(...k), hi = Math.max(...k); return [lo, Array.from({ length: hi - lo + 1 }, (_, i) => permille(h[lo + i] || 0))]; };
  return {
    through, season: now, runs: RUNS, teams: ids,
    pos: pos.map((p) => p.map(permille)), pts: pts.map(spread), above: above.map((r) => r.map(permille)),
    base: ratings.base, home: ratings.home, att: clubs.map((c) => ratings.att.get(c)), def: clubs.map((c) => ratings.def.get(c)), // unrounded, so /simulations/ replays exactly these seasons
    boot: goldenBoot({ now, ids, M, goals, players }),
  };
}

// Each scorer keeps scoring at a rate learned from this season and the two before it, for the share of minutes they have been playing.
function goldenBoot({ now, ids, M, goals, players }) {
  const gamesOf = Object.fromEntries(ids.map((i) => [i, 0]));
  for (let i = 0; i < M.length; i += 8) { gamesOf[M[i + 1]]++; gamesOf[M[i + 2]]++; }
  const tally = (s) => { const t = new Map(); for (let i = 0; i < (goals[s] || []).length; i += 5) if (goals[s][i + 4] !== 2) t.set(goals[s][i + 3], (t.get(goals[s][i + 3]) || 0) + 1); return t; };
  const t = [now, now - 1, now - 2].map(tally), weight = [1, 0.6, 0.35];
  const men = [];
  players.forEach((p, id) => {
    const cur = (p.s || []).filter((s) => s[0] === now);
    if (!cur.length || (p.p !== 'F' && p.p !== 'M')) return;
    const mins = (s) => (p.s || []).filter((x) => x[0] === s).reduce((a, x) => a + x[4], 0);
    const team = cur.at(-1)[1], g = t[0].get(id) || 0, share = mins(now) / (90 * gamesOf[team]);
    let w = 0, m = 0;
    weight.forEach((k, i) => { w += k * (t[i].get(id) || 0); m += k * mins(now - i) / 90; });
    const usual = p.p === 'F' ? 0.35 : 0.15, rate = (w + 8 * usual) / (m + 8); // eight matches' worth of an ordinary player in that position
    men.push({ id, g, mean: rate * share * (38 - gamesOf[team]) });
  });
  men.sort((a, b) => b.g + b.mean - a.g - a.mean);
  const field = men.slice(0, 40), r = rng(SEED + 1), won = field.map(() => 0), ends = field.map(() => ({}));
  for (let k = 0; k < RUNS; k++) {
    // injuries, form and transfers: a wide swing in how much of the rest of the season each player scores through
    const end = field.map((f) => f.g + poisson(r, f.mean * Math.min(1.25, Math.max(0, 1 - Math.abs(normal(r)) * 0.3 + 0.15)))), best = Math.max(...end);
    end.forEach((e, i) => { ends[i][e] = (ends[i][e] || 0) + 1; if (e === best) won[i]++; });
  }
  return field.slice(0, 30).map((f, i) => {
    const top = Math.max(...Object.keys(ends[i]).map(Number));
    return [f.id, f.g, permille(won[i]), Array.from({ length: top - f.g + 1 }, (_, k) => permille(ends[i][f.g + k] || 0))];
  });
}
