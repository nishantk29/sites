// Watch Next: the ranking. Pure functions, no page, no network, so tests can run it and the same code ranks sample
// data and live (TMDB) data. A title looks like:
//   { id, title, year, type: 'movie' | 'show', genres: ['Crime', ...], moods: ['tense', ...], blurb, rating? }
// rating is 0 to 10 and only live titles have one.

export const MOODS = ['cozy', 'tense', 'funny', 'epic'];
export const GENRES = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Drama', 'Family', 'Fantasy', 'History', 'Horror',
  'Music', 'Mystery', 'Romance', 'Science Fiction', 'Thriller', 'War', 'Western'];

// How a genre reads as a mood, for titles that carry no hand-written moods (live data).
const GENRE_MOOD = {
  Thriller: 'tense', Crime: 'tense', Mystery: 'tense', Horror: 'tense',
  Comedy: 'funny',
  Family: 'cozy', Romance: 'cozy', Animation: 'cozy', Music: 'cozy',
  Adventure: 'epic', Fantasy: 'epic', 'Science Fiction': 'epic', War: 'epic', History: 'epic', Action: 'epic', Western: 'epic',
};
export function moodsFromGenres(genres) {
  const out = [];
  for (const g of genres || []) { const m = GENRE_MOOD[g]; if (m && !out.includes(m)) out.push(m); }
  return out;
}

// Weights. Genre overlap with your likes carries the score; mood and rating nudge it. A thumbs down pushes away
// titles that look like the one you hid, so the list changes shape, not only by one row.
export const W = { genre: 1, likeMood: 0.25, moodMatch: 1.5, moodMiss: -1, rating: 0.3, hidden: 0.7 };
export const MAX_LIKES = 8;
export const MAX_REASONS = 2;

const sameSet = (a, b) => (a || []).filter((x) => (b || []).includes(x));
// Cosine similarity of two sets: shared / sqrt(size a * size b). 0 when either is empty.
function cosine(a, b) {
  if (!a?.length || !b?.length) return 0;
  return sameSet(a, b).length / Math.sqrt(a.length * b.length);
}

export function joinList(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}
const moodsOf = (t) => (t.moods?.length ? t.moods : moodsFromGenres(t.genres));

// Ranks candidates for the likes. Options: likes, hidden (ids), mood ('any' or one of MOODS), type ('both', 'movie', 'show'),
// limit. Returns [{ item, score, reasons }], best first. Ties break on title and then id, so the order is stable.
// A title is skipped if it is one of your likes, is hidden, is the wrong type, or has nothing in common with you.
export function recommend({ likes = [], candidates = [], hidden = [], mood = 'any', type = 'both', limit = 12 } = {}) {
  if (!likes.length) return [];
  const likeIds = new Set(likes.map((l) => l.id));
  const hiddenIds = new Set(hidden.map((h) => (typeof h === 'string' ? h : h.id)));
  const given = hidden.filter((h) => typeof h === 'object');
  const hiddenItems = [...given, ...candidates.filter((c) => hiddenIds.has(c.id) && !given.some((g) => g.id === c.id))];
  const seen = new Set();
  const out = [];
  for (const c of candidates) {
    if (seen.has(c.id) || likeIds.has(c.id) || hiddenIds.has(c.id)) continue;
    seen.add(c.id);
    if (type !== 'both' && c.type !== type) continue;
    const cMoods = moodsOf(c);
    let genre = 0, likeMood = 0, best = null, second = null, moodLike = null;
    for (const l of likes) {
      const g = cosine(c.genres, l.genres);
      genre += g;
      if (g > 0 && (!best || g > best.g)) { second = best; best = { like: l, g }; }
      else if (g > 0 && (!second || g > second.g)) second = { like: l, g };
      const m = cosine(cMoods, moodsOf(l));
      likeMood += m;
      if (m > 0 && !moodLike) moodLike = l;
    }
    const moodHit = mood !== 'any' && cMoods.includes(mood);
    if (!best && !moodHit && !moodLike) continue; // nothing to say about it, so it is not a pick
    let score = W.genre * genre + W.likeMood * likeMood;
    if (mood !== 'any') score += moodHit ? W.moodMatch : W.moodMiss;
    if (typeof c.rating === 'number' && c.rating > 0) score += W.rating * Math.max(-1, Math.min(1, (c.rating - 6) / 4));
    for (const h of hiddenItems) score -= W.hidden * cosine(c.genres, h.genres);
    out.push({ item: c, score: Math.round(score * 1e6) / 1e6, reasons: reasonsFor({ c, best, second, moodHit, mood, moodLike }) });
  }
  out.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title) || (a.item.id < b.item.id ? -1 : 1));
  return out.slice(0, limit);
}

// Up to two plain-language reasons, most useful first.
export function reasonsFor({ c, best, second, moodHit, mood, moodLike }) {
  const r = [];
  if (best) r.push(`Shares ${joinList(sameSet(c.genres, best.like.genres).slice(0, 2))} with ${best.like.title}`);
  if (moodHit) r.push(`Fits your ${mood} mood`);
  if (r.length < MAX_REASONS && second) r.push(`Also shares ${joinList(sameSet(c.genres, second.like.genres).slice(0, 2))} with ${second.like.title}`);
  if (r.length < MAX_REASONS && moodLike && !best) r.push(`Has the same feel as ${moodLike.title}`);
  if (r.length < MAX_REASONS && typeof c.rating === 'number' && c.rating >= 7.5) r.push(`Well rated (${c.rating.toFixed(1)} out of 10)`);
  return r.slice(0, MAX_REASONS);
}

// Plain text for sharing a list of picks.
export function shareText({ likes = [], picks = [], mood = 'any', type = 'both', url = '' } = {}) {
  const what = type === 'movie' ? 'movies' : type === 'show' ? 'shows' : 'movies and shows';
  const lines = [`My Watch Next picks (${mood === 'any' ? 'any mood' : mood + ' mood'}, ${what})`];
  if (likes.length) lines.push(`Because I like ${joinList(likes.map((l) => l.title))}.`, '');
  picks.forEach((p, i) => {
    const it = p.item || p;
    lines.push(`${i + 1}. ${it.title} (${it.year}, ${it.type === 'show' ? 'show' : 'movie'})${p.reasons?.[0] ? `: ${p.reasons[0]}` : ''}`);
  });
  if (url) lines.push('', url);
  return lines.join('\n');
}

// Search the sample list: titles that start with the words first, then titles that contain them. Case and accents ignored.
export const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export function searchTitles(titles, query, { type = 'both', limit = 8, exclude = [] } = {}) {
  const q = fold(query);
  if (!q) return [];
  const skip = new Set(exclude);
  const starts = [], has = [];
  for (const t of titles) {
    if (skip.has(t.id) || (type !== 'both' && t.type !== type)) continue;
    const n = fold(t.title);
    if (n.startsWith(q)) starts.push(t);
    else if (n.split(' ').some((w) => w.startsWith(q)) || n.includes(q)) has.push(t);
  }
  return [...starts, ...has].slice(0, limit);
}
