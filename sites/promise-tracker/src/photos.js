// Politician photos, found automatically and approved on /review. Option A:
// an approved image is copied into Worker KV and served from this site, so no
// third-party image is hotlinked and no content-security change is needed.
// Only openly licensed files from Wikimedia Commons are considered, and the
// credit (artist, licence, source page) is stored with the image.
//
// KV keys:
//   photocand:<politicianId>   one pending candidate (written by the weekly job)
//   photo:<politicianId>       approved image bytes (base64) and credit
//   photo:<politicianId>:meta  small record read on each page load (no bytes)

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
/** Commons licences we accept: no NC or ND. */
const LICENSE_OK = /^(CC0|Public domain|CC BY(-SA)?( \d(\.\d)?)?)$/i;
const MIME_OK = new Set(['image/jpeg', 'image/png']);
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MIN_WIDTH = 400;

export const photoCandidateKey = (id) => `photocand:${id}`;
export const photoKey = (id) => `photo:${id}`;
export const photoMetaKey = (id) => `photo:${id}:meta`;

const strip = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Turns a Commons API response into one candidate, or null. Pure; exported for tests. */
export function parseCommonsSearch(json, surname) {
  const pages = Object.values(json?.query?.pages || {});
  for (const page of pages.sort((a, b) => (a.index || 0) - (b.index || 0))) {
    const info = page.imageinfo?.[0];
    if (!info || !page.title) continue;
    if (surname && !page.title.toLowerCase().includes(surname.toLowerCase())) continue;
    const meta = info.extmetadata || {};
    const license = strip(meta.LicenseShortName?.value);
    if (!LICENSE_OK.test(license)) continue;
    if (!MIME_OK.has(info.mime)) continue;
    const storedWidth = info.thumbwidth || info.width;
    if (!info.thumburl || !storedWidth || storedWidth < MIN_WIDTH) continue;
    const artist = strip(meta.Artist?.value) || 'Unknown author';
    return {
      title: page.title.replace(/^File:/, ''),
      imageUrl: info.thumburl,
      mime: info.mime,
      width: info.thumbwidth || info.width,
      height: info.thumbheight || info.height,
      license,
      artist,
      credit: `${artist}, ${license}, via Wikimedia Commons`,
      sourceUrl: info.descriptionurl || page.fullurl,
    };
  }
  return null;
}

/** Searches Commons for one politician. Returns a candidate or null. Never throws. */
export async function findPhotoCandidate(politician, fetchFn = globalThis.fetch) {
  const surname = String(politician.name || '').trim().split(/\s+/).pop();
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6', gsrlimit: '8',
    gsrsearch: `"${politician.name}"`, prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '800',
  });
  try {
    const res = await fetchFn(`${COMMONS_API}?${params}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    return parseCommonsSearch(await res.json(), surname);
  } catch {
    return null;
  }
}

const BIOGUIDE_ID = /^[a-z]\d{6}$/i;

/**
 * Weekly step: for each politician with no photo and no pending candidate, store one candidate.
 * Writes only photocand keys. Returns a small log.
 */
export async function runPhotoSearch({ kv, politicians, fetch: fetchFn = globalThis.fetch, startedAt = new Date().toISOString() }) {
  const log = { checked: 0, found: 0, skipped: [] };
  for (const p of politicians) {
    if (p.photo?.src) continue;
    // Members of Congress (bioguide ids) already show their official
    // Government Publishing Office photo from the roster.
    if (BIOGUIDE_ID.test(p.id)) continue;
    const key = photoCandidateKey(p.id);
    const existing = await kv.get(key, 'json');
    if (existing && existing.status !== 'approved') continue;
    log.checked++;
    const cand = await findPhotoCandidate(p, fetchFn);
    if (!cand) { log.skipped.push(p.id); continue; }
    await kv.put(key, JSON.stringify({ politicianId: p.id, status: 'new', createdAt: startedAt, ...cand }));
    log.found++;
  }
  return log;
}

/**
 * Copies an approved candidate's image into KV. Checks type and size first.
 * Returns { ok, error }. The image is served only after this succeeds.
 */
export async function acceptPhoto(kv, cand, fetchFn = globalThis.fetch, approvedAt = new Date().toISOString()) {
  let res;
  try {
    res = await fetchFn(cand.imageUrl, { headers: { accept: cand.mime }, signal: AbortSignal.timeout(15_000) });
  } catch (e) {
    return { ok: false, error: `image could not be fetched: ${String(e?.message || e).slice(0, 120)}` };
  }
  if (!res.ok) return { ok: false, error: `image returned HTTP ${res.status}` };
  const type = (res.headers.get('content-type') || '').split(';')[0].trim();
  if (!MIME_OK.has(type)) return { ok: false, error: `image type ${type || 'unknown'} is not allowed` };
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES) return { ok: false, error: 'image is empty or larger than 2 MB' };
  const data = bytesToBase64(bytes);
  const meta = {
    src: `/photo/${cand.politicianId}`,
    width: cand.width,
    height: cand.height,
    alt: cand.alt || `${cand.politicianId} photo`,
    caption: null,
    credit: cand.credit,
    license: cand.license,
    sourceUrl: cand.sourceUrl,
    approvedAt,
  };
  await kv.put(photoKey(cand.politicianId), JSON.stringify({ mime: type, data }));
  await kv.put(photoMetaKey(cand.politicianId), JSON.stringify(meta));
  return { ok: true, meta };
}

function bytesToBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Serves an approved photo, or null (no KV, switch on, or nothing approved). */
export async function servePhoto(kv, id) {
  if (!kv) return null;
  if ((await kv.get('flag:overlays-off')) === '1') return null;
  const rec = await kv.get(photoKey(id), 'json');
  if (!rec?.data) return null;
  return new Response(base64ToBytes(rec.data), {
    headers: { 'content-type': rec.mime, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' },
  });
}

export function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
