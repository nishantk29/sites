// Search and lookup indexes. The ZIP lookup is from the Census Bureau's 119th
// Congress to 2020 ZCTA relationship file. ZCTAs are not identical to USPS ZIP
// codes; a ZCTA may overlap more than one district. We drop overlaps with no
// land area and list every remaining district with its share of the ZCTA's
// land. The first district is the one with the most land overlap.

import { STATE_FIPS, SOURCES } from './sources.mjs';

export function buildIndexes({ members, seats, vacancies = [] }) {
  const byChamber = {};
  const byState = {};
  const byDistrict = {};
  const byBorough = {};
  for (const m of members) {
    (byChamber[m.chamber] ||= []).push(m.id);
    if (m.state) (byState[m.state] ||= []).push(m.id);
    if (m.chamber === 'house' && m.state && m.district) {
      const key = `${m.state}-${m.district}`;
      (byDistrict[key] ||= []).push(m.id);
    }
    if (m.chamber === 'nyc-city-council' && m.district) {
      (byDistrict[`NYC-council-${m.district}`] ||= []).push(m.id);
    }
    if (m.borough) (byBorough[m.borough] ||= []).push(m.id);
  }
  for (const v of vacancies) {
    if (v.state && v.district) {
      const key = `${v.state}-${v.district}`;
      byDistrict[key] ||= [];
    }
  }

  const search = members.map((m) => ({
    id: m.id,
    name: m.name,
    office: m.office,
    chamber: m.chamber,
    state: m.state,
    district: m.district,
    borough: m.borough,
    party: m.party,
    seatId: m.seatId,
    promisesSourced: !!m.promisesSourced,
    photoUrl: m.photo?.url || null,
  }));

  const vacantSearch = (vacancies || []).map((v) => ({
    id: null,
    name: `Vacant (${v.state}-${v.district})`,
    office: 'U.S. Representative',
    chamber: 'house',
    state: v.state,
    district: v.district,
    borough: null,
    party: null,
    seatId: v.seatId,
    vacant: true,
    promisesSourced: false,
    photoUrl: null,
  }));

  return {
    byChamber,
    byState,
    byDistrict,
    byBorough,
    search: [...search, ...vacantSearch],
    seatsById: Object.fromEntries((seats || []).map((s) => [s.seatId, true])),
  };
}

/** Case-insensitive name/state/district/borough search over the index. */
export function searchIndex(index, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  const compact = tokens.join('');
  return (index.search || []).filter((row) => {
    const hay = [row.name, row.office, row.state, row.district, row.borough, row.party, row.seatId]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (hay.includes(q)) return true;
    if (tokens.length > 1 && tokens.every((tok) => hay.includes(tok))) return true;
    const hayc = hay.replace(/[^a-z0-9]+/g, '');
    return compact.length >= 2 && hayc.includes(compact);
  });
}

/**
 * Parse the Census national 119th CD–ZCTA file into a compact lookup.
 * GEOID_CD119_20 is SS + DD (state FIPS + district; 00 = at large).
 */
export function buildZipToDistrict(text, { minLandShare = 0 } = {}) {
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const header = lines[0].split('|').map((h) => h.trim());
  const iCd = header.indexOf('GEOID_CD119_20');
  const iZcta = header.indexOf('GEOID_ZCTA5_20');
  const iLand = header.indexOf('AREALAND_PART');
  const iZctaLand = header.indexOf('AREALAND_ZCTA5_20');
  if (iCd < 0 || iZcta < 0 || iLand < 0) {
    throw new Error('Census ZCTA relationship file is missing expected columns');
  }
  const byZip = new Map();
  let skippedNoLand = 0;
  let skippedIncomplete = 0;
  for (const line of lines.slice(1)) {
    const cols = line.split('|');
    const geoid = (cols[iCd] || '').trim();
    const zcta = (cols[iZcta] || '').trim();
    const land = Number(cols[iLand] || 0);
    if (!geoid || geoid.length < 4 || !zcta) {
      skippedIncomplete++;
      continue;
    }
    if (!land || land <= 0) {
      skippedNoLand++;
      continue;
    }
    const state = STATE_FIPS[geoid.slice(0, 2)];
    if (!state) {
      skippedIncomplete++;
      continue;
    }
    const distNum = geoid.slice(2);
    const district = distNum === '00' ? 'AL' : String(Number(distNum));
    const zctaLand = Number(cols[iZctaLand] || 0);
    const share = zctaLand > 0 ? land / zctaLand : null;
    if (share != null && share < minLandShare) continue;
    if (!byZip.has(zcta)) byZip.set(zcta, []);
    byZip.get(zcta).push({ state, district, land, share });
  }
  const lookup = {};
  for (const [zcta, rows] of byZip) {
    rows.sort((a, b) => b.land - a.land);
    lookup[zcta] = rows.map((r) => ({
      state: r.state,
      district: r.district,
      landShare: r.share == null ? null : Math.round(r.share * 10000) / 10000,
    }));
  }
  return {
    lookup,
    meta: {
      source: SOURCES.zctaCd119.url,
      documentation: SOURCES.zctaCd119.documentation,
      retrieved: null,
      note: 'Keys are 2020 Census ZIP Code Tabulation Areas (ZCTAs), which often but do not always match USPS ZIP codes. When a ZCTA overlaps more than one 119th Congress district, every overlap with land area is listed; the first is the largest by land. This file describes the 119th Congress maps used by currently sitting members, not maps for the 120th Congress.',
      zctaCount: Object.keys(lookup).length,
      skippedNoLand,
      skippedIncomplete,
    },
  };
}

export function lookupZip(zipIndex, zip) {
  const key = String(zip || '').replace(/\D/g, '').slice(0, 5).padStart(5, '0');
  const rows = zipIndex.lookup?.[key] || zipIndex[key];
  if (!rows || !rows.length) return { zip: key, found: false, districts: [], note: 'No 2020 ZCTA with this five-digit code appears in the Census 119th Congress relationship file.' };
  return {
    zip: key,
    found: true,
    primary: rows[0],
    districts: rows,
    note: rows.length > 1 ? 'This ZCTA overlaps more than one congressional district. The first listed has the most land area in the ZCTA.' : null,
  };
}
