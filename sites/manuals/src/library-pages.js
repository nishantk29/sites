// The two pages the bigger library adds: results when the catalog has no model, and the reading page.
import { THEME_SCRIPT_HASH } from '../../../packages/foundation/theme-hash.mjs';
import { page, esc } from './render.js';
import { findInLibrary, findNear, titleFor } from './lib/library.js';
import { findInFiles, findNearInFiles, findTypo, findByWords } from './lib/files.js';
import { KINDS } from './lib/kinds.js';
import { findInArchive } from './lib/live.js';
import { elsewhere, bestPlace } from './lib/elsewhere.js';
import { reading } from './lib/reader.js';

const ARCHIVE_ID = /^[\w.-]{1,120}$/;
// The reading page alone may show the archive's pictures and reader. Its downloads redirect to subdomains.
const READ_CSP = `default-src 'none'; style-src 'self'; img-src 'self' https://archive.org https://*.archive.org; frame-src https://archive.org; font-src 'self'; script-src 'self' ${THEME_SCRIPT_HASH} https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;

const respond = (spec, theme, { status = 200, headers = {} } = {}) => new Response(page(spec, theme), { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', vary: 'Cookie', ...headers } });

const out = (url, text) => `<li><a href="${esc(url)}" rel="noopener noreferrer">${esc(text)}</a></li>`;
const read = (url, text) => `<li><a href="/read/${esc(url.split('/details/')[1])}">${esc(text)}</a></li>`;
// Archive titles are sometimes file names: words joined by underscores, running to a hundred characters.
const tidyTitle = (t) => {
  const s = String(t).replace(/_+/g, ' ').trim();
  return s.length > 90 ? `${s.slice(0, 90).replace(/\s+\S*$/, '')}…` : s;
};
const block = (heading, items, note = '') => (items.length ? `<section class="block"><h2>${heading}</h2>${note}<ul class="links">${items.join('')}</ul></section>` : '');

const NONE = { rows: [], tried: '' };
// With the plain-file library on (`files`: { shard, brandKind } loaders), search it: the old steps first, then a typo, then
// plain words. Otherwise the database, as before.
async function libraryRows(q, { db, files }) {
  if (files) {
    let rows = await findInFiles(files.shard, q).catch(() => []);
    let near = !rows.length ? await findNearInFiles(files.shard, q).catch(() => NONE) : NONE;
    if (!rows.length && !near.rows.length) near = await findTypo(files.shard, q).catch(() => NONE);
    if (!rows.length && !near.rows.length) rows = await findByWords(files.brandKind, q).catch(() => []);
    return { rows, near };
  }
  const rows = db ? await findInLibrary(db, q).catch(() => []) : [];
  const near = !rows.length && db ? await findNear(db, q).catch(() => NONE) : NONE;
  return { rows, near };
}

export async function libraryResults(q, { db, files = null, theme, fetchFn = fetch }) {
  const { rows, near } = await libraryRows(q, { db, files });
  const best = bestPlace(q);
  // Nothing indexed: ask the archive now, and show only what it really returns. Without the year if that finds nothing.
  let live = [];
  if (!rows.length && !near.rows.length) {
    live = await findInArchive(q, { fetchFn });
    const noYear = q.replace(/\b(19|20)\d\d\b/g, '').trim();
    if (!live.length && noYear !== q) live = await findInArchive(noYear, { fetchFn });
  }
  const found = rows.length || live.length || near.rows.length;
  const body = `<section class="top">
  <h1>${found ? `Results for ${esc(q)}` : `No manual for "${esc(q)}" found`}</h1>
</section>
${block('In the library', rows.map((r) => (r.url.startsWith('https://archive.org/details/') ? read(r.url, r.title) : out(r.url, r.title))))}
${block('Close to what you typed', near.rows.map((r) => (r.url.startsWith('https://archive.org/details/') ? read(r.url, r.title) : out(r.url, r.title))), `<p class="sub">Nothing for exactly that. These model numbers start with ${esc(near.tried)}. Check yours against the sticker.</p>`)}
${block('Found just now at the Internet Archive', live.map((r) => read(r.url, tidyTitle(r.title))), '<p class="sub">Not checked by us.</p>')}
${found ? '' : `<section class="block"><h2>Where is the model number?</h2><p class="sub">It is on a sticker or plate on the device. Pick what you have to see where:</p><ul class="chips">${KINDS.map(([slug, label, group]) => `<li><a href="/t/${group}/${slug}">${esc(label)}</a></li>`).join('')}</ul></section>`}
${block('Best place to look', best ? [out(best.url, best.name)] : [])}
${block('Search elsewhere', elsewhere(q).map((s) => out(s.url, s.name)))}`;
  return respond({ title: `${q} | Manuals`, description: `Manuals matching ${q}.`, body, noindex: true }, theme);
}

// Only manuals are shown: one the library lists, or one the archive itself files with its manuals.
async function manualTitle(id, { db, fetchFn }) {
  const listed = db ? await titleFor(db, `https://archive.org/details/${id}`).catch(() => null) : null;
  if (listed) return listed;
  try {
    const res = await fetchFn(`https://archive.org/metadata/${id}/metadata`, { signal: AbortSignal.timeout(4000), cf: { cacheEverything: true, cacheTtl: 86400 } });
    const meta = (await res.json())?.result;
    return [meta?.collection ?? []].flat().some((c) => /manual/i.test(c)) ? String(meta.title ?? id) : null;
  } catch {
    return null;
  }
}

export async function readPage(id, { db, theme, fetchFn = fetch }) {
  const title = ARCHIVE_ID.test(id) ? await manualTitle(id, { db, fetchFn }) : null;
  if (!title) return null;
  const doc = reading({ title, url: `https://archive.org/details/${id}` });
  const body = `<link rel="stylesheet" href="/library.css">
<section class="top">
  <h1>${esc(doc.title)}</h1>
  <p class="sub">${doc.sourceLabel}. <a href="${esc(doc.sourceUrl)}" rel="noopener noreferrer">Open at the Internet Archive</a></p>
</section>
<section class="block">
  <img class="first-page" src="${esc(doc.firstPageUrl)}" alt="Page one of ${esc(doc.title)}">
  <p class="first-page__missing" hidden>Page one didn't load. Try the pages below, or open it at the Internet Archive.</p>
  <h2>All pages</h2>
  <iframe class="reader" src="${esc(doc.embedUrl)}" title="All pages of ${esc(doc.title)}" loading="lazy" allowfullscreen></iframe>
</section>
<script type="module" src="/read.js"></script>`;
  return respond({ title: `${title} | Manuals`, description: `Read ${title}.`, body, noindex: true }, theme, { headers: { 'content-security-policy': READ_CSP } });
}
