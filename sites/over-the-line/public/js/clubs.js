// Claims about clubs: titles, relegation, runs, records, head to heads, managers, referees and season totals.
import { answer, byFact, count, cap, sn, nth, pct, fix, times, list, range } from './tools.js';
import { tally } from './league.js';
import { EVENTS_FROM, BANDS, band } from './people.js';

// What can be counted for a club in a season. good: 1 if more is better, -1 if less is. from: first season it is known.
const goalsFor = (P, s, t, ok = () => true) => (P.goals[s] || []).filter((g) => g.team === t && ok(g)).length;
const cards = (P, s, t, i) => P.players.reduce((n, p) => n + (p.s || []).reduce((m, x) => m + (x[0] === s && x[1] === t ? x[i] : 0), 0), 0);
export const METRICS = [
  { id: 'pens', re: /\b(penalt\w+|pens)\b/, of: 'penalties scored', one: 'penalty scored', good: 1, from: EVENTS_FROM, f: (L, P, s, t) => goalsFor(P, s, t, (g) => g.kind === 1), tag: 'Counts penalties scored. Missed ones are not in the data.' },
  { id: 'own', re: /\bown goals?\b/, of: 'own goals', one: 'own goal', good: -1, from: EVENTS_FROM, f: (L, P, s, t) => (P.goals[s] || []).filter((g) => g.kind === 2 && g.vs === t).length },
  { id: 'red', re: /\b(red cards?|reds|sent off|sendings? off|sending offs)\b/, of: 'red cards', one: 'red card', good: -1, from: EVENTS_FROM, f: (L, P, s, t) => cards(P, s, t, 6), cards: true },
  { id: 'yellow', re: /\b(yellow cards?|yellows|booked|bookings|dirt\w+|cards?|discipline|fouls?|aggressive)\b/, of: 'yellow cards', one: 'yellow card', good: -1, from: EVENTS_FROM, f: (L, P, s, t) => cards(P, s, t, 5), cards: true },
  { id: 'late', re: /\b(late goals?|last minute|late winners?|stoppage time|injury time|added time|fergie time|late on|score late|final 15)\b/, of: 'goals after the 75th minute', one: 'goal after the 75th minute', good: 1, from: EVENTS_FROM, f: (L, P, s, t) => goalsFor(P, s, t, (g) => g.min > 75), minutes: true },
  { id: 'cs', re: /\b(clean sheets?|shut ?outs?)\b/, of: 'clean sheets', one: 'clean sheet', good: 1, k: 'cs', term: 'clean sheet' },
  { id: 'gd', re: /\bgoal difference\b/, of: 'goal difference', one: 'goal difference', good: 1, k: 'gd', term: 'goal difference' },
  { id: 'homepts', re: /\b(home form|home record|at home)\b/, of: 'points at home', one: 'point at home', good: 1, side: 'home', k: 'pts' },
  { id: 'awaypts', re: /\b(away form|away record|away from home|on the road|travell?\w*|away days?|away)\b/, of: 'points away', one: 'point away', good: 1, side: 'away', k: 'pts' },
  { id: 'blank', re: /\b(fail(ed|s)? to score|blanks?|not scored|without scoring|goalless)\b/, of: 'matches without scoring', one: 'match without scoring', good: -1, k: 'blank' },
  { id: 'ga', re: /\b(conced\w*|defen[cs]e|defen[cs]ive|defending|defensively|let in|leak\w*|goals against|back 4|back line)\b/, of: 'goals conceded', one: 'goal conceded', good: -1, k: 'ga' },
  { id: 'gf', re: /\b(goals?|attack\w*|scor\w+|firepower|free scoring)\b/, of: 'goals', one: 'goal', good: 1, k: 'gf' },
  { id: 'draws', re: /\b(draws?|drawn|drew|drawing)\b/, of: 'draws', one: 'draw', good: 0, k: 'd' },
  { id: 'losses', re: /\b(loss\w*|lost|defeats?|lose|losing|beaten)\b/, of: 'defeats', one: 'defeat', good: -1, k: 'l' },
  { id: 'wins', re: /\b(wins?|won|victories|winning)\b/, of: 'wins', one: 'win', good: 1, k: 'w' },
  { id: 'pts', re: /\b(points?|table|form|team|side|club)\b/, of: 'points', one: 'point', good: 1, k: 'pts', term: 'points' },
];
const MAX = /\b(most|highest|best|biggest|strongest|top|greatest|record|leads?|leading|more than any\w*|dirtiest|finest|deadliest)\b/, MIN = /\b(fewest|least|lowest|worst|weakest|poorest|smallest|tightest|meanest|leakiest)\b/;
const GOODWORD = /\b(best|strongest|greatest|tightest|meanest|finest|top)\b/, BADWORD = /\b(worst|weakest|poorest|leakiest|dirtiest)\b/;

export function club(ctx) {
  const boss = ctx.c.bosses.length || /\b(bounce|sack\w*|new manager)\b/.test(ctx.c.t) ? managers(ctx) : null;
  return boss || blown(ctx) || start(ctx) || titles(ctx) || relegated(ctx) || places(ctx) || runs(ctx) || records(ctx) || managers(ctx) || referees(ctx) || versus(ctx) || metric(ctx) || better(ctx);
}

const strip = (L, ids, title, extra) => ({ type: 'seasons', title, teams: ids, ...extra });

