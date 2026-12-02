import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, fixture, fixtureJson } from './helpers.js';
import { canonicalizeChannel, extractChannelsFromHtml, officialChannel } from '../scripts/roster/channels.mjs';
import { buildCongressRoster, parseHouseMemberData, parseSenateContacts, seatIdForCongressTerm } from '../scripts/roster/parse-congress.mjs';
import { parseCouncilDistrictsTable, memberSlugFromDistrictHtml } from '../scripts/roster/parse-nyc.mjs';
import { previousHolders, indexTermsBySeat, redistrictingNote, buildCongressSeats } from '../scripts/roster/seats.mjs';
import { buildZipToDistrict, lookupZip, buildIndexes, searchIndex } from '../scripts/roster/indexes.mjs';
import { POST_2020_MAPS_START } from '../scripts/roster/sources.mjs';

const rosterFix = (name) => readFileSync(join(ROOT, 'test', 'fixtures', 'roster', name), 'utf8');
const rosterFixJson = (name) => JSON.parse(rosterFix(name));

describe('channel canonicalization', () => {
  it('keeps profile URLs and drops share, embed, and status links', () => {
    expect(canonicalizeChannel('https://twitter.com/NYCMayor')).toEqual({ type: 'x', url: 'https://x.com/NYCMayor' });
    expect(canonicalizeChannel('https://www.instagram.com/nycmayor/')).toEqual({ type: 'instagram', url: 'https://www.instagram.com/nycmayor' });
    expect(canonicalizeChannel('https://www.facebook.com/sharer/sharer.php?u=http://example.com')).toBeNull();
    expect(canonicalizeChannel('https://x.com/CMFrankMorano/status/2045304116369375399')).toBeNull();
    expect(canonicalizeChannel('https://www.youtube.com/embed/abc')).toBeNull();
    expect(canonicalizeChannel('https://www.tiktok.com/@nycpublicadvocate')).toEqual({ type: 'tiktok', url: 'https://www.tiktok.com/@nycpublicadvocate' });
    expect(canonicalizeChannel('https://www.facebook.com/NYCMayor/&')).toEqual({ type: 'facebook', url: 'https://www.facebook.com/NYCMayor' });
    expect(canonicalizeChannel('https://www.facebook.com/NYCMayor/&quot;}}')).toEqual({ type: 'facebook', url: 'https://www.facebook.com/NYCMayor' });
    expect(canonicalizeChannel('https://www.facebook.com/NYCMayor/&#34;}}')).toEqual({ type: 'facebook', url: 'https://www.facebook.com/NYCMayor' });
    expect(canonicalizeChannel('http://www.youtube.com/nycmayorsoffice')).toEqual({ type: 'youtube', url: 'https://www.youtube.com/nycmayorsoffice' });
  });

  it('ignores New York City Council footer accounts on a member page', () => {
    const html = '<a href="https://twitter.com/NYCCouncil"></a><a href="https://x.com/speakermenin"></a>';
    const ch = extractChannelsFromHtml(html, 'https://council.nyc.gov/julie-menin/', { ignoreInstitutional: true });
    expect(ch).toEqual([{ type: 'x', url: 'https://x.com/speakermenin', verifiedBy: 'https://council.nyc.gov/julie-menin/' }]);
  });

  it('allows official mailto contact channels', () => {
    expect(officialChannel('contact', 'mailto:District1@council.nyc.gov', 'https://council.nyc.gov/districts/')).toBeTruthy();
    expect(officialChannel('official_site', 'http://example.com', 'https://example.com')).toBeNull();
  });
});

