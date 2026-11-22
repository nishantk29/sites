// Parse unitedstates/congress-legislators, Senate contact XML, and House Clerk
// MemberData.xml into a common member + vacancy + term list. Current membership
// is confirmed against the official Senate and Clerk lists; the legislators
// files supply term dates, official sites, and (with the social-media file)
// verified channels.

import { TERRITORIES, SOURCES } from './sources.mjs';
import { officialChannel } from './channels.mjs';

export function partyName(raw) {
  const v = String(raw || '').trim();
  if (v === 'D' || v === 'Democrat' || v === 'Democratic') return 'Democrat';
  if (v === 'R' || v === 'Republican') return 'Republican';
  if (v === 'I' || v === 'Independent') return 'Independent';
  return v || null;
}

function officialName(person) {
  return person.name?.official_full || [person.name?.first, person.name?.last].filter(Boolean).join(' ');
}

function currentTerm(person) {
  const terms = person.terms || [];
  return terms[terms.length - 1] || null;
}

export function seatIdForCongressTerm(term) {
  if (!term) return null;
  if (term.type === 'sen') return `us-senate-${term.state}-class-${term.class}`;
  const dist = term.district === 0 || term.district === '0' ? 'AL' : String(term.district);
  return `us-house-${term.state}-${dist}`;
}

function officeFor(term) {
  if (term.type === 'sen') return 'U.S. Senator';
  const t = TERRITORIES[term.state];
  return t ? t.office : 'U.S. Representative';
}

function chamberRole(term) {
  if (term.type === 'sen') return 'senator';
  const t = TERRITORIES[term.state];
  return t ? t.chamberRole : 'representative';
}

function districtLabel(term) {
  if (term.type === 'sen') return null;
  if (term.district === 0 || term.district === '0') return 'AL';
  return String(term.district);
}

/** Map bioguide -> social record. */
export function indexSocial(socialList) {
  const map = new Map();
  for (const rec of socialList || []) {
    const id = rec.id?.bioguide;
    if (id) map.set(id, rec.social || {});
  }
  return map;
}

function socialChannels(bioguide, social, verifiedBy) {
  if (!social) return [];
  const out = [];
  const add = (type, url) => {
    const ch = officialChannel(type, url, verifiedBy);
    if (ch) out.push(ch);
  };
  if (social.twitter) add('x', `https://x.com/${String(social.twitter).replace(/^@/, '')}`);
  if (social.instagram) add('instagram', `https://www.instagram.com/${String(social.instagram).replace(/^@/, '')}`);
  if (social.facebook) {
    const fb = String(social.facebook);
    const url = fb.startsWith('http') ? fb : `https://www.facebook.com/${fb}`;
    add('facebook', url);
  }
  if (social.youtube) {
    const yt = String(social.youtube);
    if (yt.startsWith('http')) add('youtube', yt);
    else if (yt.startsWith('@')) add('youtube', `https://www.youtube.com/${yt}`);
    else if (yt.startsWith('UC') && yt.length >= 20) add('youtube', `https://www.youtube.com/channel/${yt}`);
    else add('youtube', `https://www.youtube.com/@${yt}`);
  } else if (social.youtube_id) {
    add('youtube', `https://www.youtube.com/channel/${social.youtube_id}`);
  }
  if (social.mastodon) {
    // not in the requested channel list; omit
  }
  void bioguide;
  return out;
}

const HOUSE_DISTRICT_RE = /^(?:At Large|(\d+)(?:st|nd|rd|th))$/i;

export function parseHouseDistrict(label, statedistrict) {
  if (statedistrict && /00$/.test(statedistrict)) return 'AL';
  if (!label) return statedistrict ? statedistrict.slice(2).replace(/^0+/, '') || 'AL' : null;
  if (/at large/i.test(label)) return 'AL';
  const m = String(label).match(/(\d+)/);
  return m ? String(Number(m[1])) : null;
}

/** Parse Clerk MemberData.xml with a lightweight tag reader (no extra deps). */
export function parseHouseMemberData(xml) {
  const publish = (xml.match(/publish-date="([^"]+)"/) || [])[1] || null;
  const congress = (xml.match(/<congress-num>([^<]+)<\/congress-num>/) || [])[1] || null;
  const members = [];
  const vacancies = [];
  const blocks = xml.split(/<member>/).slice(1);
  for (const block of blocks) {
    const body = block.split('</member>')[0];
    const tag = (name) => {
      const m = body.match(new RegExp(`<${name}[^>]*>([^<]*)</${name}>`));
      return m ? m[1].trim() : '';
    };
    const statedistrict = tag('statedistrict');
    const state = (body.match(/<state postal-code="([A-Z]{2})">/) || [])[1] || statedistrict.slice(0, 2);
    const district = parseHouseDistrict(tag('district'), statedistrict);
    const footnote = (body.match(/<footnote[^>]*>([^<]*)<\/footnote>/) || [])[1] || '';
    const rec = {
      statedistrict,
      bioguide: tag('bioguideID'),
      name: tag('official-name'),
      party: partyName(tag('party')),
      state,
      district,
      phone: tag('phone') || null,
      elected: (body.match(/<elected-date date="(\d+)">/) || [])[1] || null,
      sworn: (body.match(/<sworn-date date="(\d+)">/) || [])[1] || null,
      footnote,
    };
    if (!rec.bioguide || !rec.name) vacancies.push(rec);
    else members.push(rec);
  }
  return { publishDate: publish, congress, members, vacancies };
}

