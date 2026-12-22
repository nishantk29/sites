// Weekly check of the service search links in src/shared/service-search.json (no AI, plain HTTP).
//   node scripts/check-service-links.mjs            report only; exit 0
//   node scripts/check-service-links.mjs --prune    also remove the dead entries from the file
// A link is dead only when the service says so plainly: 404, 410, or its host no longer exists, twice in a row.
// Anything else (bot walls, 403, 429, 5xx, timeouts) says nothing about the link, so the entry stays.
// If half or more look dead at once the run is treated as a network problem and nothing is removed.
// A removed service still works in the app: the watch sheet falls back to the TMDB watch page.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/shared/service-search.json');
const SAMPLE = 'the office';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

/** 'dead' for a plain not-found, 'ok' for a page, 'unknown' for anything that does not settle it. */
export function classify(result) {
  if (result.error) return /ENOTFOUND|EAI_NONAME/.test(result.error) ? 'dead' : 'unknown';
  if (result.status === 404 || result.status === 410) return 'dead';
  if (result.status >= 200 && result.status < 400) return 'ok';
  return 'unknown';
}

async function probe(url, fetchImpl) {
  try {
    const res = await fetchImpl(url, { redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,*/*' }, signal: AbortSignal.timeout(20_000) });
    return { status: res.status };
  } catch (err) {
    return { error: `${err?.cause?.code ?? ''} ${err?.name ?? ''} ${err?.message ?? ''}`.trim() };
  }
}

/** Probes every entry; an entry counts as dead only if a second try, a little later, is dead too. */
export async function checkAll(entries, { fetchImpl = fetch, wait = 5000 } = {}) {
  const out = [];
  for (const entry of entries) {
    const url = entry.url.replace('{q}', encodeURIComponent(SAMPLE));
    let result = await probe(url, fetchImpl);
    let verdict = classify(result);
    if (verdict === 'dead') {
      await new Promise((r) => setTimeout(r, wait));
      result = await probe(url, fetchImpl);
      verdict = classify(result);
    }
    out.push({ name: entry.name, url, verdict, detail: result.error ?? String(result.status) });
  }
  return out;
}

/** The entries to keep and to drop. Drops nothing when half or more look dead: that is the network, not the links. */
export function decide(entries, results) {
  const dead = new Set(results.filter((r) => r.verdict === 'dead').map((r) => r.name));
  if (!dead.size) return { keep: entries, drop: [], reason: 'all links answered' };
  if (dead.size * 2 >= entries.length) return { keep: entries, drop: [], reason: `${dead.size} of ${entries.length} look dead at once; treating that as a network problem and removing nothing` };
  return { keep: entries.filter((e) => !dead.has(e.name)), drop: entries.filter((e) => dead.has(e.name)), reason: `${dead.size} dead` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const entries = JSON.parse(await readFile(FILE, 'utf8'));
  const results = await checkAll(entries);
  for (const r of results) console.log(`${r.verdict.padEnd(8)}${r.name.padEnd(14)}${r.detail.padEnd(8)}${r.url}`);
  const { keep, drop, reason } = decide(entries, results);
  console.log(`\n${reason}`);
  if (drop.length && process.argv.includes('--prune')) {
    await writeFile(FILE, `${JSON.stringify(keep, null, 2)}\n`);
    console.log(`removed: ${drop.map((e) => e.name).join(', ')}`);
  }
  if (process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT, `dropped=${drop.map((e) => e.name).join(', ')}\n`, { flag: 'a' });
}
