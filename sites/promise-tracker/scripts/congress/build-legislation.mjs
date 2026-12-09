#!/usr/bin/env node
// Build votes (House Clerk + Senate LIS XML) and, when CONGRESS_GOV_API_KEY is
// set, sponsored/cosponsored bills with official short titles and CRS
// summaries. The key is never written to disk or logs.

import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  HOUSE_URL, SENATE_MENU, SENATE_VOTE,
  parseHouseRoll, parseSenateMenu, parseSenateRoll,
  isValidHouseRollXml, lisToBioguideMap, nameStateToBioguideMap, indexVotesByMember, stripPositions,
} from './rollcalls.mjs';
import { memberSponsored, memberCosponsored, billDetail, normalizeBill } from './congress-gov.mjs';
import { loadCachedVotes, loadLegislators, loadSenatorsXml, packVotes, OUT_DIR as VOTES_OUT } from './pack-votes.mjs';
import { loadFromCache, packBills, main as packBillsMain } from './pack-bills.mjs';
import { defaultCacheDir } from './api-cache.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CACHE_DIR = process.env.ROLLCALL_CACHE_DIR || '/workspace/cache/rollcalls';
export const OUT_DIR = join(ROOT, 'data', 'congress');
export const CONGRESS = 119;
export const HOUSE_LATEST = { 2025: 362, 2026: 327 };

const UA = { 'user-agent': 'PromiseTracker/0.1 (+https://policyreceipts.hatethespurs.com)' };

async function getText(url, dest, { force = false, fetchFn = fetch } = {}) {
  if (dest && existsSync(dest) && !force) return readFileSync(dest, 'utf8');
  const res = await fetchFn(url, { headers: UA });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  const text = await res.text();
  if (dest) {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, text);
  }
  return text;
}

export async function fetchHouseYear(year, { latest = HOUSE_LATEST[year], cacheDir = CACHE_DIR, force = false, fetchFn, onEach } = {}) {
  const votes = [];
  for (let n = 1; n <= latest; n++) {
    const url = HOUSE_URL(year, n);
    const dest = join(cacheDir, 'house', String(year), `roll${String(n).padStart(3, '0')}.xml`);
    const xml = await getText(url, dest, { force, fetchFn });
    if (!xml || !isValidHouseRollXml(xml)) {
      // Clerk returns HTTP 200 with an error stub for missing rolls; stop if we
      // are past the known end, otherwise skip a hole.
      if (n > 1 && n > latest - 5) break;
      continue;
    }
    const parsed = parseHouseRoll(xml, { sourceUrl: url });
    if (parsed) {
      votes.push(parsed);
      onEach?.(parsed);
    }
  }
  return votes;
}

export async function fetchSenateSession(congress, session, { cacheDir = CACHE_DIR, force = false, fetchFn, lisMap, onEach } = {}) {
  const menuUrl = SENATE_MENU(congress, session);
  const menuXml = await getText(menuUrl, join(cacheDir, 'senate', `menu-${congress}-${session}.xml`), { force, fetchFn });
  if (!menuXml) return [];
  const menu = parseSenateMenu(menuXml);
  const votes = [];
  for (const item of menu.votes) {
    const url = SENATE_VOTE(congress, session, item.roll);
    const dest = join(cacheDir, 'senate', `${congress}-${session}`, `vote-${String(item.roll).padStart(5, '0')}.xml`);
    const xml = await getText(url, dest, { force, fetchFn });
    if (!xml) continue;
    const parsed = parseSenateRoll(xml, { sourceUrl: url, lisToBioguide: lisMap });
    if (parsed) {
      if (!parsed.title && item.title) parsed.title = item.title;
      votes.push(parsed);
      onEach?.(parsed);
    }
  }
  return votes;
}

export async function buildVotes({ cacheDir = CACHE_DIR, legislators = [], force = false, fetchFn, houseYears = [2025, 2026], senateSessions = [1, 2] } = {}) {
  const lisMap = lisToBioguideMap(legislators);
  const votes = [];
  for (const year of houseYears) {
    votes.push(...await fetchHouseYear(year, { cacheDir, force, fetchFn }));
  }
  for (const session of senateSessions) {
    votes.push(...await fetchSenateSession(CONGRESS, session, { cacheDir, force, fetchFn, lisMap }));
  }
  votes.sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id));
  return { votes, votesByMember: indexVotesByMember(votes), meta: stripList(votes) };
}

function stripList(votes) {
  return votes.map(stripPositions);
}

