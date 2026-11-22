// Pack cached House Clerk and Senate LIS roll-call XML into compact JSON
// sized for static assets and a few KV writes. Per-member files store only
// (voteId -> official position). Vote questions, results, dates and source
// URLs live once in the vote index; src/roster-data.js joins them.

import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  parseHouseRoll, parseSenateRoll, parseSenateMenu, isValidHouseRollXml,
  lisToBioguideMap, nameStateToBioguideMap, stripPositions,
} from './rollcalls.mjs';

export const ROLLCALL_CACHE = process.env.ROLLCALL_CACHE_DIR || '/workspace/cache/rollcalls';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT_DIR = join(ROOT, 'data', 'congress');

export function parseLegisNum(raw, { congress = 119 } = {}) {
  if (!raw) return null;
  const t = String(raw).replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || /^(QUORUM|ADJOURN|JOURNAL)$/i.test(t)) return null;
  // House clerk: "H R 8800", "H RES 580", "H J RES 12", "H CON RES 3"
  let m = t.match(/^H\s+(R|RES|J\s*RES|CON\s*RES)\s+(\d+)$/i);
  if (m) {
    const typ = ({ r: 'hr', res: 'hres', jres: 'hjres', conres: 'hconres' })[m[1].replace(/\s+/g, '').toLowerCase()];
    return { id: `${congress}-${typ}-${m[2]}`, type: typ.toUpperCase(), number: m[2], congress };
  }
  // Senate document_name: "S. 1", "PN12-1", "H.R. 1", "S.J.Res. 3"
  m = t.match(/^(?:PN)([\w-]+)$/i);
  if (m) return { id: `${congress}-pn-${m[1].toLowerCase()}`, type: 'PN', number: m[1], congress };
  m = t.match(/^S\s*J\s*RES\s*(\d+)$/i) || t.match(/^S\.?J\.?\s*RES\.?\s*(\d+)$/i);
  if (m) return { id: `${congress}-sjres-${m[1]}`, type: 'SJRES', number: m[1], congress };
  m = t.match(/^S\s*CON\s*RES\s*(\d+)$/i);
  if (m) return { id: `${congress}-sconres-${m[1]}`, type: 'SCONRES', number: m[1], congress };
  m = t.match(/^S\s*RES\s*(\d+)$/i);
  if (m) return { id: `${congress}-sres-${m[1]}`, type: 'SRES', number: m[1], congress };
  m = t.match(/^S(?:ENATE)?\.?\s*(\d+)$/i);
  if (m) return { id: `${congress}-s-${m[1]}`, type: 'S', number: m[1], congress };
  m = t.match(/^H\s*R\.?\s*(\d+)$/i);
  if (m) return { id: `${congress}-hr-${m[1]}`, type: 'HR', number: m[1], congress };
  return null;
}

function read(p) { return readFileSync(p, 'utf8'); }

export function loadCachedVotes({ cacheDir = ROLLCALL_CACHE, legislators = [], senatorsXml = '' } = {}) {
  const lisMap = lisToBioguideMap(legislators);
  const nameMap = nameStateToBioguideMap(legislators, senatorsXml);
  const votes = [];
  for (const year of ['2025', '2026']) {
    const dir = join(cacheDir, 'house', year);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.xml')) continue;
      const xml = read(join(dir, name));
      if (!isValidHouseRollXml(xml)) continue;
      const parsed = parseHouseRoll(xml, { sourceUrl: `https://clerk.house.gov/evs/${year}/${name}` });
      if (parsed) votes.push(parsed);
    }
  }
  for (const session of [1, 2]) {
    const dir = join(cacheDir, 'senate', `119-${session}`);
    const menuPath = join(cacheDir, 'senate', `menu-119-${session}.xml`);
    const menuByRoll = new Map();
    if (existsSync(menuPath)) {
      const menu = parseSenateMenu(read(menuPath));
      for (const item of menu.votes) menuByRoll.set(item.roll, item);
    }
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.xml')) continue;
      const xml = read(join(dir, name));
      const url = `https://www.senate.gov/legislative/LIS/roll_call_votes/vote119${session}/${name.replace(/^vote-(\d+)\.xml$/, (_, n) => `vote_119_${session}_${n}.xml`)}`;
      const parsed = parseSenateRoll(xml, { sourceUrl: url, lisToBioguide: lisMap, nameStateToBioguide: nameMap });
      if (!parsed) continue;
      const item = menuByRoll.get(parsed.roll);
      if (item?.title && !parsed.title) parsed.title = item.title;
      votes.push(parsed);
    }
  }
  votes.sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id));
  return votes;
}