describe('congress parsers', () => {
  it('reads the Senate contact list and Clerk MemberData, including vacancies', () => {
    const senate = parseSenateContacts(rosterFix('senators-sample.xml'));
    expect(senate.members).toHaveLength(1);
    expect(senate.members[0].bioguide).toBe('C000127');
    const house = parseHouseMemberData(rosterFix('house-memberdata-sample.xml'));
    expect(house.publishDate).toBe('November 3, 2026');
    expect(house.members).toHaveLength(1);
    expect(house.vacancies).toHaveLength(1);
    expect(house.vacancies[0].state).toBe('FL');
    expect(house.vacancies[0].district).toBe('20');
    expect(house.vacancies[0].footnote).toMatch(/Sheila Cherfilus-McCormick/);
  });

  it('keeps only members who appear on the official Senate or Clerk lists', () => {
    const roster = buildCongressRoster({
      currentLegislators: rosterFixJson('legislators-current-sample.json'),
      socialList: rosterFixJson('legislators-social-sample.json'),
      senateXml: rosterFix('senators-sample.xml'),
      houseXml: rosterFix('house-memberdata-sample.xml'),
      photoIds: new Set(['C000127']),
      sourcedPromiseIds: new Set(),
      retrieved: '2026-11-22',
    });
    expect(roster.members.map((m) => m.id).sort()).toEqual(['B001323', 'C000127']);
    const sen = roster.members.find((m) => m.id === 'C000127');
    expect(sen.chamber).toBe('senate');
    expect(sen.seatId).toBe('us-senate-WA-class-1');
    expect(sen.photo.url).toContain('C000127.jpg');
    expect(sen.channels.some((c) => c.type === 'official_site' && c.url.includes('cantwell.senate.gov'))).toBe(true);
    expect(sen.channels.some((c) => c.type === 'x' && c.verifiedBy.includes('legislators-social-media'))).toBe(true);
    expect(roster.vacancies).toHaveLength(1);
    expect(roster.vacancies[0].seatId).toBe('us-house-FL-20');
  });
});

describe('NYC council table', () => {
  it('parses official district, name, borough, party, and email', () => {
    const rows = parseCouncilDistrictsTable(rosterFix('council-districts-sample.html'));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ district: 1, name: 'Christopher Marte', borough: 'Manhattan', party: 'Democrat', email: 'District1@council.nyc.gov' });
    expect(rows[1].district).toBe(51);
    expect(rows[1].party).toBe('Republican');
  });

  it('picks the member site slug and ignores /committees/', () => {
    const html = 'https://council.nyc.gov/committees/ https://council.nyc.gov/christopher-marte/press/';
    expect(memberSlugFromDistrictHtml(html)).toBe('christopher-marte');
  });
});

describe('seat history', () => {
  it('returns the two previous holders of an at-large House seat in order', () => {
    const people = [...rosterFixJson('legislators-historical-sample.json'), ...rosterFixJson('legislators-current-sample.json')];
    const bySeat = indexTermsBySeat(people);
    const prev = previousHolders(bySeat.get('us-house-AK-AL'), 'B001323');
    expect(prev.map((p) => p.id)).toEqual(['P000047', 'Y000033']);
    expect(prev[0].termEnd).toBe('2025-01-03');
  });

  it('flags a House seat when a predecessor served the district number before the 2023 maps', () => {
    const note = redistrictingNote({
      chamber: 'house',
      district: '12',
      predecessors: [{ id: 'X', name: 'Prior', termStart: '2013-01-03', termEnd: '2023-01-03' }],
    });
    expect(note.flagged).toBe(true);
    expect(note.mapsInEffectFrom).toBe(POST_2020_MAPS_START);
    expect(redistrictingNote({ chamber: 'house', district: 'AL', predecessors: [{ termStart: '2013-01-03' }] })).toBeNull();
    expect(redistrictingNote({ chamber: 'senate', district: null, predecessors: [] })).toBeNull();
  });

  it('attaches predecessors to built seats, including vacant seats', () => {
    const congress = buildCongressRoster({
      currentLegislators: rosterFixJson('legislators-current-sample.json'),
      socialList: rosterFixJson('legislators-social-sample.json'),
      senateXml: rosterFix('senators-sample.xml'),
      houseXml: rosterFix('house-memberdata-sample.xml'),
      photoIds: new Set(),
      sourcedPromiseIds: new Set(),
    });
    const seats = buildCongressSeats({
      currentMembers: congress.members,
      vacancies: congress.vacancies,
      currentLegislators: rosterFixJson('legislators-current-sample.json'),
      historicalLegislators: rosterFixJson('legislators-historical-sample.json'),
    });
    const ak = seats.find((s) => s.seatId === 'us-house-AK-AL');
    expect(ak.current.id).toBe('B001323');
    expect(ak.predecessors).toHaveLength(2);
    expect(seats.find((s) => s.vacant && s.seatId === 'us-house-FL-20')).toBeTruthy();
  });
});

