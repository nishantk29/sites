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
  isValidHouseRollXml, lisToBioguideMap, indexVotesByMember, stripPositions,
} from './rollcalls.mjs';
import { memberSponsored, memberCosponsored, billDetail, normalizeBill } from './congress-gov.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CACHE_DIR = join(ROOT, '.cache', 'congress');
export const OUT_DIR = join(ROOT, 'data', 'congress');
export const CONGRESS = 119;
export const HOUSE_LATEST = { 2025: 362, 2026: 327 };

const UA = { 'user-agent': 'PromiseTracker/0.1 (+https://promises.hatethespurs.com)' };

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

export async function buildBills({ members, apiKey, fetchFn, congress = CONGRESS } = {}) {
  if (!apiKey) {
    return { bills: [], billsByMember: {}, stubbed: ['congress.gov sponsored and cosponsored bills (CONGRESS_GOV_API_KEY not set)'] };
  }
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
        const key = `${raw.congress}-${type}-${number}`;
        if (!billsById.has(key)) {
          let detail = raw;
          try {
            detail = { ...raw, ...(await billDetail(raw.congress, type, number, { apiKey, fetchFn })) };
          } catch {
            // Keep the list entry (title, date, url) if the detail call fails;
            // do not invent a summary.
          }
          billsById.set(key, normalizeBill(detail, { role, memberBioguide: bio }));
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

function loadLegislators() {
  const p = join(ROOT, '.cache', 'roster-src', 'legislators-current.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [];
}

function loadRosterMembers() {
  const p = join(ROOT, 'data', 'roster', 'members.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [];
}

export async function main(argv = process.argv.slice(2)) {
  const force = argv.includes('--fetch');
  const skipVotes = argv.includes('--bills-only');
  const skipBills = argv.includes('--votes-only');
  const legislators = loadLegislators();
  let votes = [];
  let votesByMember = {};
  if (!skipVotes) {
    const built = await buildVotes({ cacheDir: CACHE_DIR, legislators, force });
    votes = built.votes;
    votesByMember = built.votesByMember;
  }
  let bills = [];
  let billsByMember = {};
  let stubbed = [];
  if (!skipBills) {
    const built = await buildBills({
      members: loadRosterMembers(),
      apiKey: process.env.CONGRESS_GOV_API_KEY || '',
    });
    bills = built.bills;
    billsByMember = built.billsByMember;
    stubbed = built.stubbed;
  } else {
    stubbed = ['bills skipped (--votes-only)'];
  }
  const coverage = writeLegislation({ votes, votesByMember, bills, billsByMember, stubbed });
  return coverage;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((c) => {
    console.log(`legislation: ${c.votes} votes (house ${c.houseVotes}, senate ${c.senateVotes}), ${c.bills} bills, stubbed: ${(c.stubbed || []).join('; ') || 'none'}`);
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
