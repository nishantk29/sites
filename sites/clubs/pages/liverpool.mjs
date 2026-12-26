// Liverpool's story, oldest first. The ground had a different tenant before it had Liverpool, so the story starts with the row.
import { kop } from './art.mjs';
import { sources } from './sources.mjs';

const era = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;
const yr = (years, kind = '') => years.map((y) => `<span class="yr${kind}">${y}</span>`).join(' ') || '<span class="none">none</span>';
const decade = (name, league, fa, europe) => `<tr><th scope="row">${name}</th><td>${yr(league)}</td><td>${yr(fa, ' yr--cup')}</td><td>${yr(europe, ' yr--europe')}</td></tr>`;

export default {
  file: 'liverpool/index.html',
  path: '/liverpool/',
  theme: 'liverpool',
  title: 'Liverpool: the history, from the Kop',
  description: 'Liverpool from a row over the rent at Anfield to twenty league titles and six European Cups.',
  main: `<div class="hero">
<div class="hero__say"><h1>Liverpool</h1><p class="lead">A club made to fill a ground that another club had walked out of. Twenty times champions of England, six times champions of Europe.</p></div>
<div class="scene">${kop('The Spion Kop at Anfield in 1928: a long roofed terrace full of red scarves, with a ship\'s mast as a flagpole beside it')}</div>
</div>
<div class="story">
${era('1892', 'A row over the rent', `<p>Everton played at Anfield, on land owned by their president, John Houlding. They fell out, partly over the rent, and on 15&nbsp;March 1892 the members voted him out. Everton left for what became Goodison Park.</p>
<p>Houlding had a ground and no team, so he started one. Liverpool Football Club was made official on 3 June 1892.</p>`)}
${era('1901 to 1906', 'Champions, and a new bank', `<p>Under Tom Watson, Liverpool won the league in 1901 and again in 1906.</p>
<p>That summer the ground was rebuilt, with a steep new terrace at the Walton Breck Road end. It was named the Spion Kop after a hill in South Africa where many soldiers from Liverpool had died.</p>`)}
${era('1928', 'A roof and a mast', `<p>The Kop was rebuilt and given a roof to cover about 27,000 people, and the noise stayed under it. The top mast of the Great Eastern, one of the first great iron ships, was hauled up from the river to stand beside it as a flagpole.</p>`)}
${era('1959 to 1974', 'Shankly', `<p>Bill Shankly found the club in the Second Division. It was promoted in 1962, champions in 1964 and 1966, and in 1965 it won the FA Cup for the first time, 2-1 against Leeds.</p>
<p>He put the team all in red, and put up the sign that says This Is Anfield. The Kop took a song from the charts, "You'll Never Walk Alone", and kept it.</p>`)}
${era('1974 to 1983', 'Paisley', `<p>Bob Paisley, Shankly's assistant, took over in 1974 and in nine seasons won six league titles and three European Cups. The first came in 1977, when they beat Borussia Mönchengladbach 3-1 in Rome.</p>`)}
${era('1984', 'Rome again', `<p>In Joe Fagan's first season Liverpool won the league, the League Cup and a fourth European Cup, beating Roma in Roma's own stadium.</p>`)}
${era('1985', 'Heysel', `<p>Before the European Cup final against Juventus in Brussels, Liverpool supporters charged, a wall collapsed and 39 people died, most of them Italian. English clubs were banned from Europe for five years, and Liverpool for longer.</p>`)}
${era('1989', 'Hillsborough', `<p>Ninety-seven Liverpool supporters lost their lives after a crush at an FA Cup semi-final in Sheffield on 15 April 1989. The police blamed the supporters.</p>
<p>Their families fought that for 27&nbsp;years. In 2016 new inquests found that those who died were unlawfully killed and that nothing the supporters did caused it.</p>`)}
${era('2001 to 2006', 'Istanbul', `<p>Gérard Houllier's side won three cups in 2001. In 2005, in Rafael Benítez's first season, Liverpool were 3-0 down to Milan at half time in the European Cup final. They drew level within fifteen minutes of the restart and won on penalties.</p>`)}
${era('2015 to 2024', 'Klopp', `<p>Jürgen Klopp arrived in October 2015. He won a sixth European Cup in 2019, then in 2020 the first league title for thirty years, with 99 points.</p>`)}
${era('2025 to now', 'Twenty, and a new man', `<p>Arne Slot won the league in his first season, the club's twentieth title, level with Manchester United. Liverpool finished fifth in 2026, Slot left, and Andoni Iraola is the head coach.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>
<p>League titles, FA Cups and the two biggest European prizes, by the decade.</p>
<table class="cabinet"><caption class="visually-hidden">Liverpool's trophy years by decade</caption><thead><tr><th scope="col">Years</th><th scope="col"><i class="key" aria-hidden="true"></i>League</th><th scope="col"><i class="key key--cup" aria-hidden="true"></i>FA Cup</th><th scope="col"><i class="key key--europe" aria-hidden="true"></i>Europe</th></tr></thead><tbody>
${decade('1900s', ['1901', '1906'], [], [])}
${decade('1920s', ['1922', '1923'], [], [])}
${decade('1940s', ['1947'], [], [])}
${decade('1960s', ['1964', '1966'], ['1965'], [])}
${decade('1970s', ['1973', '1976', '1977', '1979'], ['1974'], ['1973', '1976', '1977', '1978'])}
${decade('1980s', ['1980', '1982', '1983', '1984', '1986', '1988'], ['1986', '1989'], ['1981', '1984'])}
${decade('1990s', ['1990'], ['1992'], [])}
${decade('2000s', [], ['2001', '2006'], ['2001', '2005'])}
${decade('2010s', [], [], ['2019'])}
${decade('2020s', ['2020', '2025'], ['2022'], [])}
</tbody></table>
<p>Also ten League Cups, a record, and the 2019 Club World Cup. Europe here means the European Cup and the UEFA Cup.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>The other red shirts</h2><p>Arsenal wear red too. Their story runs from a Woolwich gun factory to Highbury.</p><a class="nk-btn nk-btn--primary" href="/arsenal/">The Arsenal story</a></div></section>
${sources(['lfcFounded', 'lfcTitles', 'lfcKop', 'echoKop', 'lfcShankly', 'lfcRed', 'signBbc', 'lfcSongs', 'lfcPaisley', 'lfcEurope', 'lfcHeysel', 'bbcHeysel', 'lfcHillsborough', 'govInquests', 'lfcHonours', 'uefa2005', 'lfcKlopp', 'lfcSlot', 'lfcIraola'])}`,
};
