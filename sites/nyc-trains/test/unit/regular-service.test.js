import { describe, it, expect } from 'vitest';
import { countDaytime, regularPairs, splitRoutes, mtaName } from '../../scripts/regular-service.mjs';

const trips = new Map([['q', { route: 'Q', service: 'Weekday' }], ['n', { route: 'N', service: 'Weekday' }], ['nl', { route: 'N', service: 'Weekday' }]]);
const rows = (trip, stop, n, hour = '08') => Array.from({ length: n }, () => ({ trip_id: trip, stop_id: stop, departure_time: `${hour}:15:00` }));
const parentOf = (id) => id.replace(/[NS]$/, '');

describe('regular service', () => {
  const stopTimes = [
    ...rows('q', 'Q05N', 200), ...rows('q', 'R30N', 200),     // the Q runs all day at both
    ...rows('n', 'R30N', 200),                                 // the N runs all day at DeKalb Av... on its own line
    ...rows('n', 'Q05N', 12),                                  // ...and turns at 96 St twice an hour at most: a detour
    ...rows('nl', 'R30N', 40, '21'),                           // evening trips do not count
  ];
  const keep = regularPairs(countDaytime(stopTimes, trips, parentOf));
  it('keeps a route that runs at a station all day', () => {
    expect(keep.has('Q05|Q')).toBe(true);
    expect(keep.has('R30|N')).toBe(true);
  });
  it('drops a rare detour, so it is not shown as a transfer', () => {
    expect(keep.has('Q05|N')).toBe(false);
  });
  it('does not count evening trips', () => {
    const only = regularPairs(countDaytime(rows('nl', 'R30N', 40, '21'), trips, parentOf));
    expect(only.size).toBe(0);
  });
  it('keeps a small route that runs at all its stations (the Z has twelve trips a day)', () => {
    const z = new Map([['z', { route: 'Z', service: 'Weekday' }]]);
    expect(regularPairs(countDaytime(rows('z', 'M11N', 12), z, parentOf)).has('M11|Z')).toBe(true);
  });
});

describe('splitRoutes', () => {
  const all = new Set(['Q', 'N', 'R']);
  it('uses the MTA daytime routes for `routes` and keeps the rest in `also`', () => {
    const r = splitRoutes(all, new Set(['Q']), new Set(['Q', 'N']));
    expect(r.routes).toEqual(['Q']);
    expect(r.also).toEqual(['N', 'R']); // a late-night or weekend train still stops here
  });
  it('trusts the MTA over the counts: a rush-hour branch the MTA lists stays regular', () => {
    expect(splitRoutes(new Set(['2', '5']), new Set(['2', '5']), new Set(['2'])).routes).toEqual(['2', '5']);
  });
  it('falls back to the counts when the MTA list has no row, and never leaves a station empty', () => {
    expect(splitRoutes(all, undefined, new Set(['Q'])).routes).toEqual(['Q']);
    expect(splitRoutes(all, undefined, new Set()).routes).toEqual(['Q', 'N', 'R']);
  });
  it('names shuttles and express diamonds the way the MTA does', () => {
    expect([mtaName('GS'), mtaName('FS'), mtaName('H'), mtaName('6X'), mtaName('7X'), mtaName('Q')]).toEqual(['S', 'S', 'S', '6', '7', 'Q']);
    expect(splitRoutes(new Set(['6', '6X']), new Set(['6']), new Set(['6'])).also).toEqual(['6X']); // an express the counts do not support stays out
  });
});
