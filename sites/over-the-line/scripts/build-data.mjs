// Turns the raw CSV files (scripts/sources.mjs) into the three small files the pages load:
//   public/data/league.json    clubs, every Premier League match since 1992, points deductions
//   public/data/people.json    players, their goals and seasons, managers, referees
//   public/data/forecast.json  the rest of this season played out many times (scripts/forecast.mjs)
//   node scripts/build-data.mjs [raw folder, default .raw]
// Everything is a plain fact counted from the two sources. Nothing is typed in by hand here; the few hand-kept facts
// (career totals of players who began before 2010, Golden Boot winners) live in scripts/known.mjs with their source.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv } from './csv.mjs';
import { forecast, fitted } from './forecast.mjs';
import { rounds } from './rounds.mjs';
import { fixturesOf } from './fixtures.mjs';
import { CAREER, BOOTS, club } from './known.mjs';
import { jobOf } from './roles.mjs';
import { identify, inSquad } from './names.mjs';
import { MEASURES } from '../public/js/roles.js';

const here = dirname(fileURLToPath(import.meta.url));
const raw = process.argv[2] || join(here, '../.raw');
const out = join(here, '../public/data');
const FIRST = 1992;
const EVENTS_FROM = 2010; // the first season in which every goal has a named scorer
const need = (ok, what) => { if (!ok) throw new Error(what); };

const yearOf = (season) => +season.slice(0, 4);
const day = (date, season) => Math.round((Date.parse(date) - Date.UTC(season, 7, 1)) / 864e5); // days since 1 August

// ---- matches ----------------------------------------------------------------------------------------------------------
const results = readCsv(join(raw, 'results/League_Results_Additional.csv')).filter((r) => r.Expunged !== '1');
const top = results.filter((r) => r.Tier === '1' && yearOf(r.Season) >= FIRST);
const teams = [...new Set(top.map((r) => club(r.HomeTeam)))].sort();
const teamId = Object.fromEntries(teams.map((t, i) => [t, i]));
const seasons = [...new Set(top.map((r) => yearOf(r.Season)))].sort((a, b) => a - b);
const half = new Map(); // half-time scores and referees, 2010 on
for (const r of [...readCsv(join(raw, 'nightly/results-archive.csv')), ...readCsv(join(raw, 'nightly/matches.csv'))]) {
  if (r.competition === 'Premier League' && r.half_time_home !== '') half.set(`${r.season}|${club(r.home)}|${club(r.away)}`, r);
}
const bySeason = Object.fromEntries(seasons.map((s) => [s, []]));
for (const r of top) bySeason[yearOf(r.Season)].push(r);
const matches = {}, matchKey = new Map();
for (const s of seasons) {
  bySeason[s].sort((a, b) => a.Date.localeCompare(b.Date) || a.HomeTeam.localeCompare(b.HomeTeam));
  matches[s] = bySeason[s].flatMap((r, i) => {
    const h = club(r.HomeTeam), a = club(r.AwayTeam), ht = half.get(`${s}|${h}|${a}`);
    matchKey.set(`${s}|${h}|${a}`, i);
    if (ht) need(+ht.home_score === +r.hGoal && +ht.away_score === +r.aGoal, `the sources disagree on ${s} ${h} v ${a}`);
    return [day(r.Date, s), teamId[h], teamId[a], +r.hGoal, +r.aGoal, ht ? +ht.half_time_home : -1, ht ? +ht.half_time_away : -1,
      r.Attendance === '' ? -1 : +r.Attendance];
  });
  const n = matches[s].length / 8, full = s < 1995 ? 462 : 380;
  need(s === seasons.at(-1) ? n <= full : n === full, `${s} has ${n} matches`);
}
const docked = readCsv(join(raw, 'results/Club_Points_Adjustments.csv'))
  .filter((r) => yearOf(r.Season) >= FIRST && matches[yearOf(r.Season)] && bySeason[yearOf(r.Season)].some((m) => m.HomeTeam === r.Team))
  .map((r) => [yearOf(r.Season), teamId[club(r.Team)], +r.Pts_deducted]);

