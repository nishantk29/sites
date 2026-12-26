// Players, goals, managers and referees. Every goal has a named scorer from 2010/11 on; career totals of scorers who began
// before that are kept by hand (scripts/known.mjs) and marked `kept`.
import { createRoles } from './roles.js';

export const EVENTS_FROM = 2010;
export const BANDS = ['1 to 15', '16 to 30', '31 to 45', '46 to 60', '61 to 75', '76 to 90'];
export const band = (min) => Math.min(5, Math.max(0, Math.floor((min - 1) / 15)));

export function createPeople(raw, L) {
  const { players, managers, refs, boots } = raw, goals = {}, byPlayer = new Map(), byGame = new Map();
  for (const s of Object.keys(raw.goals).map(Number)) {
    const f = raw.goals[s];
    goals[s] = Array.from({ length: f.length / 5 }, (_, i) => {
      const [m, min, side, p, kind] = f.slice(i * 5, i * 5 + 5), g = L.games[s][m];
      return { s, g, min, side, p, kind, team: side ? g.a : g.h, vs: side ? g.h : g.a };
    });
    for (const x of goals[s]) {
      const k = `${s}|${x.g.i}`;
      (byGame.get(k) || byGame.set(k, []).get(k)).push(x);
      if (x.p >= 0 && x.kind !== 2) (byPlayer.get(x.p) || byPlayer.set(x.p, []).get(x.p)).push(x);
    }
  }
  for (const list of byGame.values()) list.sort((a, b) => a.min - b.min);
  const all = Object.values(goals).flat();
  const scored = (p, { from = 0, to = 9999, team } = {}) => (byPlayer.get(p) || []).filter((g) => g.s >= from && g.s <= to && (team === undefined || g.team === team));
  const spells = (p, { from = 0, to = 9999, team } = {}) => (players[p].s || []).filter((x) => x[0] >= from && x[0] <= to && (team === undefined || x[1] === team));
  const sum = (p, i, opt) => spells(p, opt).reduce((n, x) => n + x[i], 0);
  const firstSeason = (p) => Math.min(...(players[p].s || []).map((x) => x[0]));
  // started before 2010 and not in the hand-kept list: the career total is not known
  const partial = (p) => !players[p].t && !players[p].s ? true : !players[p].t && firstSeason(p) === EVENTS_FROM;
  const career = (p) => (players[p].t ? { goals: players[p].t[0], apps: players[p].t[1], kept: true } : { goals: scored(p).length, apps: sum(p, 2), partial: partial(p) });
  const matchesWith = (p, n, opt) => {
    const c = new Map();
    for (const g of scored(p, opt)) { const k = `${g.s}|${g.g.i}`; c.set(k, (c.get(k) || 0) + 1); }
    return [...c].filter((x) => x[1] >= n).map(([k, k2]) => ({ g: L.games[k.split('|')[0]][k.split('|')[1]], n: k2 }));
  };
  const line = (p, opt) => {
    const g = scored(p, opt), mins = sum(p, 4, opt), pens = g.filter((x) => x.kind === 1).length;
    return { goals: g.length, pens, apps: sum(p, 2, opt), mins, per90: mins ? (g.length * 90) / mins : 0, open90: mins ? ((g.length - pens) * 90) / mins : 0, yellow: sum(p, 5, opt), red: sum(p, 6, opt), hats: matchesWith(p, 3, opt).length, late: g.filter((x) => x.min > 75).length };
  };
  // the leading scorers of any stretch of seasons
  function scorers({ from = EVENTS_FROM, to = L.now, team } = {}, value = (l) => l.length) {
    const out = [];
    for (const p of byPlayer.keys()) { const l = scored(p, { from, to, team }); if (l.length) out.push({ p, n: value(l, p) }); }
    return out.sort((a, b) => b.n - a.n || players[a.p].n.localeCompare(players[b.p].n));
  }
  const allTime = () => players.map((_, p) => ({ p, n: career(p).goals })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const boot = (s) => {
    const kept = boots.find((b) => b[0] === s);
    if (kept) return { n: kept[1], who: kept[2] };
    if (!goals[s] || s >= L.now) return null;
    const top = scorers({ from: s, to: s });
    return { n: top[0].n, who: top.filter((x) => x.n === top[0].n).map((x) => x.p) };
  };
  const events = (g) => byGame.get(`${g.s}|${g.i}`) || [];
  const clubOf = (p) => (players[p].s || []).at(-1)?.[1];
  const roles = createRoles({ players, form: raw.form, line });
  return { roles, raw, players, managers, refs, refTeams: raw.refTeams, stats: raw.stats, boots, goals, all, scored, spells, sum, career, line, scorers, allTime, boot, events, matchesWith, clubOf, firstSeason, partial };
}
