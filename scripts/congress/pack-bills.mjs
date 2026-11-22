// Pack cached Congress.gov catalog, CRS summaries, and per-member
// sponsored/cosponsored lists into compact JSON for static assets and a
// few KV writes. Summaries are official CRS text with HTML stripped;
// titles are the official Congress.gov display titles (the short title
// when the API has assigned one). Nothing is invented.

import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApiClient, defaultCacheDir } from './api-cache.mjs';
import { pickPlainTitle, htmlToText, isBillItem, billIdFromItem, congressGovBillUrl, normalizeBill } from './congress-gov.mjs';
import { fetchCatalog, fetchSummaries, fetchMemberLists, CONGRESS, SUMMARIES_FROM } from './fetch-congress.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT_DIR = join(ROOT, 'data', 'congress');
const MAX_FILE = 20 * 1024 * 1024; // stay under the 25 MiB Workers static-asset per-file limit

function loadRosterMembers(root = ROOT) {
  const p = join(root, 'data', 'roster', 'members.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [];
}

export function billKey(item, congress = item?.congress) {
  return billIdFromItem(item, congress);
}

export function latestCrsSummary(entries) {
  if (!entries?.length) return null;
  const scored = entries
    .map((s) => ({
      text: htmlToText(s.text || s.summaryText || ''),
      source: s.source || 'CRS',
      date: s.updateDate || s.actionDate || s.date || null,
    }))
    .filter((s) => s.text);
  if (!scored.length) return null;
  scored.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return scored[0];
}

function catalogTitle(item) {
  const picked = pickPlainTitle(item);
  if (picked.title) return picked;
  if (typeof item?.title === 'string' && item.title) return { title: item.title, kind: 'display-title' };
  return { title: null, kind: null };
}

export function compactBill(item, summary) {
  const congress = Number(item.congress || CONGRESS);
  const type = String(item.type || '').replace(/[.\s]/g, '').toUpperCase();
  const number = String(item.number ?? '').replace(/^[A-Za-z.\s]+/, '');
  const { title, kind } = catalogTitle(item);
  const url = congressGovBillUrl(congress, type, number);
  return {
    id: `${congress}-${type.toLowerCase()}-${number}`,
    congress,
    type,
    number,
    title,
    titleKind: kind === 'short-title' ? 'short-title' : (kind || 'display-title'),
    latestAction: item.latestAction?.text || item.latestAction?.description || null,
    latestActionDate: item.latestAction?.actionDate || null,
    introducedDate: item.introducedDate || null,
    url,
    hasSummary: Boolean(summary?.text),
  };
}

function shardEntries(entries, prefix, maxBytes = MAX_FILE) {
  // entries: [key, value][]
  const shards = [];
  let current = {};
  let size = 2;
  const flush = () => {
    if (!Object.keys(current).length) return;
    shards.push(current);
    current = {};
    size = 2;
  };
  for (const [k, v] of entries) {
    const piece = JSON.stringify({ [k]: v }).length - 1; // approx object merge
    if (size + piece > maxBytes && Object.keys(current).length) flush();
    current[k] = v;
    size += piece;
  }
  flush();
  return shards.map((obj, i) => ({ file: `${prefix}-${i}.json`, data: obj }));
}

export async function loadFromCache({ apiKey = process.env.CONGRESS_GOV_API_KEY || '', cacheDir = defaultCacheDir(), members } = {}) {
  if (!apiKey) throw new Error('CONGRESS_GOV_API_KEY is not set (needed to address the cache; it is not written)');
  const client = createApiClient({ apiKey, cacheDir });
  const congressMembers = (members || loadRosterMembers()).filter((m) => m.chamber === 'senate' || m.chamber === 'house');
  const bios = congressMembers.map((m) => m.bioguideId || m.id).filter(Boolean).sort();
  const catalog = await fetchCatalog(client);
  const summaries = await fetchSummaries(client);
  const lists = await fetchMemberLists(client, bios);
  return { catalog, summaries, lists, bios, stats: client.stats, congressMembers };
}

export function packBills({ catalog, summaries, lists, outDir = OUT_DIR } = {}) {
  const summariesByBill = new Map();
  for (const raw of summaries || []) {
    const bill = raw.bill || raw;
    const id = billKey({
      congress: bill.congress || raw.congress,
      type: bill.type || raw.type,
      number: bill.number || raw.number,
    });
    if (!id) continue;
    if (!summariesByBill.has(id)) summariesByBill.set(id, []);
    summariesByBill.get(id).push(raw);
  }

  const catalogById = new Map();
  for (const item of catalog || []) {
    if (!isBillItem(item) && !(item?.type && item?.number)) continue;
    const id = billKey(item);
    if (id) catalogById.set(id, item);
  }

  const billsByMember = {};
  const needed = new Set();
  let amendmentRefs = 0;
  let billRefs = 0;
  for (const [bio, rec] of Object.entries(lists || {})) {
    const sponsor = [];
    const cosponsor = [];
    for (const [role, arr] of [['sponsor', rec.sponsored || []], ['cosponsor', rec.cosponsored || []]]) {
      for (const item of arr) {
        if (Number(item.congress) !== CONGRESS) continue;
        if (!isBillItem(item)) {
          amendmentRefs++;
          continue;
        }
        const id = billKey(item);
        if (!id) continue;
        billRefs++;
        needed.add(id);
        (role === 'sponsor' ? sponsor : cosponsor).push(id);
        if (!catalogById.has(id)) catalogById.set(id, item);
      }
    }
    billsByMember[bio] = { sponsor, cosponsor };
  }

  const bills = [];
  const summaryTexts = [];
  let withCrs = 0;
  let withTitle = 0;
  for (const id of [...needed].sort()) {
    const item = catalogById.get(id);
    if (!item) continue;
    const summary = latestCrsSummary(summariesByBill.get(id) || []);
    const compact = compactBill(item, summary);
    if (compact.title) withTitle++;
    if (summary?.text) {
      withCrs++;
      summaryTexts.push([id, { text: summary.text, source: 'CRS', date: summary.date, url: compact.url }]);
    }
    bills.push(compact);
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'bills.json'), JSON.stringify(bills) + '\n');

  const sumDir = join(outDir, 'bills-summaries');
  if (existsSync(sumDir)) rmSync(sumDir, { recursive: true });
  mkdirSync(sumDir, { recursive: true });
  const shards = shardEntries(summaryTexts, 'part');
  const summaryIndex = { shards: shards.map((s) => s.file), bills: summaryTexts.length };
  for (const shard of shards) {
    writeFileSync(join(sumDir, shard.file), JSON.stringify(shard.data) + '\n');
  }
  writeFileSync(join(outDir, 'bills-summaries-index.json'), JSON.stringify(summaryIndex) + '\n');

  mkdirSync(join(outDir, 'bills-by-member'), { recursive: true });
  const memberIndex = {};
  for (const bio of Object.keys(billsByMember).sort()) {
    const rec = billsByMember[bio];
    const file = `bills-by-member/${bio}.json`;
    writeFileSync(join(outDir, file), JSON.stringify(rec) + '\n');
    memberIndex[bio] = { file, sponsored: rec.sponsor.length, cosponsored: rec.cosponsor.length };
  }
  writeFileSync(join(outDir, 'bills-member-index.json'), JSON.stringify(memberIndex) + '\n');

  const coverage = {
    bills: bills.length,
    billsWithCrsSummary: withCrs,
    billsWithTitle: withTitle,
    membersWithBills: Object.keys(billsByMember).length,
    catalogSize: (catalog || []).length,
    summariesCollection: (summaries || []).length,
    amendmentRefsExcluded: amendmentRefs,
    billRefs: billRefs,
    summaryShards: shards.length,
  };
  return { bills, billsByMember, coverage, summaryIndex, shards };
}

