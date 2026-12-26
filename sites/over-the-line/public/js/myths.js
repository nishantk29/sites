// The things people say about football in general: Christmas, 40 points, home advantage, late goals, two goal leads.
import { answer, byFact, count, cap, sn, pct, fix, times, list } from './tools.js';
import { EVENTS_FROM, BANDS, band } from './people.js';

const XMAS = 146; // 25 December, counted from 1 August
export function myth(ctx) {
  const { c, L, P, N } = ctx, t = c.t, all = L.done, s = L.now;
  const has = (...res) => res.every((r) => r.test(t));

  if (has(/\bpenalt\w+\b/, /\b(more|up|increas\w*|than ever|since|too many|rising)\b/) && !c.clubs.length && !c.players.length && !c.refs.length) {
    const ss = all.filter((x) => x >= EVENTS_FROM), rows = ss.map((x) => ({ s: x, v: Math.round((P.goals[x].filter((g) => g.kind === 1).length / L.games[x].length) * 100) })), avg = (r) => r.reduce((n, x) => n + x.v, 0) / r.length, b = avg(rows.filter((r) => r.s < 2019)), a = avg(rows.filter((r) => r.s >= 2019)), up = a > b + 1.5;
    return answer({ kind: 'myth', verdict: Math.abs(a - b) <= 1.5 ? 'no' : byFact(up !== /\bfewer|less\b/.test(t)), say: `There were ${fix(a)} penalties scored in every 100 matches from 2019/20, when VAR came in, against ${fix(b)} before.`, read: 'More penalties are scored since VAR arrived in 2019/20.', facts: [[1, 'Counts penalties that were scored, from 2010/11 on. Missed ones are not in the data.']], charts: [{ type: 'trend', title: 'Penalties scored in every 100 matches', pts: rows, unit: 'in 100 matches', mark: 2019, markLabel: 'VAR arrives' }], tries: ['Man United get the most penalties', 'Referees favour the home team'] });
  }

  if (has(/\bchristmas\b/)) {
    const bottom = /\b(bottom|last|relegat\w*|go down|goes down|stays? up|survive)\b/.test(t) && !/\b(win|title|champions?|top)\b/.test(t);
    const rows = all.map((x) => { const tb = L.table(x, { until: XMAS }); const id = (bottom ? tb.at(-1) : tb[0]).t; return { s: x, t: id, yes: bottom ? L.down(x).includes(id) : L.champion(x) === id }; }), flop = !bottom && /\b(bottl\w*|blow\w*|throw\w*|chok\w*|doesnt win|dont win|lose it|lose the league)\b/.test(t);
    const who = c.clubs[0], mine = who === undefined ? rows : rows.filter((r) => r.t === who), n = mine.filter((r) => r.yes).length, now = L.table(s, { until: XMAS }), today = bottom ? now.at(-1) : now[0];
    if (who !== undefined && !mine.length && !/\bif\b/.test(t)) {
      const isTop = today.t === who;
      return answer({ kind: 'myth', verdict: (isTop !== c.neg) ? 'yes' : 'no', say: `${N(who)} have not been ${bottom ? 'bottom' : 'top'} at Christmas in a finished Premier League season${isTop ? ', but they are this year' : ''}.`, read: `${N(who)} ${bottom ? 'bottom' : 'top'} of the Premier League on Christmas Day.`, charts: [tallyChart(rows, bottom)], tries: ['The team top at Christmas always wins the league'] });
    }
    // "Leicester were bottom at Christmas" asks where they stood, not how the season ended
    if (who !== undefined && !flop && !/\b(always|every|usually|often|if|go(es|ing)?|went|stay\w*|relegat\w*|surviv\w*|win|wins|won|title|champions?|doomed|guarantee\w*|doesnt|dont)\b/.test(t)) {
      const asked = c.scope.kind === 'season' ? mine.filter((r) => r.s === c.scope.from) : mine, place = bottom ? 'bottom' : 'top', not = c.neg || /\bnever\b/.test(t), when = asked.map((r) => sn(r.s));
      return answer({ kind: 'myth', verdict: byFact(asked.length > 0 !== not), say: asked.length ? `${N(who)} were ${place} at Christmas in ${asked.length > 6 ? `${asked.length} seasons, most recently ${when.at(-1)}` : list(when)}.` : `${N(who)} were not ${place} at Christmas in ${sn(c.scope.from)}. They were in ${list(mine.map((r) => sn(r.s)))}.`,
        read: `${N(who)} ${place} of the Premier League on Christmas Day${c.scope.kind === 'season' ? ` in ${sn(c.scope.from)}` : ''}.`, facts: [[1, bottom ? (n === mine.length ? 'They went down every time.' : n ? `They went down ${times(n)}.` : 'They stayed up.') : n === mine.length ? 'They went on to win the league every time.' : n ? `They went on to win the league ${times(n)}.` : 'They did not go on to win the league.'], [3, 'Counted at the end of 25 December. A few seasons had clubs with a match in hand.']],
        charts: [tallyChart(mine.length < 4 ? rows : mine, bottom)], tries: [bottom ? 'Teams bottom at Christmas always go down' : 'The team top at Christmas always wins the league'] });
    }
    const share = flop ? 1 - n / mine.length : n / mine.length, strong = /\b(always|every|guarantee\w*|certain|never|doomed)\b/.test(t), never = /\bnever\b/.test(t);
    const verdict = strong && !never ? (share === 1 ? 'yes' : 'no') : never ? (share === 0 || (bottom && share === 1) ? 'yes' : 'no') : share >= 0.75 ? 'yes' : share <= 0.25 ? 'no' : 'depends';
    return answer({ kind: 'myth', verdict: who !== undefined && strong && verdict === 'no' && never && n ? 'no' : verdict, x: strong ? (verdict === 'yes' ? 1 : share * 0.55) : share, say: who === undefined ? `The team ${bottom ? 'bottom at Christmas went down' : 'top at Christmas won the league'} in ${n} of ${mine.length} seasons.` : `${N(who)} have been ${bottom ? 'bottom' : 'top'} at Christmas ${times(mine.length)} and ${n ? `${bottom ? 'went down' : 'won the league'} ${times(n)}` : bottom ? 'never went down' : 'never won it'}.`,
      read: `${who === undefined ? 'The club' : N(who)} ${bottom ? 'bottom' : 'top'} of the table on Christmas Day ${bottom ? (who === undefined ? 'is relegated' : 'are relegated') : `${flop ? (who === undefined ? 'does not finish' : 'do not finish') : who === undefined ? 'finishes' : 'finish'} first`}.`, terms: bottom ? ['relegation'] : [],
      facts: [[1, `${N(today.t)} are ${bottom ? 'bottom' : 'top'} this Christmas, on ${count(today.pts, 'point')}.`], ...(bottom ? [[2, `The ones who got out: ${list(rows.filter((r) => !r.yes).map((r) => `${N(r.t)} in ${sn(r.s)}`))}.`]] : [[2, xmasByClub(rows, N)]]), [3, 'Counted at the end of 25 December. A few seasons had clubs with a match in hand.']],
      charts: [tallyChart(mine.length < 4 ? rows : mine, bottom), { type: 'table', title: 'This Christmas', rows: now.map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi: [today.t] }], tries: [`${N(today.t)} will ${bottom ? 'go down' : 'win the league'}`, bottom ? '40 points keeps you up' : 'Teams bottom at Christmas always go down'] });
  }

  const forty = t.match(/\b(3\d|4\d)\+? points\b/);
  if (forty && /\b(safe|safety|stay up|stays up|keeps? you up|survive|survival|enough|need|avoid|relegat\w*|go down|guarantee\w*)\b/.test(t) && !c.clubs.length) {
    const want = +forty[1], ss = all.filter((x) => L.games[x].length === 380), rows = ss.map((x) => { const d = L.down(x), tb = L.table(x), best = Math.max(...tb.filter((r) => d.includes(r.t)).map((r) => r.pts)); return { s: x, need: best + 1, r: tb.find((r) => d.includes(r.t) && r.pts === best) }; });
    const ok = rows.filter((r) => r.r.pts < want).length, needs = /\bneed\b/.test(t), avg = rows.reduce((n, r) => n + r.r.pts, 0) / rows.length;
    const verdict = needs ? (avg >= want - 1 ? 'yes' : 'no') : ok === rows.length ? 'yes' : ok / rows.length >= 0.8 ? 'yes' : ok / rows.length > 0.4 ? 'depends' : 'no';
    return answer({ kind: 'myth', verdict: c.neg ? flip(verdict) : verdict, x: c.neg ? 1 - ok / rows.length : needs ? 0.2 : ok / rows.length, say: needs ? `The best relegated team has averaged ${fix(avg)} points, so you rarely need ${want}.` : `${want} points was enough in ${ok} of ${rows.length} seasons with 38 matches.`, read: `A club that reaches ${want} points stays in the Premier League.`, terms: ['relegation', 'points'],
      facts: [[1, `On average the best team to go down had ${fix(avg)} points.`], [2, rows.some((r) => r.r.pts >= want) ? `Clubs that went down with ${want} or more: ${list(rows.filter((r) => r.r.pts >= want).map((r) => `${N(r.r.t)} in ${sn(r.s)} on ${r.r.pts}`))}.` : `Nobody has gone down with ${want} or more since the league went to 38 matches.`], [3, 'The three seasons with 42 matches, 1992 to 1995, are left out.']],
      charts: [{ type: 'trend', title: 'Points of the best team that went down', pts: rows.map((r) => ({ s: r.s, v: r.r.pts, tip: N(r.r.t) })), line: want, lineLabel: `${want} points`, unit: 'points' }], tries: ['Teams bottom at Christmas always go down', 'Promoted teams always go straight back down'] });
  }

  const need = t.match(/\b([6-9]\d|100)\+? points\b/);
  if (need && /\b(win|wins|enough|need|title|champions?)\b/.test(t) && !c.clubs.length && !/\brecord|most\b/.test(t)) {
    const n = +need[1], ss = all.filter((x) => L.games[x].length === 380), ch = ss.map((x) => ({ s: x, v: L.table(x)[0].pts, tip: N(L.table(x)[0].t), enough: L.table(x)[1].pts + 1 })), got = ch.filter((r) => r.v >= n).length, ok = ch.filter((r) => n >= r.enough).length, needs = /\bneed\w*|takes?\b/.test(t);
    return answer({ kind: 'myth', verdict: needs ? (got === ch.length ? 'yes' : got / ch.length > 0.6 ? 'depends' : 'no') : ok === ch.length ? 'yes' : ok / ch.length > 0.4 ? 'depends' : 'no', x: (needs ? got : ok) / ch.length, say: needs ? `${got} of the ${ch.length} champions since 1995/96 had ${n} points or more.` : `${n} points would have won the league in ${ok} of ${ch.length} seasons.`, read: needs ? `A team must reach ${n} points to win the league.` : `${n} points is enough to win the league.`, terms: ['points'], facts: [[1, `One point more than the runners-up would have done it, which was ${Math.min(...ch.map((r) => r.enough))} at the lowest and ${Math.max(...ch.map((r) => r.enough))} at the highest.`]], charts: [{ type: 'trend', title: 'Points won by the champions', pts: ch, line: n, lineLabel: `${n} points`, unit: 'points' }], tries: ['40 points keeps you up', 'Arsenal will get 85 points'] });
  }

  if (/\b(home advantage|playing at home|home teams?|home sides?|home crowd|home field|home games)\b/.test(t) && !c.clubs.length && !c.refs.length && !/\bref\w*\b/.test(t)) {
    const share = (x) => { const g = L.games[x]; return { s: x, h: g.filter((m) => m.hg > m.ag).length / g.length, d: g.filter((m) => m.hg === m.ag).length / g.length, a: g.filter((m) => m.hg < m.ag).length / g.length }; };
    const rows = all.map(share), g = all.flatMap((x) => L.games[x]), h = g.filter((m) => m.hg > m.ag).length / g.length, d = g.filter((m) => m.hg === m.ag).length / g.length, covid = share(2020), early = rows.slice(0, 5).reduce((n, r) => n + r.h - r.a, 0) / 5, late = rows.slice(-5).reduce((n, r) => n + r.h - r.a, 0) / 5;
    const gone = /\b(myth|doesnt|no longer|dead|gone|overrated|isnt|disappear\w*)\b/.test(t), shrink = /\b(shrink\w*|smaller|falling|declin\w*|less|weaker|fading|disappearing)\b/.test(t), win = /\balways\b/.test(t);
    return answer({ kind: 'myth', verdict: win ? 'no' : shrink ? (late < early * 0.8 ? 'yes' : 'no') : gone ? 'no' : 'yes', say: shrink ? `The gap between home and away wins has gone from ${pct(early)} in every 100 matches to ${pct(late)}.` : `Home teams have won ${pct(h)} of every 100 matches and away teams ${pct(1 - h - d)}.`, read: shrink ? 'Playing at home helps less than it used to.' : win ? 'The home team wins every time.' : 'Teams win more often at home than away.',
      facts: [[1, `The other ${pct(d)} were draws.`], [2, `In 2020/21, played almost entirely without crowds, away teams won more often than home teams: ${pct(covid.a)} to ${pct(covid.h)} in every 100.`], [3, `Over the last five finished seasons home teams won ${pct(rows.slice(-5).reduce((n, r) => n + r.h, 0) / 5)} in 100.`]],
      charts: [{ type: 'split', title: 'Every match since 1992', parts: [{ label: 'Home win', n: h, hi: true }, { label: 'Draw', n: d }, { label: 'Away win', n: 1 - h - d }] }, { type: 'trend', title: 'Home wins in every 100 matches', pts: rows.map((r) => ({ s: r.s, v: Math.round(r.h * 100) })), unit: 'home wins in 100', mark: 2020, markLabel: 'No crowds' }], tries: ['Referees favour the home team', 'Liverpool are unbeatable at home'] });
  }

  if (/\b2-0\b|\b2 (?:goal|nil)(?: goal)? ?(?:lead|up)?\b|\b2 (?:goals? )?(?:up|ahead)\b/.test(t) && /\b(dangerous|lead|safe|worst|up|ahead)\b/.test(t)) {
    const res = leads(L, P, 2), one = leads(L, P, 1), n = res.w + res.d + res.l, w = res.w / n, safe = /\bsafe\b/.test(t) && !c.neg;
    return answer({ kind: 'myth', verdict: safe ? 'yes' : 'no', x: safe ? w : 1 - w, say: `Teams that went 2-0 up won ${pct(w)} of every 100 matches and lost ${pct(res.l / n)}.`, read: safe ? 'A team that goes 2-0 up usually wins.' : 'A 2-0 lead is easy to throw away.',
      facts: [[1, `Teams that went 1-0 up won ${pct(one.w / (one.w + one.d + one.l))} in 100, so the second goal makes a lead much safer.`], [2, `That is ${count(n, 'match', 'matches')} since ${sn(EVENTS_FROM)}, the first season with the order of every goal.`], [3, `${count(res.l, 'team')} lost from 2-0 up.`]],
      charts: [{ type: 'split', title: 'After going 2-0 up', parts: [{ label: 'Won', n: w, hi: true }, { label: 'Drew', n: res.d / n }, { label: 'Lost', n: res.l / n }] }, { type: 'split', title: 'After going 1-0 up', parts: [{ label: 'Won', n: one.w / (one.w + one.d + one.l), hi: true }, { label: 'Drew', n: one.d / (one.w + one.d + one.l) }, { label: 'Lost', n: one.l / (one.w + one.d + one.l) }] }], tries: ['The team that scores first usually wins', 'Goals are later than they used to be'] });
  }
  if (/\b(scores?|scoring|get|gets) (the )?(first|opening)( goal)?\b|\bfirst goal\b/.test(t) && !c.clubs.length && !c.players.length) {
    const r = leads(L, P, 1, true), n = r.w + r.d + r.l, w = r.w / n, always = /\balways\b/.test(t);
    return answer({ kind: 'myth', verdict: always ? 'no' : c.neg ? 'no' : 'yes', x: always ? 0.4 : w, say: `The team that scored first won ${pct(w)} of every 100 matches and lost only ${pct(r.l / n)}.`, read: always ? 'The team that scores first always wins.' : 'The team that scores first usually wins.', facts: [[2, `Counted from ${count(n, 'match', 'matches')} with a goal since ${sn(EVENTS_FROM)}.`]],
      charts: [{ type: 'split', title: 'After scoring first', parts: [{ label: 'Won', n: w, hi: true }, { label: 'Drew', n: r.d / n }, { label: 'Lost', n: r.l / n }] }], tries: ['2-0 is the most dangerous lead', 'Home advantage is real'] });
  }

  if (/\bpromoted\b|\bnewly promoted\b|\bcome up\b/.test(t) && !c.clubs.length) {
    const ss = all.filter((x) => x > L.first), rows = ss.map((x) => { const u = L.up(x), d = L.down(x); return { s: x, n: u.filter((q) => d.includes(q)).length, of: u.length, all: u }; }), n = rows.reduce((a, r) => a + r.n, 0), of = rows.reduce((a, r) => a + r.of, 0), always = /\b(always|every|all)\b/.test(t), recent = rows.slice(-3), rn = recent.reduce((a, r) => a + r.n, 0);
    const stays = /\b(stay up|survive|do well)\b/.test(t);
    return answer({ kind: 'myth', verdict: always ? 'no' : 'depends', x: always ? 0.3 : (stays ? 1 - n / of : n / of), say: `${n} of the ${of} promoted teams went straight back down, ${pct(n / of)} in every 100.`, read: 'A club that comes up from the Championship goes down the next season.', terms: ['relegation'],
      facts: [[1, `In the last three finished seasons it was ${rn} of ${recent.reduce((a, r) => a + r.of, 0)}.`], [2, `All of a season's promoted teams went down together in ${list(rows.filter((r) => r.n === r.of).map((r) => sn(r.s))) || 'no season'}.`], [3, `This season's promoted teams are ${list(L.up(s).map(N))}.`]],
      charts: [{ type: 'trend', title: 'Promoted teams that went straight down', pts: rows.map((r) => ({ s: r.s, v: r.n })), unit: 'teams', bars: true }, { type: 'table', title: 'The table today', rows: L.table(s).map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi: L.up(s) }], tries: L.up(s).slice(0, 2).map((q) => `${N(q)} will be relegated`) });
  }

  if (/\b(defen[cs]es?|attacks?)\b/.test(t) && /\b(titles?|leagues?|championships?|trophies)\b/.test(t) && /\bwins?\b/.test(t) && !c.clubs.length) {
    const rows = all.map((x) => { const tb = L.table(x), ch = tb[0]; return { s: x, t: ch.t, def: tb.every((r) => r.ga >= ch.ga), att: tb.every((r) => r.gf <= ch.gf) }; }), d = rows.filter((r) => r.def).length, a = rows.filter((r) => r.att).length, attack = /\battacks?\b.{0,12}\bwins? (?:you )?(?:the )?(?:titles?|leagues?|championships?|trophies)\b/.test(t) && !/\bdefen[cs]es?\b.{0,12}\bwins? (?:you )?(?:the )?(?:titles?|leagues?|championships?|trophies)\b/.test(t);
    const mine = attack ? a : d;
    return answer({ kind: 'myth', verdict: 'depends', x: mine / rows.length, say: `Champions had the best defence in ${d} of ${rows.length} seasons and the best attack in ${a}.`, read: `The champions are the team with the best ${attack ? 'attack' : 'defence'}.`,
      facts: [[1, `${rows.filter((r) => r.def && r.att).length} champions had both. ${rows.filter((r) => !r.def && !r.att).length} had neither.`], [2, `Best means fewest conceded or most scored, counting ties.`]],
      charts: [{ type: 'tally', title: attack ? 'Champions with the best attack' : 'Champions with the best defence', items: rows.map((r) => ({ label: sn(r.s), sub: N(r.t), yes: attack ? r.att : r.def })), yes: attack ? 'Best attack' : 'Best defence', no: 'Not the best' }, { type: 'versus', title: 'Seasons the champions led the league', a: 'Best defence', b: 'Best attack', rows: [{ label: 'of 34 seasons', a: d, b: a }] }], tries: ['The team top at Christmas always wins the league', 'Arsenal have the best defence in the league'] });
  }

  if (/\bgolden boot\b/.test(t) && /\b(wins?|champions?)\b/.test(t) && !c.players.length && !c.clubs.length) {
    const rows = all.filter((x) => x >= EVENTS_FROM).map((x) => { const b = P.boot(x), cl = b.who.map((p) => P.spells(p, { from: x, to: x }).map((q) => q[1])).flat(); return { s: x, yes: cl.includes(L.champion(x)), who: b.who }; }), n = rows.filter((r) => r.yes).length;
    return answer({ kind: 'myth', verdict: /\b(always|every)\b/.test(t) ? 'no' : n / rows.length > 0.75 ? 'yes' : n / rows.length < 0.25 ? 'no' : 'depends', x: n / rows.length, say: `The top scorer's club won the league in ${n} of the last ${rows.length} seasons.`, read: "The Golden Boot winner's team wins the league.", terms: ['golden boot'], facts: [[2, 'Shared Golden Boots count if any of the winners was a champion.']],
      charts: [{ type: 'tally', title: 'Top scorer, champion?', items: rows.map((r) => ({ label: sn(r.s), sub: r.who.map((p) => P.players[p].n.split(' ').at(-1)).join(', '), yes: r.yes })), yes: 'Won the league', no: 'Did not' }], tries: ['Haaland will win the Golden Boot', 'Defence wins titles'] });
  }

  if (!c.clubs.length && !c.players.length && /\b(late goals?|later|stoppage time|added time|injury time|last minute|final (?:15|minutes)|dying minutes)\b/.test(t) && /\bgoals?\b|\bscored\b/.test(t)) {
    const ss = all.filter((x) => x >= EVENTS_FROM), g = ss.flatMap((x) => P.goals[x]), bands = BANDS.map((_, i) => g.filter((x) => band(x.min) === i).length), late = (x) => P.goals[x].filter((q) => q.min > 75).length / P.goals[x].length, early = ss.slice(0, 5), end = ss.slice(-3), a = early.reduce((n, x) => n + late(x), 0) / early.length, b = end.reduce((n, x) => n + late(x), 0) / end.length, more = /\b(more|later|than|increas\w*|rising)\b/.test(t);
    return answer({ kind: 'myth', verdict: more ? (b > a + 0.01 ? 'yes' : 'no') : 'yes', say: more ? `Goals after the 75th minute went from ${pct(a)} in every 100 to ${pct(b)}.` : `${pct(bands[5] / g.length)} of every 100 goals come in the last 15 minutes, more than in any other 15.`, read: more ? 'A bigger share of goals now comes late in matches.' : 'More goals are scored in the last 15 minutes than at any other time.',
      facts: [[1, 'The last 15 minutes include stoppage time, so they are really longer than 15.'], [2, `Referees have added more time since 2023/24. Counted from ${count(g.length, 'goal')} since ${sn(EVENTS_FROM)}.`]],
      charts: [{ type: 'minutes', title: 'When goals are scored', bands }, { type: 'trend', title: 'Goals after the 75th minute, in every 100', pts: ss.map((x) => ({ s: x, v: Math.round(late(x) * 100) })), unit: 'in 100' }], tries: ['The team that scores first usually wins', 'Man United score the most late goals'] });
  }
  if (!c.clubs.length && !c.players.length && /\bgoals?\b/.test(t) && /\b(more|fewer|less|higher|lower|than ever|used to|increas\w*|rising|boring|record)\b/.test(t) && !/\b(own|penalt\w+)\b/.test(t) && !/\b(player|striker|scorer|anyone|one man)\b/.test(t)) {
    const rows = all.map((x) => ({ s: x, v: L.games[x].reduce((n, g) => n + g.hg + g.ag, 0) / L.games[x].length })), last = rows.at(-1), top = rows.slice().sort((a, b) => b.v - a.v), nowV = L.games[s].reduce((n, g) => n + g.hg + g.ag, 0) / L.games[s].length, old = rows.slice(0, 10).reduce((n, r) => n + r.v, 0) / 10, recent = rows.slice(-5).reduce((n, r) => n + r.v, 0) / 5, fewer = /\b(fewer|less|boring|lower)\b/.test(t), ever = /\bever\b|\brecord\b/.test(t);
    const ok = ever ? top[0].s === last.s : recent > old + 0.05;
    return answer({ kind: 'myth', verdict: fewer ? (recent < old - 0.05 ? 'yes' : 'no') : ok ? 'yes' : 'no', say: ever ? `The highest was ${sn(top[0].s)}, at ${fix(top[0].v, 2)} goals a match. This season is at ${fix(nowV, 2)}.` : `The last five seasons averaged ${fix(recent, 2)} goals a match. The first ten averaged ${fix(old, 2)}.`, read: `There are ${fewer ? 'fewer' : 'more'} goals ${ever ? 'than in any season before' : 'than there used to be'}.`,
      facts: [[1, `The lowest season was ${sn(top.at(-1).s)}, at ${fix(top.at(-1).v, 2)}.`]], charts: [{ type: 'trend', title: 'Goals in an average match', pts: rows.map((r) => ({ s: r.s, v: +r.v.toFixed(2) })), unit: 'goals a match' }], tries: ['Goals are later than they used to be', 'The Premier League is more competitive than ever'] });
  }

  if (!c.clubs.length && /\b(competitive|predictable|unpredictable|one team league|1 team league|anyone can (?:beat|win)|closer than ever|closest)\b/.test(t)) {
    const rows = all.filter((x) => L.games[x].length === 380).map((x) => { const tb = L.table(x); return { s: x, v: tb[0].pts - tb[1].pts, spread: tb[3].pts - tb[16].pts, t: tb[0].t }; }), a = rows.slice(0, 10), b = rows.slice(-10), avg = (r, k) => r.reduce((n, x) => n + x[k], 0) / r.length, champs = (r) => new Set(r.map((x) => x.t)).size, anti = /\b(predictable|one team|1 team)\b/.test(t) && !/unpredictable/.test(t);
    return answer({ kind: 'myth', verdict: 'depends', x: anti ? 0.45 : 0.45, say: `${champs(b)} different champions in the last ten seasons, against ${champs(a)} in the ten from 1995/96.`, read: anti ? 'The Premier League is easy to predict.' : 'The Premier League is closer than it used to be.', facts: [[1, `The champions finished ${fix(avg(b, 'v'))} points clear on average in the last ten. In the ten from 1995/96 it was ${fix(avg(a, 'v'))}.`], [2, `From 4th down to 17th the gap averaged ${fix(avg(b, 'spread'))} points, against ${fix(avg(a, 'spread'))} before.`]],
      charts: [{ type: 'trend', title: 'Points between first and second', pts: rows.map((r) => ({ s: r.s, v: r.v })), unit: 'points', bars: true }], tries: ['Home advantage is shrinking', 'There are more goals than ever'] });
  }

  if (/\bbig (6|six)\b/.test(t)) {
    const six = ['Arsenal', 'Chelsea', 'Liverpool', 'Manchester City', 'Manchester United', 'Tottenham Hotspur'].map((x) => L.teams.indexOf(x)), ss = all.filter((x) => x >= 2009), rows = ss.map((x) => ({ s: x, v: L.table(x).slice(0, 6).filter((r) => six.includes(r.t)).length })), full = rows.filter((r) => r.v === 6).length, now = L.table(s).slice(0, 6).filter((r) => six.includes(r.t));
    return answer({ kind: 'myth', verdict: 'no', x: 0.25, say: `All six filled the top six in ${full} of the last ${rows.length} seasons.`, read: 'Arsenal, Chelsea, Liverpool, both Manchester clubs and Spurs always finish as the top six.', facts: [[1, `On average ${fix(rows.reduce((n, r) => n + r.v, 0) / rows.length)} of them made it.`], [1, `Today ${count(now.length, 'of them is', 'of them are')} in the top six: ${list(now.map((r) => N(r.t)))}.`]],
      charts: [{ type: 'trend', title: 'How many of the big six made the top six', pts: rows, unit: 'clubs', bars: true }, { type: 'table', title: 'The table today', rows: L.table(s).map((r) => ({ t: r.t, n: r.pts, p: r.p })), hi: six }], tries: ['The Premier League is more competitive than ever', 'Spurs will finish in the top 6'] });
  }
  return null;
}
const flip = (v) => ({ yes: 'no', no: 'yes' }[v] || v);
const tallyChart = (rows, bottom) => ({ type: 'tally', title: bottom ? 'Bottom at Christmas' : 'Top at Christmas', items: rows.map((r) => ({ s: r.s, t: r.t, yes: r.yes })), yes: bottom ? 'Went down' : 'Won the league', no: bottom ? 'Stayed up' : 'Did not' });
function xmasByClub(rows, N) {
  const by = new Map();
  for (const r of rows) { const x = by.get(r.t) || by.set(r.t, [0, 0]).get(r.t); x[1]++; if (r.yes) x[0]++; }
  return `${[...by].sort((a, b) => b[1][1] - a[1][1]).slice(0, 4).map(([t, [y, n]]) => `${N(t)} won ${y} of ${n}`).join(', ')}.`;
}
// what became of every team that first led by `gap` goals (first: only the opening goal of the match)
export function leads(L, P, gap, first = false) {
  const r = { w: 0, d: 0, l: 0 };
  for (const s of L.done.filter((x) => x >= EVENTS_FROM)) for (const g of L.games[s]) {
    let h = 0, a = 0, side = -1;
    for (const e of P.events(g)) { if (e.side) a++; else h++; if (gap === 2 ? (h === 2 && !a) || (a === 2 && !h) : first || Math.abs(h - a) === 1) { side = e.side; break; } }
    if (side < 0) continue;
    const f = side ? g.ag - g.hg : g.hg - g.ag;
    r[f > 0 ? 'w' : f ? 'l' : 'd']++;
  }
  return r;
}
