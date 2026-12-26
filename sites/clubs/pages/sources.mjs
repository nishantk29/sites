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
  cfcGround: ['Chelsea: stadium history', 'https://www.chelseafc.com/en/stadium-history'],
  cfcFounders: ['Chelsea: founders\u2019 day', 'https://www.chelseafc.com/en/news/article/chelsea-founders--day--117-years-on--we-really-have-won-it-all-'],
  cfcStory3: ['Chelsea: the story of the 1955 title', 'https://www.chelseafc.com/en/the-story-of-chelsea-chapter-3'],
  cfcDrake: ['Chelsea: Ted Drake', 'https://www.chelseafc.com/en/ted-drake'],
  bbcMoscow: ['BBC: Dynamo Moscow’s 1945 tour', 'https://www.bbc.co.uk/sport/football/54839305'],
  cfcCabinet: ['Chelsea: trophy cabinet', 'https://www.chelseafc.com/en/mens-trophy-cabinet'],
  cfcBates: ['Chelsea: Ken Bates, 1931 to 2026', 'https://www.chelseafc.com/en/news/article/ken-bates-1931-2026'],
  cfcPitch: ['Chelsea: what Chelsea Pitch Owners is', 'https://www.chelseafc.com/en/chelsea-pitch-owners-what-and-why'],
  mourinho: ['Premier League: the 2004-05 champions', 'https://www.premierleague.com/en/news/2737934'],
  munich: ['UEFA: the 2012 final', 'https://www.uefa.com/uefachampionsleague/news/0250-0c50fb78a384-1434bbcadbcb-1000--shoot-out-win-ends-chelsea-s-long-wait-for-glory'],
  spursGames: ['Premier League: ten moments from Chelsea v Spurs', 'https://www.premierleague.com/en/news/4275284/ten-memorable-moments-from-chelsea-v-spurs'],
  sale: ['BBC: the 2022 sale', 'https://www.bbc.co.uk/sport/football/61629815'],
  cwc: ['FIFA: the 2025 Club World Cup final', 'https://www.fifa.com/en/match-centre/match/10005/289175/289190/400019210'],
  plFine: ['Premier League: statement on Chelsea, 2026', 'https://www.premierleague.com/en/news/4616198'],
  faFine: ['The FA: Chelsea sanctioned, 2026', 'http://www.thefa.com/news/2026/jul/31/chelsea-sanctioned-31072026'],
  clearlake: ['Chelsea: ownership change, 2026', 'https://www.chelseafc.com/en/news/article/chelsea-fc-announces-ownership-transition'],
  managers: ['Premier League: managers for 2026-27', 'https://www.premierleague.com/en/news/4679012/manager-line-up-complete-for-202627-season'],
};

export function sources(keys) {
  const seen = new Set();
  const items = keys.filter((k) => { const url = S[k][1]; if (seen.has(url)) return false; seen.add(url); return true; })
    .map((k) => `<li><a href="${S[k][1]}" rel="noopener">${S[k][0]}</a></li>`).join('');
  return `<section class="sources wrap-in"><h2>Sources</h2><ul>${items}</ul><p>Checked in December 2026. This is a supporter's site, not connected with any club or league.</p></section>`;
}
