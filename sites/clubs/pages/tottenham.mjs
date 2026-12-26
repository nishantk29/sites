// Tottenham's story, oldest first: schoolboys under a gas lamp, White Hart Lane, the 1961 double, then the wait.
import { whiteHartLane } from './art.mjs';
import { sources } from './sources.mjs';

const era = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;
const yr = (years, kind = '') => years.map((y) => `<span class="yr${kind}">${y}</span>`).join(' ') || '<span class="none">none</span>';
const decade = (name, league, fa, europe) => `<tr><th scope="row">${name}</th><td>${yr(league)}</td><td>${yr(fa, ' yr--cup')}</td><td>${yr(europe, ' yr--europe')}</td></tr>`;

export default {
  file: 'tottenham/index.html',
  path: '/tottenham/',
  theme: 'tottenham',
  title: 'Tottenham Hotspur: the history, from White Hart Lane',
  description: 'Tottenham Hotspur from schoolboys under a gas lamp to White Hart Lane, the 1961 double and the Europa League of 2025.',
  main: `<div class="hero">
<div class="hero__say"><h1>Tottenham Hotspur</h1><p class="lead">The neighbours. They won the league and the FA Cup in one glorious season, 1961, and have been telling people about it ever since.</p></div>
<div class="scene">${whiteHartLane('White Hart Lane at dusk: a gas lamp on the High Road and a stand with a black and white timbered gable')}</div>
</div>
<div class="story">
${era('1882', 'Under a gas lamp', `<p>Boys from Hotspur Cricket Club wanted a winter game. The story goes that they met under a lamp on Tottenham High Road to start a football club. They named it after Harry Hotspur, and added Tottenham in 1884.</p>`)}
${era('1899', 'White Hart Lane', `<p>The club moved to an old plant nursery behind the White Hart pub. Archibald Leitch designed a main stand there, opened in 1909.</p>`)}
${era('1901', 'The non-league cup', `<p>Spurs were not yet in the Football League when they beat Sheffield United 3-1 in a replay to win the FA Cup. No non-league club has done it since the League began. Credit where it is due.</p>`)}
${era('1919', 'The vote', `<p>The First Division grew after the war, and the last place went by a vote to Arsenal. Tottenham, who had finished bottom in 1915, went down. <a href="/arsenal/spurs/">They have not forgotten</a>.</p>`)}
${era('1951', 'Push and run', `<p>Spurs came up in 1950 and won their first league title the very next season. Arthur Rowe's side passed, moved and passed again.</p>`)}
${era('1960 to 1963', 'Glory, glory', `<p>Bill Nicholson's side, led by Danny Blanchflower, won its first eleven games and took the double in 1961, the first club to do it in the century. In 1963 they beat Atlético Madrid 5-1 and became the first British club to win a European trophy.</p>`)}
${era('1967 to 1984', 'Cups, and a fall', `<p>There was an FA Cup in 1967 and the first UEFA Cup in 1972, then relegation in 1977. They came straight back and signed two World Cup winners, Ossie Ardiles and Ricky Villa. Villa's dribble won the 1981 FA Cup final replay.</p>`)}
${era('1991', 'Wembley again', `<p>An eighth FA Cup, won against Nottingham Forest after Paul Gascoigne was carried off early with an injury of his own making.</p>`)}
${era('2011 to 2023', 'Harry Kane', `<p>One of their own scored 280 goals, the club record, and left in 2023 still looking for a trophy.</p>`)}
${era('2017 to 2019', 'A new house', `<p>The last match at the old Lane was a 2-1 win over Manchester United in May 2017. The new stadium opened in April 2019, and two months later Spurs played their first Champions League final. Liverpool won it 2-0.</p>`)}
${era('2025 to now', 'At last', `<p>In May 2025 they beat Manchester United 1-0 in Bilbao to win the Europa League, their first trophy in 17 years. They also finished 17th that season, and again in 2026, when they stayed up on the last day. Roberto De Zerbi has been head coach since March 2026.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>
<p>League titles, FA Cups and European prizes, by the decade. There is plenty of room.</p>
<table class="cabinet"><caption class="visually-hidden">Tottenham's trophy years by decade</caption><thead><tr><th scope="col">Years</th><th scope="col"><i class="key" aria-hidden="true"></i>League</th><th scope="col"><i class="key key--cup" aria-hidden="true"></i>FA Cup</th><th scope="col"><i class="key key--europe" aria-hidden="true"></i>Europe</th></tr></thead><tbody>
${decade('1900s', [], ['1901'], [])}
${decade('1920s', [], ['1921'], [])}
${decade('1950s', ['1951'], [], [])}
${decade('1960s', ['1961'], ['1961', '1962', '1967'], ['1963'])}
${decade('1970s', [], [], ['1972'])}
${decade('1980s', [], ['1981', '1982'], ['1984'])}
${decade('1990s', [], ['1991'], [])}
${decade('2000s', [], [], [])}
${decade('2010s', [], [], [])}
${decade('2020s', [], [], ['2025'])}
</tbody></table>
<p>Also four League Cups. Europe here means the Cup Winners' Cup, the UEFA Cup and the Europa League.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Down the road</h2><p>Since Tottenham's last league title, Arsenal have won seven, and settled two of them on Tottenham's own pitch.</p><a class="nk-btn nk-btn--primary" href="/arsenal/spurs/">Why hate the Spurs?</a></div></section>
${sources(['thfcYears', 'thfc144', 'thfcLane', 'thfc1901', 'vote', 'thfcRowe', 'thfcDouble', 'spurs', 'bbcAjax', 'thfcKane', 'bbc2026', 'thfcZerbi', 'lane'])}`,
};
