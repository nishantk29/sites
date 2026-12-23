// Existence check on an official NYC page, for criteria of kind "exists":
// the page for an executive order, rule, bill or board order must answer 200 on one of the City's own
// sites and show the expected phrase (for example "Executive Order No. 16") in its text.
// The sites: nyc.gov, the Rent Guidelines Board, NYC Rules, and the City Council's legislation pages.
// No key. The phrase check is the same word-for-word test the review queue uses.
import { htmlToText, normaliseForQuote } from '../overlays.js';
import { fetchText, fillTemplate } from './http.js';

export const HOSTS = ['www.nyc.gov', 'nyc.gov', 'rentguidelinesboard.cityofnewyork.us', 'rules.cityofnewyork.us', 'legistar.council.nyc.gov'];

/** Pure: does the page text contain the phrase? */
export function parseOrderPage(html, phrase) {
  const text = normaliseForQuote(htmlToText(html));
  return { exists: Boolean(phrase) && text.includes(normaliseForQuote(phrase)) };
}

export default async function nycgovPage(criteria, ctx) {
  const url = fillTemplate(criteria.evidenceUrl, criteria.params);
  const phrase = criteria.params?.phrase;
  if (!phrase) return { ok: false, reason: 'criteria has no params.phrase' };
  let host;
  try { host = new URL(url).hostname; } catch { return { ok: false, reason: 'evidence URL is not valid' }; }
  if (!HOSTS.includes(host)) return { ok: false, reason: `host ${host} is not an official NYC page` };
  const page = await fetchText(ctx.fetch, url, { headers: { accept: 'text/html' }, cache: ctx.cache, sleep: ctx.sleep });
  const finalHost = (() => { try { return new URL(page.url).hostname; } catch { return host; } })();
  if (!HOSTS.includes(finalHost)) return { ok: true, ambiguous: true, reason: `page redirected off the City's sites to ${finalHost}`, evidenceUrl: url };
  const { exists } = parseOrderPage(page.text, phrase);
  return { ok: true, exists, sourceUpdated: ctx.today, evidenceUrl: url, numbers: { phraseFound: exists ? 1 : 0 } };
}