export function parseSenateContacts(xml) {
  const lastModifiedNote = null;
  const members = [];
  const blocks = xml.split(/<member>/).slice(1);
  for (const block of blocks) {
    const body = block.split('</member>')[0];
    const tag = (name) => {
      const m = body.match(new RegExp(`<${name}[^>]*>([^<]*)</${name}>`));
      return m ? m[1].trim() : '';
    };
    const cls = tag('class').replace(/Class\s+/i, '');
    members.push({
      bioguide: tag('bioguide_id'),
      last: tag('last_name'),
      first: tag('first_name'),
      party: partyName(tag('party')),
      state: tag('state'),
      website: tag('website') || null,
      contact: tag('email') || null,
      class: Number(cls) || cls,
      phone: tag('phone') || null,
    });
  }
  return { members, lastModifiedNote };
}

function ymdFromClerk(yyyymmdd) {
  if (!yyyymmdd || !/^\d{8}$/.test(yyyymmdd)) return null;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

/**
 * Build sitting Congress members + vacant House seats.
 * Membership is the intersection of legislators-current with the official
 * Senate XML (100) and Clerk MemberData (sitting House + delegates). Vacancies
 * come only from Clerk footnotes.
 */
export function buildCongressRoster({
  currentLegislators,
  socialList,
  senateXml,
  houseXml,
  photoIds,
  sourcedPromiseIds,
  retrieved = null,
}) {
  const socialById = indexSocial(socialList);
  const senate = parseSenateContacts(senateXml);
  const house = parseHouseMemberData(houseXml);
  const senateBios = new Set(senate.members.map((m) => m.bioguide).filter(Boolean));
  const houseBios = new Set(house.members.map((m) => m.bioguide).filter(Boolean));
  const senateByBio = new Map(senate.members.map((m) => [m.bioguide, m]));
  const houseByBio = new Map(house.members.map((m) => [m.bioguide, m]));
  const photos = new Set(photoIds || []);

  const members = [];
  const notes = [];
  const usedBios = new Set();

  for (const person of currentLegislators) {
    const term = currentTerm(person);
    if (!term) continue;
    const bioguide = person.id?.bioguide;
    if (!bioguide) continue;
    if (term.type === 'sen' && !senateBios.has(bioguide)) {
      notes.push({ kind: 'dropped-not-on-senate-list', bioguide, name: officialName(person) });
      continue;
    }
    if (term.type === 'rep' && !houseBios.has(bioguide)) {
      notes.push({ kind: 'dropped-not-on-clerk-list', bioguide, name: officialName(person) });
      continue;
    }
    usedBios.add(bioguide);
    const seatId = seatIdForCongressTerm(term);
    const channels = [];
    if (term.url) channels.push(officialChannel('official_site', term.url, SOURCES.legislatorsCurrent.url));
    const contact = term.contact_form || senateByBio.get(bioguide)?.contact;
    if (contact && /^https:\/\//i.test(contact)) {
      channels.push(officialChannel('contact', contact, term.contact_form ? SOURCES.legislatorsCurrent.url : SOURCES.senateContacts.url));
    }
    channels.push(...socialChannels(bioguide, socialById.get(bioguide), SOURCES.legislatorsSocial.url));

    const photo = photos.has(bioguide)
      ? {
          url: SOURCES.photoUrl(bioguide),
          source: SOURCES.imagesReadme.url,
          license: 'Public domain (U.S. Government Publishing Office Member Guide photos, per unitedstates/images README)',
        }
      : null;

    const clerk = houseByBio.get(bioguide);
    const member = {
      id: bioguide,
      bioguideId: bioguide,
      name: officialName(person),
      office: officeFor(term),
      chamber: term.type === 'sen' ? 'senate' : 'house',
      chamberRole: chamberRole(term),
      state: term.state,
      district: districtLabel(term),
      borough: null,
      party: partyName(term.party),
      termStart: term.start || null,
      termEnd: term.end || null,
      termStartSource: SOURCES.legislatorsCurrent.url,
      termEndSource: SOURCES.legislatorsCurrent.url,
      seatId,
      photo,
      channels: channels.filter(Boolean),
      promisesSourced: sourcedPromiseIds.has(bioguide) || sourcedPromiseIds.has(bioguide.toLowerCase()),
      sources: [
        SOURCES.legislatorsCurrent.url,
        term.type === 'sen' ? SOURCES.senateContacts.url : SOURCES.houseMemberData.url,
      ],
    };

    if (term.type === 'sen' && term.end && term.end < (retrieved || '9999-99-99') && senateBios.has(bioguide)) {
      member.termEndNote = `congress-legislators lists this term as ending ${term.end}`
        + (term['end-type'] ? ` (${term['end-type']})` : '')
        + '; the official U.S. Senate senator contact list retrieved '
        + `${retrieved} still includes this member, so they are listed as currently serving.`;
    }
    if (clerk?.footnote) member.clerkNote = clerk.footnote;
    if (clerk?.sworn && !member.termStart) member.termStart = ymdFromClerk(clerk.sworn);

    members.push(member);
  }

  // Official lists may contain someone not yet in legislators-current. Include
  // them with the official list as the source, and omit unverified channels.
  for (const s of senate.members) {
    if (usedBios.has(s.bioguide)) continue;
    notes.push({ kind: 'senate-only', bioguide: s.bioguide, name: `${s.first} ${s.last}` });
    const seatId = `us-senate-${s.state}-class-${s.class}`;
    const channels = [];
    if (s.website) channels.push(officialChannel('official_site', s.website.replace(/\/$/, ''), SOURCES.senateContacts.url));
    if (s.contact && /^https:\/\//i.test(s.contact)) channels.push(officialChannel('contact', s.contact, SOURCES.senateContacts.url));
    members.push({
      id: s.bioguide,
      bioguideId: s.bioguide,
      name: `${s.first} ${s.last}`.trim(),
      office: 'U.S. Senator',
      chamber: 'senate',
      chamberRole: 'senator',
      state: s.state,
      district: null,
      borough: null,
      party: s.party,
      termStart: null,
      termEnd: null,
      termStartSource: null,
      termEndSource: null,
      seatId,
      photo: photos.has(s.bioguide)
        ? {
            url: SOURCES.photoUrl(s.bioguide),
            source: SOURCES.imagesReadme.url,
            license: 'Public domain (U.S. Government Publishing Office Member Guide photos, per unitedstates/images README)',
          }
        : null,
      channels: channels.filter(Boolean),
      promisesSourced: false,
      sources: [SOURCES.senateContacts.url],
      membershipSourceNote: 'Listed on the official Senate contact list but not in the retrieved legislators-current file; term dates omitted until that file is updated.',
    });
  }
  for (const h of house.members) {
    if (usedBios.has(h.bioguide)) continue;
    notes.push({ kind: 'clerk-only', bioguide: h.bioguide, name: h.name });
    const dist = h.district || 'AL';
    const fakeTerm = { type: 'rep', state: h.state, district: dist === 'AL' ? 0 : Number(dist) };
    const seatId = seatIdForCongressTerm(fakeTerm);
    members.push({
      id: h.bioguide,
      bioguideId: h.bioguide,
      name: h.name,
      office: officeFor(fakeTerm),
      chamber: 'house',
      chamberRole: chamberRole(fakeTerm),
      state: h.state,
      district: dist,
      borough: null,
      party: h.party,
      termStart: ymdFromClerk(h.sworn),
      termEnd: null,
      termStartSource: h.sworn ? SOURCES.houseMemberData.url : null,
      termEndSource: null,
      seatId,
      photo: photos.has(h.bioguide)
        ? {
            url: SOURCES.photoUrl(h.bioguide),
            source: SOURCES.imagesReadme.url,
            license: 'Public domain (U.S. Government Publishing Office Member Guide photos, per unitedstates/images README)',
          }
        : null,
      channels: [],
      promisesSourced: false,
      sources: [SOURCES.houseMemberData.url],
      clerkNote: h.footnote || null,
      membershipSourceNote: 'Listed in House Clerk MemberData.xml but not in the retrieved legislators-current file; official website and social accounts omitted until verified in congress-legislators.',
    });
  }

  const vacancies = house.vacancies.map((v) => ({
    seatId: seatIdForCongressTerm({ type: 'rep', state: v.state, district: v.district === 'AL' ? 0 : Number(v.district) }),
    chamber: 'house',
    state: v.state,
    district: v.district,
    note: v.footnote || 'Vacant seat (Clerk of the House MemberData.xml).',
    source: SOURCES.houseMemberData.url,
    phone: v.phone || null,
  }));

  return {
    members,
    vacancies,
    notes,
    official: {
      senateCount: senate.members.length,
      houseSitting: house.members.length,
      houseVacancies: house.vacancies.length,
      housePublishDate: house.publishDate,
      houseCongress: house.congress,
    },
  };
}

export { HOUSE_DISTRICT_RE };
