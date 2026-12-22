// Checks every catalog document the same way the download route does (real PDF, no error status).
//   node scripts/verify.mjs                 report only
//   node scripts/verify.mjs --write         also stamp `checked` and `bytes` on good docs
//   node scripts/verify.mjs --prune         also drop every doc that fails (models left with no docs are dropped)
//   node scripts/verify.mjs --prune-dead    the weekly job (.github/workflows/manuals-links.yml): drop only docs the maker
//                                           says are gone (404 or 410, twice), and touch nothing else, so the diff is
//                                           removals only. A refusal, a timeout or a bot wall is reported, not removed.
//   --report <file>                         write the result as Markdown (the weekly job's pull request body)
// If more than a fifth of all links fail, nothing is written and the exit code is 2: that is a blocked or offline
// machine, not a catalog full of dead links. Needs the network, so it is not part of `npm test`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probePdf } from '../src/lib/pdf.js';

export const isGone = (reason) => /^http (404|410)$/.test(reason ?? '');
export const tooManyFailures = (failed, total) => total > 0 && failed / total > 0.2;

// What to keep from one catalog file. mode: 'all' drops every failed doc and stamps the good ones; 'dead' drops only
// the gone ones and leaves every other doc exactly as it was.
export function prune(entries, mode) {
  return entries
    .map((e) => ({
      ...e,
      docs: e.docs
        .filter((d) => (mode === 'dead' ? !isGone(d.dead) : !d.dead))
        .map(({ dead, was, ...rest }) => (mode === 'dead' ? was : rest)),
    }))
    .filter((e) => e.docs.length);
}

export function report({ good, gone, unsure, wrote }) {
  const line = ({ e, d, reason }) => `- ${e.brand} ${e.model}, ${d.type} (${d.lang}): ${reason}. ${d.url}`;
  const out = [`Checked ${good + gone.length + unsure.length} manual links: ${good} fine, ${gone.length} gone, ${unsure.length} not reachable.`];
  if (gone.length) out.push('', wrote ? '## Removed (the maker answers 404 or 410)' : '## Gone (the maker answers 404 or 410)', '', ...gone.map(line));
  if (unsure.length) out.push('', '## Not reachable from this machine (kept; look by hand if they repeat)', '', ...unsure.map(line));
  return out.join('\n') + '\n';
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

async function main(argv) {
  const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'catalog');
  const deadOnly = argv.includes('--prune-dead');
  const pruneAll = argv.includes('--prune');
  const write = argv.includes('--write') || pruneAll || deadOnly;
  const reportFile = argv.includes('--report') ? argv[argv.indexOf('--report') + 1] : null;
  const today = new Date().toISOString().slice(0, 10);
  const probe = (url) => probePdf(url, { signal: AbortSignal.timeout(30000) });

  let good = 0;
  const gone = [], unsure = [], files = [];
  for (const file of readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()) {
    const path = join(dataDir, file);
    const entries = JSON.parse(readFileSync(path, 'utf8'));
    const jobs = entries.flatMap((e) => (e.docs ?? []).map((d) => ({ e, d })));
    const results = await pool(jobs, 6, async ({ e, d }) => {
      let r = await probe(d.url);
      if (!r.ok) r = await probe(d.url); // one more try: a single failure is often a blip
      return { e, d, r };
    });
    for (const { e, d, r } of results) {
      d.was = { ...d };
      delete d.was.was;
      if (r.ok) {
        good++;
        d.checked = today;
        if (r.length) d.bytes = r.length;
      } else {
        d.dead = r.reason;
        (isGone(r.reason) ? gone : unsure).push({ e, d, reason: r.reason });
      }
    }
    files.push({ path, entries });
  }

  const failed = gone.length + unsure.length;
  const blocked = tooManyFailures(failed, good + failed);
  const wrote = write && !blocked;
  if (wrote) {
    for (const { path, entries } of files) {
      const kept = deadOnly || pruneAll
        ? prune(entries, deadOnly ? 'dead' : 'all')
        : entries.map((e) => ({ ...e, docs: e.docs.map(({ was, ...rest }) => rest) }));
      writeFileSync(path, JSON.stringify(kept, null, 2) + '\n');
    }
  }
  const text = report({ good, gone, unsure, wrote: wrote && (deadOnly || pruneAll) });
  if (reportFile) writeFileSync(reportFile, text);
  console.log(`ok: ${good}   failed: ${failed}`);
  console.log(text);
  if (blocked) {
    console.error(`${failed} of ${good + failed} links failed. That is too many to be real, so nothing was changed.`);
    process.exit(2);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
