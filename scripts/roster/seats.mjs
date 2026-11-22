// Seat history: for each current seat, the two previous holders and their term
// dates, taken from congress-legislators terms (current + historical). House
// seats whose previous holders served the same district number only under a
// pre-2023 map are flagged, with a plain-English note. Mid-decade map changes
// after January 3, 2023 are not enumerated here unless a citable comparability
// file is supplied later; the flag therefore understates those cases rather
// than guessing.

import { POST_2020_MAPS_START, SOURCES } from './sources.mjs';
import { seatIdForCongressTerm } from './parse-congress.mjs';

function displayName(person) {
  return person.name?.official_full || [person.name?.first, person.name?.last].filter(Boolean).join(' ');
}

function personId(person) {
  return person.id?.bioguide || null;
}

function mergeSpan(existing, start, end) {
  if (!existing) return { termStart: start || null, termEnd: end || null };
  return {
    termStart: [existing.termStart, start].filter(Boolean).sort()[0] || null,
    termEnd: [existing.termEnd, end].filter(Boolean).sort().at(-1) || null,
  };
}

/** Group terms by seat and by person, in chronological order. */
export function indexTermsBySeat(people) {
  const bySeat = new Map();
  for (const person of people) {
    const id = personId(person);
    const name = displayName(person);
    for (const term of person.terms || []) {
      const seatId = seatIdForCongressTerm(term);
      if (!seatId) continue;
      if (!bySeat.has(seatId)) bySeat.set(seatId, new Map());
      const peopleOnSeat = bySeat.get(seatId);
      const key = id || `name:${name}`;
      const prev = peopleOnSeat.get(key);
      const span = mergeSpan(prev, term.start, term.end);
      peopleOnSeat.set(key, {
        id: id,
        name,
        termStart: span.termStart,
        termEnd: span.termEnd,
        terms: [...(prev?.terms || []), { start: term.start || null, end: term.end || null, type: term.type, state: term.state, district: term.district ?? null, class: term.class ?? null }],
      });
    }
  }
  return bySeat;
}

export function redistrictingNote({ chamber, district, predecessors }) {
  if (chamber !== 'house') return null;
  if (district === 'AL' || district === '0' || district == null) {
    return null; // statewide at-large: the district number itself did not change with the 2020 maps
  }
  const servedOldMap = (predecessors || []).some((p) => p.termStart && p.termStart < POST_2020_MAPS_START);
  if (!servedOldMap) return null;
  return {
    flagged: true,
    note: 'District lines for this seat number were redrawn after the 2020 Census and took effect on January 3, 2023 (the start of the 118th Congress). A predecessor who served this district number before that date represented a different map. Later mid-decade map changes are not fully listed here.',
    source: 'U.S. Census Bureau 119th Congressional District relationship files; 118th Congress began January 3, 2023.',
    mapsInEffectFrom: POST_2020_MAPS_START,
  };
}

/**
 * Two previous holders of a seat, most recent first, excluding the current
 * occupant (and anyone whose only service is the current term).
 */
export function previousHolders(peopleOnSeat, currentId, { limit = 2 } = {}) {
  const list = [...(peopleOnSeat?.values?.() || [])]
    .filter((p) => p.id !== currentId)
    .sort((a, b) => (b.termEnd || '9999').localeCompare(a.termEnd || '9999') || (b.termStart || '').localeCompare(a.termStart || ''));
  return list.slice(0, limit).map((p) => ({
    id: p.id,
    name: p.name,
    termStart: p.termStart,
    termEnd: p.termEnd,
    sources: [SOURCES.legislatorsCurrent.url, SOURCES.legislatorsHistorical.url],
  }));
}

export function buildCongressSeats({ currentMembers, vacancies, currentLegislators, historicalLegislators }) {
  const bySeat = indexTermsBySeat([...(historicalLegislators || []), ...(currentLegislators || [])]);
  const seats = [];

  for (const m of currentMembers) {
    if (m.chamber !== 'senate' && m.chamber !== 'house') continue;
    const people = bySeat.get(m.seatId);
    const predecessors = previousHolders(people, m.id);
    seats.push({
      seatId: m.seatId,
      chamber: m.chamber,
      state: m.state,
      district: m.district,
      borough: null,
      office: m.office,
      current: {
        id: m.id,
        name: m.name,
        termStart: m.termStart,
        termEnd: m.termEnd,
      },
      vacant: false,
      predecessors,
      redistricting: redistrictingNote({ chamber: m.chamber, district: m.district, predecessors }),
    });
  }

  for (const v of vacancies || []) {
    const people = bySeat.get(v.seatId);
    const predecessors = previousHolders(people, null);
    seats.push({
      seatId: v.seatId,
      chamber: 'house',
      state: v.state,
      district: v.district,
      borough: null,
      office: 'U.S. Representative',
      current: null,
      vacant: true,
      vacancyNote: v.note,
      vacancySource: v.source,
      predecessors,
      redistricting: redistrictingNote({ chamber: 'house', district: v.district, predecessors }),
    });
  }

  return seats;
}

/** NYC mayor predecessors, cited. Other NYC seats stay explicitly unsourced. */
export function buildNycSeats({ nycMembers }) {
  const seats = [];
  for (const m of nycMembers) {
    const rec = {
      seatId: m.seatId,
      chamber: m.chamber,
      state: 'NY',
      district: m.district,
      borough: m.borough,
      office: m.office,
      current: {
        id: m.id,
        name: m.name,
        termStart: m.termStart,
        termEnd: m.termEnd,
      },
      vacant: false,
      predecessors: [],
      redistricting: null,
    };
    if (m.seatId === 'nyc-mayor') {
      rec.predecessors = [
        {
          id: 'eric-adams',
          name: 'Eric Adams',
          termStart: null,
          termEnd: '2025-12-31',
          termEndSource: SOURCES.nycMayorInaugural.url,
          termEndNote: 'Successor Zohran Mamdani was sworn in on January 1, 2026 (official inaugural address). This file treats the previous term as ending December 31, 2025. A primary official source for the term start was not attached in this build.',
          promisesSourced: false,
          promisesNote: 'Promises have not been gathered yet.',
          sources: [SOURCES.nycMayorInaugural.url],
        },
        {
          id: 'bill-de-blasio',
          name: 'Bill de Blasio',
          termStart: null,
          termEnd: null,
          promisesSourced: false,
          promisesNote: 'Promises have not been gathered yet.',
          datesNote: 'Named as the mayor immediately before Eric Adams. Official term dates were not attached to a primary source in this build and are omitted rather than guessed.',
          sources: [],
        },
      ];
    } else {
      rec.predecessorsNote = 'The two previous holders of this seat have not been gathered from a cited official source yet.';
    }
    seats.push(rec);
  }
  return seats;
}
