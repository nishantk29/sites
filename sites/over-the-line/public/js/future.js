// Claims about how this season ends, answered from 10,000 plays of the matches still to come (public/data/forecast.json).
import { answer, byChance, chance, count, cap, sn, nth, pct, fix } from './tools.js';

const PLAY = 'In our simulations of the rest of the season,';
export function future(ctx) {
  const { c, L, P, F, N } = ctx, t = c.t;
  if (!F || c.scope.kind === 'season' || c.scope.kind === 'year' || c.scope.kind === 'range') return null;
  if (c.next && (c.clubs.length || c.players.length)) return answer({ kind: 'unsure', verdict: 'unsure', say: 'The forecast covers this season only. Next season has no results to learn from yet.', read: '', tries: c.clubs.length ? [`${N(c.clubs[0])} will win the league`, `${N(c.clubs[0])} will finish in the top 4`] : [`${P.players[c.players[0]].n} will win the Golden Boot`] });
  const s = L.now, name = sn(s), at = (team) => F.teams.indexOf(team), left = (team) => 38 - L.row(s, team).p;
  const says = (p) => (c.neg ? 1 - p : p);
  const sum = (team, a, b) => F.pos[at(team)].slice(a, b).reduce((x, y) => x + y, 0) / 1000;
  const lead = (p) => ({ verdict: byChance(says(p)), x: says(p), p: says(p) });
  const finish = (team, from, to) => ({ type: 'finish', title: `${N(team)} most often finish ${nth(F.pos[at(team)].indexOf(Math.max(...F.pos[at(team)])) + 1)}`, team, probs: F.pos[at(team)], now: L.row(s, team).pos, from, to });
  const standing = (hi, title = 'Points so far') => ({ type: 'table', title, rows: L.table(s).map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi });
  const hundred = (p, yes, no) => ({ type: 'hundred', title: `${yes} in ${p > 0 && p < 0.005 ? 'fewer than 1' : pct(p)} of 100 simulated seasons`, p, yes, no });
  const read = (what) => `${cap(what)} in the ${name} season.`;
  const club = c.clubs[0], out = club !== undefined && at(club) < 0;
  const relegation = /\b(relegat\w*|go(ing)? down|goes down|drop|bottom 3|championship|stay(ing)? up|stays up|survive|survival|beat the drop|safe)\b/.test(t);
  const saysTitle = /\b(win|wins|winning|lift|champions?|title|won)\b/.test(t) && /\b(league|title|champions?|it all|premier league)\b/.test(t) && !/champions league/.test(t);
  if (out && c.future && (relegation || saysTitle || /\btop \d/.test(t))) {
    return answer({ kind: 'future', verdict: c.neg || relegation ? 'depends' : 'no', say: `${N(club)} are not in the Premier League this season, so they cannot finish anywhere in it.`, read: read(`${N(club)} in the Premier League`),
      charts: [{ type: 'seasons', title: `${N(club)} in the Premier League`, teams: [club] }], tries: [`${N(club)} have been relegated more than anyone`, 'Arsenal will win the league'] });
  }

  // two clubs: who finishes higher
  if (c.clubs.length === 2 && /\b(above|ahead of|higher than|below|under|behind|lower than|better than|outperform)\b/.test(t) && !out && at(c.clubs[1]) >= 0 && (c.future || c.scope.kind === 'now') && c.scope.kind !== 'ever') {
    const [a, b] = c.clubs, below = /\b(below|under|behind|lower than)\b/.test(t), p = F.above[at(a)][at(b)] / 1000, q = below ? 1 - p : p;
    const ra = L.row(s, a), rb = L.row(s, b);
    return answer({ kind: 'future', ...lead(q), say: `${PLAY} ${N(a)} finish above ${N(b)} ${chance(p)}.`, read: read(`${N(a)} finish ${below ? 'below' : 'above'} ${N(b)}`), terms: ['forecast'],
      facts: [[1, `Today ${N(a)} are ${nth(ra.pos)} with ${ra.pts} points and ${N(b)} are ${nth(rb.pos)} with ${rb.pts}.`], [2, `They have finished above ${N(b)} in ${L.played(a).filter((x) => x < s && L.inLeague(x, b) && L.row(x, a).pos < L.row(x, b).pos).length} of the ${L.played(a).filter((x) => x < s && L.inLeague(x, b)).length} finished seasons they shared.`]],
      charts: [hundred(p, `${N(a)} higher`, `${N(b)} higher`), standing([a, b]), { type: 'seasons', title: 'Every season since 1992', teams: [a, b] }], tries: [`${N(b)} will finish in the top 4`, `${N(a)} always beat ${N(b)}`] });
  }
  // two clubs: the next match between them
  if (c.clubs.length === 2 && /\b(beat|beats|win against|lose to|draw with|draw against|thrash|win at|smash|win)\b/.test(t) && at(club) >= 0 && at(c.clubs[1]) >= 0 && c.future && !/always|never|usually/.test(t)) {
    const [a, b] = c.clubs, met = L.games[s].filter((g) => (g.h === a && g.a === b) || (g.h === b && g.a === a)), home = !met.some((g) => g.h === a) && !/\b(away|at club2)\b/.test(t);
    if (met.length === 2) return null;
    const venue = met.some((g) => g.h === b) ? true : home, [h, v] = venue ? [a, b] : [b, a];
    const mh = F.base * F.home * F.att[at(h)] * F.def[at(v)], mv = F.base * F.att[at(v)] * F.def[at(h)], po = (m, k) => { let x = Math.exp(-m); for (let i = 1; i <= k; i++) x *= m / i; return x; };
    let hw = 0, dr = 0, vw = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const q = po(mh, i) * po(mv, j); if (i > j) hw += q; else if (i === j) dr += q; else vw += q; }
    const win = venue ? hw : vw, lose = venue ? vw : hw, wants = /\blose to\b/.test(t) ? lose : /\bdraw\b/.test(t) ? dr : win, h2h = L.meetings(a, b);
    const word = wants === lose ? 'lose' : wants === dr ? 'draw' : 'win';
    return answer({ kind: 'future', ...lead(wants), say: `${N(a)} ${word} ${pct(wants)} times in 100 when they next ${venue ? 'host' : 'visit'} ${N(b)}.`, read: `${N(a)} ${word === 'win' ? 'beat' : word === 'lose' ? 'lose to' : 'draw with'} ${N(b)} ${venue ? 'at home' : 'away'} in the league this season.`, terms: ['forecast'],
      facts: [[1, `A draw comes up ${pct(dr)} times in 100 and ${N(b)} win ${pct(lose)}.`], [2, 'It uses results only. Injuries, suspensions and team news are not in it.'], [3, `Expected goals: ${N(h)} ${fix(mh)}, ${N(v)} ${fix(mv)}.`]],
      charts: [{ type: 'split', title: 'The next meeting', parts: [{ label: `${N(a)} win`, n: win, hi: word === 'win' }, { label: 'Draw', n: dr, hi: word === 'draw' }, { label: `${N(b)} win`, n: lose, hi: word === 'lose' }] }, ...(h2h.length ? [{ type: 'h2h', title: 'Every league meeting since 1992', a, b, ms: h2h }] : [])],
      tries: [`${N(a)} always beat ${N(b)}`, `${N(a)} will finish above ${N(b)}`] });
  }

  // a player's goals, or the Golden Boot
  const who = c.players[0], boots = /\b(golden boot|top scorer|top goalscorer|most goals|leading scorer)\b/.test(t);
  if (who !== undefined && (boots || (c.nums.length && /\b(goals?|score|get|reach|hit)\b/.test(t))) && c.future && c.scope.kind !== 'ever') {
    const row = F.boot.find((b) => b[0] === who), now = P.scored(who, { from: s }).length, me = P.players[who].n;
    const chasers = F.boot.slice().sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, 6).map((b) => ({ label: P.players[b[0]].n, n: b[1], hi: b[0] === who }));
    if (boots) {
      const p = row ? row[2] / 1000 : 0, top = P.scorers({ from: s })[0];
      return answer({ kind: 'future', ...lead(p), say: `${PLAY} ${me} ends as top scorer ${chance(p)}.`, read: `${me} is the league's top scorer in ${name}.`, terms: ['golden boot', 'forecast'],
        facts: [[1, top.p === who ? `${me} leads with ${count(now, 'goal')}.` : `${me} has ${count(now, 'goal')}. ${P.players[top.p].n} leads with ${top.n}.`], [2, `Past seasons ended with a top scorer on ${Math.min(...L.done.slice(-15).map((x) => P.boot(x).n))} to ${Math.max(...L.done.slice(-15).map((x) => P.boot(x).n))} goals over the last 15 years.`]],
        charts: [hundred(p, me, 'Someone else'), { type: 'rank', title: 'Goals so far this season', rows: chasers.sort((a, b) => b.n - a.n), unit: 'goals' }], tries: [`${me} will score 25 goals this season`, 'The Golden Boot winner always wins the league'] });
    }
    const want = c.nums[0];
    const p = now >= want ? 1 : row ? row[3].slice(want - now).reduce((a, b) => a + b, 0) / 1000 : 0;
    if (want > 60) return null;
    let mid = now; if (row) { let k = 0; mid = now + row[3].findIndex((x) => (k += x) >= 500); }
    return answer({ kind: 'future', ...lead(p), say: now >= want ? `${me} already has ${count(now, 'goal')} this season.` : `${PLAY} ${me} reaches ${want} league goals ${chance(p)}.`, read: `${me} scores at least ${want} Premier League goals in ${name}.`, terms: ['forecast'],
      facts: [[1, `${me} has ${count(now, 'goal')}${row ? ` and most often ends on about ${mid}` : ''}.`], [2, `The forecast uses goals per match over three seasons and how often ${me} plays.`]],
      charts: row ? [{ type: 'columns', title: `Where ${me} ends the season`, cols: row[3].map((n, i) => ({ label: `${now + i}`, n: n / 10, hi: now + i >= want })), unit: 'times in 100', mark: want }] : [], tries: [`${me} will win the Golden Boot`, `${me} has scored 100 Premier League goals`] });
  }
  if (club === undefined || out) return null;
  const r = L.row(s, club), stay = /\b(stay(ing)? up|stays up|survive|survival|beat the drop|safe|avoid)\b/.test(t);

  // points
  const pts = t.match(/\b(\d+)\+? (?:or more )?points\b/);
  if (pts && c.future && !relegation) {
    const want = +pts[1], under = /\b(under|fewer than|less than|below)\b/.test(t), [lo, h] = F.pts[at(club)], over = h.reduce((n, x, i) => n + (lo + i >= want ? x : 0), 0) / 1000;
    let k = 0; const mid = lo + h.findIndex((x) => (k += x) >= 500);
    return answer({ kind: 'future', ...lead(under ? 1 - over : over), say: `${PLAY} ${N(club)} reach ${want} points ${chance(over)}.`, read: read(`${N(club)} finish with ${under ? 'fewer than' : 'at least'} ${want} points`), terms: ['points', 'forecast'],
      facts: [[1, `They have ${r.pts} from ${r.p} matches and most often end on about ${mid}.`], [2, `${want} points would have finished ${nth(1 + Math.round(L.done.slice(-10).reduce((n, x) => n + L.table(x).filter((q) => q.pts > want).length, 0) / 10))} on average over the last ten seasons.`]],
      charts: [{ type: 'columns', title: `${N(club)}: points at the end`, cols: h.map((n, i) => ({ label: `${lo + i}`, n: n / 10, hi: lo + i >= want })), unit: 'times in 100', mark: want }, standing([club])], tries: [`${N(club)} will finish in the top 4`, '40 points keeps you up'] });
  }
  if (relegation && (c.future || c.scope.kind === 'now')) {
    const p = sum(club, 17, 20), q = stay ? 1 - p : p;
    const ever = L.done.filter((x) => L.down(x).includes(club)).length;
    return answer({ kind: 'future', ...lead(q), say: stay ? `${PLAY} ${N(club)} stay up ${chance(1 - p)}.` : `${PLAY} ${N(club)} go down ${chance(p)}.`, read: read(`${N(club)} ${stay ? 'stay out of' : 'finish in'} the bottom three`), terms: ['relegation', 'forecast'],
      facts: [[1, `They are ${nth(r.pos)} with ${r.pts} points from ${r.p} matches. The bottom three go down.`], [2, ever ? `They have gone down from the Premier League ${ever === 1 ? 'once' : `${ever} times`}.` : 'They have never gone down from the Premier League.'], [3, `They have scored ${r.gf} and let in ${r.ga}.`]],
      charts: [finish(club, 18, 20), standing([club]), hundred(p, `${N(club)} go down`, 'They stay up')], tries: ['Teams bottom at Christmas always go down', 'Promoted teams always go straight back down'] });
  }
  if (saysTitle && (c.future || c.scope.kind === 'now') && !/christmas/.test(t)) {
    const p = sum(club, 0, 1), lead1 = L.table(s)[0], gap = lead1.pts - r.pts, best = Math.max(...F.teams.map((_, i) => F.pos[i][0])), fav = F.teams[F.pos.findIndex((x) => x[0] === best)];
    const back = L.done.filter((x) => { const y = L.table(x, { until: 145 }).find((q) => q.t === L.champion(x)); return L.table(x, { until: 145 })[0].pts - y.pts >= gap; }).length;
    return answer({ kind: 'future', ...lead(p), say: `${PLAY} ${N(club)} win the league ${chance(p)}.`, read: read(`${N(club)} finish first`), terms: ['forecast', 'goal difference'],
      facts: [[1, gap ? `They are ${nth(r.pos)}, ${count(gap, 'point')} behind ${N(lead1.t)}, with ${left(club)} matches left.` : `They lead on ${r.pts} points with ${left(club)} matches left.`],
        ...(club !== fav ? [[1, `The favourites are ${N(fav)}, who win it ${chance(best / 1000)}.`]] : []),
        ...(gap > 0 ? [[2, back ? `${back === 1 ? 'One champion has' : `${back} champions have`} been ${count(gap, 'point')} or more behind at Christmas since 1992.` : `No champion since 1992 has been ${count(gap, 'point')} behind at Christmas.`]] : []),
        [3, `They have won the Premier League ${L.titles(club).length ? `in ${L.titles(club).length} of 34 seasons` : 'in none of its 34 finished seasons'}.`]],
      charts: [finish(club, 1, 1), standing([club, fav]), hundred(p, `${N(club)} champions`, 'Someone else')], tries: [club === fav ? 'The team top at Christmas always wins the league' : `${N(club)} will finish in the top 4`, `${N(club)} have never won the league`, 'Defence wins titles'] });
  }
  // a range of places
  const topN = t.match(/\btop (\d+)\b/), europe = /\b(champions league|ucl)\b/.test(t) ? 4 : /\b(europe|european football|qualify for europe)\b/.test(t) ? 6 : 0, half = /\btop half\b/.test(t) ? 10 : 0, bottomHalf = /\bbottom half\b/.test(t);
  const place = t.match(/\b(?:finish|come|end up|be|finishing)\D{0,12}(\d+)(?:st|nd|rd|th)\b/) || (/\b(second|runners up|runner up)\b/.test(t) && [0, 2]) || (/\b(third)\b/.test(t) && [0, 3]) || (/\b(finish bottom|come last|finish last|rock bottom|dead last)\b/.test(t) && [0, 20]) || (/\bmid ?table\b/.test(t) && [0, 0]);
  if ((topN || europe || half || bottomHalf || place) && (c.future || /finish|get|qualif/.test(t)) && c.scope.kind !== 'ever') {
    let [a, b] = topN ? [1, +topN[1]] : europe ? [1, europe] : half ? [1, 10] : bottomHalf ? [11, 20] : +place[1] ? [+place[1], +place[1]] : [8, 14];
    if (b > 20) return null;
    const p = sum(club, a - 1, b), word = a === b ? (a === 20 ? 'finish bottom' : `finish ${nth(a)}`) : a === 1 ? `finish in the top ${b}` : a === 11 ? 'finish in the bottom half' : 'finish between 8th and 14th';
    return answer({ kind: 'future', ...lead(p), say: `${PLAY} ${N(club)} ${word} ${chance(p)}.`, read: read(`${N(club)} ${word}`), terms: ['forecast', ...(b === 4 ? ['top four'] : [])],
      facts: [[1, `They are ${nth(r.pos)} with ${r.pts} points from ${r.p} matches.`], ...(europe === 4 ? [[1, 'Fourth place always qualifies for the Champions League. Fifth has too in some seasons, which this answer leaves out.']] : europe ? [[1, 'Places below fifth depend on who wins the cups, so this uses the top six.']] : []), [2, `They have done it in ${L.played(club).filter((x) => x < s && L.row(x, club).pos >= a && L.row(x, club).pos <= b).length} of ${L.played(club).filter((x) => x < s).length} finished Premier League seasons.`]],
      charts: [finish(club, a, b), standing([club]), { type: 'seasons', title: `${N(club)} since 1992`, teams: [club], to: b }], tries: [`${N(club)} will win the league`, `${N(club)} have the best defence in the league`] });
  }
  return null;
}
