#!/usr/bin/env node
// Build the roster data layer from official public files and pages.
// Usage: node scripts/roster/build-roster.mjs [--fetch] [--dir DIR]
// --fetch re-downloads sources into .cache/roster-src; otherwise uses the cache
// when present (and fetches any missing file).

import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCES, RETRIEVED } from './sources.mjs';
import { buildCongressRoster } from './parse-congress.mjs';
import { buildNycRoster, memberSlugFromDistrictHtml } from './parse-nyc.mjs';
import { buildCongressSeats, buildNycSeats } from './seats.mjs';
import { buildIndexes, buildZipToDistrict } from './indexes.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CACHE_DIR = join(ROOT, '.cache', 'roster-src');
export const OUT_DIR = join(ROOT, 'data', 'roster');

const FILES = {
  legislatorsCurrent: { url: SOURCES.legislatorsCurrent.url, path: 'legislators-current.json' },
  legislatorsHistorical: { url: SOURCES.legislatorsHistorical.url, path: 'legislators-historical.json' },
  legislatorsSocial: { url: SOURCES.legislatorsSocial.url, path: 'legislators-social-media.json' },
  senateContacts: { url: SOURCES.senateContacts.url, path: 'senators.xml' },
  houseMemberData: { url: SOURCES.houseMemberData.url, path: 'MemberData.xml' },
  zctaCd119: { url: SOURCES.zctaCd119.url, path: 'tab20_cd11920_zcta520_natl.txt' },
  photos: { url: SOURCES.imagesTree.url, path: 'images-tree.json', optional: true },
  yourGovernment: { url: SOURCES.nycYourGovernment.url, path: 'nyc/your-government.html' },
  mayorsOffice: { url: SOURCES.nycMayorsOffice.url, path: 'nyc/mayors-office.html' },
  mayorsContact: { url: SOURCES.nycMayorsContact.url, path: 'nyc/mayors-contact.html' },
  advocate: { url: SOURCES.nycAdvocate.url, path: 'nyc/advocate.html' },
  comptrollerAbout: { url: SOURCES.nycComptrollerAbout.url, path: 'nyc/comptroller-about.html' },
  comptrollerHome: { url: SOURCES.nycComptroller.url, path: 'nyc/comptroller-home.html' },
  councilDistricts: { url: SOURCES.nycCouncilDistricts.url, path: 'nyc/council-districts.html' },
  councilPrint: { url: SOURCES.nycCouncilPrint.url, path: 'nyc/council-print.html' },
  greenBookSi: { url: SOURCES.nycGreenBookSi.url, path: 'nyc/greenbook-si.html' },
  bpBronx: { url: SOURCES.boroughSites.bronx, path: 'nyc/bp-bronx.html' },
  bpBrooklyn: { url: SOURCES.boroughSites.brooklyn, path: 'nyc/bp-brooklyn.html' },
  bpManhattan: { url: SOURCES.boroughSites.manhattan, path: 'nyc/bp-manhattan.html' },
  bpQueens: { url: SOURCES.boroughSites.queens, path: 'nyc/bp-queens.html' },
  bpSi: { url: SOURCES.boroughSites['staten-island'], path: 'nyc/bp-si.html' },
};