// champions of the old First Division, so that "never won the league" can be answered for all of league history
const champions = readCsv(join(raw, 'results/Club_Honours.csv'))
  .filter((r) => r.HonourType === 'LEAGUE_CHAMPIONSHIP' && r.Tier === '1' && r.GeographicalScope === 'NATIONAL' && yearOf(r.Season) < FIRST)
  .map((r) => [yearOf(r.Season), club(r.Club)]).sort((a, b) => a[0] - b[0]);
need(champions.length === 93, `${champions.length} champions before 1992, not 93`);

// ---- players and goals ------------------------------------------------------------------------------------------------
const squads = readCsv(join(raw, 'nightly/squads.csv'));
const players = [], pid = new Map(), clubPlayer = new Map(), nameIds = new Map();
const add = (key, name) => {
  if (!pid.has(key)) {
    pid.set(key, players.length);
    players.push({ n: name });
    nameIds.set(name, [...(nameIds.get(name) || []), players.length - 1]);
  }
  return pid.get(key);
};
for (const r of squads) clubPlayer.set(`${r.season}|${club(r.club)}|${r.player}`, add(identify(r), r.player));

const nightlyGoals = readCsv(join(raw, 'nightly/goals.csv')).filter((g) => g.competition === 'Premier League');
const goalsOf = new Map(); // match -> goals, from the source that names every scorer
for (const g of nightlyGoals) {
  const home = g.venue === 'home', key = `${g.season}|${club(home ? g.club : g.opponent)}|${club(home ? g.opponent : g.club)}`;
  if (!goalsOf.has(key)) goalsOf.set(key, []);
  goalsOf.get(key).push(g);
}
// The older source writes full legal names. Where both name the same goal (same match, side and minute), learn the everyday name.
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const older = (r) => ['h', 'a'].flatMap((k) => {
  const n = +r[`${k}Goal`], S = r[`${k}Scorer`].split(';').map(tidy), M = r[`${k}ScorerMins`].split(';');
  const named = S.length === n && S.every(Boolean);
  return Array.from({ length: n }, (_, i) => {
    const who = named || i < S.length ? S[i] || '' : '';
    return { side: k === 'h' ? 0 : 1, og: / \(?OG\)?$/.test(who), who: who.replace(/ \(?OG\)?$/, '').replace(/^-$/, ''), min: M.length === n || i < M.length ? parseInt(M[i], 10) || 0 : 0 };
  });
});
const votes = new Map();
for (const s of seasons.filter((x) => x >= EVENTS_FROM)) for (const r of bySeason[s]) {
  const g = goalsOf.get(`${s}|${club(r.HomeTeam)}|${club(r.AwayTeam)}`);
  if (!g) continue;
  for (const o of older(r)) {
    const same = g.filter((x) => (x.venue === 'home') === (o.side === 0) && Math.min(90, +x.minute) === Math.min(90, o.min));
    if (same.length !== 1 || !o.who || o.og) continue;
    const v = votes.get(o.who) || votes.set(o.who, new Map()).get(o.who);
    const id = clubPlayer.get(`${s}|${club(same[0].club)}|${same[0].scorer}`);
    if (id !== undefined) v.set(id, (v.get(id) || 0) + 1);
  }
}
const everyday = (who) => {
  const v = votes.get(who), best = v && [...v].sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : undefined;
};
const squadOf = new Map(); // season|club -> names
for (const r of squads) { const k = `${r.season}|${club(r.club)}`; squadOf.set(k, [...(squadOf.get(k) || []), r.player]); }
// A first goal of the season can arrive before the weekly file that would teach us the scorer's everyday name.
const newcomer = (s, team, who) => clubPlayer.get(`${s}|${team}|${inSquad(who, squadOf.get(`${s}|${team}`) || [])}`);
const kinds = { goal: 0, penalty: 1, 'own goal': 2 };
const goals = {};
let unnamed = 0;
for (const s of seasons.filter((x) => x >= EVENTS_FROM)) {
  goals[s] = [];
  bySeason[s].forEach((r, i) => {
    const h = club(r.HomeTeam), a = club(r.AwayTeam), g = goalsOf.get(`${s}|${h}|${a}`);
    if (g) {
      for (const x of g) {
        const side = x.venue === 'home' ? 0 : 1, og = x.goal_kind === 'own goal';
        const scorerClub = og ? club(x.opponent) : club(x.club);
        const id = clubPlayer.get(`${s}|${scorerClub}|${x.scorer}`);
        need(id !== undefined, `${s}: no squad entry for ${x.scorer} (${scorerClub})`);
        goals[s].push(i, +x.minute, side, id, kinds[x.goal_kind]);
      }
      return;
    }
    for (const o of older(r)) {
      const id = everyday(o.who) ?? newcomer(s, (o.side === 0) !== o.og ? h : a, o.who) ?? -1; // a goal whose scorer cannot be matched still counts for the club
      if (id < 0) unnamed++;
      goals[s].push(i, o.min, o.side, id, o.og ? 2 : 0);
    }
  });
  need(goals[s].length / 5 === bySeason[s].reduce((n, r) => n + +r.hGoal + +r.aGoal, 0), `${s}: goals do not add up`);
}

