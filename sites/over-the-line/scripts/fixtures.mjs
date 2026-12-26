// This season's 380 Premier League matches: the dates come from one source (weekly), the scores from the other (nightly).
import { join } from 'node:path';
import { readCsv } from './csv.mjs';
import { club } from './known.mjs';

export function fixturesOf(raw, season) {
  const scores = new Map(readCsv(join(raw, 'results/League_Results_Additional.csv')).filter((r) => r.Tier === '1' && r.Expunged !== '1' && +r.Season.slice(0, 4) === season)
    .map((r) => [`${club(r.HomeTeam)}|${club(r.AwayTeam)}`, { date: r.Date, score: [+r.hGoal, +r.aGoal] }]));
  const list = readCsv(join(raw, 'nightly/matches.csv')).filter((r) => r.competition === 'Premier League' && +r.season === season).map((r) => {
    const h = club(r.home), a = club(r.away), got = scores.get(`${h}|${a}`);
    return { week: +r.matchweek, kick: r.kickoff_utc, date: got?.date || r.date_uk, tbc: r.time_to_be_confirmed === 'true', h, a, score: got?.score || null };
  });
  if (list.length !== 380) throw new Error(`${list.length} fixtures, not 380`);
  if (list.filter((f) => f.score).length !== scores.size) throw new Error('the two sources name a match differently');
  return list;
}
