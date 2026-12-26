// The few facts the open data does not hold, kept by hand. Goal scorers are named reliably from 2010/11 on, so career
// totals that began earlier, and the leading scorers of the first 18 seasons, are listed here.
// Read on 2026-12-24 from Wikipedia: "List of footballers with 100 or more Premier League goals" and
// "Premier League Golden Boot" (text CC BY-SA 4.0). These are plain totals; no player here still adds to one, so they
// do not go stale. A player whose whole career is in the open data (Haaland, Kane, Salah) is counted from it instead.
export const CAREER = [
  ['Alan Shearer', 260, 441], ['Wayne Rooney', 208, 491], ['Andy Cole', 187, 414], ['Frank Lampard', 177, 609], ['Thierry Henry', 175, 258],
  ['Robbie Fowler', 163, 379], ['Jermain Defoe', 162, 496], ['Michael Owen', 150, 326], ['Les Ferdinand', 149, 351], ['Teddy Sheringham', 146, 418],
  ['Robin van Persie', 144, 280], ['Jimmy Floyd Hasselbaink', 127, 288], ['Robbie Keane', 126, 349], ['Nicolas Anelka', 125, 364], ['Dwight Yorke', 123, 375],
  ['Steven Gerrard', 120, 504], ['Ian Wright', 113, 213], ['Dion Dublin', 111, 312], ['Emile Heskey', 110, 516], ['Ryan Giggs', 109, 632],
  ['Peter Crouch', 108, 468], ['Paul Scholes', 107, 499], ['Darren Bent', 106, 276], ['Didier Drogba', 104, 254], ['Cristiano Ronaldo', 103, 236],
  ['Matt Le Tissier', 100, 270],
].map(([name, goals, apps]) => ({ name, goals, apps }));

// [season's first year, goals, winners]
export const BOOTS = [
  [1992, 22, ['Teddy Sheringham']], [1993, 34, ['Andy Cole']], [1994, 34, ['Alan Shearer']], [1995, 31, ['Alan Shearer']], [1996, 25, ['Alan Shearer']],
  [1997, 18, ['Chris Sutton', 'Dion Dublin', 'Michael Owen']], [1998, 18, ['Michael Owen', 'Dwight Yorke', 'Jimmy Floyd Hasselbaink']], [1999, 30, ['Kevin Phillips']],
  [2000, 23, ['Jimmy Floyd Hasselbaink']], [2001, 24, ['Thierry Henry']], [2002, 25, ['Ruud van Nistelrooy']], [2003, 30, ['Thierry Henry']],
  [2004, 25, ['Thierry Henry']], [2005, 27, ['Thierry Henry']], [2006, 20, ['Didier Drogba']], [2007, 31, ['Cristiano Ronaldo']], [2008, 19, ['Nicolas Anelka']],
  [2009, 29, ['Didier Drogba']],
];

// one name for each club, whichever source it came from
const RENAME = { 'AFC Bournemouth': 'Bournemouth', 'Brighton & Hove Albion': 'Brighton', 'Brighton and Hove Albion': 'Brighton' };
export const club = (n) => RENAME[n] || n;