// player seasons, 2010 on: [season, club, appearances, starts, minutes, yellow cards, red cards]
const pos = { Goalkeeper: 'G', Defender: 'D', Midfielder: 'M', Forward: 'F' };
for (const r of squads) {
  if (!+r.appearances) continue;
  const p = players[pid.get(identify(r))];
  p.p = pos[r.player_position] || p.p;
  if (r.nationality) p.c = r.nationality;
  (p.s ||= []).push([+r.season, teamId[club(r.club)], +r.appearances, +r.starts, +r.minutes, +r.yellow_cards, +r.red_cards]);
}
for (const p of players) if (p.n === 'Rodrigo' && p.s?.some((x) => teams[x[1]] === 'Manchester City')) p.n = 'Rodri'; // two players share the name
for (const c of CAREER) { // career totals that began before the scorers' record does
  const ids = nameIds.get(c.name);
  need(!ids || ids.length === 1, `known.mjs: ${c.name} matches ${ids?.length} players`);
  players[ids ? ids[0] : add(`old:${c.name}`, c.name)].t = [c.goals, c.apps];
}
const boots = BOOTS.map(([s, n, names]) => [s, n, names.map((x) => nameIds.get(x)?.[0] ?? add(`old:${x}`, x))]);

// shot quality this season, and where each regular ranks among players in the same position
const now = seasons.at(-1);
for (const r of readCsv(join(raw, 'nightly/player-xg.csv'))) {
  if (r.competition !== 'Premier League') continue;
  const id = clubPlayer.get(`${now}|${club(r.club)}|${r.player}`);
  if (id !== undefined) players[id].x = +r.model_xg;
}
const STATS = ['goals', 'expectedGoals', 'totalShots', 'goalConversion', 'goalAssists', 'expectedAssists', 'bigChanceCreated', 'successfulDribbles',
  'totalTouchesInOppositionBox', 'finalThirdEntries', 'penAreaEntries', 'passAccuracy', 'totalPasses', 'tacklesWon', 'interceptions', 'recoveries',
  'aerialsWonPct', 'duelsWonPct', 'savePct', 'goalsPrevented'];
const regular = new Map(); // player -> { position, minutes, rank among the same position, rank among everyone }
for (const r of readCsv(join(raw, 'nightly/player-percentiles.csv'))) {
  if (r.competition !== 'Premier League' || +r.season !== now) continue;
  const id = clubPlayer.get(`${now}|${club(r.club)}|${r.player}`), i = STATS.indexOf(r.stat_key);
  if (id === undefined) continue;
  const m = regular.get(id) || regular.set(id, { position: r.player_position, minutes: +r.minutes, same: {}, all: {} }).get(id);
  m.same[r.stat_key] = +r.percentile_position; m.all[r.stat_key] = +r.percentile_all;
  if (i < 0) continue;
  (players[id].r ||= Array(STATS.length).fill(-1))[i] = Math.round(+r.percentile_position);
}

// the job each regular does and their rank for every measure the comparisons use, in tenths. Keepers are ranked among keepers.
for (const [id, m] of regular) {
  const from = m.position === 'Goalkeeper' ? m.same : m.all, job = jobOf(m.position, m.same);
  players[id].o = [job, m.minutes, ...Object.keys(MEASURES).map((k) => (from[k] === undefined ? -1 : Math.round(from[k] * 10)))];
}
const weekly = readCsv(join(raw, 'nightly/player-match-xg.csv')).filter((r) => r.competition === 'Premier League' && +r.season === now);
const form = { through: weekly.map((r) => r.date_uk).sort().at(-1), min: Math.round(Math.max(...weekly.map((r) => +r.matchweek)) * 90 * 0.3) };
need(regular.size > 150 || Object.keys(matches[now]).length < 400, `only ${regular.size} regulars`);

