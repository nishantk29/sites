// Watch Next, client side. The ranking is Trakt's own (its personalised recommendations and its "related" lists).
// This file only does what Trakt does not: turn Trakt records into one shape, merge the lists it returned, apply the
// mood and type filters, hide what you hid or have watched, and write the reasons and the share text. Pure, no page, no network.
// A title: { id: 'm123' | 's123' (Trakt id), title, year, type: 'movie' | 'show', genres: ['Crime', ...], blurb, rating? }.

export const MOODS = ['cozy', 'tense', 'funny', 'epic'];
export const MAX_LIKES = 8;
export const MAX_REASONS = 2;
export const LIVE_ID = /^[ms]\d{1,10}$/;

// Trakt's genre slugs, as display names. Slugs not listed here are dropped.
const GENRE_NAMES = {
  action: 'Action', adventure: 'Adventure', animation: 'Animation', anime: 'Animation', comedy: 'Comedy', crime: 'Crime', drama: 'Drama',
  family: 'Family', children: 'Family', fantasy: 'Fantasy', history: 'History', horror: 'Horror', music: 'Music', musical: 'Music',
  mystery: 'Mystery', romance: 'Romance', 'science-fiction': 'Science Fiction', 'sci-fi': 'Science Fiction', superhero: 'Action',
  thriller: 'Thriller', suspense: 'Thriller', war: 'War', western: 'Western',
};
// How a genre reads as a mood. Trakt has no moods, so the mood filter works on genres.
const GENRE_MOOD = {
  Thriller: 'tense', Crime: 'tense', Mystery: 'tense', Horror: 'tense', Comedy: 'funny',
  Family: 'cozy', Romance: 'cozy', Animation: 'cozy', Music: 'cozy',
  Adventure: 'epic', Fantasy: 'epic', 'Science Fiction': 'epic', War: 'epic', History: 'epic', Action: 'epic', Western: 'epic',
};
export function moodsFromGenres(genres) {
  const out = [];
  for (const g of genres || []) { const m = GENRE_MOOD[g]; if (m && !out.includes(m)) out.push(m); }
  return out;
}

// One Trakt movie or show object (the inner object, not the wrapper) to our shape. extended=full gives genres and overview.
export function normalize(raw, type) {
  const id = raw?.ids?.trakt;
  if (!raw || !raw.title || !id) return null;
  const genres = [];
  for (const slug of raw.genres || []) { const g = GENRE_NAMES[String(slug).toLowerCase()]; if (g && !genres.includes(g)) genres.push(g); }
  const blurb = String(raw.overview || '').trim();
  return {
    id: `${type === 'show' ? 's' : 'm'}${id}`,
    title: String(raw.title),
    year: Number(raw.year) || 0,
    type,
    genres,
    blurb: blurb.length > 180 ? blurb.slice(0, 177).replace(/\s+\S*$/, '') + '...' : blurb,
    rating: typeof raw.rating === 'number' && raw.votes >= 50 ? Math.round(raw.rating * 10) / 10 : null,
  };
}

export function joinList(words) {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}
const shared = (a, b) => (a || []).filter((x) => (b || []).includes(x));

// Merges the lists Trakt returned. A source is { kind: 'rec' | 'related' | 'trending' | 'demo', like?: title, items: [titles in Trakt's order] }.
// Lists are interleaved (first of each, then second of each...) so no single like crowds out the others; Trakt's order inside a list
// is kept. A title that is already a like, watched, hidden, or the wrong type or mood is skipped. A title in two lists
// gets its second source as a second reason.
export function buildPicks({ sources = [], likes = [], watched = [], hidden = [], mood = 'any', type = 'both', limit = 12 } = {}) {
  const skip = new Set([...likes.map((l) => l.id), ...watched, ...hidden.map((h) => (typeof h === 'string' ? h : h.id))]);
  const found = new Map();
  const longest = Math.max(0, ...sources.map((s) => s.items.length));
  for (let i = 0; i < longest; i++) {
    for (const s of sources) {
      const t = s.items[i];
      if (!t || skip.has(t.id)) continue;
      if (type !== 'both' && t.type !== type) continue;
      if (mood !== 'any' && !moodsFromGenres(t.genres).includes(mood)) continue;
      const hit = found.get(t.id);
      if (hit) { if (!hit.sources.includes(s)) hit.sources.push(s); } else found.set(t.id, { item: t, sources: [s] });
    }
  }
  return [...found.values()].slice(0, limit).map(({ item, sources: ss }) => ({ item, reasons: reasonsFor(item, ss, mood) }));
}

export function reasonsFor(item, ss, mood = 'any') {
  const r = [];
  const [first, second] = ss;
  r.push(first.kind === 'rec' ? 'Picked for you by Trakt' : first.kind === 'trending' ? 'Trending on Trakt right now' : first.kind === 'demo' ? `Similar to ${first.like.title}` : `Trakt lists it as related to ${first.like.title}`);
  const likeSrc = ss.find((s) => s.like && shared(item.genres, s.like.genres).length);
  if (likeSrc) r.push(`Shares ${joinList(shared(item.genres, likeSrc.like.genres).slice(0, 2))} with ${likeSrc.like.title}`);
  else if (second?.like) r.push(`Also related to ${second.like.title}`);
  else if (mood !== 'any') r.push(`Fits your ${mood} mood`);
  return r.slice(0, MAX_REASONS);
}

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

// Search over a small local list (demo mode): titles that start with the words first, then titles that contain them.
export const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export function searchLocal(titles, query, { limit = 8, exclude = [] } = {}) {
  const q = fold(query);
  if (!q) return [];
  const skip = new Set(exclude);
  const starts = [], has = [];
  for (const t of titles) {
    if (skip.has(t.id)) continue;
    const n = fold(t.title);
    if (n.startsWith(q)) starts.push(t);
    else if (n.split(' ').some((w) => w.startsWith(q)) || n.includes(q)) has.push(t);
  }
  return [...starts, ...has].slice(0, limit);
}
