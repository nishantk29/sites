// Turns TMDB records into the title shape recommend.js uses. Shared by the Worker (which calls TMDB) and the tests.
// Live ids are 'm123' (movie) and 's123' (show), so a movie and a show with the same TMDB number never collide.
import { moodsFromGenres } from './recommend.js';

const MOVIE = { 28: ['Action'], 12: ['Adventure'], 16: ['Animation'], 35: ['Comedy'], 80: ['Crime'], 18: ['Drama'], 10751: ['Family'], 14: ['Fantasy'],
  36: ['History'], 27: ['Horror'], 10402: ['Music'], 9648: ['Mystery'], 10749: ['Romance'], 878: ['Science Fiction'], 53: ['Thriller'], 10752: ['War'], 37: ['Western'] };
const TV = { ...MOVIE, 10759: ['Action', 'Adventure'], 10762: ['Family'], 10765: ['Science Fiction', 'Fantasy'], 10768: ['War'] };

export const LIVE_ID = /^[ms]\d{1,9}$/;

export function normalize(raw, type) {
  if (!raw || (!raw.title && !raw.name)) return null;
  const map = type === 'show' ? TV : MOVIE;
  const genres = [];
  for (const id of raw.genre_ids || []) for (const g of map[id] || []) if (!genres.includes(g)) genres.push(g);
  const date = String(raw.release_date || raw.first_air_date || '');
  const year = Number(date.slice(0, 4)) || 0;
  const blurb = String(raw.overview || '').trim();
  return {
    id: `${type === 'show' ? 's' : 'm'}${raw.id}`,
    title: String(raw.title || raw.name),
    year,
    type,
    genres,
    moods: moodsFromGenres(genres),
    blurb: blurb.length > 180 ? blurb.slice(0, 177).replace(/\s+\S*$/, '') + '...' : blurb,
    rating: typeof raw.vote_average === 'number' && raw.vote_count >= 50 ? Math.round(raw.vote_average * 10) / 10 : null,
  };
}
