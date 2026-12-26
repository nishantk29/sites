// The rivalry. Arsenal's side of the story, with Tottenham's case given fairly and the numbers checked.
import { map } from './art.mjs';
import { sources } from './sources.mjs';

const tally = (name, a, s) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${s}</td></tr>`;
const moment = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;

export default {
  file: 'arsenal/spurs/index.html',
  path: '/arsenal/spurs/',
  title: 'Why hate the Spurs? Arsenal and Tottenham',
  description: 'Why Arsenal and Tottenham cannot stand each other: the 1913 move, the 1919 vote, titles won on the other side\'s pitch, and the record so far.',
  main: `<div class="hero hero--map">
<div class="hero__say"><h1>Why hate the Spurs?</h1><p class="lead">Because in 1913 Arsenal moved in up the road. Tottenham objected then, and neither side has let it go.</p></div>
<div class="hero__map">${map}</div>
</div>
<section class="band band--score"><div class="wrap-in"><h2>The score so far</h2>
<dl class="score"><div><dt>Arsenal wins</dt><dd>75</dd></div><div><dt>Draws</dt><dd>49</dd></div><div><dt>Spurs wins</dt><dd>55</dd></div></dl>
<p>League matches from December 1909 to 6 December 2026, when the 200th derby in all competitions finished 1-1. Spurs have not beaten Arsenal in the league since May 2022.</p></div></section>
<div class="story">
${moment('1887', 'The first meeting', `<p>Royal Arsenal played Tottenham Hotspur, a club started by schoolboys in 1882, on Tottenham Marshes in November 1887. It was a friendly, and it was abandoned for bad light with Spurs 2-1 up.</p>
<p>The first league meeting came in December 1909. Arsenal won 1-0.</p>`)}
${moment('1913', 'The move', `<p>Until then the two were on opposite sides of London. Highbury is about four miles from White Hart Lane, and Spurs, with Clapton Orient and local residents, tried to stop it. The Football League refused to step in.</p>`)}
<section class="chapter" id="vote"><p class="when">1919</p><div><h2>The vote</h2>
<p>When football restarted after the First World War, the First Division grew from 20 clubs to 22. Chelsea, who had finished in the bottom two, were let stay. Tottenham had finished bottom and hoped for the same. Instead the other clubs voted on the last place: Arsenal 18, Tottenham 8, Barnsley 5, Wolves 4, others 6. Arsenal had finished sixth in the Second Division.</p>
<div class="sides"><div><h3>The case against</h3><p>Barnsley finished third and Spurs were already in the top division. Norris lobbied hard, and was banned from football in 1927 over money matters. A local Tottenham paper called the result a gross injustice.</p></div>
<div><h3>The case for</h3><p>Arsenal argued long service: they had been in the League since 1893, years before Spurs. No bribe has ever been shown, and no newspaper of the day reported one. The famous speech for Arsenal by the League's president appears in accounts written decades later, not in the reports from 1919.</p></div></div>
<p>Spurs won the Second Division the next season and came straight back up. They have not forgiven it.</p></div></section>
${moment('1971', 'Champions at their place', `<p>Ray Kennedy's late header won the game 1-0 at White Hart Lane, and with it Arsenal's first league title in 18 years.</p>`)}
${moment('1987 to 1993', 'Three semi-finals', `<p>1987, League Cup: level after two legs, so a third game was played. Spurs scored first in that one too, at White Hart Lane, and David Rocastle still won it for Arsenal.</p>
<p>1991, FA Cup, the first semi-final played at Wembley: Spurs won 3-1, starting with a Paul Gascoigne free kick from a very long way out. That one is theirs.</p>
<p>1993, FA Cup, Wembley again: Tony Adams headed the only goal.</p>`)}
${moment('2001', 'Sol Campbell', `<p>Tottenham's captain let his contract run out and joined Arsenal for nothing. In his first season Arsenal did the Double. Some Spurs supporters still will not say his name.</p>`)}
${moment('2004 and 2006', 'Champions there again, then fourth', `<p>A 2-2 draw at White Hart Lane in April 2004 made the Invincibles champions, again on Tottenham's grass.</p>
<p>In 2006, on the last day at Highbury, Spurs needed to stay ahead for a Champions League place. They lost at West Ham, Arsenal beat Wigan, and fourth place changed hands.</p>`)}
${moment('2008', 'To be fair to them', `<p>Spurs beat Arsenal 5-1 in the second leg of a League Cup semi-final, then won the cup. In May 2022 a 3-0 win helped them take the last Champions League place from Arsenal.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The cabinets</h2>
<table class="versus"><caption class="visually-hidden">Major trophies, Arsenal and Tottenham</caption><thead><tr><th scope="col">Trophy</th><th scope="col">Arsenal</th><th scope="col">Spurs</th></tr></thead><tbody>
${tally('League titles', 14, 2)}${tally('FA Cups', 14, 8)}${tally('League Cups', 2, 4)}${tally('European trophies', 2, 4)}
</tbody></table>
<p>Spurs won the first Double of the 20th century, in 1961, and were the first British club to win a European trophy, in 1963. Their last league title was also 1961.</p>
<p>Arsenal supporters mark St Totteringham's Day: the date each season when Spurs can no longer finish above them.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Now the other half</h2><p>How a gun factory’s team became champions fourteen times.</p><p><a class="nk-btn nk-btn--primary" href="/arsenal/">The Arsenal story</a></p></div></section>
${sources(['first', 'why', 'move', 'vote', 'voteHistory', 'mckenna', 'lane', 'cups', 'campbell', 'farewell', 'record', 'derby200', 'honours', 'spurs'])}`,
};
