// Manchester City's story, oldest first: a church team, Maine Road, a fall to the third tier, then money and trophies.
// The league charges are still under appeal, so that chapter says who found what and what City answer. Check it first.
import { maineRoad } from './art.mjs';
import { sources } from './sources.mjs';

const era = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;
const yr = (years, kind = '') => years.map((y) => `<span class="yr${kind}">${y}</span>`).join(' ') || '<span class="none">none</span>';
const decade = (name, league, fa, europe) => `<tr><th scope="row">${name}</th><td>${yr(league)}</td><td>${yr(fa, ' yr--cup')}</td><td>${yr(europe, ' yr--europe')}</td></tr>`;

export default {
  file: 'manchester-city/index.html',
  path: '/manchester-city/',
  theme: 'city',
  title: 'Manchester City: the history, from Maine Road',
  description: 'Manchester City from a church team in Gorton through Maine Road, the third tier and ten league titles.',
  main: `<div class="hero">
<div class="hero__say"><h1>Manchester City</h1><p class="lead">A church team that took the whole city's name. Ten times champions of England, champions of Europe once.</p></div>
<div class="scene">${maineRoad('Maine Road on a wet day in the 1930s: a great bank of spectators in sky blue scarves and a long stand with a curved roof')}</div>
</div>
<div class="story">
${era('1880', 'A church team', `<p>St Mark's church in West Gorton started a football team in 1880. It became Ardwick in 1887 and, after money trouble, Manchester City in 1894, the first club to carry the city's name.</p>`)}
${era('1904', 'Meredith\'s goal', `<p>Billy Meredith, a winger from Wales and the first star of the English game, scored the only goal of the FA Cup final against Bolton. It was the first major trophy for either Manchester club.</p>`)}
${era('1923', 'Maine Road', `<p>A fire hurried City out of Hyde Road and into Maine Road, a ground built for more than 80,000. In March 1934, 84,569 came to see a cup tie with Stoke, still the record for an English club ground. City won the Cup that year.</p>`)}
${era('1937 and 1938', 'Champions, then down', `<p>City won their first league title in 1937. The next season they scored more goals than any other team in the division and were relegated.</p>`)}
${era('1956', 'Trautmann\'s neck', `<p>With about a quarter of an hour left in the FA Cup final, the goalkeeper Bert Trautmann dived at a forward's feet and was knocked out. No substitutes were allowed, so he played on. City won 3-1. His neck was broken.</p>`)}
${era('1968 to 1970', 'Mercer and Allison', `<p>With Joe Mercer as manager and Malcolm Allison as his coach, City won the league in 1968, the FA Cup in 1969, and both the League Cup and the Cup Winners' Cup in 1970.</p>`)}
${era('1999', 'The third tier', `<p>City dropped into the third division of English football. In the play-off final against Gillingham they were 2-0 down as time ran out. Kevin Horlock scored, Paul Dickov scored in stoppage time, and City won on penalties.</p>`)}
${era('2003 to 2012', 'A new home, new owners', `<p>City moved in 2003 to the stadium built for the Commonwealth Games, now the Etihad. In 2008 the Abu Dhabi United Group bought the club. In 2012 Sergio Agüero's goal against QPR in the last moments of the season made City champions for the first time in 44&nbsp;years.</p>`)}
${era('2016 to 2026', 'Guardiola', `<p>Pep Guardiola won six league titles, four of them in a row, with a record 100 points in 2018. In 2023 City won the league, the FA Cup and their first Champions League. He left in 2026 with 20 trophies.</p>`)}
${era('The charges', 'What a commission found', `<p>The Premier League charged the club in 2023 with breaking its financial rules. In September 2026 an independent commission found against City on all but one of 115 charges, most of them about the seasons from 2009 to 2018.</p>
<p>City deny wrongdoing and have appealed. The appeal was heard in December 2026 and had not been decided when this page was checked. Any punishment is to be settled later, so the trophy list below is the record as it stands today.</p>`)}
${era('Now', 'Maresca', `<p>Enzo Maresca, once Guardiola's assistant, took over in June 2026.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>
<p>League titles, FA Cups and the two biggest European prizes, by the decade.</p>
<table class="cabinet"><caption class="visually-hidden">Manchester City's trophy years by decade</caption><thead><tr><th scope="col">Years</th><th scope="col"><i class="key" aria-hidden="true"></i>League</th><th scope="col"><i class="key key--cup" aria-hidden="true"></i>FA Cup</th><th scope="col"><i class="key key--europe" aria-hidden="true"></i>Europe</th></tr></thead><tbody>
${decade('1900s', [], ['1904'], [])}
${decade('1930s', ['1937'], ['1934'], [])}
${decade('1950s', [], ['1956'], [])}
${decade('1960s', ['1968'], ['1969'], [])}
${decade('1970s', [], [], ['1970'])}
${decade('2010s', ['2012', '2014', '2018', '2019'], ['2011', '2019'], [])}
${decade('2020s', ['2021', '2022', '2023', '2024'], ['2023', '2026'], ['2023'])}
</tbody></table>
<p>Also nine League Cups, and the 2023 Super Cup and Club World Cup. Europe here means the Champions League and the Cup Winners' Cup.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>One League Cup ahead</h2><p>Only Liverpool have won the League Cup more often than City.</p><a class="nk-btn nk-btn--primary" href="/liverpool/">The Liverpool story</a></div></section>
${sources(['mcfcHistory', 'mcfcNames', 'mcfcMeredith', 'mcfcRecord', 'cityHistory', 'nfmTrautmann', 'mcfcHonours', 'mcfcPlayoff', 'guardianDickov', 'mcfcGuardiola', 'mcfcLeagueCup', 'plDecision', 'bbcAppeal', 'maresca'])}`,
};
