// Ranks candidate titles against the titles a person likes and an optional mood.
// Pure functions: no DOM and no network, so the tests run in Node.

export const MOODS = {
  any: { label: 'Any mood', genres: [] },
  cozy: { label: 'Cozy', genres: ['Comedy', 'Family', 'Animation', 'Romance'] },
  tense: { label: 'Tense', genres: ['Thriller', 'Crime', 'Mystery', 'Horror'] },
  funny: { label: 'Funny', genres: ['Comedy'] },
  epic: { label: 'Epic', genres: ['Adventure', 'Fantasy', 'Science Fiction', 'Action', 'Action & Adventure', 'Sci-Fi & Fantasy'] },
};

// Taste matters most. Mood only counts once a mood is picked, so with no mood the taste share is larger.
const WEIGHTS_WITH_MOOD = { taste: 0.6, mood: 0.25, quality: 0.15 };
const WEIGHTS_NO_MOOD = { taste: 0.8, mood: 0, quality: 0.2 };
const NEUTRAL_QUALITY = 0.5; // Titles with no rating are neither boosted nor buried.

// Share of the liked titles that have each of the candidate's genres, averaged over its genres (0 to 1).
function tasteScore(candidate, likes) {
  if (!likes.length || !candidate.genres.length) return 0;
  const total = candidate.genres.reduce((sum, genre) => {
    const liked = likes.filter((l) => l.genres.includes(genre)).length;
    return sum + liked / likes.length;
  }, 0);
  return total / candidate.genres.length;
}

function moodScore(candidate, moodGenres) {
  if (!moodGenres.length || !candidate.genres.length) return 0;
  const matching = candidate.genres.filter((g) => moodGenres.includes(g)).length;
  return matching / candidate.genres.length;
}

// The liked title with the most genres in common, so the reason names something the person chose.
function closestLike(candidate, likes) {
  let best = null;
  let bestShared = [];
  for (const like of likes) {
    const shared = candidate.genres.filter((g) => like.genres.includes(g));
    if (shared.length > bestShared.length) {
      best = like;
      bestShared = shared;
    }
  }
  return best ? { like: best, shared: bestShared } : null;
}

function reasonsFor(candidate, likes, mood, moodGenres) {
  const reasons = [];
  const close = closestLike(candidate, likes);
  if (close) reasons.push(`Shares ${close.shared.slice(0, 2).join(' and ')} with ${close.like.title}`);
  if (mood !== 'any' && moodScore(candidate, moodGenres) > 0) reasons.push(`Fits a ${MOODS[mood].label.toLowerCase()} mood`);
  if (candidate.rating !== null && candidate.rating >= 7.5) reasons.push(`TMDB rating ${candidate.rating.toFixed(1)}`);
  return reasons.slice(0, 2);
}

// likes: titles the person picked. candidates: the pool to choose from.
// mood: a key of MOODS. type: 'movie', 'tv' or 'any'.
export function recommend({ likes = [], candidates = [], mood = 'any', type = 'any', limit = 8 } = {}) {
  const moodKey = Object.hasOwn(MOODS, mood) ? mood : 'any';
  const moodGenres = MOODS[moodKey].genres;
  const weights = moodKey === 'any' ? WEIGHTS_NO_MOOD : WEIGHTS_WITH_MOOD;
  const likedIds = new Set(likes.map((l) => l.id));

  return candidates
    .filter((c) => !likedIds.has(c.id) && (type === 'any' || c.type === type))
    .map((c) => {
      const quality = c.rating === null ? NEUTRAL_QUALITY : c.rating / 10;
      const score =
        weights.taste * tasteScore(c, likes) +
        weights.mood * moodScore(c, moodGenres) +
        weights.quality * quality;
      return { ...c, score, reasons: reasonsFor(c, likes, moodKey, moodGenres) };
    })
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, Math.max(0, limit));
}
