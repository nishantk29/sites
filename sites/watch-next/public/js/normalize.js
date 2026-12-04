// Turns raw TMDB v3 results into the small shape the page and the ranker use.
// Pure: no network, so the Worker and the Node tests share one copy.

export const IMAGE_BASE = 'https://image.tmdb.org/t/p/w342';
const POSTER_PATH = /^\/[A-Za-z0-9_.-]+\.(jpg|png)$/;

const round1 = (n) => Math.round(n * 10) / 10;

// genreById: Map of TMDB genre id -> name. Unknown ids are dropped, not guessed.
export function normalizeTitle(raw, type, genreById) {
  if (!raw || (type !== 'movie' && type !== 'tv')) return null;
  const title = String((type === 'tv' ? raw.name : raw.title) ?? '').trim();
  if (!title) return null;

  const date = type === 'tv' ? raw.first_air_date : raw.release_date;
  const year = typeof date === 'string' && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null;
  const genres = (raw.genre_ids ?? []).map((id) => genreById.get(id)).filter(Boolean);
  const rating = typeof raw.vote_average === 'number' && raw.vote_average > 0 ? round1(raw.vote_average) : null;
  const poster = POSTER_PATH.test(raw.poster_path ?? '') ? IMAGE_BASE + raw.poster_path : null;

  return { id: `${type}:${raw.id}`, type, title, year, genres, rating, poster };
}
