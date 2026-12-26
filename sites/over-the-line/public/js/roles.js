// Who is best at a job, from this season's numbers. A regular is compared only with others who do the same job, on a few named
// measures, and is placed by the average of those places. "Best" stays an opinion; the answer says what was compared.
import { answer, byFact, list, nth } from './tools.js';

// what each measure is called on the page, in the order the numbers are stored for every player
export const MEASURES = {
  goals: 'goals', expectedGoals: 'expected goals', goalConversion: 'share of shots scored', goalAssists: 'assists', expectedAssists: 'chances created', successfulDribbles: 'dribbles', totalTouchesInOppositionBox: 'touches in the box',
  finalThirdEntries: 'moving the ball forward', successfulCrossesOpenPlay: 'crosses', passAccuracy: 'pass accuracy', tacklesWon: 'tackles won', interceptions: 'interceptions', recoveries: 'winning the ball back', duelsWonPct: 'duels won',
  totalClearances: 'clearances', aerialsWonPct: 'headers won', savePct: 'share of shots saved', goalsPrevented: 'goals prevented', cleanSheets: 'clean sheets', goodHighClaim: 'high balls caught',
};
const FRONT = ['goals', 'expectedGoals', 'goalAssists', 'expectedAssists', 'successfulDribbles', 'totalTouchesInOppositionBox'], WIDE = ['tacklesWon', 'interceptions', 'duelsWonPct', 'expectedAssists', 'successfulCrossesOpenPlay', 'successfulDribbles'];
// one, many, whose numbers count, what is compared, and who else may be asked about in this job
const JOBS = {
  GK: ['goalkeeper', 'goalkeepers', ['GK'], ['savePct', 'goalsPrevented', 'cleanSheets', 'goodHighClaim', 'passAccuracy'], []],
  RB: ['right back', 'right backs', ['RB'], WIDE, ['CB', 'RW', 'DM', 'CM']], LB: ['left back', 'left backs', ['LB'], WIDE, ['CB', 'LW', 'DM', 'CM']], FB: ['full back', 'full backs', ['RB', 'LB'], WIDE, ['CB', 'RW', 'LW', 'W', 'DM', 'CM']],
  CB: ['centre back', 'centre backs', ['CB'], ['aerialsWonPct', 'duelsWonPct', 'tacklesWon', 'interceptions', 'totalClearances', 'passAccuracy'], ['RB', 'LB', 'DM']],
  DM: ['defensive midfielder', 'defensive midfielders', ['DM', 'CM'], ['tacklesWon', 'interceptions', 'recoveries', 'duelsWonPct', 'passAccuracy', 'finalThirdEntries'], ['AM', 'CB', 'RB', 'LB']],
  AM: ['attacking midfielder', 'attacking midfielders', ['AM'], [...FRONT.slice(0, 1), ...FRONT.slice(2), 'finalThirdEntries'], ['CM', 'DM', 'RW', 'LW', 'W', 'F', 'ST']],
  M: ['midfielder', 'midfielders', ['DM', 'CM', 'AM'], ['goals', 'expectedAssists', 'finalThirdEntries', 'passAccuracy', 'tacklesWon', 'recoveries'], ['RB', 'LB', 'RW', 'LW', 'W', 'F']],
  RW: ['right winger', 'right wingers', ['RW'], FRONT, ['AM', 'CM', 'DM', 'W', 'F', 'RB', 'ST']], LW: ['left winger', 'left wingers', ['LW'], FRONT, ['AM', 'CM', 'DM', 'W', 'F', 'LB', 'ST']], W: ['winger', 'wingers', ['RW', 'LW', 'W'], FRONT, ['AM', 'CM', 'DM', 'F', 'RB', 'LB', 'ST']],
  ST: ['striker', 'strikers', ['ST'], ['goals', 'expectedGoals', 'goalConversion', 'totalTouchesInOppositionBox', 'aerialsWonPct', 'expectedAssists'], ['F', 'RW', 'LW', 'W', 'AM']],
  F: ['forward', 'forwards', ['ST', 'F', 'RW', 'LW', 'W'], FRONT, ['AM']],
};
const SAID = [ // the first that fits, so the longer names come first
  [/\bright (?:full |wing )?backs?\b|\brb\b/, 'RB'], [/\bleft (?:full |wing )?backs?\b|\blb\b/, 'LB'], [/\b(?:full|wing) ?backs?\b/, 'FB'], [/\b(?:centre|center|central) (?:backs?|half|halves|defenders?)\b|\bcb\b/, 'CB'],
  [/\b(?:defensive|holding|deep lying) mid\w*|\b(?:number|no) 6\b|\bcdm\b/, 'DM'], [/\battacking mid\w*|\b(?:number|no) 10\b|\bcam\b/, 'AM'], [/\bmidfield\w*|\bbox to box\b/, 'M'],
  [/\bright (?:sided? )?(?:wing(?:er)?s?|forward)\b|\brw\b/, 'RW'], [/\bleft (?:sided? )?(?:wing(?:er)?s?|forward)\b|\blw\b/, 'LW'], [/\bwing(?:er)?s?\b|\bwide (?:man|men|players?|forwards?)\b/, 'W'],
  [/\bstrikers?\b|\bcent(?:re|er) forwards?\b|\b(?:number|no) 9\b/, 'ST'], [/\bforwards?\b|\battackers?\b/, 'F'], [/\bgoal ?keepers?\b|\bkeepers?\b|\bgoalies?\b/, 'GK'], [/\bdefenders?\b/, 'D'],
];
const said = (t) => SAID.find((x) => x[0].test(t))?.[1];
const GOOD = /\b(best|greatest|finest|top|better than (?:any|every)\w*|good|great|elite|world class|class|brilliant|decent)\b/, BAD = /\b(worst|bad|poor|terrible|awful|useless)\b/, RATED = /\b(overrated|underrated|overhyped)\b/;
const MOVES = /\b(stays?|hugs?|drifts?|drops?|cuts?|touch\w*|heat ?map|everywhere|roams?|inside|deep|poacher|outside)\b/;