export async function buildBills({ members, apiKey, fetchFn, congress = CONGRESS, cacheDir } = {}) {
  if (!apiKey) {
    return { bills: [], billsByMember: {}, stubbed: ['congress.gov sponsored and cosponsored bills (CONGRESS_GOV_API_KEY not set)'] };
  }
  // Production path: bill catalog + CRS summaries collection + member lists.
  // Do not fetch per-bill detail (that would exceed the 5,000 req/hr cap).
  if (!fetchFn) {
    const loaded = await loadFromCache({ apiKey, cacheDir: cacheDir || defaultCacheDir(), members });
    const packed = packBills(loaded);
    return { bills: packed.bills, billsByMember: packed.billsByMember, stubbed: [], coverage: packed.coverage };
  }
  // Test hook: use the injected fetchFn on member lists only, no detail calls.
  const houseOrSenate = (members || []).filter((m) => m.chamber === 'senate' || m.chamber === 'house');
  const billsById = new Map();
  const billsByMember = {};
  for (const m of houseOrSenate) {
    const bio = m.bioguideId || m.id;
    let sponsored = [];
    let cosponsored = [];
    try {
      sponsored = await memberSponsored(bio, { apiKey, fetchFn, congress });
      cosponsored = await memberCosponsored(bio, { apiKey, fetchFn, congress });
    } catch (err) {
      throw new Error(`congress.gov member ${bio}: ${err.message}`);
    }
    const refs = [];
    for (const [role, list] of [['sponsor', sponsored], ['cosponsor', cosponsored]]) {
      for (const raw of list) {
        const type = raw.type;
        const number = raw.number;
        if (!type || number == null) continue;
        const key = `${raw.congress}-${String(type).replace(/[.\\s]/g, '').toLowerCase()}-${number}`;
        if (!billsById.has(key)) {
          billsById.set(key, normalizeBill(raw, { role, memberBioguide: bio }));
        }
        refs.push({ billId: billsById.get(key).id, role });
      }
    }
    billsByMember[bio] = refs;
  }
  return { bills: [...billsById.values()], billsByMember, stubbed: [] };
}

export function writeLegislation({ votes, votesByMember, bills, billsByMember, stubbed = [], outDir = OUT_DIR }) {
  mkdirSync(outDir, { recursive: true });
  const coverage = {
    retrieved: new Date().toISOString().slice(0, 10),
    votes: (votes || []).length,
    houseVotes: (votes || []).filter((v) => v.chamber === 'house').length,
    senateVotes: (votes || []).filter((v) => v.chamber === 'senate').length,
    bills: (bills || []).length,
    billsWithCrsSummary: (bills || []).filter((b) => b.summarySource === 'CRS').length,
    billsWithShortTitle: (bills || []).filter((b) => b.titleKind === 'short-title').length,
    membersWithVotes: Object.keys(votesByMember || {}).length,
    stubbed,
  };
  const sources = [
    { url: 'https://clerk.house.gov/evs/', publisher: 'Clerk of the U.S. House of Representatives', title: 'House roll-call XML (evs/{year}/roll{n}.xml)' },
    { url: 'https://www.senate.gov/legislative/LIS/roll_call_lists/', publisher: 'U.S. Senate', title: 'Senate LIS roll-call menus and vote XML' },
    { url: 'https://api.congress.gov/v3', publisher: 'Library of Congress / Congress.gov', title: 'Congress.gov API v3 (sponsored and cosponsored legislation, bill titles and CRS summaries)' },
  ];
  writeFileSync(join(outDir, 'votes.json'), JSON.stringify((votes || []).map(stripPositions), null, 2) + '\n');
  writeFileSync(join(outDir, 'votes-by-member.json'), JSON.stringify(votesByMember || {}, null, 2) + '\n');
  writeFileSync(join(outDir, 'bills.json'), JSON.stringify(bills || [], null, 2) + '\n');
  writeFileSync(join(outDir, 'bills-by-member.json'), JSON.stringify(billsByMember || {}, null, 2) + '\n');
  writeFileSync(join(outDir, 'coverage.json'), JSON.stringify(coverage, null, 2) + '\n');
  writeFileSync(join(outDir, 'sources.json'), JSON.stringify(sources, null, 2) + '\n');
  return coverage;
}

function loadRosterMembers() {
  const p = join(ROOT, 'data', 'roster', 'members.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [];
}

export async function main(argv = process.argv.slice(2)) {
  const skipVotes = argv.includes('--bills-only');
  const skipBills = argv.includes('--votes-only');
  // Pack from the external caches (House/Senate XML and Congress.gov JSON).
  // --fetch is accepted for compatibility; roll-call and API clients already
  // reuse on-disk cache entries and only hit the network on a miss.
  if (!skipVotes) {
    const legislators = loadLegislators();
    const votes = loadCachedVotes({ legislators, senatorsXml: loadSenatorsXml() });
    packVotes(votes);
  }
  if (!skipBills) {
    const apiKey = process.env.CONGRESS_GOV_API_KEY || '';
    if (!apiKey) {
      const covPath = join(OUT_DIR, 'coverage.json');
      const prev = existsSync(covPath) ? JSON.parse(readFileSync(covPath, 'utf8')) : {};
      const stub = 'congress.gov sponsored and cosponsored bills (CONGRESS_GOV_API_KEY not set)';
      const stubbed = [...new Set([...(prev.stubbed || []), stub])];
      writeFileSync(covPath, JSON.stringify({ ...prev, bills: prev.bills || 0, stubbed }, null, 2) + '\n');
    } else {
      await packBillsMain();
    }
  }
  const covPath = join(OUT_DIR, 'coverage.json');
  return existsSync(covPath) ? JSON.parse(readFileSync(covPath, 'utf8')) : {};
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((c) => {
    console.log(`legislation: ${c.votes} votes (house ${c.houseVotes}, senate ${c.senateVotes}), ${c.bills} bills, stubbed: ${(c.stubbed || []).join('; ') || 'none'}`);
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