function titles({ c, L, N }) {
  const t = c.t;
  if (/\bshock|surprise|upset|miracle\b/.test(t) || /\bunbeaten|undefeated|without losing\b|invincible/.test(t)) return null;
  const about = (/\b(titles?|champions?|championships?)\b/.test(t) && !/champions league/.test(t)) || /\b(won|win|wins|winners?|winning)\b.{0,20}\b(league|premier league|it all)\b/.test(t);
  if (!about || /\bpoints?\b|\bgoals?\b/.test(t)) return null;
  const board = L.teams.map((_, i) => ({ t: i, n: L.titles(i).length })).filter((x) => x.n).sort((a, b) => b.n - a.n), chart = { type: 'rank', title: 'Premier League titles', rows: board.map((x) => ({ t: x.t, n: x.n, hi: c.clubs.includes(x.t) })), unit: 'titles' };
  const a = c.clubs[0], sc = c.scope, any = (i) => L.titles(i).length + L.oldTitles(i).length, oldChart = (i) => ({ type: 'years', title: `Every league title ${N(i)} have won`, old: L.oldTitles(i), pl: L.titles(i) });
  if (a === undefined) {
    const back = /\b(back to back|in a row|consecutive|retain\w*|defend\w*|again)\b/.test(t);
    if (back) {
      const r = L.done.slice(1).map((s) => ({ s, t: L.champion(s), yes: L.champion(s) === L.champion(s - 1) })), n = r.filter((x) => x.yes).length;
      return answer({ kind: 'titles', verdict: /\b(nobody|never|no one|impossible|cant)\b/.test(t) ? 'no' : 'depends', x: n / r.length, say: `The champions kept the title in ${n} of ${r.length} seasons.`, read: 'The champions win the league again the next year.', charts: [{ type: 'tally', title: 'Did last year’s champions win again?', items: r, yes: 'Won again', no: 'New champion' }], tries: ['Man City won 4 titles in a row', 'Arsenal will win the league'] });
    }
    return null;
  }
  const mine = L.titles(a), old = L.oldTitles(a), many = c.clubs.length > 1;
  const era = /\bpremier league\b/.test(t) && !/\bleague title|english league\b/.test(t.replace(/premier league/g, '')), inRange = (sc.kind === 'range' || sc.kind === 'season' || sc.kind === 'year');
  if (many && /\b(more|fewer|less|than|as many)\b/.test(t)) {
    const b = c.clubs[1], less = /\b(fewer|less)\b/.test(t), pl = [mine.length, L.titles(b).length], tot = [any(a), any(b)], ok = (x) => (less ? x[0] < x[1] : x[0] > x[1]), same = ok(pl) === ok(tot);
    return answer({ kind: 'titles', verdict: era ? byFact(ok(pl) !== c.neg) : same ? byFact(ok(tot) !== c.neg) : 'depends', say: `${N(a)} have ${count(pl[0], 'Premier League title')} and ${N(b)} have ${pl[1]}. Counting every league title since 1889 it is ${tot[0]} to ${tot[1]}.`, read: `${N(a)} have won ${less ? 'fewer' : 'more'} league titles than ${N(b)}.`, facts: [[2, 'The top division was the First Division until 1992, when it became the Premier League.']], charts: [chart, oldChart(a), oldChart(b)], tries: [`${N(b)} have finished above ${N(a)} more often`, `${N(a)} always beat ${N(b)}`] });
  }
  if (inRange) {
    const hits = [...old, ...mine].filter((s) => s >= sc.asked[0] && s <= sc.asked[1]), since = sc.kind === 'range' && sc.to >= L.now, count1 = c.nums[0];
    let ok = hits.length > 0; if (count1 !== undefined && count1 < 25) ok = hits.length === count1;
    let last = [...old, ...mine].at(-1);
    const alt = sc.kind === 'year' && !hits.length && [...old, ...mine].includes(sc.asked[0] + 1);
    return answer({ kind: 'titles', verdict: byFact(ok !== c.neg), say: hits.length ? `${N(a)} won the league in ${list(hits.map(sn))}.` : last === undefined ? `${N(a)} have never won the league.` : `${N(a)} did not win the league ${sc.kind === 'range' ? `${since ? `since ${sc.asked[0]}` : range(...sc.asked)}` : range(sc.asked[0], sc.asked[0])}.${alt ? ` They did win it the next season, ${sn(sc.asked[0] + 1)}.` : ` Their last title was ${sn(last)}.`}`,
      read: `${N(a)} won the league ${sc.kind === 'range' ? `at least once ${since ? `since ${sc.asked[0]}` : range(...sc.asked)}` : `in ${sn(sc.asked[0])}`}.`, facts: sc.kind === 'season' || sc.kind === 'year' ? (L.games[sc.asked[0]] ? [[1, `${N(L.champion(sc.asked[0]))} won it that season${L.inLeague(sc.asked[0], a) ? `. ${N(a)} finished ${nth(L.row(sc.asked[0], a).pos)}` : ''}.`]] : []) : [], charts: [oldChart(a), strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} will win the league`, `${N(a)} have never been relegated`] });
  }
  const row = t.match(/\b(\d+)\b.{0,18}\b(in a row|consecutive|straight|running)\b/) || (/\bback to back\b/.test(t) && [0, 2]);
  if (row) {
    let best = 0, run = 0, end; for (const s of L.done) { if (L.champion(s) === a) { run++; if (run > best) { best = run; end = s; } } else run = 0; }
    return answer({ kind: 'titles', verdict: byFact((best >= +row[1]) !== c.neg), say: best ? `${N(a)}'s best run of Premier League titles is ${best}${best > 1 ? `, ${range(end - best + 1, end)}` : ''}.` : `${N(a)} have not won the Premier League.`, read: `${N(a)} won at least ${row[1]} Premier League titles in a row.`, charts: [strip(L, [a], `${N(a)} since 1992`), chart], tries: ['Man United have won the most Premier League titles'] });
  }
  if (/\b(most|record|more than any\w*|more titles than any\w*|biggest|successful)\b/.test(t)) {
    const n = mine.length, top = board[0], totals = L.teams.map((_, i) => ({ t: i, n: any(i) })).sort((x, y) => y.n - x.n), topAll = totals.filter((x) => x.n === totals[0].n), first = top.t === a, firstAll = topAll.some((x) => x.t === a);
    return answer({ kind: 'titles', verdict: era ? byFact(first !== c.neg) : first === firstAll ? (firstAll && topAll.length > 1 ? 'depends' : byFact(first !== c.neg)) : 'depends', say: `${N(top.t)} have the most Premier League titles, ${top.n}.${a !== top.t ? ` ${N(a)} have ${n}.` : ''} Counting the old First Division, ${topAll.length > 1 ? `${list(topAll.map((x) => N(x.t)))} are level on ${topAll[0].n}` : `${N(topAll[0].t)} lead with ${topAll[0].n}`}.`, read: `${N(a)} have won more league titles than any other club.`, charts: [chart, oldChart(a), { type: 'rank', title: 'Every league title since 1889', rows: totals.filter((x) => x.n).slice(0, 8).map((x) => ({ ...x, hi: x.t === a })), unit: 'titles', note: 'Counts only clubs that have played in the Premier League.' }], tries: [`${N(a)} will win the league`, 'Liverpool have won more titles than Man United'] });
  }
  const num = c.nums.find((x) => x < 30) ?? (/\bonce\b/.test(t) ? 1 : /\btwice\b/.test(t) ? 2 : undefined), never = /\b(never|havent|hasnt|not|no)\b/.test(t);
  if (num !== undefined && !/\blast\b/.test(t)) {
    const pl = mine.length, all = pl + old.length, atLeast = /\b(at least|more than|over)\b/.test(t), only = /\b(only|just)\b/.test(t), hit = (x) => (/\b(more than|over)\b/.test(t) ? x > num : atLeast ? x >= num : x === num), v = era ? hit(pl) : hit(pl) && hit(all) ? true : hit(pl) || hit(all) ? null : false;
    return answer({ kind: 'titles', verdict: v === null ? 'depends' : byFact(v !== c.neg), say: `${N(a)} have ${pl ? `won the Premier League ${times(pl)}` : 'never won the Premier League'}${old.length ? ` and won the old First Division ${times(old.length)}${pl ? `, ${all} league titles in all` : ''}` : ''}.`, read: `${N(a)} have won ${only ? 'only ' : ''}${count(num, 'league title')}.`, facts: mine.length ? [[1, `Premier League titles: ${list(mine.map(sn))}.`]] : [], charts: [oldChart(a), chart], tries: [`${N(a)} will win the league`] });
  }
  if (never || /\b(ever|has|have|had|once)\b/.test(t) || sc.kind === 'ever' || !c.future) {
    const won = any(a) > 0, wonPl = mine.length > 0, truth = era ? wonPl : won, claim = !never;
    return answer({ kind: 'titles', verdict: byFact(truth === claim), say: !won ? `${N(a)} have never been champions of England.` : wonPl ? `${N(a)} have won ${count(mine.length, 'Premier League title')}, the last in ${sn(mine.at(-1))}.` : `${N(a)} have never won the Premier League, but they won the old First Division in ${list(old.slice(-4).map(sn))}${old.length > 4 ? `, ${old.length} times in all` : ''}.`, read: `${N(a)} have ${claim ? '' : 'never '}won ${era ? 'the Premier League' : 'the league'}.`, terms: ['first division'], facts: [[2, `Their best Premier League finish is ${nth(Math.min(...L.played(a, L.first, L.now - 1).map((s) => L.row(s, a).pos)))}.`]], charts: [oldChart(a), strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} will win the league`, `${N(a)} have never been relegated`] });
  }
  return null;
}

function relegated({ c, L, N }) {
  const t = c.t, a = c.clubs[0];
  if (/\b(ever present|every (?:premier league )?season|always been in|founder members?)\b/.test(t) && !/\bwin|goal|point/.test(t)) {
    const all = L.teams.map((_, i) => i).filter((i) => L.played(i).length === L.seasons.length);
    if (a === undefined) { const n = c.nums[0]; return answer({ kind: 'relegation', verdict: n === undefined ? 'depends' : byFact(n === all.length), say: `${cap(count(all.length, 'club'))} have played in every Premier League season: ${list(all.map(N))}.`, read: 'Clubs that have never missed a Premier League season.', charts: [strip(L, all.slice(0, 2), 'Ever present')], tries: ['Everton have never been relegated'] }); }
    return answer({ kind: 'relegation', verdict: byFact(all.includes(a) !== c.neg), say: `${N(a)} have played in ${L.played(a).length} of the ${L.seasons.length} Premier League seasons.`, read: `${N(a)} have been in every Premier League season.`, facts: [[1, `The ever presents are ${list(all.map(N))}.`]], charts: [strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} will be relegated`] });
  }
  if (a === undefined && /\bnever been relegated\b/.test(t)) {
    const safe = L.teams.map((_, i) => i).filter((i) => !L.done.some((s) => L.down(s).includes(i))), n = c.nums[0];
    return answer({ kind: 'relegation', verdict: n === undefined ? 'depends' : byFact(n === safe.length), say: `${cap(count(safe.length, 'club'))} have never gone down from the Premier League: ${list(safe.map(N))}.`, read: 'Clubs never relegated from the Premier League.', terms: ['relegation'], charts: [strip(L, safe.slice(0, 2), 'Never relegated'), chartDown()], tries: ['Everton have been in every Premier League season'] });
  }
  function chartDown() { return { type: 'rank', title: 'Relegated from the Premier League', rows: L.teams.map((_, i) => ({ t: i, n: L.done.filter((s) => L.down(s).includes(i)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 8), unit: 'times' }; }
  if (a === undefined || !/\brelegat\w*|\bgone down\b|\bwent down\b|\bbeen down\b/.test(t)) return null;
  const downs = L.done.filter((s) => L.down(s).includes(a)), board = L.teams.map((_, i) => ({ t: i, n: L.done.filter((s) => L.down(s).includes(i)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n), chart = { type: 'rank', title: 'Relegated from the Premier League', rows: board.map((x) => ({ ...x, hi: x.t === a })), unit: 'times' };
  const facts = downs.length ? [[1, `They went down in ${list(downs.map(sn))}.`]] : [];
  if (/\b(most|more than any\w*|record)\b/.test(t)) {
    const top = board.filter((x) => x.n === board[0].n), is = top.some((x) => x.t === a);
    return answer({ kind: 'relegation', verdict: is && top.length > 1 ? 'depends' : byFact(is !== c.neg), say: `${list(top.map((x) => N(x.t)))} ${top.length > 1 ? 'have' : 'have'} gone down most, ${board[0].n} times${top.length > 1 ? ' each' : ''}.${is ? '' : ` ${N(a)} have gone down ${times(downs.length)}.`}`, read: `${N(a)} have been relegated from the Premier League more than any other club.`, terms: ['relegation'], facts, charts: [chart, strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} have never won the league`] });
  }
  const sc = c.scope, within = sc.kind === 'season' || sc.kind === 'range' || sc.kind === 'year' ? downs.filter((s) => s >= sc.asked[0] && s <= sc.asked[1]) : downs, num = c.nums[0] ?? (/\btwice\b/.test(t) ? 2 : /\bonce\b/.test(t) ? 1 : undefined), never = /\b(never|havent|hasnt|not|didnt|werent)\b/.test(t);
  const truth = num !== undefined ? within.length === num : within.length > 0;
  return answer({ kind: 'relegation', verdict: byFact(truth !== never), say: `${N(a)} have ${downs.length ? `gone down from the Premier League ${times(downs.length)}` : 'never gone down from the Premier League'}.`, read: `${N(a)} ${never ? 'have never been' : 'have been'} relegated${num !== undefined ? ` ${times(num)}` : ''}.`, terms: ['relegation'], facts: [...facts, [1, 'This counts the Premier League only, from 1992 on.']], charts: [strip(L, [a], `${N(a)} since 1992`), chart], tries: [`${N(a)} will be relegated`, `${N(a)} have never won the league`] });
}

// where a club stands or finished: "Leeds are 5th", "Chelsea have never finished bottom"
function places({ c, L, N }) {
  const t = c.t, a = c.clubs[0], sc = c.scope;
  if (a === undefined || c.clubs.length > 1 || c.players.length || /\bpoints?|goals?|\bmost|best|record|attack|defen[cs]e|clean|scorer\b/.test(t.replace(/\btop scorer\b/, 'scorer'))) return null;
  const top = t.match(/\btop (\d+)\b/), nthM = t.match(/\b(\d+)(?:st|nd|rd|th)\b/), size = 20;
  const z = top ? [1, +top[1], `in the top ${top[1]}`] : nthM ? [+nthM[1], +nthM[1], nth(+nthM[1])] : /\btop half\b/.test(t) ? [1, 10, 'in the top half'] : /\bbottom half\b/.test(t) ? [11, 22, 'in the bottom half'] : /\bbottom (?:3|three)\b|relegation zone/.test(t) ? [18, 22, 'in the bottom three'] : /\bmid ?table\b/.test(t) ? [8, 14, 'between 8th and 14th'] : /\b(second|runners? up)\b/.test(t) ? [2, 2, '2nd'] : /\bthird\b/.test(t) ? [3, 3, '3rd'] : /\b(bottom|last)\b/.test(t) ? [0, 0, 'bottom'] : /\b(top|first|leading the league|lead the league|leaders)\b/.test(t) ? [1, 1, 'top'] : null;
  if (!z || z[1] > 22) return null;
  const hit = (s) => { const n = L.table(s).length, p = L.row(s, a).pos; return z[2] === 'bottom' ? p === n : p >= z[0] && p <= z[1]; };
  const past = /\b(finish\w*|ever|never|came|ended|was|were|since|always|every)\b/.test(t) || (sc.asked && sc.to < L.now);
  if (!past) {
    const r = L.row(L.now, a); if (!r) return null;
    return answer({ kind: 'place', verdict: byFact(hit(L.now) !== c.neg), say: `${N(a)} are ${nth(r.pos)} with ${count(r.pts, 'point')} from ${r.p} matches.`, read: `${N(a)} are ${z[2]} of the Premier League today.`.replace(/(\dth|\dst|\dnd|\drd|half|top \d+|three) of the/, '$1 in the'), terms: ['points'], facts: [[2, `${N(L.table(L.now)[0].t)} are top with ${L.table(L.now)[0].pts}.`]], charts: [{ type: 'table', title: 'The table today', rows: L.table(L.now).map((x) => ({ t: x.t, n: x.pts, p: x.p })), hi: [a] }, strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} will finish in the top ${r.pos < 6 ? 4 : 10}`, `${N(a)} have the best defence in the league`] });
  }
  const ss = L.done.filter((s) => L.inLeague(s, a) && (!sc.asked || (s >= sc.asked[0] && s <= sc.asked[1]))), hits = ss.filter(hit); if (!ss.length) return null;
  const never = /\bnever\b/.test(t), always = /\b(always|every)\b/.test(t), n = c.nums.find((x) => x !== z[0] && x !== z[1] && x < 40);
  const truth = always ? hits.length === ss.length : n !== undefined ? hits.length === n : hits.length > 0;
  return answer({ kind: 'place', verdict: byFact(never ? !hits.length : truth !== c.neg), x: always ? (hits.length / ss.length) * 0.6 + (truth ? 0.4 : 0) : undefined, say: `${N(a)} finished ${z[2]} in ${ss.length === 1 ? (hits.length ? sn(ss[0]) : `none of that season's tables: they were ${nth(L.row(ss[0], a).pos)} in ${sn(ss[0])}`) : `${hits.length || 'none'} of ${ss.length} seasons`}${ss.length > 1 && hits.length ? `, last in ${sn(hits.at(-1))}` : ''}.`.replace(/finished (.+?) in none of that season's tables: they were/, 'did not finish $1. They were'), read: `${N(a)} ${never ? 'have never finished' : always ? 'always finish' : 'finished'} ${z[2]}.`, facts: [[2, 'Finished Premier League seasons only, from 1992 on.']], charts: [strip(L, [a], `${N(a)} since 1992`, z[2] === 'bottom' ? {} : { to: z[1] })], tries: [`${N(a)} will win the league`, `${N(a)} have never been relegated`] });
}

// "Newcastle blew a 12 point lead": the biggest lead a club had on any day of a season it did not win
function blown({ c, L, N }) {
  const t = c.t, a = c.clubs[0];
  if (a === undefined || !/\b(bottl\w*|blew|blow|blown|threw away|throw away|thrown away|collapsed?|chok\w*|points (?:clear|ahead|lead))\b/.test(t) || c.players.length || c.clubs.length > 1) return null;
  const rows = L.played(a, L.first, L.now - 1).filter((s) => L.champion(s) !== a && (!c.scope.asked || (s >= c.scope.asked[0] && s <= c.scope.asked[1]))).map((s) => { let best = { n: -99 }; for (const d of new Set(L.games[s].map((g) => g.d))) { const tb = L.table(s, { until: d }), me = tb.find((r) => r.t === a); if (me.p < 10) continue; const n = me.pts - Math.max(...tb.filter((r) => r.t !== a).map((r) => r.pts)); if (n > best.n) best = { n, d }; } return { s, ...best, pos: L.row(s, a).pos }; }).filter((r) => r.n > 0).sort((x, y) => y.n - x.n);
  const want = c.nums[0], top = rows[0], ok = top && (want === undefined ? top.n >= 5 : top.n >= want), day = (r) => new Date(Date.UTC(r.s, 7, 1) + r.d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return answer({ kind: 'blown', verdict: ok ? byFact(!c.neg) : top && want === undefined ? 'depends' : byFact(c.neg), say: top ? `${N(a)} led the league by ${count(top.n, 'point')} on ${day(top)} in ${sn(top.s)} and finished ${nth(top.pos)}.` : `${N(a)} have not been clear at the top after ten matches and then missed out.`, read: `${N(a)} led the league${want ? ` by ${want} points` : ' by a distance'} and did not win it.`, facts: [[1, 'The lead can include clubs with matches in hand.'], ...(rows.length > 1 ? [[1, `They also led in ${list(rows.slice(1, 6).map((r) => `${sn(r.s)} (by ${r.n})`))} without winning it.`]] : [])], charts: [...(top ? [{ type: 'rank', title: 'Biggest lead in a season they did not win', rows: rows.slice(0, 7).map((r, i) => ({ label: sn(r.s), n: r.n, hi: !i })), unit: 'points' }] : []), strip(L, [a], `${N(a)} since 1992`)], tries: ['The team top at Christmas always wins the league', `${N(a)} will win the league`] });
}

// "the worst start ever": points after the opening matches of a season
function start({ c, L, N }) {
  const t = c.t, a = c.clubs[0];
  if (!/\bstart(?:ed|s)?\b/.test(t) || !/\b(best|worst|record|ever|slowest|fastest)\b/.test(t) || c.players.length) return null;
  const n = c.nums.find((x) => x > 2 && x < 38) || 10, low = /\b(worst|slowest)\b/.test(t), rows = L.seasons.flatMap((s) => L.table(s).map((r) => ({ s, t: r.t, ms: L.list(r.t, { from: s, to: s }).slice(0, n) }))).filter((r) => r.ms.length === n).map((r) => ({ s: r.s, t: r.t, ms: r.ms, n: pts(r.ms), gd: r.ms.reduce((q, m) => q + m.f - m.a, 0) })).sort((x, y) => (low ? x.n - y.n || x.gd - y.gd : y.n - x.n || y.gd - x.gd));
  const best = rows[0], mine = a === undefined ? null : rows.filter((r) => r.t === a && (!c.scope.asked || r.s === c.scope.from))[0]; if (a !== undefined && !mine) return null;
  const truth = mine && mine.n === best.n, ties = rows.filter((r) => r.n === best.n).length;
  return answer({ kind: 'record', verdict: !mine ? 'depends' : truth && ties > 1 ? 'depends' : byFact(truth !== c.neg), say: `The ${low ? 'fewest' : 'most'} points from the first ${n} matches is ${best.n}, by ${list(rows.filter((r) => r.n === best.n).slice(0, 4).map((r) => `${N(r.t)} in ${sn(r.s)}`))}${ties > 4 ? ` and ${ties - 4} more` : ''}.${mine && !truth ? ` ${N(a)}'s ${low ? 'worst' : 'best'} is ${mine.n}, in ${sn(mine.s)}.` : ''}`, read: `The ${low ? 'worst' : 'best'} start to a season, by points after ${n} matches.`, facts: [[1, `Name another number of matches, up to 37, to check a longer or shorter start.`]], charts: [{ type: 'rank', title: `Points after ${n} matches`, rows: rows.slice(0, 7).concat(mine && rows.indexOf(mine) > 6 ? [mine] : []).map((r) => ({ t: r.t, tail: sn(r.s), n: r.n, hi: r === mine })), unit: 'points' }, ...(mine ? [{ type: 'form', title: `${N(a)}, ${sn(mine.s)}: the first ${n}`, ms: mine.ms }] : [])], tries: ['Derby had the lowest points total ever', 'Arsenal went a whole season unbeaten'] });
}

function runs({ c, L, N }) {
  const t = c.t, sc = c.scope;
  const venue = /\b(at home|home)\b/.test(t) ? 'home' : /\baway\b/.test(t) ? 'away' : '';
  let kind = /\b(unbeaten|undefeated|without losing|without (?:a )?(?:loss|defeat)|not lost|havent lost|invincible|unbeatable|never lost at home|never lose at home)\b/.test(t) ? 'unbeaten' : /\bwithout (?:a )?win(?:ning)?\b|\bwinless\b/.test(t) ? 'winless' : /\b(winning (?:run|streak)|(?:wins|won|win).{0,14}(?:in a row|straight|consecutive|on the trot)|consecutive wins|straight wins|win streak)\b/.test(t) ? 'win' : /\b(losing (?:run|streak)|(?:lost|defeats|losses).{0,14}(?:in a row|straight|consecutive|on the trot)|(?:consecutive|straight) (?:defeats|losses))\b/.test(t) ? 'loss' : /\bscored in (?:every|all|\d+)\b/.test(t) ? 'scoring' : /\b(?:havent|hasnt|not) won (?:in|for|any of)\b|\bno wins? in\b/.test(t) && c.nums.length ? 'winless' : '';
  const flipNot = kind === 'winless' && c.neg; if (flipNot) c.neg = false;
  if (!kind || c.clubs.length > 1 || c.bosses.length || c.players.length) return null;
  const a = c.clubs[0], word = { unbeaten: 'without losing', winless: 'without winning', win: 'won in a row', loss: 'lost in a row', scoring: 'scored in' }[kind], where = venue ? ` ${venue === 'home' ? 'home' : 'away'}` : '', m = (n) => count(n, `${venue ? `${venue} ` : ''}match`, `${venue ? `${venue} ` : ''}matches`);
  const phrase = (n) => (kind === 'win' ? `won ${m(n)} in a row` : kind === 'loss' ? `lost ${m(n)} in a row` : kind === 'scoring' ? `scored in ${m(n)} in a row` : `went ${m(n)} ${word}`);
  const years = (r) => `${sn(r.first.s)}${r.last.s !== r.first.s ? ` to ${sn(r.last.s)}` : ''}`;
  const whole = /\b(whole|entire|all|full|a) (?:premier league )?season\b|\bseason (?:unbeaten|undefeated|without losing)\b|invincible|\bunbeaten season\b/.test(t) || (kind === 'unbeaten' && (sc.kind === 'season' || sc.kind === 'year'));
  if (whole && kind === 'unbeaten') {
    const did = L.done.flatMap((s) => L.table(s, venue ? { side: venue } : {}).filter((r) => r.l === 0).map((r) => ({ s, t: r.t, r })));
    if (c.next || (a !== undefined && c.future && sc.kind !== 'season')) {
      if (c.next || a === undefined || !L.inLeague(L.now, a)) return null;
      const r = L.row(L.now, a);
      return answer({ kind: 'runs', verdict: byFact((r.l === 0) !== c.neg), x: r.l ? 0 : 0.3, say: r.l ? `${N(a)} have already lost ${count(r.l, 'match', 'matches')} this season.` : `${N(a)} have not lost yet, after ${r.p} matches.`, read: `${N(a)} go the whole season without losing.`, facts: [[1, 'Only Arsenal in 2003/04 have done it in the Premier League.']], charts: [{ type: 'form', title: `${N(a)} this season`, ms: L.list(a, { from: L.now }) }], tries: [`${N(a)} will win the league`] });
    }
    const only = did.length === 1, inS = a === undefined ? [] : did.filter((d) => d.t === a && (sc.kind === 'open' || sc.kind === 'ever' || (d.s >= sc.asked[0] && d.s <= sc.asked[1])));
    if (a === undefined) {
      const nobody = c.neg || /\bno (team|club|one)\b/.test(t);
      return answer({ kind: 'runs', verdict: byFact(did.length > 0 !== nobody), say: `${list([...new Set(did.map((d) => N(d.t)))].slice(0, 6))} ${did.length === 1 ? 'did it once, in ' + sn(did[0].s) : 'have done it'}.`, read: `A club went a whole Premier League season without losing${where && ` at ${venue}`}.`, charts: [{ type: 'form', title: `${N(did[0].t)}, ${sn(did[0].s)}`, ms: L.list(did[0].t, { from: did[0].s, to: did[0].s, venue }) }], tries: ['Arsenal went 49 games unbeaten'] });
    }
    const s0 = inS[0]?.s ?? (sc.asked && L.inLeague(sc.asked[0], a) ? sc.asked[0] : L.played(a).slice(0, -1).sort((x, y) => L.row(x, a).l - L.row(y, a).l)[0]), r0 = L.row(s0, a);
    return answer({ kind: 'runs', verdict: byFact(inS.length > 0 !== c.neg), say: inS.length ? `${N(a)} did it in ${list(inS.map((d) => sn(d.s)))}: ${r0.w} wins, ${r0.d} draws, no defeats${venue ? ` at ${venue}` : ''}.` : `${N(a)} lost ${count(L.row(s0, a, venue ? { side: venue } : {}).l, 'match', 'matches')} in ${sn(s0)}${sc.asked ? '' : ', their best season for it'}.`, read: `${N(a)} went a whole league season without losing${venue ? ` at ${venue}` : ''}.`, facts: only ? [[1, `${N(did[0].t)} in ${sn(did[0].s)} are the only club to do it in the Premier League.`]] : [], charts: [{ type: 'form', title: `${N(a)}, ${sn(s0)}`, ms: L.list(a, { from: s0, to: s0, venue }) }], tries: ['Arsenal went 49 games unbeaten', 'Arsenal will win the league'] });
  }
  if (/unbeatable|never los/.test(t) && a !== undefined) {
    const from = L.now - 1, r = L.row(from, a, { side: venue || '' }), n = L.row(L.now, a, { side: venue || '' }), cur = venue ? (() => { const l = L.list(a, { venue }); let k = 0; while (l.at(-1 - k)?.r !== 'L') k++; return k; })() : L.current(a, 'unbeaten');
    if (!n) return null;
    return answer({ kind: 'runs', verdict: 'no', x: n.l ? 0.2 : 0.6, say: `${N(a)} have lost ${count(n.l, 'match', 'matches')}${venue ? ` at ${venue}` : ''} this season${r ? ` and lost ${r.l} last season` : ''}.`, read: `${N(a)} do not lose${venue ? ` at ${venue}` : ''}.`, facts: [[1, `They are ${m(cur)} unbeaten right now.`]], charts: [{ type: 'form', title: `${N(a)}${venue ? ` at ${venue}` : ''}, last season and this`, ms: L.list(a, { from, venue }) }], tries: ['Home advantage is real', `${N(a)} have the best home record`] });
  }
  const every = /\b(every|all)\b/.test(t) && a !== undefined && !whole;
  if (every) {
    const s = sc.asked ? sc.from : L.now, ms = L.list(a, { from: s, to: s, venue }), ok = { unbeaten: (m) => m.r !== 'L', winless: (m) => m.r !== 'W', win: (m) => m.r === 'W', loss: (m) => m.r === 'L', scoring: (m) => m.f > 0 }[kind], n = ms.filter(ok).length; if (!ms.length) return null;
    return answer({ kind: 'runs', verdict: byFact((n === ms.length) !== c.neg), x: (n / ms.length) * 0.5, say: `${N(a)} ${{ unbeaten: 'avoided defeat', winless: 'failed to win', win: 'won', loss: 'lost', scoring: 'scored' }[kind]} in ${n} of ${m(ms.length)} ${s === L.now ? 'this season' : `in ${sn(s)}`}.`, read: `${N(a)} ${{ unbeaten: 'avoided defeat', winless: 'failed to win', win: 'won', loss: 'lost', scoring: 'scored' }[kind]} in every match ${s === L.now ? 'this season' : `in ${sn(s)}`}.`, charts: [{ type: 'form', title: `${N(a)}, ${sn(s)}`, ms }], tries: [`${N(a)} have the best attack in the league`] });
  }
  const board = L.longestOf(kind, { venue, ...(sc.kind === 'open' || sc.kind === 'ever' ? {} : { from: sc.from, to: sc.to }) }), best = board[0], chart = { type: 'rank', title: `Longest runs: ${venue ? `${venue} matches ` : 'matches '}${word}`, rows: board.slice(0, 7).map((r) => ({ t: r.t, n: r.n, hi: r.t === a })), unit: 'matches' };
  if (a === undefined) {
    if (!c.nums.length && !/\b(record|longest|most)\b/.test(t)) return null;
    const n = c.nums[0];
    return answer({ kind: 'runs', verdict: n === undefined ? 'depends' : byFact((best.n === n || (best.n > n && !/record|longest/.test(t))) !== c.neg), say: `The record is ${m(best.n)} ${word}, by ${list(board.filter((r) => r.n === best.n).map((r) => N(r.t)))}, ${years(best)}.`, read: `The longest run of ${venue ? `${venue} ` : ''}matches ${word}.`, charts: [chart], tries: ['Arsenal went 49 games unbeaten'] });
  }
  const mine = board.find((r) => r.t === a) || { n: 0 }, want = c.nums.find((n) => n > 1), rec = /\b(longest|record|most|best)\b/.test(t), now = L.current(a, kind), live = sc.kind === 'now' || flipNot || (/\b(have|has|are|on a)\b/.test(t) && !rec && (want ?? 3) <= 10 && sc.kind === 'open') || (/\b(are|have|is|on)\b/.test(t) && want !== undefined && now >= want && !rec);
  const ties = board.filter((r) => r.n === best.n), truth = rec ? mine.n === best.n : live ? now >= (want ?? 3) : mine.n >= (want ?? 1);
  if (!rec && want === undefined && !live) return null;
  return answer({ kind: 'runs', verdict: rec && truth && ties.length > 1 ? 'depends' : byFact(truth !== c.neg), say: live ? `${N(a)} are on ${now ? m(now) : 'no'} ${now ? word : `run like that`} right now.${mine.n > now ? ` Their longest is ${mine.n}, ${years(mine)}.` : ''}` : mine.n ? `${N(a)} ${phrase(mine.n)}, ${years(mine)}.${rec && !truth ? ` The record is ${best.n}, by ${N(best.t)}.` : ''}` : `${N(a)} have no such run.`, read: live ? `${N(a)} are on a run of ${want ?? 'at least 3'} matches ${word}.` : rec ? `${N(a)} hold the record for ${venue ? `${venue} ` : ''}matches ${word}.` : `${N(a)} ${phrase(want ?? 1)}.`,
    facts: rec && ties.length > 1 && truth ? [[1, `They share it with ${list(ties.filter((r) => r.t !== a).map((r) => N(r.t)))}.`]] : [[1, `The Premier League record is ${best.n}, by ${list(ties.map((r) => N(r.t)))}.`]], charts: [mine.first ? { type: 'form', title: `${N(a)}: the run`, ms: L.list(a, { from: mine.first.s, to: mine.last.s, venue }), from: mine.first.g, to: mine.last.g } : null, chart].filter(Boolean), tries: ['Arsenal went a whole season unbeaten', `${N(a)} will win the league`] });
}

// single season records: "highest points total ever", "most goals in a season"
function records({ c, L, N }) {
  const t = c.t, sc = c.scope, a = c.clubs[0];
  if (c.players.length || c.clubs.length > 1) return null;
  const loser = /\b(without winning (?:the )?(?:league|title|it)|and (?:not|didnt) win|didnt win the (?:league|title)|runners? up)\b/.test(t) && /\bpoints\b/.test(t), champ = /\b(champions?|win the (?:league|title)|title winn\w+|to win)\b/.test(t) && /\bpoints\b/.test(t);
  const rec = /\b(in a (?:single )?(?:premier league )?season|ever|record|all time|in history|of all time|premier league history)\b/.test(t) && (MAX.test(t) || MIN.test(t));
  const asked = sc.asked && sc.from === sc.to && sc.kind !== 'now', numbers = c.nums.length && asked;
  if (!loser && !champ && !rec) return null;
  const kind = [[/\bpoints?|total\b/, 'pts', 'points'], [/\bclean sheets?\b/, 'cs', 'clean sheets'], [/\bgoal difference\b/, 'gd', 'goal difference'], [/\bconced\w*|defen[cs]\w*|let in\b/, 'ga', 'goals conceded'], [/\bgoals?|scored|attack\b/, 'gf', 'goals'], [/\bwins?|won\b/, 'w', 'wins'], [/\bdraws?\b/, 'd', 'draws'], [/\blos\w+|defeats?\b/, 'l', 'defeats'], [/\b(team|side|season)\b/, 'pts', 'points']].find((x) => x[0].test(t));
  if (!kind || (c.nums.length && !asked && !a && !loser && !champ && !/\brecord|most|highest|fewest|lowest\b/.test(t))) return null;
  const [, k, unit] = kind, low = /\b(fewest|lowest|least|worst|weakest)\b/.test(t) !== (k === 'ga' && /\b(best|tightest|worst)\b/.test(t)), full = L.done.filter((s) => !champ && !low ? true : L.games[s].length === 380 || champ || loser);
  let rows = full.flatMap((s) => L.table(s).map((r) => ({ s, t: r.t, n: r[k], pos: r.pos })));
  if (loser) rows = rows.filter((r) => r.pos > 1); if (champ && !loser) rows = rows.filter((r) => r.pos === 1);
  rows.sort((x, y) => (low ? x.n - y.n : y.n - x.n));
  const best = rows[0], ties = rows.filter((r) => r.n === best.n), mine = a === undefined ? null : rows.filter((r) => r.t === a && (!asked || r.s === sc.from))[0], lead = `${low ? 'fewest' : 'most'} ${unit}${loser ? ' without winning the league' : champ ? ' by champions' : ''} in a season`;
  const truth = a === undefined ? (c.nums.length ? c.nums.includes(Math.abs(best.n)) : null) : ties.some((r) => r.t === a && (!asked || r.s === sc.from)) && (!c.nums.length || c.nums.includes(Math.abs(best.n)) || c.nums.every((x) => x > 1000));
  if (truth === null && !asked) return answer({ kind: 'record', verdict: 'depends', say: `The ${lead} is ${best.n}, by ${N(best.t)} in ${sn(best.s)}.`, read: `The ${lead}.`, charts: [chart()] });
  function chart() { return { type: 'rank', title: cap(lead), rows: rows.slice(0, 7).concat(mine && !rows.slice(0, 7).includes(mine) ? [mine] : []).map((r) => ({ t: r.t, tail: sn(r.s), n: r.n, hi: r.t === a && (!asked || r.s === sc.from) })), unit }; }
  return answer({ kind: 'record', verdict: truth && ties.length > 1 && a !== undefined ? 'depends' : byFact(!!truth !== (c.neg && !loser)), say: `The ${lead} is ${best.n}, by ${list(ties.map((r) => `${N(r.t)} in ${sn(r.s)}`).slice(0, 4))}.${mine && !truth ? ` ${N(a)}${asked ? `, in ${sn(sc.from)}, had ${mine.n}` : `'s is ${mine.n}, in ${sn(mine.s)}`}.` : ''}`, read: `${a !== undefined ? `${N(a)} hold the record for ` : 'The record for '}${lead}.`, terms: k === 'cs' ? ['clean sheet'] : k === 'gd' ? ['goal difference'] : ['points'], facts: [[2, 'Finished seasons only. The first three Premier League seasons had 42 matches, not 38.']], charts: [chart()], tries: ['Arsenal went a whole season unbeaten', 'Man City got 100 points in 2017/18'] });
}

function managers({ c, L, P, N }) {
  const t = c.t, all = P.managers, name = c.bosses[0];
  const spells = (n) => all.filter((m) => m[0] === n), top = (m) => m[5];
  if (/\b(sack\w*|fired|resign)\b/.test(t) && !/\bbounce|better|improve\b/.test(t)) return null;
  const sum = (n) => spells(n).reduce((a, m) => { for (let i = 5; i < 11; i++) a[i - 5] += m[i]; return a; }, [0, 0, 0, 0, 0, 0]), rate = (v) => v[1] / v[0], ppm = (v) => (v[1] * 3 + v[2]) / v[0];
  if (name && c.bosses[1]) {
    const [x, y] = [sum(name), sum(c.bosses[1])]; if (!x[0] || !y[0]) return thin(name);
    const worse = /\b(worse|lower|fewer)\b/.test(t), up = ppm(x) > ppm(y);
    return answer({ kind: 'manager', verdict: Math.abs(ppm(x) - ppm(y)) < 0.05 ? 'depends' : /\bbetter|worse|greatest|goat\b/.test(t) ? 'depends' : byFact(up !== worse), x: up !== worse ? 0.7 : 0.3, say: `${name} won ${pct(rate(x))} of every 100 league matches and ${c.bosses[1]} won ${pct(rate(y))}.`, read: `${name} has a ${worse ? 'worse' : 'better'} league record than ${c.bosses[1]}.`, facts: [[1, `Points per match: ${fix(ppm(x), 2)} against ${fix(ppm(y), 2)}.`], [1, 'They had different squads and money, which numbers on results cannot take out.'], [2, NOTE]], charts: [{ type: 'versus', title: 'In every 100 matches', a: name, b: c.bosses[1], rows: [['Won', 1], ['Drew', 2], ['Lost', 3]].map(([l, i]) => ({ label: l, a: pct(x[i] / x[0]), b: pct(y[i] / y[0]) })) }, spellChart([...spells(name), ...spells(c.bosses[1])])], tries: [`${name} has the best win rate`] });
  }
  if (name) {
    const foe = c.clubs.find((x) => !spells(name).some((m) => m[1] === x));
    if (foe !== undefined && /\b(won|win|wins|beat\w*|lost|lose|loses|against|record)\b/.test(t)) {
      const at = /\bat club\d\b/.test(t), iso = (m) => L.date(m.g).toISOString().slice(0, 10), ms = spells(name).flatMap((m) => L.list(m[1], { from: 2010, venue: at ? 'away' : '' }).filter((x) => x.vs === foe && iso(x) >= m[2] && iso(x) <= m[3])), q = tally(ms), lose = /\blos\w+\b/.test(t), k = lose ? q.l : q.w;
      if (!ms.length) return thin(name);
      const early10 = P.managers.filter((m) => m[0] === name).some((m) => m[2] < '2010-09-30');
      return answer({ kind: 'manager', verdict: /\bnever\b/.test(t) ? (k ? 'no' : early10 ? 'depends' : 'yes') : /\balways\b/.test(t) ? byFact(k === q.p) : k / q.p > 0.5 ? 'yes' : k / q.p < 0.3 ? 'no' : 'depends', x: /\bnever\b/.test(t) ? undefined : k / q.p, say: `${name} has won ${q.w}, drawn ${q.d} and lost ${q.l} of ${count(q.p, 'league match', 'league matches')} ${at ? `at ${N(foe)}` : `against ${N(foe)}`} since 2010.`, read: `${name} ${/\bnever\b/.test(t) ? 'has never' : /\balways\b/.test(t) ? 'always' : 'usually'} ${lose ? 'lost' : 'won'} ${at ? `at ${N(foe)}` : `against ${N(foe)}`}.`, facts: [...(early10 ? [[1, `${name} was managing before 2010, and those matches are not in this count.`]] : []), [2, NOTE]], charts: [{ type: 'form', title: `${name} ${at ? 'at' : 'against'} ${N(foe)}`, ms }], tries: [`${name} has the best win rate`] });
    }
    const v = sum(name), a = c.clubs[0], sp = a === undefined ? spells(name) : spells(name).filter((m) => m[1] === a), cur = spells(name).find((m) => m[4]);
    if (!v[0]) return thin(name);
    if (/\b(best|highest|most|greatest|better than any\w*|goat|worst|lowest)\b/.test(t)) {
      const wins = /\bmost wins|won the most\b/.test(t), low = /\b(worst|lowest)\b/.test(t), names = [...new Set(all.map((m) => m[0]))], here = a === undefined ? names : [...new Set(all.filter((m) => m[1] === a).map((m) => m[0]))], val = (n) => { const q = (a === undefined ? spells(n) : spells(n).filter((m) => m[1] === a)).reduce((s, m) => { for (let i = 5; i < 11; i++) s[i - 5] += m[i]; return s; }, [0, 0, 0, 0, 0, 0]); return { label: n, n: wins ? q[1] : pct(rate(q)), raw: wins ? q[1] : rate(q), p: q[0] }; };
      const min = a === undefined ? 60 : 15, board = here.map(val).filter((x) => x.p >= min || x.label === name).sort((x, y) => (low ? x.raw - y.raw : y.raw - x.raw)), ok = board[0].label === name, sq = a === undefined ? '' : ` at ${N(a)}`;
      return answer({ kind: 'manager', verdict: /\bgreatest|goat\b/.test(t) ? 'depends' : byFact(ok !== c.neg), say: `${board[0].label} has the ${low ? 'lowest' : 'highest'} ${wins ? 'number of wins' : 'share of wins'}${sq} since 2010, ${wins ? board[0].n : `${board[0].n} in every 100`}.${ok ? '' : ` ${name} is ${nth(board.findIndex((x) => x.label === name) + 1)} with ${board.find((x) => x.label === name).n}.`}`, read: `${name} has the ${low ? 'worst' : 'best'} league record${sq || ' of any manager'}.`, facts: [[1, `Managers with at least ${min} matches.`], [1, NOTE]], charts: [{ type: 'rank', title: wins ? 'Wins since 2010' : 'Wins in every 100 matches', rows: board.slice(0, 8).concat(board.findIndex((x) => x.label === name) > 7 ? board.filter((x) => x.label === name) : []).map((x) => ({ ...x, hi: x.label === name })), unit: wins ? 'wins' : 'in 100' }], tries: ['Guardiola has a better record than Klopp'] });
    }
    const club = sp.at(-1) ? sp.at(-1)[1] : cur?.[1]; if (club === undefined) return answer({ kind: 'manager', verdict: 'no', say: `${name} has no league matches in charge of ${N(a)} since 2010.`, read: `${name} managed ${N(a)}.`, charts: [spellChart(spells(name))], facts: [[1, NOTE]] });
    const q = sp.at(-1), good = /\b(good|great|improv\w*|better|right man|transform\w*|working|in|success\w*)\b/.test(t), title = /\b(won|win|title|league|champions?)\b/.test(t);
    if (title && /\b(title|league|champions?|trophy)\b/.test(t)) {
      const early = EARLIER[name] || [], won = sp.flatMap((m) => L.titles(m[1]).filter((s) => { const from = +m[2].slice(0, 4) + (m[2].slice(5) >= '08' ? 0 : -1), end = m[3] >= `${s + 1}-05`; return from <= s && (end || m[4]); }).map((s) => [m[1], s]));
      return answer({ kind: 'manager', verdict: byFact((c.nums.length && c.nums[0] < 20 ? won.length + early.length === c.nums[0] : won.length + early.length > 0) !== c.neg), say: won.length ? `${name} won the Premier League with ${list([...new Set(won.map((w) => N(w[0])))])} in ${list(won.map((w) => sn(w[1])))}${WENGER[name] ? `, and before 2010 in ${WENGER[name]}` : ''}.` : WENGER[name] ? `${name} won the Premier League in ${WENGER[name]}.` : `${name} has not won the Premier League since 2010.`, read: `${name} has won the Premier League as a manager.`, facts: [[1, `${count(won.length + early.length, 'Premier League title')} in all.`], [2, NOTE]], charts: [strip(L, [club], `${N(club)} since 1992`, { marks: early.concat(won.map((w) => w[1])) }), spellChart(spells(name))], tries: [`${name} has the best win rate`] });
    }
    const before = all.filter((m) => m[1] === club && m[3] <= q[2] && m[5] >= 10).sort((x, y) => (x[3] < y[3] ? 1 : -1))[0], pv = [q[5], q[6], q[7], q[8]], bv = before && [before[5], before[6], before[7], before[8]], upNow = before ? ppm(pv) > ppm(bv) : null, bad = /\b(worse|bad|ruined|poor|fraud|failure|finished|out|clueless|terrible|awful)\b/.test(t);
    const div = secondTier(L, q);
    return answer({ kind: 'manager', verdict: bad || good ? (before ? (q[5] < 10 ? 'depends' : byFact(upNow !== bad)) : 'depends') : 'depends', x: upNow === null ? 0.5 : upNow !== bad ? 0.75 : 0.25, say: `${N(club)} have taken ${fix(ppm(pv), 2)} points per match under ${name}, from ${count(q[5], 'match', 'matches')}.${before ? ` Under ${before[0]} it was ${fix(ppm(bv), 2)}.` : ''}`, read: before ? `${N(club)} have done ${bad ? 'worse' : 'better'} under ${name} than under ${before[0]}.` : `${name}'s record at ${N(club)}.`, facts: [...(q[5] < 10 ? [[1, `${count(q[5], 'match', 'matches')} is too few to judge.`]] : []), ...(div ? [[1, div]] : []), [2, `Won ${q[6]}, drew ${q[7]}, lost ${q[8]}.`], [3, NOTE]], terms: ['points'],
      charts: [{ type: 'versus', title: `${N(club)} in every 100 matches`, a: name, b: before?.[0] || name, rows: before ? [['Won', 1], ['Drew', 2], ['Lost', 3]].map(([l, i]) => ({ label: l, a: pct(pv[i] / pv[0]), b: pct(bv[i] / bv[0]) })) : [] }, spellChart(all.filter((m) => m[1] === club && m[5] >= 10)), { type: 'form', title: `${N(club)}: the last 38 league matches`, ms: L.list(club).slice(-38) }].filter((x) => x.type !== 'versus' || x.rows.length), tries: [`${name} has the best win rate at ${N(club)}`, `${N(club)} will finish in the top 4`] });
  }
  if (/\bmanager bounce\b|\b(better|improve\w*)\b.{0,30}\b(sack\w*|new manager|chang\w+ (?:their |the )?manager)\b/.test(t)) {
    const jobs = all.filter((m) => m[5] >= 10 && +m[2].slice(5, 7) !== 8).map((m) => { const s = L.seasons.find((x) => m[2] >= `${x}-08-01` && m[2] < `${x + 1}-07-31`); if (!s || !L.inLeague(s, m[1])) return null; const l = L.list(m[1], { from: s, to: s }), d = Math.round((Date.parse(m[2]) - Date.UTC(s, 7, 1)) / 864e5), i = l.findIndex((x) => x.g.d >= d), bf = l.slice(Math.max(0, i - 5), i), af = l.slice(i, i + 5); return i >= 5 && af.length === 5 ? [pts(bf), pts(af)] : null; }).filter(Boolean), b = jobs.reduce((n, j) => n + j[0], 0) / jobs.length, a = jobs.reduce((n, j) => n + j[1], 0) / jobs.length, up = jobs.filter((j) => j[1] > j[0]).length;
    return answer({ kind: 'manager', verdict: a > b + 0.5 ? 'yes' : 'depends', x: up / jobs.length, say: `Clubs took ${fix(b)} points from the five matches before a mid-season change and ${fix(a)} from the five after.`, read: 'Results improve when a club changes its manager.', facts: [[1, `Results got better in ${up} of ${jobs.length} changes since 2010.`], [1, 'Clubs sack managers after a bad run, and bad runs tend to end anyway. So part of this is luck evening out.']], charts: [{ type: 'versus', title: 'Points from five matches', a: 'Before', b: 'After', rows: [{ label: 'Average', a: +fix(b), b: +fix(a) }] }], tries: ['Pochettino is better than Amorim'] });
  }
  return null;
}
const NOTE = 'Manager records start in August 2010 and count league matches, including any in the Championship.';
const EARLIER = { 'Arsène Wenger': [1997, 2001, 2003], 'José Mourinho': [2004, 2005], 'Carlo Ancelotti': [2009], 'Alex Ferguson': [1992, 1993, 1995, 1996, 1998, 1999, 2000, 2002, 2006, 2007, 2008] };
const WENGER = { 'Arsène Wenger': '1997/98, 2001/02 and 2003/04', 'José Mourinho': '2004/05 and 2005/06', 'Carlo Ancelotti': '2009/10', 'Alex Ferguson': 'eleven earlier seasons from 1992/93' };
const pts = (ms) => ms.reduce((n, m) => n + (m.r === 'W' ? 3 : m.r === 'D' ? 1 : 0), 0);
const thin = (name) => answer({ kind: 'unsure', verdict: 'unsure', say: `I have no league matches for ${name} on record. Manager records start in August 2010.`, read: `Something about ${name}.`, tries: ['Guardiola has a better record than Klopp', 'Arteta has improved Arsenal'] });
const spellChart = (ms) => ({ type: 'spells', title: 'Points per match', rows: ms.slice(-8).map((m) => ({ label: m[0], t: m[1], n: +((m[6] * 3 + m[7]) / m[5]).toFixed(2), p: m[5], from: m[2].slice(0, 4), to: m[4] ? 'now' : m[3].slice(0, 4) })) });
const secondTier = (L, q) => { const s0 = +q[2].slice(0, 4) - (q[2].slice(5, 7) < '08' ? 1 : 0), s1 = +q[3].slice(0, 4) - (q[3].slice(5, 7) < '08' ? 1 : 0); for (let s = s0; s <= s1; s++) if (!L.inLeague(s, q[1])) return 'Some of those matches were in the Championship.'; return ''; };

function referees({ c, L, P, N }) {
  const t = c.t, a = c.clubs[0];
  if (!c.refs.length && !/\b(refs?|referees?|officials|var|pgmol)\b/.test(t)) return null;
  if (/\bvar\b/.test(t)) return answer({ kind: 'unsure', verdict: 'unsure', say: 'I cannot check VAR decisions. No free source records them.', read: 'Something about VAR.', tries: ['Referees favour the home team', 'Michael Oliver gives the most red cards'] });
  const R = P.refs, avg = R.reduce((s, r) => { for (let i = 1; i < 9; i++) s[i] += r[i]; return s; }, Array(9).fill(0));
  if (c.refs.length && a !== undefined) {
    const r = R[c.refs[0]], x = (P.refTeams[c.refs[0]] || []).find((q) => q[0] === a);
    if (!x) return null;
    const ms = L.list(a, { from: EVENTS_FROM }), usual = tally(ms), w = x[2] / x[1], u = usual.w / usual.p, diff = w - u, noise = 1.96 * Math.sqrt((u * (1 - u)) / x[1]), out = Math.abs(diff) > noise;
    return answer({ kind: 'referee', verdict: 'depends', x: 0.5 - diff, say: `${N(a)} won ${pct(w)} of every 100 matches with ${r[0]} in charge and ${pct(u)} overall.`, read: `${N(a)} get worse results with ${r[0]} as referee.`, facts: [[1, out ? 'That gap is wider than chance usually makes, but the best referees also get the hardest matches.' : `Over ${x[1]} matches a gap that size happens by chance.`], [1, 'Results cannot show what a referee intended.'], [2, `Won ${x[2]}, drew ${x[3]}, lost ${x[4]} since 2010${x[5] ? '' : ', including some matches in the Championship'}.`]], charts: [{ type: 'versus', title: `${N(a)} in every 100 matches`, a: `With ${r[0]}`, b: 'All matches', rows: [{ label: 'Won', a: pct(w), b: pct(u) }, { label: 'Drew', a: pct(x[3] / x[1]), b: pct(usual.d / usual.p) }, { label: 'Lost', a: pct(x[4] / x[1]), b: pct(usual.l / usual.p) }] }], tries: ['Referees favour the home team', `${r[0]} gives the most yellow cards`] });
  }
  const m = /\bred|sent off|sending\b/.test(t) ? [3, 'red cards'] : /\bpenalt/.test(t) ? [4, 'penalties'] : /\byellow|card|book|strict/.test(t) ? [2, 'yellow cards'] : null;
  if (c.refs.length) {
    const k = m || [2, 'yellow cards'], total = /\b(most|more)\b/.test(t) && !/\bper\b/.test(t), rows = R.map((r, i) => ({ i, label: r[0], n: r[k[0]] / (k[0] === 4 ? r[1] : r[8]), total: r[k[0]], p: r[1] })).filter((r) => r.p >= 50).sort((x, y) => y.n - x.n), mine = R[c.refs[0]], me = rows.find((r) => r.i === c.refs[0]), byTotal = rows.slice().sort((x, y) => y.total - x.total);
    if (!me) return null;
    const place = rows.indexOf(me) + 1, first = byTotal[0] === me;
    return answer({ kind: 'referee', verdict: total ? (first && place === 1 ? 'yes' : first || place === 1 ? 'depends' : 'no') : place <= rows.length / 4 ? 'yes' : place > (rows.length * 3) / 4 ? 'no' : 'depends', x: 1 - (place - 1) / rows.length, say: `${mine[0]} has given ${mine[k[0]].toLocaleString('en-GB')} ${k[1]} in ${mine[1]} matches, ${fix(me.n, 2)} a match. That ranks ${nth(place)} of ${rows.length}.`, read: `${mine[0]} gives more ${k[1]} than other referees.`, facts: [[1, 'Premier League matches since 2010, referees with at least 50.']], charts: [{ type: 'rank', title: `${cap(k[1])} a match`, rows: rows.slice(0, 7).concat(place > 7 ? [me] : []).map((r) => ({ label: r.label, n: +r.n.toFixed(2), hi: r === me })), unit: 'a match' }], tries: ['Referees favour the home team'] });
  }
  if (/\b(home|bias\w*|favou?r\w*)\b/.test(t) && a === undefined) {
    const ss = L.done.filter((s) => s >= EVENTS_FROM), g = ss.flatMap((s) => P.goals[s]).filter((x) => x.kind === 1), h = g.filter((x) => x.side === 0).length / g.length, og = ss.flatMap((s) => P.goals[s]).filter((x) => x.kind === 0), oh = og.filter((x) => x.side === 0).length / og.length;
    return answer({ kind: 'referee', verdict: 'depends', x: h, say: `Home teams scored ${pct(h)} of every 100 penalties and ${pct(oh)} of every 100 other goals.`, read: 'Referees give home teams more decisions.', facts: [[1, h - oh < 0.03 ? 'Home teams attack more, and that explains nearly all of the penalty gap.' : 'Home teams attack more, but that explains only part of the penalty gap.'], [2, `${count(g.length, 'penalty', 'penalties')} scored since 2010. Missed penalties are not in the data.`]], charts: [{ type: 'versus', title: 'In every 100', a: 'Home', b: 'Away', rows: [{ label: 'Penalties', a: pct(h), b: 100 - pct(h) }, { label: 'Other goals', a: pct(oh), b: 100 - pct(oh) }] }], tries: ['Home advantage is real', 'Man United get the most penalties'] });
  }
  if (a !== undefined) return metricFor('pens', { c, L, P, N }, `Referees help ${N(a)}.`);
  return null;
}

function versus({ c, L, P, N }) {
  if (c.clubs.length < 2 || c.players.length) return null;
  const t = c.t, [a, b] = c.clubs, sc = c.scope;
  if (METRICS.slice(0, 7).some((m) => m.re.test(t)) || /\b(above|below|higher than|higher|finish\w*|bigger|better|worse|than)\b/.test(t)) {
    if (/\b(above|ahead of|higher|below|finish\w*)\b/.test(t) && !METRICS.slice(0, 6).some((m) => m.re.test(t))) {
      const from = sc.kind === 'open' || sc.kind === 'ever' ? L.first : sc.from, to = sc.kind === 'open' || sc.kind === 'ever' ? L.now - 1 : sc.to, ss = L.seasons.filter((s) => s >= from && s <= to && L.inLeague(s, a) && L.inLeague(s, b)), up = ss.filter((s) => L.row(s, a).pos < L.row(s, b).pos), below = /\bbelow\b/.test(t), n = below ? ss.length - up.length : up.length;
      if (!ss.length) return null;
      const always = /\b(always|every)\b/.test(t), never = /\b(never|havent|hasnt)\b/.test(t), truth = always ? n === ss.length : never ? n === 0 : sc.asked && ss.length === 1 ? n === 1 : c.nums.length ? n >= c.nums[0] : n > ss.length / 2, last = (below ? ss.filter((s) => !up.includes(s)) : up).at(-1), other = (below ? up : ss.filter((s) => !up.includes(s))).at(-1);
      return answer({ kind: 'above', verdict: byFact(truth !== (c.neg && !never)), x: always || never ? undefined : n / ss.length, say: ss.length === 1 ? `In ${sn(ss[0])} ${N(a)} were ${nth(L.row(ss[0], a).pos)} and ${N(b)} were ${nth(L.row(ss[0], b).pos)}.` : `${N(a)} finished ${below ? 'below' : 'above'} ${N(b)} in ${n} of the ${ss.length} seasons they shared.`, read: `${N(a)} ${always ? 'always ' : never ? 'never ' : ''}finish ${below ? 'below' : 'above'} ${N(b)}.`, facts: ss.length > 1 ? [[1, last === undefined ? 'It has not happened since 1992.' : `The last time was ${sn(last)}.${other !== undefined && other > last ? '' : other !== undefined ? ` The last time it went the other way was ${sn(other)}.` : ''}`]] : [], charts: [strip(L, [a, b], 'Every season since 1992')], tries: [`${N(a)} will finish above ${N(b)}`, `${N(a)} always beat ${N(b)}`] });
    }
    return null;
  }
  const away = /\bat (?:the )?club2\b|\baway\b/.test(t), home = /\bat home\b/.test(t), venue = away ? 'away' : home ? 'home' : '', open = sc.kind === 'open' || sc.kind === 'ever', ms = L.meetings(a, b, { venue, ...(open ? {} : { from: sc.from, to: sc.to }) });
  if (!ms.length) return answer({ kind: 'h2h', verdict: 'unsure', say: `${N(a)} and ${N(b)} have not met in the league ${open ? 'since 1992' : range(sc.from, sc.to)}${venue ? ` with ${N(a)} ${venue === 'home' ? 'at home' : 'away'}` : ''}.`, read: `${N(a)} against ${N(b)}.`, tries: [`${N(a)} will win the league`] });
  const r = tally(ms), at = venue === 'away' ? ` at ${N(b)}` : venue === 'home' ? ' at home' : '', lostWord = /\b(lose|loses|lost|struggle\w*|cant beat|cannot beat|bogey|hate playing|never beat|dont beat)\b/.test(t), drawWord = /\bdraws?|drew\b/.test(t), always = /\balways|every time\b/.test(t), never = /\bnever\b/.test(t), last = ms.filter((m) => m.r === 'W').at(-1), lastL = ms.filter((m) => m.r === 'L').at(-1), share = r.w / r.p, day = (m) => `${m.f}-${m.a} in ${sn(m.s)}`;
  const score = t.match(/\b(\d+)-(\d+)\b/);
  let verdict, x, read;
  if (score) { const hit = ms.filter((m) => m.f === +score[1] && m.a === +score[2]); return answer({ kind: 'h2h', verdict: byFact(hit.length > 0 !== c.neg), say: hit.length ? `It finished ${score[1]}-${score[2]} ${hit.length === 1 ? 'in' : `${times(hit.length)}, in`} ${list([...new Set(hit.map((m) => sn(m.s)))])}.` : `No league match between them since 1992 finished ${score[1]}-${score[2]} to ${N(a)}. Their biggest win was ${day(ms.slice().sort((p, q) => q.f - q.a - (p.f - p.a))[0])}.`, read: `${N(a)} beat ${N(b)} ${score[1]}-${score[2]} in the league.`, charts: [{ type: 'h2h', title: 'Every league meeting since 1992', a, b, ms }, { type: 'form', title: `The last 20, from the side of ${N(a)}`, ms: ms.slice(-20) }], facts: [...(hit.length ? [[1, `It was at ${N(hit.at(-1).g.h)}, in front of ${hit.at(-1).g.att ? hit.at(-1).g.att.toLocaleString('en-GB') : 'a crowd nobody recorded'}.`.replace(', in front of a crowd nobody recorded', '')]] : []), [2, `They have met ${ms.length} times in the league since 1992.`]], tries: [`${N(a)} always beat ${N(b)}`] }); }
  if (/\b(more often|more times|dominat\w*|better record|own|owns|more games|most)\b/.test(t)) { verdict = byFact((r.w > r.l) !== c.neg); if (r.w === r.l) verdict = 'depends'; x = r.w / (r.w + r.l || 1); read = `${N(a)} have beaten ${N(b)} more often than they have lost.`; }
  else if (c.nums.length && /\b(times|in a row|games|matches|wins)\b/.test(t)) { const n = c.nums[0]; let run = 0, best = 0; for (const m of ms) { if (m.r === (lostWord ? 'L' : 'W')) best = Math.max(best, ++run); else run = 0; } const row = /\bin a row|straight|consecutive\b/.test(t), v = row ? best : lostWord ? r.l : r.w; verdict = byFact((v >= n) !== c.neg); read = `${N(a)} have ${lostWord ? 'lost to' : 'beaten'} ${N(b)} ${n} times${row ? ' in a row' : ''}.`; if (row) x = undefined; }
  else if (never || (c.neg && /\bbeat\w*|won\b/.test(t) && !lostWord)) { const v = lostWord && !/\b(never|dont|cant) beat\b/.test(t) ? r.l : r.w; verdict = byFact(v === 0); x = v === 0 ? 1 : Math.min(0.4, 1 - v / r.p) * 0.5; read = `${N(a)} have never ${lostWord && !/beat/.test(t) ? 'lost' : 'won'} ${venue === 'away' ? `at ${N(b)}` : `against ${N(b)}${at}`}${open ? '' : ` ${sc.to === L.now ? `since ${sn(sc.from)}` : range(sc.from, sc.to)}`}.`; }
  else { const s = lostWord ? r.l / r.p : drawWord ? r.d / r.p : share; verdict = always ? (s === 1 ? 'yes' : 'no') : s > 0.5 ? 'yes' : s < 0.3 ? 'no' : 'depends'; x = always ? s * 0.7 : s; if (c.neg) { verdict = { yes: 'no', no: 'yes' }[verdict] || verdict; x = 1 - x; } read = `${N(a)} ${always ? 'always' : 'usually'} ${lostWord ? 'lose to' : drawWord ? 'draw with' : 'beat'} ${N(b)}${at}.`; }
  return answer({ kind: 'h2h', verdict, x, say: `${N(a)} have won ${r.w} of ${count(r.p, 'league match', 'league matches')} ${venue === 'away' ? `at ${N(b)}` : `against ${N(b)}${at}`}, drawn ${r.d} and lost ${r.l}.`, read, facts: [[1, last ? `Their last win${at} was ${day(last)}.` : `They have not won one${open ? ' since 1992' : ''}.`], [1, `The last meeting finished ${ms.at(-1).f}-${ms.at(-1).a}${ms.at(-1).home ? ` at ${N(a)}` : ` at ${N(b)}`}.`], [2, lastL ? `Goals: ${r.gf} to ${r.ga}.` : 'They have never lost one.'], [3, `At home ${N(a)} have won ${tally(ms.filter((m) => m.home)).w} of ${ms.filter((m) => m.home).length}. Away it is ${tally(ms.filter((m) => !m.home)).w} of ${ms.filter((m) => !m.home).length}.`]],
    charts: [{ type: 'h2h', title: `${N(a)} against ${N(b)}${open ? ' since 1992' : ''}`, a, b, ms }, { type: 'form', title: `The last 20, from the side of ${N(a)}`, ms: ms.slice(-20) }, strip(L, [a, b], 'Where they finished')], tries: [`${N(a)} will finish above ${N(b)}`, `${N(b)} always beat ${N(a)}`] });
}

function metric(ctx) {
  const m = METRICS.find((x) => x.re.test(ctx.c.t));
  return m && !(m.id === 'pts' && /\b(better|bigger|team|club|side)\b/.test(ctx.c.t) && ctx.c.clubs.length > 1) ? metricFor(m.id, ctx) : null;
}
function metricFor(id, { c, L, P, N }, readAs) {
  const t = c.t, m = METRICS.find((x) => x.id === id), a = c.clubs[0], b = c.clubs[1];
  if (c.players.length || c.clubs.length === 0) return null;
  let { from, to, kind } = c.scope;
  if (kind === 'open') { if (b !== undefined || /\b(have the|are the|best|worst|has the|is the|leak\w*|cant|dont|always)\b/.test(t) || c.nums.length || /\b(attack|defen[cs]e|form)\b/.test(t)) { from = to = L.now; kind = 'now'; } }
  if (['pens', 'late', 'red', 'yellow', 'own'].includes(id) && c.scope.kind === 'open') { from = EVENTS_FROM; to = L.now; kind = 'open'; }
  const clip = m.from && from < m.from; if (m.from) from = Math.max(from, m.from); if (from > to) return answer({ kind: 'unsure', verdict: 'unsure', say: `I only have ${m.of} from ${sn(m.from)} on.`, read: `${N(a)} and ${m.of}.`, tries: [`${N(a)} have the most ${m.of}`] });
  const ss = L.seasons.filter((s) => s >= from && s <= to), memo = new Map(), val = (s, i) => { const k = `${s}|${i}`; if (!memo.has(k)) memo.set(k, m.f ? m.f(L, P, s, i) : L.row(s, i, m.side ? { side: m.side } : {})[m.k]); return memo.get(k); };
  const perMatch = ss.length > 1 && /\b(best|worst|per|average|a game|a match|tightest)\b/.test(t), minSeasons = Math.min(ss.length, perMatch ? Math.max(2, Math.ceil(ss.length / 3)) : 1);
  const score = (i) => { const mine = ss.filter((s) => L.inLeague(s, i)); if (!mine.length) return null; const n = mine.reduce((x, s) => x + val(s, i), 0), p = mine.reduce((x, s) => x + (m.side ? L.row(s, i, { side: m.side }).p : L.row(s, i).p), 0); return { t: i, total: n, n: perMatch ? +(n / p).toFixed(2) : n, raw: perMatch ? n / p : n, seasons: mine.length, p }; };
  if (!score(a)) return answer({ kind: 'metric', verdict: 'unsure', say: `${N(a)} were not in the Premier League ${range(from, to)}.`, read: `${N(a)} ${range(from, to)}.`, charts: [strip(L, [a], `${N(a)} since 1992`)], tries: [`${N(a)} have been relegated 3 times`] });
  const past = to < L.now, had = past ? 'had' : 'have', when = kind === 'now' ? 'this season' : ss.length === 1 ? `in ${sn(from)}` : to === L.now ? `since ${sn(from)}` : range(from, to), unit = perMatch ? `${m.of} a match` : m.of, show = (n) => (perMatch ? `${fix(n, 2)} ${m.of} a match` : id === 'gd' ? `a goal difference of ${n > 0 ? '+' : ''}${n}` : count(n, m.one, m.of));
  const all = L.teams.map((_, i) => score(i)).filter((r) => r && r.seasons >= minSeasons), me = score(a), extra = (hi) => [...(m.minutes ? [minutesOf(P, a, ss, N)] : []), ...(ss.length === 1 && ['gf', 'ga', 'pts', 'gd', 'cs', 'homepts', 'awaypts'].includes(id) ? [{ type: 'table', title: `The table ${kind === 'now' ? 'today' : when}`, rows: L.table(from).map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi }] : [])];
  const facts = [...(m.tag ? [[1, m.tag]] : []), ...(clip ? [[1, `This is only known from ${sn(m.from)} on.`]] : []), ...(perMatch ? [[2, `Clubs with at least ${count(minSeasons, 'season')} in that time.`]] : [])], terms = m.term ? [m.term] : [], tries = [`${N(a)} will finish in the top 4`, `${N(a)} have the best ${id === 'ga' ? 'attack' : 'defence'} in the league`];
  const sup = MAX.test(t) || MIN.test(t), fewer = /\b(fewer|less|worse|weaker|lower)\b/.test(t), than = /\bthan\b/.test(t);
  const chart = (rows, dir) => ({ type: 'rank', title: `${cap(unit)} ${when}`, rows: pick(rows, c.clubs).map((r) => ({ t: r.t, n: r.n, hi: c.clubs.includes(r.t) })), unit: perMatch ? 'a match' : m.of, dir });
  if (b !== undefined && (than || /\bas many\b/.test(t))) {
    const y = score(b); if (!y) return null;
    const judge = /\b(better|worse|stronger|weaker)\b/.test(t) && m.good, claimMore = judge ? (/\b(worse|weaker)\b/.test(t) ? m.good < 0 : m.good > 0) : !fewer, truth = claimMore ? me.raw > y.raw : me.raw < y.raw;
    return answer({ kind: 'metric', verdict: me.raw === y.raw ? 'depends' : byFact(truth !== c.neg), say: `${N(a)} ${had} ${show(me.n)} ${when} and ${N(b)} ${had} ${perMatch ? fix(y.n, 2) : y.n}.`, read: readAs || `${N(a)} have ${claimMore ? 'more' : 'fewer'} ${m.of} than ${N(b)} ${when}.`, terms, facts: [...facts, ...(me.seasons !== y.seasons ? [[1, `${N(a)} played ${count(me.seasons, 'season')} in that time and ${N(b)} played ${y.seasons}.`]] : [])], charts: [{ type: 'versus', title: `${cap(unit)} ${when}`, a: N(a), b: N(b), rows: [{ label: cap(m.of), a: me.n, b: y.n }] }, chart(all.sort((x, z) => z.raw - x.raw)), ...extra([a, b])], tries: [`${N(a)} will finish above ${N(b)}`, ...tries] });
  }
  if (sup || readAs || /\bthan any\w*\b/.test(t)) {
    const w = t, asc = GOODWORD.test(w) && m.good ? m.good < 0 : BADWORD.test(w) && m.good ? m.good > 0 && !/dirtiest/.test(w) : MIN.test(w), rows = all.sort((x, y) => (asc ? x.raw - y.raw : y.raw - x.raw)), best = rows[0], ties = rows.filter((r) => r.raw === best.raw), is = ties.some((r) => r.t === a), rank = 1 + rows.filter((r) => (asc ? r.raw < me.raw : r.raw > me.raw)).length;
    const one = /\bone of the\b/.test(t) || (/\btop (\d+)\b/.test(t) && +t.match(/\btop (\d+)\b/)[1]);
    const truth = one ? rank <= (one === true ? 4 : one) : is;
    return answer({ kind: 'metric', verdict: readAs ? 'depends' : !one && is && ties.length > 1 ? 'depends' : byFact(truth !== c.neg), x: readAs ? 0.5 : undefined, say: is ? `${N(a)} ${had} ${show(me.n)} ${when}, ${ties.length > 1 ? `level with ${list(ties.filter((r) => r.t !== a).map((r) => N(r.t)))}` : `the ${asc ? 'fewest' : id === 'gd' ? 'best' : 'most'} of any club`}.` : `${N(best.t)} ${asc ? `${had} the fewest,` : past ? 'led with' : 'lead with'} ${show(best.n)} ${when}. ${N(a)} ${past ? 'were' : 'are'} ${nth(rank)} with ${perMatch ? fix(me.n, 2) : me.n}.`, read: readAs || `${N(a)} have the ${asc ? 'fewest' : id === 'gd' ? 'best' : 'most'} ${unit} ${when}${one ? ', or close to it' : ''}.`, terms, facts: readAs ? [[1, 'A high or low number of penalties cannot show what a referee intended.'], ...facts] : facts, charts: [chart(rows), ...extra([a])], tries });
  }
  const n = c.nums.find((x) => x < 3000);
  if (n !== undefined) {
    const over = /\b(over|more than)\b/.test(t), least = /\b(at least|or more)\b/.test(t), under = /\b(under|fewer than|less than|only|just)\b/.test(t), only = /\b(only|just)\b/.test(t), v = me.total, truth = over ? v > n : least ? v >= n : only ? v === n : under ? v < n : v >= n;
    return answer({ kind: 'metric', verdict: byFact(truth !== c.neg), say: `${N(a)} ${had} ${id === 'gd' ? show(v) : count(v, m.one, m.of)} ${when}.`, read: `${N(a)} ${had} ${over ? 'more than' : under && !only ? 'fewer than' : only ? 'exactly' : 'at least'} ${n} ${m.of} ${when}.`, terms, facts, charts: [chart(all.sort((x, y) => y.raw - x.raw)), ...extra([a])], tries });
  }
  if (id === 'pts' || (id === 'wins' && !/\bmany\b/.test(t))) return null;
  // plain praise or blame: "Everton can't score", "Spurs always concede late"
  const rows = all.sort((x, y) => y.raw - x.raw), rank = rows.findIndex((r) => r.t === a) + 1, third = rows.length / 3, lots = c.neg || /\b(few|rarely|struggle\w*|hardly|poor|bad|weak)\b/.test(t) ? rank > rows.length - third : rank <= third, mid = rank > third && rank <= rows.length - third;
  return answer({ kind: 'metric', verdict: mid ? 'depends' : byFact(lots), say: `${N(a)} ${had} ${show(me.n)} ${when}, ${rank === 1 ? 'the most' : `${nth(rank)} most`} of ${rows.length} clubs.`, read: `${N(a)} have ${c.neg ? 'few' : 'a lot of'} ${m.of} for a Premier League club.`, terms, facts, charts: [chart(rows), ...extra([a])], tries });
}
const pick = (rows, ids) => { const top = rows.slice(0, 8), more = rows.filter((r) => ids.includes(r.t) && !top.includes(r)); return [...top.slice(0, 8 - more.length), ...more]; };
function minutesOf(P, a, ss, N) { const g = ss.flatMap((s) => P.goals[s] || []).filter((x) => x.team === a); return { type: 'minutes', title: `When ${N(a)} score`, bands: BANDS.map((_, i) => g.filter((x) => band(x.min) === i).length) }; }

// "bigger", "better", "worse": no single number settles it, so show several
function better({ c, L, P, N }) {
  if (c.clubs.length !== 2 || c.players.length || !/\b(better|bigger|worse|greater|stronger|weaker|good|best|than|vs|versus|or)\b/.test(c.t)) return null;
  const [a, b] = c.clubs, sc = c.scope, one = sc.asked && sc.from === sc.to, open = !sc.asked, from = open ? L.first : sc.from, to = open ? L.now - 1 : sc.to, ss = L.seasons.filter((s) => s >= from && s <= to), worse = /\b(worse|weaker|smaller)\b/.test(c.t);
  if ((sc.kind === 'open' && !/\bbigger|ever|history\b/.test(c.t)) || one) {
    const s = one ? sc.from : L.now, x = L.row(s, a), y = L.row(s, b); if (!x || !y) return null;
    const rows = [['Points', x.pts, y.pts, 1], ['Goals', x.gf, y.gf, 1], ['Goals let in', x.ga, y.ga, -1], ['Clean sheets', x.cs, y.cs, 1]], wins = rows.filter((r) => (r[1] - r[2]) * r[3] > 0).length, up = x.pos < y.pos;
    return answer({ kind: 'better', verdict: wins === 4 ? byFact(!worse) : wins === 0 && !up ? byFact(worse) : 'depends', x: worse ? 1 - (wins + (up ? 1 : 0)) / 5 : (wins + (up ? 1 : 0)) / 5, say: `${N(a)} are ${nth(x.pos)} and ${N(b)} are ${nth(y.pos)}. ${N(a)} lead on ${wins} of these four numbers.`, read: `${N(a)} are ${worse ? 'worse' : 'better'} than ${N(b)} ${s === L.now ? 'this season' : `in ${sn(s)}`}.`, facts: [[1, 'Say which part you mean, like points or defence, for a straight answer.']], charts: [{ type: 'versus', title: s === L.now ? 'This season' : sn(s), a: N(a), b: N(b), rows: rows.map((r) => ({ label: r[0], a: r[1], b: r[2] })) }, { type: 'h2h', title: 'When they meet', a, b, ms: L.meetings(a, b) }, strip(L, [a, b], 'Every season since 1992')].filter((x) => x.type !== 'h2h' || x.ms.length), tries: [`${N(a)} will finish above ${N(b)}`, `${N(a)} have a better defence than ${N(b)}`] });
  }
  const up = ss.filter((s) => L.inLeague(s, a) && L.inLeague(s, b)), h = up.filter((s) => L.row(s, a).pos < L.row(s, b).pos).length, ms = tally(L.meetings(a, b, { from, to })), rows = [['League titles, all time', L.titles(a).length + L.oldTitles(a).length, L.titles(b).length + L.oldTitles(b).length], ['Premier League titles', L.titles(a).length, L.titles(b).length], ['Seasons finished higher', h, up.length - h], ['Wins when they meet', ms.w, ms.l]], wins = rows.filter((r) => r[1] > r[2]).length, lose = rows.filter((r) => r[1] < r[2]).length;
  return answer({ kind: 'better', verdict: wins === 4 ? byFact(!worse) : lose === 4 ? byFact(worse) : 'depends', x: worse ? lose / 4 : wins / 4, say: `${N(a)} lead ${N(b)} on ${wins} of these four numbers and trail on ${lose}.`, read: `${N(a)} are a ${worse ? 'smaller' : 'bigger'} club than ${N(b)}, judged on the league.`, facts: [[1, 'Cups, Europe, crowds and money are not counted here.']], charts: [{ type: 'versus', title: 'League history', a: N(a), b: N(b), rows: rows.map((r) => ({ label: r[0], a: r[1], b: r[2] })) }, strip(L, [a, b], 'Every season since 1992')], tries: [`${N(a)} have more titles than ${N(b)}`, `${N(a)} always beat ${N(b)}`] });
}
