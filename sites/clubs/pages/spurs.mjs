// The rivalry, told by an Arsenal supporter to a friend (DESIGN.md, Voice). Tottenham's case is given fairly and the numbers checked.
import { map } from './art.mjs';
import { sources } from './sources.mjs';

const tally = (name, a, s) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${s}</td></tr>`;
const moment = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;

export default {
  file: 'arsenal/spurs/index.html',
  path: '/arsenal/spurs/',
  title: 'Why hate the Spurs? Arsenal and Tottenham',
  description: 'Arsenal crossed London in 1913 and took a top-division place from Tottenham in 1919. What happened then, and since.',
  main: `<div class="hero hero--map">
<div class="hero__say"><h1>Why hate the Spurs?</h1><p class="lead">They were here first, and they’ve never got over what came next. Arsenal crossed London in 1913, took Tottenham’s place in the top division in 1919, and have since won the league twice on Tottenham’s own pitch.</p></div>
<div class="hero__map">${map}</div>
</div>
<section class="band band--score"><div class="wrap-in"><h2>The score so far</h2>
<dl class="score"><div><dt>Arsenal wins</dt><dd>75</dd></div><div><dt>Draws</dt><dd>49</dd></div><div><dt>Spurs wins</dt><dd>55</dd></div></dl>
<p>League games, 1909 to 6 December 2026. Spurs haven’t beaten us in the league since May 2022.</p></div></section>
<div class="story">
${moment('1913', 'Arsenal move in', `<p>Arsenal were going broke in Woolwich, down in south-east London. So their chairman, a property developer called Henry Norris, packed the club up and moved it to Highbury, on Tottenham’s side of town. Spurs complained. The Football League let him do it.</p>`)}
<section class="chapter" id="vote"><p class="when">1919</p><div><h2>The vote they still bring up</h2>
<p>After the First World War the top division grew by two clubs. Tottenham had finished bottom and hoped to stay up. Instead the last place went to a vote: Arsenal 18, Tottenham 8, Barnsley 5, Wolves 4, others 6. Arsenal had only finished fifth in the division below.</p>
<div class="sides"><div><h3>Why they’re cross</h3><p>Norris, by then an MP, lobbied hard, and in 1927 he was banned from football for illegal payments to players. A Tottenham paper called the vote a gross injustice.</p></div>
<div><h3>Why we’re not sorry</h3><p>Arsenal had been in the League since 1893, long before Spurs. Nobody has ever shown a bribe.</p></div></div>
<p>Spurs came straight back up a year later.</p></div></section>
${moment('1971', 'The title, at their place', `<p>Last game of the season, at their ground. Three minutes left, Ray Kennedy headed in the only goal. Champions for the first time in 18 years.</p>`)}
${moment('1987', 'They scored first. So?', `<p>A League Cup semi-final. Spurs scored first in all three games and still went out, beaten by David Rocastle’s late goal at White Hart Lane.</p>`)}
${moment('1991 and 1993', 'Wembley, twice', `<p>FA Cup semi-finals. In 1991 Paul Gascoigne scored a free kick from miles out and Spurs won 3-1. That one is theirs. In 1993 Tony Adams headed the only goal.</p>`)}
${moment('2001', 'Sol Campbell', `<p>Their captain let his contract run out, joined us for nothing and won the league and FA Cup in his first season.</p>`)}
${moment('2004', 'Champions there again', `<p>A point at White Hart Lane would do it. Arsenal led 2-0, Spurs pulled it back to 2-2, and we were champions anyway. We didn’t lose a league game all season.</p>`)}
${moment('2006', 'Last day at Highbury', `<p>Spurs only had to stay ahead of us to reach the Champions League. They lost at West Ham, we beat Wigan, and fourth place was ours.</p>`)}
${moment('2008 and 2022', 'To be fair to them', `<p>In 2008 they thrashed Arsenal 5-1 in a League Cup semi-final and went on to win it. In May 2022 they beat us 3-0 on their way to taking the last Champions League place.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>Who’s won more</h2>
<table class="versus"><caption class="visually-hidden">Major trophies, Arsenal and Tottenham</caption><thead><tr><th scope="col">Trophy</th><th scope="col">Arsenal</th><th scope="col">Spurs</th></tr></thead><tbody>
${tally('League titles', 14, 2)}${tally('FA Cups', 14, 8)}${tally('League Cups', 2, 4)}${tally('European trophies', 2, 4)}
</tbody></table>
<p>Give them 1961, the 20th century’s first league and FA Cup double, and 1963, the first European trophy for a British club. They haven’t won the league since 1961.</p>
<p>And there’s St Totteringham’s Day: the day they can’t catch us any more.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Where Arsenal came from</h2><p><a class="nk-btn nk-btn--primary" href="/arsenal/">The Arsenal story</a></p></div></section>
${sources(['first', 'why', 'move', 'norris', 'vote', 'voteHistory', 'mckenna', 'lane', 'cups', 'campbell', 'farewell', 'record', 'derby200', 'honours', 'spurs'])}`,
};
