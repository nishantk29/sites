// Arsenal's history. Every date, score and figure comes from a source listed at the foot of the page.
import { cannon, facade } from './art.mjs';
import { sources } from './sources.mjs';

const LEAGUE = [1931, 1933, 1934, 1935, 1938, 1948, 1953, 1971, 1989, 1991, 1998, 2002, 2004, 2026];
const CUP = [1930, 1936, 1950, 1971, 1979, 1993, 1998, 2002, 2003, 2005, 2014, 2015, 2017, 2020];
const EUROPE = [1970, 1994];

// Every trophy year by decade, so the good times and the long waits show at a glance.
const decades = Array.from({ length: 10 }, (_, i) => 1930 + i * 10);
const cabinet = `<table class="cabinet">
<caption>League titles, FA Cups and European trophies by decade</caption>
<thead><tr><th scope="col">Decade</th><th scope="col"><span class="key key--league"></span>League</th><th scope="col"><span class="key key--cup"></span>FA Cup</th><th scope="col"><span class="key key--europe"></span>Europe</th></tr></thead>
<tbody>${decades.map((d) => {
  const cell = (list, cls) => { const years = list.filter((y) => y >= d && y < d + 10); return `<td>${years.length ? years.map((y) => `<span class="yr yr--${cls}">${y}</span>`).join(' ') : '<span class="none">none</span>'}</td>`; };
  return `<tr><th scope="row">${d}s</th>${cell(LEAGUE, 'league')}${cell(CUP, 'cup')}${cell(EUROPE, 'europe')}</tr>`;
}).join('')}</tbody></table>`;

const unbeaten = `<figure class="run">
<div class="run__grid" role="img" aria-label="49 league matches without defeat: 36 wins and 13 draws">${'<i class="w"></i>'.repeat(36)}${'<i class="d"></i>'.repeat(13)}</div>
<figcaption><b>49 league games, no defeats.</b> 36 wins (red) and 13 draws (white), May 2003 to October 2004. Results are grouped, not in match order.</figcaption>
</figure>`;

const chapter = (when, title, body) => `<section class="chapter"><p class="when">${when}</p><div><h2>${title}</h2>${body}</div></section>`;

