// Chelsea's story, oldest first. The ground came before the club, so the story starts there.
import { bridge } from './art.mjs';
import { sources } from './sources.mjs';

const era = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;
const yr = (years, kind = '') => years.map((y) => `<span class="yr${kind}">${y}</span>`).join(' ') || '<span class="none">none</span>';
const decade = (name, league, fa, europe) => `<tr><th scope="row">${name}</th><td>${yr(league)}</td><td>${yr(fa, ' yr--cup')}</td><td>${yr(europe, ' yr--europe')}</td></tr>`;

export default {
  file: 'chelsea/index.html',
  path: '/chelsea/',
  theme: 'chelsea',
  title: 'Chelsea: the history, from Stamford Bridge',
  description: 'Chelsea from an athletics ground looking for a club to six league titles and two European Cups.',
  main: `<div class="hero">
<div class="hero__say"><h1>Chelsea</h1><p class="lead">The ground came first. The club was started in a pub across the road to fill it. Six times champions of England, twice champions of Europe.</p></div>
<div class="scene">${bridge('Stamford Bridge in 1905: a long covered stand with a gable, a bank of spectators, a running track and hurdles')}</div>
</div>
<div class="story">
${era('1877', 'An athletics ground', `<p>Stamford Bridge opened on 28 April 1877. For 27&nbsp;years it was used almost entirely for athletics, by the London Athletic Club.</p>`)}
${era('1905', 'A club for an empty ground', `<p>Gus Mears and his brother got the deeds in 1904 and had Archibald Leitch design a football ground: a long stand on the east side for 5,000, with his pedimented gable, and great banks of terracing built from earth dug out for the Piccadilly line.</p>
<p>They offered it to Fulham, who said no. So on 10 March 1905, in the Rising Sun pub across the road, now the Butcher's Hook, a new club was formed to play there.</p>`)}
${era('1905 to 1952', 'Big crowds, empty cabinet', `<p>Sixty thousand came in the first season, and the club was in the First Division after two. The FA Cup finals of 1920 to 1922 were played here. The team, nicknamed the Pensioners, won nothing major.</p>
<p>In November 1945 Dynamo Moscow came to play a friendly and drew 3-3. The official crowd was 74,496. Far more than that got in, some on to the roofs.</p>`)}
${era('1955', 'Drake\'s champions', `<p>Ted Drake, once Arsenal's centre forward, took over in 1952. He dropped the Pensioners nickname and drove the players harder. On 23 April 1955 a 3-0 win over Sheffield Wednesday settled the first league title, in the club's fiftieth year.</p>
<p>They finished with 52 points from 42 games, four ahead of Wolves.</p>`)}
${era('1970 and 1971', 'Two replays', `<p>The 1970 FA Cup final against Leeds finished 2-2. In the replay at Old Trafford, David Webb scored the winner in extra time.</p>
<p>A year later in Athens they drew with Real Madrid, then beat them 2-1 two days later to take the Cup Winners' Cup.</p>`)}
${era('1982', 'Sold for a pound', `<p>By 1982 Chelsea could barely pay the players. Ken Bates bought the club for £1 and took on about £2&nbsp;million of debt. The ground had been split from the club, and developers bought into it.</p>
<p>The fight to stay lasted about ten years. In 1993 Chelsea Pitch Owners was set up so that supporters could hold the ground, and it still owns the freehold under the stadium.</p>`)}
${era('1997 to 2000', 'Gullit, Vialli and Zola', `<p>Ruud Gullit's side beat Middlesbrough 2-0 in the 1997 FA Cup final, the first major trophy in 26 years. Under Gianluca Vialli came the League Cup and Cup Winners' Cup of 1998 and another FA Cup in 2000, with Gianfranco Zola the one everyone watched.</p>`)}
${era('2003 to 2006', 'A new owner and the Special One', `<p>Roman Abramovich bought the club in July 2003 and spent on players on a scale new to English football. José Mourinho arrived in 2004, called himself a special one, and won the title at once: 95 points and only 15 goals let in, still the fewest in a Premier League season. They won it again in 2006.</p>`)}
${era('2012 and 2021', 'Champions of Europe', `<p>In the 2012 final Bayern Munich led at their own stadium with seven minutes left. Didier Drogba headed level, Petr Cech saved a penalty in extra time, and Drogba scored the last kick of the&nbsp;shoot-out.</p>
<p>In 2021 Kai Havertz scored the only goal against Manchester City in Porto.</p>`)}
${era('2016', 'The Battle of the Bridge', `<p>Tottenham had to win here to keep their title hopes alive, and led 2-0 at half time. Chelsea came back to draw 2-2, and Leicester were champions. Ask any Chelsea supporter if the night was wasted.</p>`)}
${era('2022', 'A forced sale', `<p>The British government put sanctions on Abramovich over his links to Vladimir Putin after Russia invaded Ukraine. The club was sold that May to a group led by Todd Boehly and Clearlake Capital, for £4.25&nbsp;billion, with Abramovich to get none of it.</p>`)}
${era('2025 to now', 'World champions, and the bill', `<p>In 2025 they won the Conference League and then the first of the enlarged Club World Cups, 3-0 against Paris&nbsp;Saint-Germain.</p>
<p>The new owners reported old rule breaches themselves. In 2026 the Premier League and the FA fined the club more than £20 million. That September Clearlake announced it would take full control, and Xabi Alonso is the manager.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>
<p>League titles, FA Cups and the two biggest European prizes, by the decade.</p>
<table class="cabinet"><caption class="visually-hidden">Chelsea's trophy years by decade</caption><thead><tr><th scope="col">Years</th><th scope="col"><i class="key" aria-hidden="true"></i>League</th><th scope="col"><i class="key key--cup" aria-hidden="true"></i>FA Cup</th><th scope="col"><i class="key key--europe" aria-hidden="true"></i>Europe</th></tr></thead><tbody>
${decade('1950s', ['1955'], [], [])}
${decade('1970s', [], ['1970'], ['1971'])}
${decade('1990s', [], ['1997'], ['1998'])}
${decade('2000s', ['2005', '2006'], ['2000', '2007', '2009'], [])}
${decade('2010s', ['2010', '2015', '2017'], ['2010', '2012', '2018'], ['2012', '2013', '2019'])}
${decade('2020s', [], [], ['2021', '2025'])}
</tbody></table>
<p>Also five League Cups (1965, 1998, 2005, 2007, 2015) and the 2025 Club World Cup. Europe here means the European Cup, the Cup Winners' Cup, the Europa League and the Conference League.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Across London</h2><p>In 1919 Chelsea finished in the bottom two and were let stay up, at the same meeting that voted Arsenal in over Tottenham.</p><a class="nk-btn nk-btn--primary" href="/arsenal/spurs/#vote">The 1919 vote</a></div></section>
${sources(['cfcGround', 'cfcFounders', 'cfcStory3', 'cfcDrake', 'bbcMoscow', 'cfcCabinet', 'cfcBates', 'cfcPitch', 'mourinho', 'munich', 'spursGames', 'sale', 'cwc', 'plFine', 'faFine', 'clearlake', 'managers', 'vote'])}`,
};