export async function download(url, dest, { force = false, headers = {} } = {}) {
  if (!force && existsSync(dest)) return dest;
  mkdirSync(dirname(dest), { recursive: true });
  const res = await fetch(url, { headers: { 'user-agent': 'PromiseTracker/0.1 (+https://policyreceipts.hatethespurs.com)', ...headers } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
  return dest;
}

function read(path) {
  return readFileSync(path, 'utf8');
}

function readJson(path) {
  return JSON.parse(read(path));
}

export function sourcedPromiseIds(root = ROOT) {
  const dir = join(root, 'data', 'politicians');
  const ids = new Set();
  if (!existsSync(dir)) return ids;
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    try {
      const data = readJson(join(dir, name));
      if (data.id && Array.isArray(data.items) && data.items.length) ids.add(data.id);
    } catch {
      // skip unreadable files
    }
  }
  return ids;
}

export function photoIdSet(cacheDir = CACHE_DIR) {
  const compact = join(cacheDir, 'photos-450x550.json');
  if (existsSync(compact)) return new Set(readJson(compact));
  const treePath = join(cacheDir, 'images-tree.json');
  if (!existsSync(treePath)) return new Set();
  const tree = readJson(treePath);
  const ids = [];
  for (const e of tree.tree || []) {
    const m = String(e.path || '').match(/^congress\/450x550\/([A-Z]\d+)\.jpg$/);
    if (m) ids.push(m[1]);
  }
  writeFileSync(compact, JSON.stringify(ids));
  return new Set(ids);
}

async function ensureSources({ fetchMissing = true, force = false, cacheDir = CACHE_DIR } = {}) {
  mkdirSync(join(cacheDir, 'nyc'), { recursive: true });
  for (const f of Object.values(FILES)) {
    const dest = join(cacheDir, f.path);
    if (existsSync(dest) && !force) continue;
    if (!fetchMissing && !existsSync(dest)) {
      if (f.optional) continue;
      throw new Error(`Missing cached source ${f.path} (${f.url}). Re-run with --fetch.`);
    }
    try {
      await download(f.url, dest, { force });
    } catch (err) {
      if (f.optional && existsSync(dest) === false) continue;
      throw err;
    }
  }
}

function loadCouncilPages(cacheDir, councilHtml) {
  const pages = {};
  const sites = {};
  const dirPages = join(cacheDir, 'nyc', 'council');
  const dirSites = join(cacheDir, 'nyc', 'council-sites');
  if (existsSync(dirPages)) {
    for (const name of readdirSync(dirPages)) {
      const m = name.match(/^district-(\d+)\.html$/);
      if (m) pages[Number(m[1])] = read(join(dirPages, name));
    }
  }
  if (existsSync(dirSites)) {
    for (const name of readdirSync(dirSites)) {
      const m = name.match(/^(\d+)-.+\.html$/);
      if (m) sites[Number(m[1])] = read(join(dirSites, name));
    }
  }
  void councilHtml;
  return { pages, sites };
}

async function fetchCouncilSites({ cacheDir = CACHE_DIR, force = false } = {}) {
  const districtsHtml = read(join(cacheDir, FILES.councilDistricts.path));
  // Need each district-N page to discover the member site slug.
  mkdirSync(join(cacheDir, 'nyc', 'council'), { recursive: true });
  mkdirSync(join(cacheDir, 'nyc', 'council-sites'), { recursive: true });
  for (let i = 1; i <= 51; i++) {
    const dest = join(cacheDir, 'nyc', 'council', `district-${i}.html`);
    if (!existsSync(dest) || force) {
      await download(`https://council.nyc.gov/district-${i}/`, dest, { force });
    }
    const html = read(dest);
    const slug = memberSlugFromDistrictHtml(html);
    if (!slug) continue;
    const siteDest = join(cacheDir, 'nyc', 'council-sites', `${String(i).padStart(2, '0')}-${slug}.html`);
    if (!existsSync(siteDest) || force) {
      await download(`https://council.nyc.gov/${slug}/`, siteDest, { force });
    }
  }
  void districtsHtml;
}

export function coverageOf(members, seats, vacancies, zipMeta) {
  const byChamber = {};
  for (const m of members) byChamber[m.chamber] = (byChamber[m.chamber] || 0) + 1;
  const photos = members.filter((m) => m.photo?.url).length;
  const withChannel = members.filter((m) => (m.channels || []).length > 0).length;
  const channelTypes = {};
  let channelCount = 0;
  for (const m of members) {
    for (const ch of m.channels || []) {
      channelCount++;
      channelTypes[ch.type] = (channelTypes[ch.type] || 0) + 1;
    }
  }
  const congressSeats = seats.filter((s) => s.chamber === 'senate' || s.chamber === 'house');
  const withTwoPred = congressSeats.filter((s) => (s.predecessors || []).length === 2).length;
  const withOnePred = congressSeats.filter((s) => (s.predecessors || []).length === 1).length;
  const withZeroPred = congressSeats.filter((s) => (s.predecessors || []).length === 0).length;
  const redistricted = seats.filter((s) => s.redistricting?.flagged).length;
  const promisesSourced = members.filter((m) => m.promisesSourced).length;
  return {
    retrieved: RETRIEVED,
    members: members.length,
    byChamber,
    senate: byChamber.senate || 0,
    houseSitting: members.filter((m) => m.chamber === 'house' && m.chamberRole === 'representative').length,
    houseDelegates: members.filter((m) => m.chamber === 'house' && m.chamberRole !== 'representative').length,
    houseVacancies: (vacancies || []).length,
    nyc: members.filter((m) => String(m.chamber).startsWith('nyc-')).length,
    photos,
    membersWithAVerifiedChannel: withChannel,
    verifiedChannels: channelCount,
    channelTypes,
    seats: seats.length,
    congressSeatsWithTwoPredecessors: withTwoPred,
    congressSeatsWithOnePredecessor: withOnePred,
    congressSeatsWithNoPredecessor: withZeroPred,
    redistrictingFlags: redistricted,
    promisesSourced,
    promisesNotYetSourced: members.length - promisesSourced,
    zctaCount: zipMeta?.zctaCount ?? null,
  };
}

export function buildRosterFromSources({ cacheDir = CACHE_DIR, root = ROOT } = {}) {
  const currentLegislators = readJson(join(cacheDir, FILES.legislatorsCurrent.path));
  const historicalLegislators = readJson(join(cacheDir, FILES.legislatorsHistorical.path));
  const socialList = readJson(join(cacheDir, FILES.legislatorsSocial.path));
  const senateXml = read(join(cacheDir, FILES.senateContacts.path));
  const houseXml = read(join(cacheDir, FILES.houseMemberData.path));
  const zctaText = read(join(cacheDir, FILES.zctaCd119.path));
  const photos = photoIdSet(cacheDir);
  const sourced = sourcedPromiseIds(root);

  const congress = buildCongressRoster({
    currentLegislators,
    socialList,
    senateXml,
    houseXml,
    photoIds: photos,
    sourcedPromiseIds: sourced,
    retrieved: RETRIEVED,
  });

  const { pages, sites } = loadCouncilPages(cacheDir, null);
  const nyc = buildNycRoster({
    yourGovernmentHtml: read(join(cacheDir, FILES.yourGovernment.path)),
    mayorsOfficeHtml: read(join(cacheDir, FILES.mayorsOffice.path)),
    mayorsContactHtml: read(join(cacheDir, FILES.mayorsContact.path)),
    advocateHtml: read(join(cacheDir, FILES.advocate.path)),
    comptrollerAboutHtml: read(join(cacheDir, FILES.comptrollerAbout.path)),
    comptrollerHomeHtml: read(join(cacheDir, FILES.comptrollerHome.path)),
    boroughHtml: {
      bronx: read(join(cacheDir, FILES.bpBronx.path)),
      brooklyn: read(join(cacheDir, FILES.bpBrooklyn.path)),
      manhattan: read(join(cacheDir, FILES.bpManhattan.path)),
      queens: read(join(cacheDir, FILES.bpQueens.path)),
      'staten-island': read(join(cacheDir, FILES.bpSi.path)),
    },
    councilDistrictsHtml: read(join(cacheDir, FILES.councilDistricts.path)),
    councilPrintHtml: read(join(cacheDir, FILES.councilPrint.path)),
    councilDistrictPages: pages,
    councilMemberSites: sites,
    sourcedPromiseIds: sourced,
  });

  const members = [...congress.members, ...nyc.members];
  const congressSeats = buildCongressSeats({
    currentMembers: congress.members,
    vacancies: congress.vacancies,
    currentLegislators,
    historicalLegislators,
  });
  const nycSeats = buildNycSeats({ nycMembers: nyc.members });
  const seats = [...congressSeats, ...nycSeats];
  const zip = buildZipToDistrict(zctaText);
  zip.meta.retrieved = RETRIEVED;
  const indexes = buildIndexes({ members, seats, vacancies: congress.vacancies });
  const coverage = coverageOf(members, seats, congress.vacancies, zip.meta);
  coverage.official = congress.official;
  coverage.notes = congress.notes;
  const sources = Object.values(SOURCES)
    .filter((s) => s && typeof s === 'object' && s.url)
    .map((s) => ({ ...s, retrieved: RETRIEVED }));

  return {
    members,
    seats,
    vacancies: congress.vacancies,
    indexes,
    zipToDistrict: zip.lookup,
    zipMeta: zip.meta,
    coverage,
    sources,
  };
}

export function writeRoster(data, { outDir = OUT_DIR } = {}) {
  mkdirSync(outDir, { recursive: true });
  const write = (name, value) => {
    const p = join(outDir, name);
    writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
    return p;
  };
  write('members.json', data.members);
  write('seats.json', data.seats);
  write('vacancies.json', data.vacancies);
  write('indexes.json', data.indexes);
  write('zip-to-district.json', { meta: data.zipMeta, lookup: data.zipToDistrict });
  write('coverage.json', data.coverage);
  write('sources.json', data.sources);
  return outDir;
}

export async function main(argv = process.argv.slice(2)) {
  const force = argv.includes('--fetch');
  const cacheDir = CACHE_DIR;
  await ensureSources({ fetchMissing: true, force, cacheDir });
  if (force || !existsSync(join(cacheDir, 'nyc', 'council-sites'))) {
    await fetchCouncilSites({ cacheDir, force });
  }
  const data = buildRosterFromSources({ cacheDir, root: ROOT });
  writeRoster(data);
  return data;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((data) => {
    const c = data.coverage;
    console.log(`roster: ${c.members} members (senate ${c.senate}, house ${c.houseSitting}, delegates ${c.houseDelegates}, vacancies ${c.houseVacancies}, nyc ${c.nyc})`);
    console.log(`photos ${c.photos}, verified channels ${c.verifiedChannels}, seats ${c.seats}, redistricting flags ${c.redistrictingFlags}, promises sourced ${c.promisesSourced}`);
    console.log(`zip ZCTAs ${c.zctaCount}`);
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