export default {
  file: 'arsenal/index.html',
  path: '/arsenal/',
  title: 'Arsenal history: Woolwich, Highbury and after',
  description: 'How a works team from the Royal Arsenal in Woolwich became champions of England 14 times. The history of Arsenal, with sources.',
  script: '/js/gun.js',
  main: `<div class="hero">
<div class="hero__say"><h1>Arsenal</h1><p class="lead">A works team from a gun factory, founded in 1886. Fourteen times champions of England.</p></div>
<div class="scene">${facade('An Art Deco stadium front lettered Arsenal Stadium, with floodlights behind it')}<div class="scene__gun">${cannon}</div></div>
<div class="hero__do"><a class="nk-btn nk-btn--primary" href="/arsenal/spurs/">Why hate the Spurs?</a><button type="button" class="nk-btn nk-btn--secondary" data-fire hidden>Fire the cannon</button></div>
</div>
<div class="story">
${chapter('1886', 'Men from the gun works', `<p>Workers at the Royal Arsenal in Woolwich, south-east London, where the army's guns were made, clubbed together for a football. Fifteen of them paid sixpence each.</p>
<p>They played their first game as Dial Square, after one of the workshops, and won 6-0. On Christmas Day 1886 they met in a pub by Woolwich Arsenal station and renamed themselves Royal Arsenal.</p>
<p>In 1893, by then called Woolwich Arsenal, they became the first club from the south of England in the Football League.</p>`)}
${chapter('1913', 'Across the river to Highbury', `<p>Woolwich was hard to get to and crowds were thin. The new owner, Henry Norris, leased a college sports field in Highbury, north London. Tottenham and local residents objected, but he went ahead.</p>
<p>The first game there was on 6 September 1913: a 2-1 win over Leicester Fosse. The club soon dropped "Woolwich" from its name.</p>
<p>In 1919 Arsenal were voted into the First Division ahead of Tottenham, having finished sixth in the Second. People still argue about it. <a href="/arsenal/spurs/#vote">Both sides of the 1919 vote</a></p>`)}
${chapter('1925 to 1938', "Herbert Chapman's years", `<p>Chapman arrived in 1925 from Huddersfield. He reshaped the team around the "WM" formation, added white sleeves to the red shirt in 1933, and talked London's Underground into renaming Gillespie Road station after the club.</p>
<p>The first major trophy was the 1930 FA Cup, 2-0 against Huddersfield. The league title followed in 1931, with 127 goals. Chapman died of pneumonia in January 1934. His team carried on, and Arsenal won five league titles between 1931 and 1938.</p>`)}
${chapter('1932 and 1936', 'The Art Deco stands', `<p>The West Stand, by Claude Waterlow Ferrier, opened in December 1932. The East Stand, by Ferrier and William Binnie, opened in October 1936 with a 0-0 draw against Grimsby that nobody remembers.</p>
<p>It was Art Deco: a clean white front, the name in red, and inside, the Marble Halls. The East Stand is a listed building and still stands.</p>`)}
${chapter('1970 and 1971', 'A European cup, then the Double', `<p>Under Bertie Mee, Arsenal lost the first leg of the 1970 Fairs Cup final 3-1 in Brussels, then beat Anderlecht 3-0 at Highbury.</p>
<p>A year later they needed a win or a goalless draw at Tottenham to be champions. Ray Kennedy headed in with about three minutes left. Five days later Charlie George scored the winner against Liverpool in the FA Cup final, and the Double was done.</p>`)}
${chapter('1989', 'Anfield, last minute', `<p>George Graham's team went to Liverpool on the last day needing to win by two goals. Alan Smith scored. In stoppage time Michael Thomas ran through and scored the second. The title went to Highbury on goals scored.</p>
<p>Graham won the league again in 1991, both domestic cups in 1993, and the European Cup Winners' Cup in 1994, 1-0 against Parma.</p>`)}
${chapter('1996 to 2018', 'Wenger and the Invincibles', `<p>Arsène Wenger arrived little known in England and stayed 22 years. He won the league and cup Double in 1998 and 2002, three league titles and seven FA Cups.</p>
<p>In 2003-04 his side played 38 league games and lost none. The title was settled with a 2-2 draw at Tottenham.</p>${unbeaten}`)}
${chapter('2006', 'Goodbye to Highbury', `<p>The last match there was on 7 May 2006: Arsenal 4, Wigan 2, with a Thierry Henry hat-trick. The club moved a short walk to a bigger ground, now the Emirates Stadium. Highbury became flats around a garden where the pitch was.</p>
<p>The same month Arsenal reached their first Champions League final and lost 2-1 to Barcelona.</p>`)}
${chapter('2019 to now', 'Arteta, and champions again', `<p>Mikel Arteta, a former captain, took over in December 2019 and won the FA Cup months later. After three seasons finishing second, Arsenal won the league in 2025-26, their first title in 22 years.</p>
<p>Eleven days after it was confirmed, they drew the Champions League final 1-1 with Paris Saint-Germain and lost on penalties. The European Cup is the one that is still missing.</p>`)}
</div>
<section class="band"><div class="wrap-in"><h2>The trophy years</h2>${cabinet}<p>Arsenal have also won the League Cup twice, in 1987 and 1993. Their 14 FA Cups are a record.</p></div></section>
<section class="band band--next"><div class="wrap-in"><h2>Next: the neighbours</h2><p>One move in 1913 started a quarrel that has lasted more than a century.</p><p><a class="nk-btn nk-btn--primary" href="/arsenal/spurs/">Why hate the Spurs?</a></p></div></section>
${sources(['founded', 'move', 'highbury', 'east', 'chapman', 'honours', 'invincibles', 'farewell', 'lane', 'champions', 'final'])}`,
};
