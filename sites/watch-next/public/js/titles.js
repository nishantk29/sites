// The sample list: hand-written titles (title, year, type, genres, moods and a one-line description in our own words).
// No scraped data and no copied synopses. Rows live in titles-movies.js and titles-shows.js; this file reads them.
import { MOVIE_ROWS } from './titles-movies.js';
import { SHOW_ROWS } from './titles-shows.js';
import { GENRES } from './recommend.js';

const GENRE_KEY = { scifi: 'Science Fiction' };
const genreName = (k) => GENRE_KEY[k] || GENRES.find((g) => g.toLowerCase() === k) || k;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseRows(text, type) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [title, year, genres, moods, blurb] = line.split('|');
    return { id: `${type[0]}-${slug(title)}-${year}`, title, year: Number(year), type, genres: genres.split(',').map(genreName), moods: moods.split(','), blurb };
  });
}

export const TITLES = [...parseRows(MOVIE_ROWS, 'movie'), ...parseRows(SHOW_ROWS, 'show')];
