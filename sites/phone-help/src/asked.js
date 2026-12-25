// The daily stop for the model, and the list of what people ask, both in one small free database (db/schema.sql).
//
// The list is there to show which answers are missing. It holds the week, the language, the cleaned words, what the page showed and
// how often that happened. It never holds who asked, from where, on what phone or at what time, and weeks older than 90 days go.
import { clean, urgent } from '../public/js/search.js';

// Cloudflare gives the whole account 10,000 neurons a day for nothing. A question is at most 200 characters, a few hundred tokens
// at 154 neurons per million, so 5,000 questions stay far under 5% of that and leave the rest to the games.
export const PER_DAY = 5000;
const LONGEST = 160; // anything longer is more likely a pasted message or a private story than a question
const KEEP_DAYS = 90;
const day = (now) => new Date(now).toISOString().slice(0, 10);
export const week = (now) => { const d = new Date(now); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return day(d); }; // its Monday

// Counts one use of the kind given and says whether there was room. The check and the count are one step in the database, so many
// people asking at once can't slip past it. If the database can't answer, this throws and nothing is sent or kept.
export async function room(db, kind, now = Date.now()) {
  const row = await db.prepare(`INSERT INTO days (day, ${kind === 'sent' ? 'sent' : 'kept'}) VALUES (?1, 1)
    ON CONFLICT (day) DO UPDATE SET ${kind === 'sent' ? 'sent = sent + 1 WHERE sent' : 'kept = kept + 1 WHERE kept'} < ?2 RETURNING sent, kept`).bind(day(now), PER_DAY).first();
  return row ? row[kind] : 0;
}

// Stricter than what goes to the model: no digits at all, no web addresses, no handles.
export function wordsOnly(text) {
  const t = clean(text).text.normalize('NFKC').replace(/\S*[@/\\]\S*/g, ' ').replace(/\S+\.(?:com|net|org|in|ae|co|me|io|info|app)\b\S*/gi, ' ')
    .replace(/\S*\p{Nd}\S*/gu, ' ').replace(/[^\p{L}\p{M}\p{Zs}'’\u200c\u200d-]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return t.length < 3 || t.length > LONGEST ? '' : t;
}

// got: the answers the page showed, or nothing when it had none. none: they said it was none of those.
export async function keep(db, { text, lang, got, none }, { names, langs }, now = Date.now()) {
  const words = wordsOnly(text ?? ''), shown = [got].flat().filter((x) => names.includes(x)).slice(0, 4);
  if (!words || !langs.includes(lang) || shown.includes('danger') || urgent(text)) return false;
  const nth = await room(db, 'kept', now);
  if (!nth) return false;
  if (nth === 1) await db.prepare('DELETE FROM asked WHERE week < ?1').bind(day(now - KEEP_DAYS * 864e5)).run();
  await db.prepare(`INSERT INTO asked (week, lang, words, got, times, missed) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT (week, lang, words) DO UPDATE SET got = excluded.got, times = times + excluded.times, missed = missed + excluded.missed`)
    .bind(week(now), lang, words, shown.join(' '), none ? 0 : 1, none || !shown.length ? 1 : 0).run();
  return true;
}
