// One list of sources, shared by the pages. Each page names the ones it used.
const S = {
  founded: ['Arsenal: Royal Arsenal formed in Woolwich', 'https://www.arsenal.com/history/laying-the-foundations/-royal-arsenal-formed-in-woolwich'],
  move: ['Arsenal: the club moves from Woolwich to Highbury', 'https://www.arsenal.com/history/laying-the-foundations/club-moves-from-woolwich-to-highbury'],
  highbury: ['Arsenal: Highbury', 'https://www.arsenal.com/history/arsenal-stadium-highbury'],
  east: ["Arsenal: Highbury's East Stand is opened", 'https://www.arsenal.com/history/ggm-43-highbury-s-east-stand-is-opened'],
  chapman: ["Arsenal: Herbert Chapman's Arsenal, 100 years on", 'https://www.arsenal.com/news/herbert-chapmans-arsenal-101-years'],
  honours: ['Arsenal: honours', 'https://www.arsenal.com/men/honours'],
  invincibles: ["Arsenal: the 2003-04 Invincibles", 'https://www.arsenal.com/news/explainer-arsenals-200304-invincibles'],
  farewell: ['Arsenal: farewell to Highbury', 'https://www.arsenal.com/history/the-wenger-years/farewell-to-highbury'],
  champions: ['Arsenal: crowned 2025-26 champions', 'https://www.arsenal.com/news/arsenal-crowned-202526-premier-league-champions'],
  final: ['UEFA: the 2026 Champions League final', 'https://www.uefa.com/uefachampionsleague/news/02a5-20c02e59f219-15e92acdc717-1000--paris-retain-champions-league-holders-edge-arsenal-on-pena'],
  first: ["Tottenham: when was the first north London derby?", 'https://www.tottenhamhotspur.com/news/983583/the-knowledge-when-was-the-first-north-london-derby'],
  why: ['Arsenal: why are Arsenal and Tottenham rivals?', 'https://www.arsenal.com/feature/why-are-arsenal-and-tottenham-rivals-aKIdk4u1VyOC'],
  lane: ['Arsenal: titles won at White Hart Lane', 'https://www.arsenal.com/feature/why-are-arsenal-and-tottenham-rivals-aKIdk4u1VyOC'],
  vote: ['Arsenal: the true story of the 1919 promotion', 'https://www.arsenal.com/news/true-story-our-controversial-1919-promotion'],
  voteHistory: ['The Athletic: how Arsenal took Tottenham’s place', 'https://www.nytimes.com/athletic/1161175/2019/08/29/how-an-edwardian-abramovich-saved-arsenal-and-laid-foundation-for-100-years-of-animosity-with-tottenham'],
  mckenna: ['The Arsenal Collection: did the League president favour Arsenal?', 'https://thearsenalcollection.org.uk/?p=14964'],
  cups: ['The Guardian: north London derbies in the FA Cup', 'https://www.theguardian.com/football/blog/2014/jan/03/arsenal-tottenham-north-london-derby-fa-cup'],
  campbell: ["BBC: Arsenal clinch Campbell signing", 'http://news.bbc.co.uk/sport2/hi/football/teams/a/arsenal/1420259.stm'],
  record: ['Sean Elvidge: Arsenal v Tottenham league record', 'https://seanelvidge.com/football/arsenal-vs-tottenham'],
  derby200: ['Arsenal: report of the 200th north London derby', 'https://www.arsenal.com/news/report-tottenham-hotspur-1-1-arsenal-aYTyA5v2zsb0'],
  spurs: ['Tottenham: club honours', 'https://www.tottenhamhotspur.com/the-club/history/club-honours'],
};

export function sources(keys) {
  const seen = new Set();
  const items = keys.filter((k) => { const url = S[k][1]; if (seen.has(url)) return false; seen.add(url); return true; })
    .map((k) => `<li><a href="${S[k][1]}" rel="noopener">${S[k][0]}</a></li>`).join('');
  return `<section class="sources wrap-in"><h2>Sources</h2><ul>${items}</ul><p>Checked in December 2026. This is a supporter's site, not connected with Arsenal, Tottenham or the Premier League.</p></section>`;
}