export async function main() {
  const loaded = await loadFromCache({});
  const packed = packBills(loaded);
  const covPath = join(OUT_DIR, 'coverage.json');
  const prev = existsSync(covPath) ? JSON.parse(readFileSync(covPath, 'utf8')) : {};
  const stubbed = (prev.stubbed || []).filter((s) => !/CONGRESS_GOV_API_KEY|sponsored and cosponsored|bills skipped/i.test(s));
  const coverage = {
    ...prev,
    retrieved: new Date().toISOString().slice(0, 10),
    ...packed.coverage,
    stubbed,
    cache: { hits: loaded.stats.hits, misses: loaded.stats.misses },
  };
  const sources = [
    { url: 'https://clerk.house.gov/evs/', publisher: 'Clerk of the U.S. House of Representatives', title: 'House roll-call XML (evs/{year}/roll{n}.xml)' },
    { url: 'https://www.senate.gov/legislative/LIS/roll_call_lists/', publisher: 'U.S. Senate', title: 'Senate LIS roll-call menus and vote XML' },
    { url: 'https://api.congress.gov/v3', publisher: 'Library of Congress / Congress.gov', title: 'Congress.gov API v3 (bill catalog, CRS summaries collection, sponsored and cosponsored legislation)' },
    { url: 'https://www.congress.gov', publisher: 'Library of Congress / Congress.gov', title: 'Public bill pages cited as source URLs' },
  ];
  writeFileSync(covPath, JSON.stringify(coverage, null, 2) + '\n');
  writeFileSync(join(OUT_DIR, 'sources.json'), JSON.stringify(sources, null, 2) + '\n');
  return coverage;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((c) => {
    console.log(`packed ${c.bills} bills (${c.billsWithCrsSummary} with CRS summaries) for ${c.membersWithBills} members; excluded ${c.amendmentRefsExcluded} amendment refs; cache hits ${c.cache?.hits} misses ${c.cache?.misses}`);
  }).catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
