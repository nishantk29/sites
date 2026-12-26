// A claim in, an answer out. Runs entirely in the reader's browser, on the files in /data/.
import { createLeague } from './league.js';
import { createPeople } from './people.js';
import { createReader, plain } from './read.js';
import { answer, namer, list } from './tools.js';
import { future } from './future.js';
import { myth } from './myths.js';
import { club } from './clubs.js';
import { man } from './men.js';
import { whoIsBest } from './roles.js';

export function createEngine({ league, people, forecast, pitch = null }) {
  const L = createLeague(league), P = createPeople(people, L), N = namer(L), read = createReader(L, P), base = { L, P, F: forecast, N, T: pitch };
  // "Who will win the league?" becomes the claim that the favourite will
  const best = (n) => N(forecast.teams[forecast.pos.map((p, i) => [p.slice(...n).reduce((a, b) => a + b, 0), i]).sort((a, b) => b[0] - a[0])[0][1]]);
  function who(text) {
    const t = plain(text);
    if (!/^(who|which)\b/.test(t)) return text;
    if (/\b(golden boot|top scorer|most goals)\b/.test(t)) return `${P.players[forecast.boot.slice().sort((a, b) => b[2] - a[2])[0][0]].n} will win the Golden Boot`;
    const top = whoIsBest(t, P.roles);
    if (top) return `${P.players[top.p].n} is the best ${top.job}`;
    if (/\b(relegated|go(ing)? down)\b/.test(t)) return `${best([17, 20])} will be relegated`;
    if (/\b(win|winning|champions?)\b/.test(t) && /\b(league|title|it)\b/.test(t)) return `${best([0, 1])} will win the league`;
    return text;
  }
  function one(text) {
    const c = read(text), ctx = { ...base, c }, no = refuse(c, ctx);
    if (no) return { ...no, claim: c };
    for (const f of c.players.length ? [future, man, myth, club] : [myth, future, club, man]) { const a = f(ctx); if (a) return { ...a, claim: c }; }
    return { ...lost(c, ctx), claim: c };
  }
  return {
    L, P, N, F: forecast, read,
    usePitch(t) { base.T = t; },
    // Suggestions are only shown if they have a real answer, and are not the claim just asked.
    ask(text) {
      const a = one(who(text));
      if (a.needs) return a;
      const same = plain(text), ok = [...new Set(a.tries)].filter((t) => plain(t) !== same && !['unsure', undefined].includes(one(t).verdict));
      for (const t of STOCK) if (ok.length < 3 && !ok.includes(t) && plain(t) !== same) ok.push(t);
      return { ...a, tries: ok.slice(0, 3) };
    },
  };
}

const STOCK = ['The team top at Christmas always wins the league', 'Man United will win the league', '2-0 is the most dangerous lead', 'Spurs have never won the league'];
const OUT = [
  [/\b(nfl|nba|mlb|nhl|cricket|rugby|tennis|basketball|baseball|formula 1|f1|golf|boxing|ufc|quarterback|touchdown|super bowl)\b/, 'This only knows the Premier League for now. Other sports are not in it yet.'],
  [/\b(wsl|womens|women|lionesses)\b/, 'This only covers the men’s Premier League for now.'],
  [/\b(world cup|euros|euro 20\d\d|copa america|international|for england|for his country|ballon dor|nations league)\b/, 'International football and awards are not in the data. It covers league matches only.'],
  [/\b(fa cup|league cup|carabao|carling cup|efl cup|europa league|conference league|community shield|treble|quadruple|cup final|trophies)\b/, 'Cups and European trophies are not in the data. It covers league matches only.'],
  [/^(?!.*\b(qualif\w*|spots?|places?|football|next season|top 4|get|make|reach|miss)\b).*\b(champions leagues?|european cups?|ucl)\b/, 'Results in Europe are not in the data. It covers league matches only.'],
  [/\b(sign|signs|signing|signed|transfers?|buy|bought|sell|sold|worth|price|wages?|salary|million|bid|loan|contract|leave|leaving|join|joining|spent|spend\w*|ffp|charges|115)\b/, 'Transfers, money and contracts are not in the data. It covers what happened on the pitch.'],
  [/^(?!.*\b(bounce|better|improve\w*|after)\b).*\b(sacked|sacking|fired|get the sack|sack race|resign\w*)\b/, 'Whether a manager will be sacked is not something results can tell you.'],
  [/\b(la liga|serie a|bundesliga|ligue 1|mls|real madrid|barcelona|barca|bayern|juventus|psg|celtic|rangers fc|messi|mbappe|dortmund|inter milan|ac milan|scottish)\b/, 'Leagues outside England are not in the data yet.'],
  [/\b(injur\w*|fit again|fitness|hamstring|acl)\b/, 'Injuries are not in the data.'],
  [/\b(fans?|supporters|atmosphere|stadium|kit|shirt|badge|loudest|plastic|glory hunters?|songs?)\b/, 'That is about the crowd rather than the football, and it cannot be counted from results.'],
  [/\b(possession|corners?|offsides?|throw ins?|var(?! .*penalt)|distance covered|sprints?)\b/, 'No free source records that, so it cannot be checked here.'],
];
function refuse(c, { N, P }) {
  const hit = OUT.find((o) => (o[0].test(c.t) && !(/\bpenalt/.test(c.t) && /\bvar\b/.test(c.t))) || (/scottish|messi|barca|psg/.test(plain(c.raw)) && o[0].test(plain(c.raw))));
  if (!hit || (/\bspent|worth\b/.test(c.t) && /\b(more|top|weeks|days)\b.{0,20}\btop\b/.test(c.t))) return null;
  return answer({ kind: 'unsure', verdict: 'unsure', say: hit[1], read: '', tries: near(c, N, P) });
}
const near = (c, N, P) => [...c.clubs.slice(0, 1).flatMap((t) => [`${N(t)} will win the league`, `${N(t)} have the best defence in the league`]), ...c.players.slice(0, 1).map((p) => `${P.players[p].n} has scored 100 Premier League goals`), 'The team top at Christmas always wins the league', 'Man United will win the league'].slice(0, 3);
function lost(c, { N, P }) {
  const seen = [...c.clubs.map(N), ...c.players.map((p) => P.players[p].n), ...c.bosses];
  return answer({ kind: 'unsure', verdict: 'unsure', say: seen.length ? `I see that this is about ${list(seen)}, but not what to check.` : 'I could not find a club, a player or a football saying in that.', read: '', facts: [[1, 'Try naming what you mean: titles, goals, points, relegation, clean sheets, or who finishes above whom.']], tries: near(c, N, P) });
}