export function packVotes(votes, { outDir = OUT_DIR } = {}) {
  const index = [];
  const byMember = new Map();
  const byBill = {};
  const unmappedPositions = new Set();
  const positionCounts = {};

  for (const v of votes) {
    const legis = v.legisNum || null;
    const bill = parseLegisNum(legis);
    const meta = {
      id: v.id,
      chamber: v.chamber,
      congress: v.congress,
      session: v.session,
      roll: v.roll,
      date: v.date,
      question: v.question || null,
      title: v.title || null,
      result: v.result || null,
      legisNum: legis,
      billId: bill?.id || null,
      sourceUrl: v.sourceUrl,
      positionCount: (v.positions || []).length,
    };
    index.push(meta);
    if (bill?.id) (byBill[bill.id] ||= []).push(v.id);
    for (const pos of v.positions || []) {
      const bio = pos.bioguide;
      if (!bio || !pos.position) continue;
      positionCounts[pos.position] = (positionCounts[pos.position] || 0) + 1;
      if (!byMember.has(bio)) byMember.set(bio, {});
      byMember.get(bio)[v.id] = pos.position;
    }
  }

  mkdirSync(join(outDir, 'votes-by-member'), { recursive: true });
  writeFileSync(join(outDir, 'votes.json'), JSON.stringify(index) + '\n');
  writeFileSync(join(outDir, 'votes-by-bill.json'), JSON.stringify(byBill) + '\n');

  const memberIndex = {};
  for (const [bio, rec] of [...byMember.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const file = `votes-by-member/${bio}.json`;
    writeFileSync(join(outDir, file), JSON.stringify(rec) + '\n');
    memberIndex[bio] = { file, votes: Object.keys(rec).length };
  }
  // Shards are the committed source of truth (and static-asset units).
  // Ingest merges them into one KV value; we do not also commit a 9 MiB duplicate.
  writeFileSync(join(outDir, 'votes-member-index.json'), JSON.stringify(memberIndex) + '\n');

  const coverage = {
    retrieved: new Date().toISOString().slice(0, 10),
    votes: index.length,
    houseVotes: index.filter((v) => v.chamber === 'house').length,
    senateVotes: index.filter((v) => v.chamber === 'senate').length,
    membersWithVotes: byMember.size,
    billsWithVotes: Object.keys(byBill).length,
    positions: positionCounts,
  };
  return { index, memberIndex, byBill, coverage };
}

export function loadLegislators(root = ROOT) {
  const dir = join(root, '.cache', 'roster-src');
  const out = [];
  for (const name of ['legislators-current.json', 'legislators-historical.json']) {
    const path = join(dir, name);
    if (existsSync(path)) out.push(...JSON.parse(readFileSync(path, 'utf8')));
  }
  return out;
}

export function loadSenatorsXml(root = ROOT) {
  const path = join(root, '.cache', 'roster-src', 'senators.xml');
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

export function main() {
  const legislators = loadLegislators();
  const votes = loadCachedVotes({ legislators, senatorsXml: loadSenatorsXml() });
  const packed = packVotes(votes);
  const covPath = join(OUT_DIR, 'coverage.json');
  const prev = existsSync(covPath) ? JSON.parse(readFileSync(covPath, 'utf8')) : {};
  const coverage = { ...prev, ...packed.coverage, stubbed: (prev.stubbed || []).filter((s) => !/roll-call votes/i.test(s) && !/vote snapshot/i.test(s)) };
  writeFileSync(covPath, JSON.stringify(coverage, null, 2) + '\n');
  return { votes: votes.length, coverage: packed.coverage };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = main();
  console.log(`packed ${r.coverage.votes} votes (house ${r.coverage.houseVotes}, senate ${r.coverage.senateVotes}), members ${r.coverage.membersWithVotes}, bills linked ${r.coverage.billsWithVotes}`);
}