describe('indexes and ZIP lookup', () => {
  it('searches by name, state, and district', () => {
    const members = [
      { id: 'C000127', name: 'Maria Cantwell', office: 'U.S. Senator', chamber: 'senate', state: 'WA', district: null, borough: null, party: 'Democrat', seatId: 'us-senate-WA-class-1', promisesSourced: false },
    ];
    const idx = buildIndexes({ members, seats: [], vacancies: [] });
    expect(searchIndex(idx, 'cantwell').map((r) => r.id)).toEqual(['C000127']);
    expect(searchIndex(idx, 'WA senator')).toHaveLength(1);
    expect(searchIndex(idx, 'brooklyn')).toHaveLength(0);
  });

  it('maps a ZCTA to 119th Congress districts from the Census file and does not invent matches', () => {
    const { lookup, meta } = buildZipToDistrict(rosterFix('zcta-sample.txt'));
    expect(meta.source).toContain('census.gov');
    const zips = Object.keys(lookup);
    expect(zips.length).toBeGreaterThan(0);
    const first = lookup[zips[0]];
    expect(first[0].state).toMatch(/^[A-Z]{2}$/);
    expect(lookupZip({ lookup }, '00000').found).toBe(false);
    expect(lookupZip({ lookup }, zips[0]).found).toBe(true);
    expect(lookupZip({ lookup }, zips[0]).primary.state).toBe(first[0].state);
  });
});

describe('built roster snapshot (committed data)', () => {
  const membersPath = join(ROOT, 'data', 'roster', 'members.json');
  const maybe = existsSync(membersPath) ? it : it.skip;

  maybe('matches official chamber counts and never leaves a channel without a source', () => {
    const members = JSON.parse(readFileSync(membersPath, 'utf8'));
    const seats = JSON.parse(readFileSync(join(ROOT, 'data', 'roster', 'seats.json'), 'utf8'));
    const vacancies = JSON.parse(readFileSync(join(ROOT, 'data', 'roster', 'vacancies.json'), 'utf8'));
    const coverage = JSON.parse(readFileSync(join(ROOT, 'data', 'roster', 'coverage.json'), 'utf8'));
    expect(members.filter((m) => m.chamber === 'senate')).toHaveLength(100);
    expect(members.filter((m) => m.chamber === 'house')).toHaveLength(439);
    expect(vacancies).toHaveLength(2);
    expect(members.filter((m) => m.chamber === 'nyc-city-council')).toHaveLength(51);
    expect(members.filter((m) => m.chamber === 'nyc-mayor')).toHaveLength(1);
    expect(members.filter((m) => m.chamber === 'nyc-public-advocate')).toHaveLength(1);
    expect(members.filter((m) => m.chamber === 'nyc-comptroller')).toHaveLength(1);
    expect(members.filter((m) => m.chamber === 'nyc-borough-president')).toHaveLength(5);
    expect(members.find((m) => m.id === 'zohran-mamdani').promisesSourced).toBe(true);
    expect(members.filter((m) => m.promisesSourced)).toHaveLength(1);
    for (const m of members) {
      expect(m.id).toBeTruthy();
      expect(m.name).toBeTruthy();
      expect(m.seatId).toBeTruthy();
      for (const ch of m.channels || []) {
        expect(ch.url).toMatch(/^(https:\/\/|mailto:)/);
        expect(ch.verifiedBy).toMatch(/^https:\/\//);
      }
      if (m.photo) {
        expect(m.photo.url).toMatch(/^https:\/\/unitedstates\.github\.io\/images\/congress\//);
        expect(m.photo.license).toMatch(/public domain/i);
      }
    }
    const mayorSeat = seats.find((s) => s.seatId === 'nyc-mayor');
    expect(mayorSeat.predecessors.map((p) => p.name)).toEqual(['Eric Adams', 'Bill de Blasio']);
    const deBlasio = mayorSeat.predecessors.find((p) => p.id === 'bill-de-blasio');
    const mayorTerms = JSON.parse(readFileSync(join(ROOT, 'data', 'seats', 'nyc-mayor.json'), 'utf8'));
    const cited = mayorTerms.holders.find((h) => h.name === 'Bill de Blasio');
    expect(deBlasio.termStart).toBe(cited.termStart);
    expect(deBlasio.termEnd).toBe(cited.termEnd);
    expect(deBlasio.termStart).toBe('2014-01-01');
    expect(deBlasio.termEnd).toBe('2021-12-31');
    expect(deBlasio.termStartSource).toBe(cited.termSource);
    expect(deBlasio.termEndSource).toBe(cited.termSource);
    expect(deBlasio.sources).toEqual([cited.termSource]);
    expect(deBlasio.datesNote).toBeUndefined();
    expect(coverage.members).toBe(members.length);
    void seatIdForCongressTerm;
  });
});