export function createRoles({ players, form, line }) {
  const at = (k) => 2 + Object.keys(MEASURES).indexOf(k), of = (p) => players[p].o?.[0], regulars = players.map((_, p) => p).filter(of);
  /** Everyone who does the job, best average place first. A player asked about from a neighbouring job joins the list. */
  function table(job, also = [], only) {
    const [, , roles, by] = JOBS[job], pool = regulars.filter((p) => also.includes(p) || (roles.includes(of(p)) && (!only || only(p))));
    return pool.map((p) => {
      const places = by.map((k) => 1 + pool.filter((x) => players[x].o[at(k)] > players[p].o[at(k)]).length), mean = places.reduce((a, b) => a + b, 0) / by.length;
      return { p, places, mean, beats: Math.round(pool.length > 1 ? (100 * (pool.length - mean)) / (pool.length - 1) : 100) };
    }).sort((a, b) => a.mean - b.mean || players[a.p].n.localeCompare(players[b.p].n)).map((r, i, all) => ({ ...r, place: 1 + all.findIndex((x) => x.mean === r.mean) }));
  }
  const own = (p) => (['RB', 'LB', 'CB', 'GK', 'RW', 'LW', 'W', 'ST', 'F', 'AM'].includes(of(p)) ? of(p) : of(p) === 'DM' ? 'DM' : 'M');
  return { form, of, own, table, JOBS, best: (job) => table(job)[0]?.p, minutes: (p) => players[p].o?.[1].toLocaleString('en-GB'), played: (p, now) => line(p, { from: now, to: now }).mins };
}

/** "Who is the best left back?" is the claim that the one who comes out on top is. */
export function whoIsBest(t, R) {
  const job = GOOD.test(t) && !/\b(ever|history|all time)\b/.test(t) && said(t), j = job === 'D' ? 'CB' : job;
  return j && R.form ? { p: R.best(j), job: JOBS[j][0] } : null;
}

