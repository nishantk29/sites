// Demo mode: a tiny list of 30 titles written by hand, so the page works with no Trakt keys. Not Trakt's data and not a ranking:
// demoRelated() lists the other titles that share genres with a like, most shared first, standing in for Trakt's "related" list.
import { normalize, searchLocal } from './picks.js';

const ROWS = `
Heat|1995|movie|crime,drama,thriller|Los Angeles detective and a thief circle each other ahead of one last job.
Se7en|1995|movie|crime,mystery,thriller|Two detectives hunt a killer whose crimes follow the seven deadly sins.
The Departed|2006|movie|crime,drama,thriller|An undercover officer and a mob informant each try to expose the other in Boston.
Knives Out|2019|movie|comedy,crime,mystery|A detective looks into the death of a wealthy novelist surrounded by his family.
Inception|2010|movie|science-fiction,action,thriller|A thief who steals secrets from dreams is asked to plant an idea instead.
Arrival|2016|movie|science-fiction,drama,mystery|A linguist is brought in to find out why alien ships have landed.
The Martian|2015|movie|science-fiction,adventure,drama|An astronaut left on Mars works out how to survive until rescue.
Mad Max: Fury Road|2015|movie|action,adventure,science-fiction|A driver and a rebel commander race across a wasteland in a war rig.
The Lord of the Rings: The Fellowship of the Ring|2001|movie|fantasy,adventure|A hobbit sets out with companions to destroy a ring of power.
The Princess Bride|1987|movie|fantasy,adventure,comedy|A grandfather reads his grandson a tale of true love, pirates and swordfights.
Spirited Away|2001|movie|animation,fantasy,family|A girl takes a job at a bathhouse for spirits to free her parents.
Paddington 2|2017|movie|family,comedy,adventure|A polite bear is wrongly jailed for a theft and his family works to clear his name.
Up|2009|movie|animation,family,adventure|An elderly man ties balloons to his house and flies to South America.
The Grand Budapest Hotel|2014|movie|comedy,crime,adventure|A hotel concierge and his lobby boy are caught up in the theft of a painting.
Groundhog Day|1993|movie|comedy,fantasy,romance|A weatherman is stuck living the same day over and over.
When Harry Met Sally|1989|movie|romance,comedy|Two friends spend years asking whether men and women can be just friends.
La La Land|2016|movie|romance,music,drama|A pianist and an actress fall in love while chasing their careers.
Saving Private Ryan|1998|movie|war,drama,action|A squad goes behind enemy lines to bring one soldier home after D-Day.
Gladiator|2000|movie|action,drama,history|A betrayed general becomes a gladiator and seeks revenge on the emperor.
Get Out|2017|movie|horror,thriller,mystery|A man visiting his girlfriend's family notices that something is wrong.
Breaking Bad|2008|show|crime,drama,thriller|A chemistry teacher with a terminal diagnosis starts making drugs to provide for his family.
Severance|2022|show|science-fiction,thriller,mystery|Office workers have their work and home memories surgically separated.
Succession|2018|show|drama,comedy|The grown children of a media mogul compete for control of the family company.
The Wire|2002|show|crime,drama|Police and drug dealers in Baltimore are followed across five seasons.
Stranger Things|2016|show|science-fiction,horror,mystery|Children in a small town face strange forces after a boy goes missing.
Ted Lasso|2020|show|comedy,drama|An American football coach is hired to manage an English soccer club.
Schitt's Creek|2015|show|comedy|A formerly rich family loses everything and moves to a small town.
Game of Thrones|2011|show|fantasy,drama,adventure|Noble families fight for the throne of a continent as a threat grows in the north.
The Bear|2022|show|drama,comedy|A young chef returns to run his family's sandwich shop in Chicago.
Bluey|2018|show|animation,family,comedy|A puppy and her family turn everyday life into imaginative games.
`;

export const DEMO = ROWS.split('\n').map((l) => l.trim()).filter(Boolean).map((line, i) => {
  const [title, year, type, genres, overview] = line.split('|');
  return normalize({ title, year, overview, genres: genres.split(','), ids: { trakt: 9000 + i } }, type);
});

export const searchDemo = (query, opts) => searchLocal(DEMO, query, opts);

export function demoRelated(like) {
  return DEMO.filter((t) => t.id !== like.id)
    .map((t, i) => ({ t, i, n: t.genres.filter((g) => like.genres.includes(g)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((x) => x.t);
}
