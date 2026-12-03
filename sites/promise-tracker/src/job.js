// Weekly job: run each politician's source adapters, match new documents to
// items, and queue CANDIDATES in KV for human review. It never changes an
// item, a status, or a data file: the only writes are to the QUEUE namespace.
//
// KV keys (all writes bounded; free tier allows 1,000 writes/day):
//   state:<politicianId>:<adapterKey>  { since, lastRunAt }  one write per adapter per run
//   cand:<politicianId>:<sha16(url)>    candidate record      one write per NEW candidate, capped
//   run:<politicianId>:last             run log               one write per politician per run
//   plus the link check (src/linkcheck.js): at most 12 dead-link entries + 2 writes per run
import { adapters as defaultAdapters } from './adapters/index.js';
import { compilePolitician, matchDocument, suggestSection } from './matcher.js';
import { isoDay, sha256Hex } from './lib.js';
import { runLinkCheck } from './linkcheck.js';
import { runPhotoSearch } from './photos.js';

export const MAX_CANDIDATE_WRITES_PER_RUN = 200;
const DAY = 86400000;

export const adapterKey = (config, i) => config.id || `${config.type}-${i}`;
export const candidateKey = async (politicianId, url) => `cand:${politicianId}:${(await sha256Hex(url)).slice(0, 16)}`;

export async function runJob({ env, politicians, fetch = globalThis.fetch, now = new Date(), adapters = defaultAdapters, maxWrites = MAX_CANDIDATE_WRITES_PER_RUN, linkCheck: linkCheckOptions = {}, photoSearch = true }) {
  const kv = env.QUEUE;
  if (!kv) throw new Error('QUEUE KV binding missing');
  const startedAt = now.toISOString();
  const today = isoDay(now);
  let writesLeft = maxWrites;
  const runs = [];

  for (const politician of politicians) {
    const compiled = compilePolitician(politician);
    const run = { politicianId: politician.id, startedAt, adapters: {}, candidatesWritten: 0, capped: false };
    const seen = new Set();

    for (const [i, config] of (politician.sourceAdapters || []).entries()) {
      const key = adapterKey(config, i);
      const log = { type: config.type, fetched: 0, new: 0, duplicates: 0, dropped: 0, written: 0, notes: [] };
      run.adapters[key] = log;
      const adapter = adapters[config.type];
      if (!adapter) { log.error = `unknown adapter type ${config.type}`; continue; }

      const stateKey = `state:${politician.id}:${key}`;
      const state = (await kv.get(stateKey, 'json')) || null;
      const lookback = Number(config.initialLookbackDays) || 14;
      const since = state?.since || isoDay(now.getTime() - lookback * DAY);
      log.since = since;

      let docs;
      try {
        docs = await adapter(config, fetch, since, {
          env,
          log: (m) => log.notes.push(m),
          skip: (reason) => { log.skipped = reason; },
        });
      } catch (e) {
        log.error = String(e?.message || e).slice(0, 300);
        continue; // state is not advanced, so the next run retries the window
      }
      log.fetched = docs.length;

      let newest = since;
      for (const doc of docs) {
        if (!doc.url || !/^https:\/\//.test(doc.url)) { log.dropped++; continue; }
        if (doc.date && doc.date > newest && doc.date <= today) newest = doc.date;
        if (seen.has(doc.url)) { log.duplicates++; continue; }
        seen.add(doc.url);

        const { matches, topicHits } = matchDocument(doc, compiled);
        if (!matches.length && !topicHits.length) { log.dropped++; continue; }

        const ck = await candidateKey(politician.id, doc.url);
        if (await kv.get(ck)) { log.duplicates++; continue; }
        log.new++;
        if (writesLeft <= 0) { run.capped = true; continue; }

        const record = {
          politicianId: politician.id,
          url: doc.url,
          title: doc.title,
          date: doc.date || null,
          kind: doc.kind || null,
          adapter: config.type,
          adapterKey: key,
          publisher: config.publisher || null,
          matches,
          topics: topicHits,
          unmatched: matches.length === 0,
          suggestedSection: suggestSection(doc.title),
          quote: doc.title,
          status: 'new',
          createdAt: startedAt,
        };
        await kv.put(ck, JSON.stringify(record));
        writesLeft--;
        log.written++;
        run.candidatesWritten++;
      }

      if (!log.skipped && !run.capped) {
        await kv.put(stateKey, JSON.stringify({ since: newest, lastRunAt: startedAt }));
      }
    }

    run.finishedAt = new Date().toISOString();
    await kv.put(`run:${politician.id}:last`, JSON.stringify(run));
    runs.push(run);
  }

  // Weekly link check: a small rotating slice; only ever adds review entries.
  let linkCheck = null;
  if (linkCheckOptions !== false) {
    try {
      linkCheck = await runLinkCheck({ env, politicians, fetch, now, ...(linkCheckOptions || {}) });
    } catch (e) {
      linkCheck = { error: String(e?.message || e).slice(0, 300) };
    }
  }
  // Photo candidates from Wikimedia Commons, only for politicians with no photo yet. Writes photocand keys only.
  let photos = null;
  if (photoSearch) {
    try {
      photos = await runPhotoSearch({ kv, politicians, fetch, startedAt });
    } catch (e) {
      photos = { error: String(e?.message || e).slice(0, 300) };
    }
  }
  return { startedAt, runs, linkCheck, photos };
}
