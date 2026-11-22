// NYC officials from official city pages only. Social accounts are taken from
// each official's own site (or office site), never from the citywide Council
// footer. Unverifiable handles are omitted.

import { SOURCES } from './sources.mjs';
import { extractChannelsFromHtml, officialChannel } from './channels.mjs';

function slugify(name) {
  return String(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function nameFromOfficeTitle(raw) {
  return String(raw || '')
    .replace(/^(Speaker|Majority Leader|Deputy Speaker|Majority Whip|Minority Leader)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse the official Council members table (district, name, borough, party, email, site). */
export function parseCouncilDistrictsTable(html) {
  const rows = [];
  const trs = String(html).split(/<tr[\s>]/i).slice(1);
  for (const tr of trs) {
    const body = tr.split(/<\/tr>/i)[0];
    const cells = [];
    const tdRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
    let m;
    while ((m = tdRe.exec(body))) cells.push(m[1]);
    if (cells.length < 5) continue;
    const text = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const href = (s) => {
      const h = String(s).match(/href="(https?:\/\/council\.nyc\.gov\/district-\d+\/)"/i);
      return h ? h[1] : null;
    };
    const email = (s) => {
      const h = String(s).match(/mailto:([^"'?\s]+)/i);
      return h ? h[1] : null;
    };
    const district = text(cells[0]).replace(/\D/g, '');
    const name = nameFromOfficeTitle(text(cells[1]));
    if (!district || !name || /^(no|member)$/i.test(name)) continue;
    rows.push({
      district: Number(district),
      name,
      borough: text(cells[3]),
      party: text(cells[4]),
      email: email(cells[6] || cells[cells.length - 1]),
      directoryUrl: href(cells[0]) || href(cells[1]) || `https://council.nyc.gov/district-${district}/`,
    });
  }
  return rows;
}

export function memberSlugFromDistrictHtml(html, { skip = [] } = {}) {
  const skipSet = new Set([
    'accessibility-statement', 'caucuses', 'wp-content', 'wp-includes', 'map-widget',
    'districts', 'press', 'data', 'feed', 'committees', 'calendar', 'legislation',
    'budget', 'events', 'about', 'contact', 'news', 'hearings', 'features', 'members',
    ...skip,
  ]);
  const found = new Set();
  const re = /https:\/\/council\.nyc\.gov\/([a-z0-9-]+)\//gi;
  let m;
  while ((m = re.exec(html))) {
    const slug = m[1];
    if (skipSet.has(slug) || slug.startsWith('district') || slug.startsWith('wp-')) continue;
    found.add(slug);
  }
  if (found.size !== 1) return found.size ? [...found][0] : null;
  return [...found][0];
}

function boroughKey(label) {
  const s = String(label).toLowerCase();
  if (s.includes('manhattan') && s.includes('bronx')) return 'manhattan-bronx';
  if (s.includes('brooklyn') && s.includes('queens')) return 'brooklyn-queens';
  if (s.includes('bronx')) return 'bronx';
  if (s.includes('brooklyn')) return 'brooklyn';
  if (s.includes('manhattan')) return 'manhattan';
  if (s.includes('queens')) return 'queens';
  if (s.includes('staten')) return 'staten-island';
  return slugify(label);
}

function member({ id, name, office, chamber, borough, district, party, termStart, termStartSource, termEnd, termEndSource, seatId, channels, sources, photo = null, promisesSourced = false, extras = {} }) {
  return {
    id,
    bioguideId: null,
    name,
    office,
    chamber,
    chamberRole: chamber,
    state: 'NY',
    district: district == null ? null : String(district),
    borough: borough || null,
    party: party || null,
    termStart: termStart || null,
    termEnd: termEnd || null,
    termStartSource: termStartSource || null,
    termEndSource: termEndSource || null,
    seatId,
    photo,
    channels: (channels || []).filter(Boolean),
    promisesSourced,
    sources: sources || [],
    ...extras,
  };
}

export function buildNycRoster({
  yourGovernmentHtml,
  mayorsOfficeHtml,
  mayorsContactHtml,
  advocateHtml,
  comptrollerAboutHtml,
  comptrollerHomeHtml,
  boroughHtml = {},
  councilDistrictsHtml,
  councilPrintHtml,
  councilDistrictPages = {},
  councilMemberSites = {},
  sourcedPromiseIds,
}) {
  void yourGovernmentHtml;
  void councilPrintHtml;
  const channelsFrom = (html, page) => extractChannelsFromHtml(html, page, { ignoreInstitutional: true });

  const mayorId = 'zohran-mamdani';
  const mayorChannels = [
    officialChannel('official_site', 'https://www.nyc.gov/mayors-office', SOURCES.nycYourGovernment.url),
    officialChannel('contact', SOURCES.nycMayorsContact.url, SOURCES.nycMayorsContact.url),
    ...channelsFrom(mayorsOfficeHtml, SOURCES.nycMayorsOffice.url),
    ...channelsFrom(mayorsContactHtml, SOURCES.nycMayorsContact.url),
  ];
  const mayor = member({
    id: mayorId,
    name: 'Zohran Mamdani',
    office: 'Mayor of New York City',
    chamber: 'nyc-mayor',
    borough: null,
    district: null,
    party: null, // official your-government page does not state a party
    termStart: '2026-01-01',
    termStartSource: SOURCES.nycMayorInaugural.url,
    termEnd: null,
    termEndSource: null,
    seatId: 'nyc-mayor',
    channels: uniqueChannels(mayorChannels),
    sources: [SOURCES.nycYourGovernment.url, SOURCES.nycMayorsOffice.url, SOURCES.nycMayorInaugural.url],
    promisesSourced: sourcedPromiseIds.has(mayorId),
  });

  const advocateChannels = [
    officialChannel('official_site', SOURCES.nycAdvocate.url, SOURCES.nycYourGovernment.url),
    ...channelsFrom(advocateHtml, SOURCES.nycAdvocate.url),
  ];
  const advocate = member({
    id: 'jumaane-williams',
    name: 'Jumaane Williams',
    office: 'Public Advocate of New York City',
    chamber: 'nyc-public-advocate',
    seatId: 'nyc-public-advocate',
    party: null,
    channels: uniqueChannels(advocateChannels),
    sources: [SOURCES.nycYourGovernment.url, SOURCES.nycAdvocate.url],
  });

  const comptrollerChannels = [
    officialChannel('official_site', SOURCES.nycComptroller.url, SOURCES.nycYourGovernment.url),
    officialChannel('contact', SOURCES.nycComptrollerContact.url, SOURCES.nycComptrollerContact.url),
    ...channelsFrom(comptrollerAboutHtml, SOURCES.nycComptrollerAbout.url),
    ...channelsFrom(comptrollerHomeHtml, SOURCES.nycComptroller.url),
  ];
  const comptroller = member({
    id: 'mark-levine',
    name: 'Mark Levine',
    office: 'New York City Comptroller',
    chamber: 'nyc-comptroller',
    seatId: 'nyc-comptroller',
    party: null,
    termStart: '2026-01-01',
    termStartSource: SOURCES.nycComptrollerAbout.url,
    channels: uniqueChannels(comptrollerChannels),
    sources: [SOURCES.nycYourGovernment.url, SOURCES.nycComptrollerAbout.url],
    extras: {
      termStartNote: 'Official biography: "Mark was elected New York City Comptroller in November 2025 and assumed office on January 1, 2026."',
    },
  });

  const bpDefs = [
    { borough: 'bronx', name: 'Vanessa L. Gibson', id: 'vanessa-l-gibson', site: SOURCES.boroughSites.bronx },
    { borough: 'brooklyn', name: 'Antonio Reynoso', id: 'antonio-reynoso', site: SOURCES.boroughSites.brooklyn },
    { borough: 'manhattan', name: 'Brad Hoylman-Sigal', id: 'brad-hoylman-sigal', site: SOURCES.boroughSites.manhattan },
    { borough: 'queens', name: 'Donovan Richards', id: 'donovan-richards', site: SOURCES.boroughSites.queens },
    { borough: 'staten-island', name: 'Vito Fossella', id: 'vito-fossella', site: SOURCES.boroughSites['staten-island'], siteSource: SOURCES.nycGreenBookSi.url },
  ];
  const boroughPresidents = bpDefs.map((bp) => {
    const html = boroughHtml[bp.borough] || '';
    const officeName = {
      bronx: 'Bronx Borough President',
      brooklyn: 'Brooklyn Borough President',
      manhattan: 'Manhattan Borough President',
      queens: 'Queens Borough President',
      'staten-island': 'Staten Island Borough President',
    }[bp.borough];
    const contactGuess = uniqueChannels([
      officialChannel('contact', new URL('contact/', bp.site).toString(), bp.site),
    ]);
    // Only keep a /contact/ URL if the HTML actually links to it, otherwise omit
    // (do not invent a working contact page).
    const hasContact = /href=["'][^"']*\/contact(?:\/|"|')/i.test(html);
    const channels = [
      officialChannel('official_site', bp.site, bp.siteSource || SOURCES.nycYourGovernment.url),
      ...(hasContact ? contactGuess : []),
      ...channelsFrom(html, bp.site),
    ];
    return member({
      id: bp.id,
      name: bp.name,
      office: officeName,
      chamber: 'nyc-borough-president',
      borough: bp.borough,
      seatId: `nyc-borough-president-${bp.borough}`,
      party: null,
      channels: uniqueChannels(channels),
      sources: [SOURCES.nycYourGovernment.url, bp.site, bp.siteSource].filter(Boolean),
    });
  });

  const table = parseCouncilDistrictsTable(councilDistrictsHtml);
  const council = table.map((row) => {
    const slug = memberSlugFromDistrictHtml(councilDistrictPages[row.district] || '') || slugify(row.name);
    const site = `https://council.nyc.gov/${slug}/`;
    const siteHtml = councilMemberSites[row.district] || councilMemberSites[slug] || '';
    const channels = [
      officialChannel('official_site', site, row.directoryUrl || SOURCES.nycCouncilDistricts.url),
      row.email ? officialChannel('contact', `mailto:${row.email}`, SOURCES.nycCouncilDistricts.url) : null,
      ...extractChannelsFromHtml(siteHtml, site, { ignoreInstitutional: true }),
    ];
    return member({
      id: slugify(row.name),
      name: row.name,
      office: 'New York City Council Member',
      chamber: 'nyc-city-council',
      borough: boroughKey(row.borough),
      district: row.district,
      party: row.party || null,
      seatId: `nyc-council-${row.district}`,
      channels: uniqueChannels(channels),
      sources: [SOURCES.nycCouncilDistricts.url, site],
    });
  });

  const members = [mayor, advocate, comptroller, ...boroughPresidents, ...council];
  return { members, councilRows: table };
}

function uniqueChannels(list) {
  const seen = new Set();
  const out = [];
  for (const ch of list) {
    if (!ch) continue;
    const key = `${ch.type}:${ch.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(ch);
  }
  return out;
}

export { uniqueChannels, slugify, nameFromOfficeTitle };