// ---- managers and referees --------------------------------------------------------------------------------------------
const managers = readCsv(join(raw, 'nightly/manager-spells.csv')).filter((m) => teamId[club(m.club)] !== undefined && m.source === 'official match sheets')
  .map((m) => [m.manager, teamId[club(m.club)], m.first_match, m.last_match, m.current === 'true' ? 1 : 0, +m.matches, +m.won, +m.drawn, +m.lost, +m.goals_for, +m.goals_against, +m.model_expected_points_per_match || 0]);
const refs = readCsv(join(raw, 'nightly/referees.csv')).filter((r) => r.competition === 'Premier League' && r.season === '0' && +r.matches >= 15)
  .map((r) => [r.referee, +r.matches, +r.yellow_cards, +r.red_cards, +r.penalties, +r.home_wins, +r.draws, +r.away_wins, +r.matches_with_cards_data]);
const refTeams = {};
for (const r of readCsv(join(raw, 'nightly/referee-clubs.csv'))) {
  const i = refs.findIndex((x) => x[0] === r.referee);
  if (i < 0 || teamId[club(r.club)] === undefined || !/Premier League/.test(r.competitions)) continue;
  (refTeams[i] ||= []).push([teamId[club(r.club)], +r.matches, +r.club_won, +r.club_drawn, +r.club_lost, r.competitions === 'Premier League' ? 1 : 0]);
}

// ---- write ------------------------------------------------------------------------------------------------------------
const through = top.map((r) => r.Date).sort().at(-1);
mkdirSync(out, { recursive: true });
const write = (f, data) => { const s = JSON.stringify(data); writeFileSync(join(out, f), s); console.log(f, Math.round(s.length / 1024), 'KB'); };
// Players never leave the record. If many do, a source has changed its shape, and the live site keeps what it has.
const before = existsSync(join(out, 'people.json')) ? JSON.parse(readFileSync(join(out, 'people.json'), 'utf8')).players.length : 0;
need(players.length >= before * 0.99, `${players.length} players where there were ${before}`);
write('league.json', { through, teams, seasons, matches, docked, champions });
write('people.json', { through, form, stats: STATS, players, goals, managers, refs, refTeams, boots });
write('forecast.json', forecast({ results, teams, club, matches, docked, now, through, goals, players }));

// ---- the latest round, and a prediction for every match still to play ---------------------------------------------------
const fixtures = fixturesOf(raw, now), file = join(out, 'predictions.json');
const shots = new Map(readCsv(join(raw, 'nightly/match-xg.csv')).filter((r) => r.competition === 'Premier League' && +r.season === now).map((r) => [`${club(r.home)}|${club(r.away)}`, [+r.home_model_xg, +r.away_model_xg]]));
const scorers = (f) => { // [side, name, minute, 0 goal 1 penalty 2 own goal]
  const at = matchKey.get(`${now}|${f.h}|${f.a}`), list = []; for (let i = 0; i < goals[now].length; i += 5) if (goals[now][i] === at) list.push([goals[now][i + 2], players[goals[now][i + 3]]?.n || '', goals[now][i + 1], goals[now][i + 4]]);
  return list.sort((x, y) => x[2] - y[2]);
};
const inPlay = [...new Set(fixtures.flatMap((f) => [f.h, f.a]))].sort((x, y) => teamId[x] - teamId[y]);
const { round, predictions } = rounds({ ...fitted({ results, club, through }), fixtures, clubs: inPlay, docked: Object.fromEntries(docked.filter((d) => d[0] === now).map((d) => [teams[d[1]], d[2]])),
  now: Date.now(), old: existsSync(file) ? JSON.parse(readFileSync(file)) : null, season: now, id: (c) => teamId[c], extra: (f) => ({ who: scorers(f), xg: shots.get(`${f.h}|${f.a}`) }) });
write('round.json', { through, season: now, teams, ...round });
write('predictions.json', predictions);
console.log(`${seasons.length} seasons, ${top.length} matches, ${players.length} players, ${unnamed} goals with no scorer on record, through ${through}`);
