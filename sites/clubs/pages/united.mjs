// Manchester United's story, oldest first: a railway works team, Old Trafford, Munich, then Busby's and Ferguson's sides.
import { oldTrafford } from './art.mjs';
import { sources } from './sources.mjs';

const era = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;
const yr = (years, kind = '') => years.map((y) => `<span class="yr${kind}">${y}</span>`).join(' ') || '<span class="none">none</span>';
const decade = (name, league, fa, europe) => `<tr><th scope="row">${name}</th><td>${yr(league)}</td><td>${yr(fa, ' yr--cup')}</td><td>${yr(europe, ' yr--europe')}</td></tr>`;

export default {
  file: 'manchester-united/index.html',
  path: '/manchester-united/',
  theme: 'united',
  title: 'Manchester United: the history, from Old Trafford',
  description: 'Manchester United from a railway works team to Old Trafford, Munich, twenty league titles and three European Cups.',
  main: `<div class="hero">
<div class="hero__say"><h1>Manchester United</h1><p class="lead">A railway works team that nearly went under. Twenty times champions of England, three times champions of Europe.</p></div>
<div class="scene">${oldTrafford('Old Trafford in its early days: a long brick stand with a row of gables, and a steam train passing behind')}</div>
</div>
<div class="story">
${era('1878', 'The railway men', `<p>Workers at the Lancashire and Yorkshire Railway yard in Newton Heath started a team. They played in green and gold.</p>`)}
${era('1902', 'Saved, and renamed', `<p>The club was about to fold when a local brewer, John Henry Davies, put money in. The story goes that he met the captain's dog first. The new name was Manchester United, and the colours became red and white.</p>`)}
${era('1908 to 1910', 'Trophies and a new home', `<p>United won their first league title in 1908 and their first FA Cup in 1909. Davies then paid for Old Trafford, designed by Archibald Leitch, which opened in February 1910 with room for about 80,000.</p>`)}
${era('1941', 'Bombed', `<p>German bombs wrecked the main stand in March 1941. United shared City's Maine Road until Old Trafford reopened in 1949.</p>`)}
${era('1945 to 1957', 'The Busby Babes', `<p>Matt Busby, once a City player, took over a bombed-out club in 1945. He won the league in 1952, then built a young side that won it in 1956 and 1957.</p>`)}
${era('1958', 'Munich', `<p>On 6 February 1958 the team's plane crashed while taking off at Munich. Twenty-three people died, among them eight United players. Duncan Edwards, the last of them, died fifteen days later.</p>`)}
${era('1968', 'Wembley', `<p>Ten years after Munich, Busby's side beat Benfica 4-1 after extra time and became the first English club to win the European Cup. Bobby Charlton, a survivor of the crash, scored twice. George Best scored too.</p>`)}
${era('1974 and 1975', 'Down and back', `<p>Six years after Wembley, United were relegated. They came straight back up as Second Division champions.</p>`)}
${era('1986 to 1999', 'Ferguson', `<p>Alex Ferguson arrived in 1986. In 1993 came the first league title for 26&nbsp;years, and in 1999 the league, the FA Cup and the Champions League in one season, the last with two goals in stoppage time against Bayern Munich.</p>`)}
${era('2000 to 2013', 'Twenty', `<p>By the time Ferguson retired in 2013 he had won 13 league titles, taking the club to twenty, and a third European Cup in 2008. The Glazer family bought the club in 2005.</p>`)}
${era('2014 to now', 'Looking for it again', `<p>No league title has followed. Sir Jim Ratcliffe's company INEOS bought a share in 2024 and runs the football, and the club wants a new stadium beside Old Trafford. Michael Carrick took them to third in 2026. Mauricio Pochettino has been head coach since November 2026.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>
<p>League titles, FA Cups and European prizes, by the decade.</p>
<table class="cabinet"><caption class="visually-hidden">Manchester United's trophy years by decade</caption><thead><tr><th scope="col">Years</th><th scope="col"><i class="key" aria-hidden="true"></i>League</th><th scope="col"><i class="key key--cup" aria-hidden="true"></i>FA Cup</th><th scope="col"><i class="key key--europe" aria-hidden="true"></i>Europe</th></tr></thead><tbody>
${decade('1900s', ['1908'], ['1909'], [])}
${decade('1910s', ['1911'], [], [])}
${decade('1940s', [], ['1948'], [])}
${decade('1950s', ['1952', '1956', '1957'], [], [])}
${decade('1960s', ['1965', '1967'], ['1963'], ['1968'])}
${decade('1970s', [], ['1977'], [])}
${decade('1980s', [], ['1983', '1985'], [])}
${decade('1990s', ['1993', '1994', '1996', '1997', '1999'], ['1990', '1994', '1996', '1999'], ['1991', '1999'])}
${decade('2000s', ['2000', '2001', '2003', '2007', '2008', '2009'], ['2004'], ['2008'])}
${decade('2010s', ['2011', '2013'], ['2016'], ['2017'])}
${decade('2020s', [], ['2024'], [])}
</tbody></table>
<p>Also six League Cups. Europe here means the European Cup, the Cup Winners' Cup and the Europa League.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Across town</h2><p>The first derby under these two names was on Christmas Day 1902. It finished 1-1.</p><a class="nk-btn nk-btn--primary" href="/manchester-city/">The City story</a></div></section>
${sources(['mufcEarly', 'bbcTrafford', 'mufcClub', 'mufc1940s', 'mufcBabes', 'britMunich', 'reutersMunich', 'uefa1968', 'espn1968', 'mufcTitles', 'mufcHonours', 'bbcTreble', 'sec', 'mufcPoch', 'eplUnited', 'derby'])}`,
};