export function role({ c, L, P, N }) {
  const t = c.t, R = P.roles, [p, q] = c.players, open = c.scope.kind === 'open' || c.scope.kind === 'now', name = (i) => P.players[i].n;
  if (!R.form || p === undefined || /\bagainst\b/.test(t)) return null;
  let job = said(t); const { form } = R, mine = R.of(p), judged = GOOD.test(t) || BAD.test(t), when = 'this season', cut = Math.ceil(form.min);
  const base = { asof: form.through, kind: 'role' }, words = (ks) => list(ks.map((k) => MEASURES[k]));
  const names = (rows, n = 99) => list([...rows.slice(0, n).map((r) => name(r.p)), ...(rows.length > n ? [`${rows.length - n} more`] : [])]);
  const terms = (by) => (by.includes('expectedGoals') ? ['expected goals'] : []);

  const goals = !job || job === 'ST' || job === 'F'; // a career in goals still says something about a striker
  if (!open) return goals || !judged || q !== undefined ? null : answer({ kind: 'unsure', verdict: 'unsure', say: `Players in the same job can only be compared on this season’s numbers, so I cannot check ${name(p)} over other seasons.`, read: '', tries: [`${name(R.best(job === 'D' ? 'CB' : job))} is the best ${JOBS[job === 'D' ? 'CB' : job][0]}`] });
  if (q !== undefined) { // two players: who leads on more of the measures for the job they share
    if (!/\b(better|worse)\b/.test(t) || !mine || !R.of(q)) return null;
    const share = job && job !== 'D' ? job : (Object.keys(JOBS).find((k) => [mine, R.of(q)].every((x) => JOBS[k][2].includes(x))) || Object.keys(JOBS).find((k) => JOBS[k][2].includes(mine) && JOBS[k][4].includes(R.of(q))));
    if (!share || ![p, q].every((x) => JOBS[share][2].includes(R.of(x)) || JOBS[share][4].includes(R.of(x)))) return null;
    const [, many, , by] = JOBS[share], rows = R.table(share, [p, q]), [a, b] = [p, q].map((x) => rows.find((r) => r.p === x)), n = rows.length, wins = by.filter((_, i) => a.places[i] < b.places[i]).length, lost = by.filter((_, i) => a.places[i] > b.places[i]).length;
    const flip = /\bworse\b/.test(t) !== c.neg, part = wins / Math.max(1, wins + lost), v = part >= 0.65 ? 'yes' : part <= 0.35 ? 'no' : 'depends', beat = (r, i) => Math.round((100 * (n - r.places[i])) / (n - 1));
    return answer({ ...base, verdict: flip ? { yes: 'no', no: 'yes', depends: 'depends' }[v] : v, x: flip ? 1 - part : part, say: `${name(p)} leads on ${wins} of ${by.length} measures ${when} and ${name(q)} on ${lost}.`, read: `${name(p)} is doing ${/\bworse\b/.test(t) ? 'worse' : 'better'} than ${name(q)} ${when}.`, terms: terms(by),
      facts: [[1, `Better is an opinion. This compares ${words(by)}, for every 90 minutes played.`], [2, `Over a career, ${name(p)} has ${P.career(p).goals} Premier League goals and ${name(q)} has ${P.career(q).goals}.`], [2, `Both are placed among ${n} ${many} who have played at least ${cut} minutes. ${name(p)} has played ${R.minutes(p)} and ${name(q)} ${R.minutes(q)}.`]],
      charts: [{ type: 'versus', title: `How many in every 100 ${many} they beat`, a: name(p), b: name(q), max: 100, rows: by.map((k, i) => ({ label: cap(MEASURES[k]), a: beat(a, i), b: beat(b, i) })) }], tries: [`${name(p)} is the best ${JOBS[R.own(p)][0]}`, `${name(q)} is the best ${JOBS[R.own(q)][0]}`] });
  }

  const plays = job && job !== 'D' && !judged && /\b(plays?|playing|is|isnt|starts?|on|at)\b/.test(t);
  if (MOVES.test(t) || !(judged || RATED.test(t) || plays) || (!job && c.clubs.length)) return null;
  if (!mine) {
    if (goals) return null;
    const m = R.played(p, L.now);
    return answer({ kind: 'unsure', verdict: 'unsure', say: m ? `${name(p)} has played ${m} minutes ${when}. Players are compared once they reach ${cut}.` : `${name(p)} has not played in the Premier League ${when}, and players are only compared on this season’s numbers.`, read: '', tries: [`${name(R.best(job === 'D' ? 'CB' : job))} is the best ${JOBS[job === 'D' ? 'CB' : job][0]}`] });
  }
  if (job === 'D') job = ['CB', 'RB', 'LB'].includes(mine) ? mine : 'CB';
  const asked = job; job ??= R.own(p);
  const [one, many, roles, by, near] = JOBS[job], fits = roles.includes(mine), home = R.own(p), how = 'The source lists only goalkeepers, defenders, midfielders and forwards. The exact job is worked out here from how each one plays: which side their passes go, crosses, headers and touches.';
  const wrong = !fits && !near.includes(mine);
  if (plays || wrong) return answer({ ...base, verdict: wrong ? byFact(c.neg) : fits ? byFact(!c.neg) : 'depends', say: `Going by how ${name(p)} has played ${when}, they are ${fits ? an(one) : `${an(JOBS[home][0])} rather than ${an(one)}`}.`, read: plays ? `${name(p)} plays as ${an(one)}.` : `${name(p)} is the best ${one}.`, facts: [[1, how]], charts: [ranking(R.table(home), home)], tries: [`${name(p)} is the best ${JOBS[home][0]}`, `${name(R.best(job))} is the best ${one}`] });

  const club = c.clubs[0], ours = (x) => P.clubOf(x) === club, only = club !== undefined && ours(p) && R.table(job, [p], ours).length > 1 ? ours : undefined;
  const rows = R.table(job, [p], only), n = rows.length, i = rows.findIndex((r) => r.p === p), me = rows[i], first = by.filter((_, k) => me.places[k] === 1), low = by.filter((_, k) => me.places[k] > n * 0.66), up = 1 - (me.place - 1) / (n - 1);
  const topN = +(t.match(/\btop (\d+)\b/)?.[1] || (/\bone of\b|\bamong\b/.test(t) ? Math.max(3, Math.round(n / 5)) : 0)), worst = BAD.test(t) && !GOOD.test(t), most = /\b(best|greatest|finest|worst|top|better than)\b/.test(t), rank = worst ? n - rows.findLastIndex((r) => r.place === me.place) : me.place, side = worst ? 1 - up : up;
  const v = RATED.test(t) ? 'depends' : topN ? (rank <= topN ? 'yes' : 'no') : most ? (rank === 1 ? (asked ? 'yes' : 'depends') : rank <= 3 && n > 6 ? 'depends' : 'no') : side >= 0.67 ? 'yes' : side <= 0.33 ? 'no' : 'depends';
  const label = RATED.test(t) ? `${t.match(RATED)[0]} as ${an(one)}` : topN ? `one of the ${topN} best ${many}` : `${worst ? (most ? 'the worst' : 'a poor') : most ? 'the best' : 'a good'} ${one}`;
  const group = `${n} ${many}${only ? ` at ${N(club)}` : ''}`, lead = rows.find((r) => r.p !== p && r.place === 1);
  return answer({ ...base, verdict: c.neg ? { yes: 'no', no: 'yes', depends: 'depends' }[v] : v, x: v === 'depends' ? 0.5 : c.neg ? 1 - side : side, terms: terms(by),
    say: `${name(p)} ranks ${nth(me.place)} of ${group} ${when}, averaged over ${by.length} measures.${first.length ? ` Nobody beats them for ${words(first)}.` : ''}`,
    read: `${name(p)} is ${label}${only ? ` at ${N(club)}` : ''} ${when}.`,
    facts: [[1, `Best is an opinion. This compares ${words(by)}, for every 90 minutes played.`], ...(lead ? [[1, `${name(lead.p)} comes out on top.`]] : []), ...(low.length && low.length < by.length ? [[2, `Weakest here for ${words(low.slice(0, 2))}.`]] : []),
      ...(!asked ? [[1, `No number compares a goalkeeper with a striker, so ${name(p)} is only compared with other ${many}.`]] : []),
      [2, `Compared: players with at least ${cut} minutes ${when}. ${name(p)} has played ${R.minutes(p)}.`], ...(fits ? [] : [[2, `${name(p)} plays more like ${an(JOBS[home][0])}, and is added to the list for this question.`]]), [3, how], [3, `Everyone compared: ${names(rows)}.`]],
    charts: [{ type: 'places', title: `Where ${name(p)} ranks among ${group}`, of: n, who: name(p), rows: by.map((k, z) => ({ label: cap(MEASURES[k]), n: me.places[z] })) }, ranking(rows, job)], tries: [...(lead ? [`${name(lead.p)} is the best ${one}`] : []), ...(rows.length > 1 ? [`${name(p)} is better than ${name(rows[i ? i - 1 : 1].p)}`] : [])] });

  function ranking(rows, j) {
    const show = rows.slice(0, 8), me = rows.find((r) => r.p === p); if (me && !show.includes(me)) show.push(me);
    return { type: 'rank', title: `This season’s ${JOBS[j][1]}, best first`, rows: show.map((r) => ({ label: `${r.place}. ${name(r.p)}`, tail: N(P.clubOf(r.p)), n: r.beats, hi: r.p === p })), unit: '', note: `The number is how many in every 100 other ${JOBS[j][1]} they beat, averaged over ${words(JOBS[j][3])}.` };
  }
}
const cap = (s) => s[0].toUpperCase() + s.slice(1), an = (s) => `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`;
