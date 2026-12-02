// Fetch 119th Congress bill catalog, CRS summaries, and per-member
// sponsored/cosponsored lists into a cache directory outside the repo.
// CONGRESS_GOV_API_KEY is read from the environment and is never logged.

import { writeFileSync, mkdirSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createApiClient, defaultCacheDir } from './api-cache.mjs';

export const CONGRESS = 119;
export const SUMMARIES_FROM = '2025-01-01T00:00:00Z';

function progress(msg, extra) {
  const line = (extra ? `${msg} ${JSON.stringify(extra)}` : msg) + '\n';
  writeSync(1, line);
}




export async function fetchCatalog(client, { congress = CONGRESS, onPage } = {}) {
  return client.paged(`/bill/${congress}`, 'bills', {
    limit: 250,
    maxPages: 200,
    onPage: (info) => {
      onPage?.(info);
      if (info.offset % 2500 === 0) progress('catalog', info);
    },
  });
}

export async function fetchSummaries(client, { congress = CONGRESS, onPage } = {}) {
  return client.paged(`/summaries/${congress}`, 'summaries', {
    params: { fromDateTime: SUMMARIES_FROM },
    limit: 250,
    maxPages: 200,
    onPage: (info) => {
      onPage?.(info);
      if (info.offset % 1000 === 0) progress('summaries', info);
    },
  });
}

// The member list endpoints accept a congress query param but still return
// the member's entire career, newest first. Stop once a page has no items
// from the requested congress so we do not spend the rate budget on history.
export async function pagedCurrentCongress(client, pathname, listKey, { congress = CONGRESS, limit = 250, maxPages = 20 } = {}) {
  const items = [];
  let offset = 0;
  for (let page = 0; page < maxPages; page++) {
    const json = await client.get(pathname, { congress, limit, offset });
    const batch = json[listKey] || [];
    const current = batch.filter((b) => Number(b.congress) === Number(congress));
    items.push(...current);
    if (!batch.length || current.length === 0 || batch.length < limit) break;
    if (json.pagination?.count != null && offset + batch.length >= json.pagination.count) break;
    offset += batch.length;
  }
  return items;
}

async function poolMap(items, concurrency, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  }
  const n = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: n }, () => worker()));
  return out;
}

export async function fetchMemberLists(client, bioguides, { congress = CONGRESS, concurrency = 4 } = {}) {
  const out = {};
  let done = 0;
  await poolMap(bioguides, concurrency, async (bio) => {
    const sponsored = await pagedCurrentCongress(
      client,
      `/member/${encodeURIComponent(bio)}/sponsored-legislation`,
      'sponsoredLegislation',
      { congress },
    );
    const cosponsored = await pagedCurrentCongress(
      client,
      `/member/${encodeURIComponent(bio)}/cosponsored-legislation`,
      'cosponsoredLegislation',
      { congress },
    );
    out[bio] = { sponsored, cosponsored };
    done++;
    if (done % 20 === 0 || done === bioguides.length) {
      progress('members', { done, total: bioguides.length, sponsored: sponsored.length, cosponsored: cosponsored.length, hits: client.stats.hits, misses: client.stats.misses, errors: client.stats.errors });
    }
  });
  return out;
}

export async function main() {
  const apiKey = process.env.CONGRESS_GOV_API_KEY || '';
  if (!apiKey) throw new Error('CONGRESS_GOV_API_KEY is not set');
  const cacheDir = defaultCacheDir();
  mkdirSync(cacheDir, { recursive: true });
  const client = createApiClient({ apiKey, cacheDir });
  progress('start', { cacheDir, congress: CONGRESS });
  const catalog = await fetchCatalog(client);
  progress('catalog done', { items: catalog.length, hits: client.stats.hits, misses: client.stats.misses });
  const summaries = await fetchSummaries(client);
  progress('summaries done', { items: summaries.length, hits: client.stats.hits, misses: client.stats.misses });
  const membersPath = new URL('../../data/roster/members.json', import.meta.url);
  const { readFileSync } = await import('node:fs');
  const members = JSON.parse(readFileSync(membersPath, 'utf8'));
  const bios = members
    .filter((m) => m.chamber === 'senate' || m.chamber === 'house')
    .map((m) => m.bioguideId || m.id)
    .filter(Boolean)
    .sort();
  progress('member lists', { count: bios.length });
  const lists = await fetchMemberLists(client, bios);
  const manifest = {
    retrieved: new Date().toISOString(),
    congress: CONGRESS,
    catalog: catalog.length,
    summaries: summaries.length,
    members: bios.length,
    stats: client.stats,
    cacheDir,
  };
  writeFileSync(join(cacheDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  progress('done', manifest);
  return manifest;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
