import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { distM, walkMin, entrancesOf, nearestEntrance, pairsFor, rank, walkOnly, parsePlaces, geocodeUrl } from '../../public/directions.js';

const stations = JSON.parse(fs.readFileSync(new URL('../../public/data/stations.json', import.meta.url))).stations;
const entrances = JSON.parse(fs.readFileSync(new URL('../../public/data/entrances.json', import.meta.url))).entrances;
const byName = (n, sys = 'subway') => stations.find((s) => s.name === n && s.sys === sys);

describe('distances', () => {
  it('measures metres between two points', () => {
    const d = distM({ lat: 40.7484, lon: -73.9857 }, { lat: 40.7527, lon: -73.9772 }); // Empire State to Grand Central, about 0.9 km
    expect(d).toBeGreaterThan(800);
    expect(d).toBeLessThan(1100);
  });
  it('adds a detour to walks (80 m a minute, streets are not straight)', () => {
    expect(walkMin(800)).toBeCloseTo(13, 0);
  });
});

describe('entrances', () => {
  it('every subway station but a few has real entrances, and the rest fall back to the station point', () => {
    const subway = stations.filter((s) => s.sys === 'subway');
    const without = subway.filter((s) => !s.stopIds.some((id) => entrances[id]));
    expect(without.length).toBeLessThan(10);
    const e = entrancesOf(without[0], entrances);
    expect(e).toEqual([{ lat: without[0].lat, lon: without[0].lon, kind: 'station', entry: true, exit: true }]);
  });
  it('picks the entrance closest to a point', () => {
    const s = byName('Times Sq-42 St');
    const point = { lat: 40.7559, lon: -73.9871 };
    const best = nearestEntrance(s, entrances, point, true);
    for (const e of entrancesOf(s, entrances)) if (e.entry) expect(distM(point, e)).toBeGreaterThanOrEqual(best.d - 0.001);
  });
});

describe('planning a trip', () => {
  const from = { lat: 40.7309, lon: -73.9816 }; // by 1 Av (L)
  const to = { lat: 40.7347, lon: -73.9899 };   // by Union Sq
  const pairs = pairsFor(from, to, stations, entrances);

  it('finds stations that share a line at both ends', () => {
    expect(pairs.length).toBeGreaterThan(0);
    for (const p of pairs.filter((x) => !x.via)) expect(p.a.s.routes.some((r) => p.b.s.routes.includes(r))).toBe(true);
    expect(pairs.some((p) => p.a.s.name === '1 Av' && p.routes.includes('L'))).toBe(true);
  });

  it('takes only trains heading toward the arrival station, that you can walk to in time', () => {
    const a = byName('1 Av');
    const boards = { [a.id]: [
      { route: 'L', headsign: '8 Av', times: [30, 400, 700] },            // toward Manhattan, first one too soon to walk to
      { route: 'L', headsign: 'Canarsie-Rockaway Pkwy', times: [200] },   // wrong way
    ] };
    const trips = rank(pairs, boards, stations);
    expect(trips.length).toBeGreaterThan(0);
    const t = trips.find((x) => x.a.id === a.id && x.legs[0].route === 'L');
    expect(t.legs).toHaveLength(1);
    expect(t.legs[0].headsign).toBe('8 Av');
    expect(t.legs[0].boardIn).toBe(7); // skipped the 30 s one, took the 400 s one
    expect(t.total).toBe(Math.round(400 / 60 + t.legs[0].ride) + t.walkB);
    expect(trips.map((x) => x.total)).toEqual([...trips.map((x) => x.total)].sort((x, y) => x - y));
  });

  it('plans one change when no single line connects the two ends', () => {
    // 1 Av (L) to a spot by Times Sq: take the L to a station that also has a line to Times Sq (14 St-Union Sq: N Q R W), then change.
    const from2 = { lat: 40.7309, lon: -73.9816 }, to2 = { lat: 40.7559, lon: -73.9871 };
    const ps = pairsFor(from2, to2, stations, entrances);
    const viaPairs = ps.filter((p) => p.via);
    expect(viaPairs.length).toBeGreaterThan(0);
    const union = byName('14 St-Union Sq');
    const a = byName('1 Av');
    const boards = {
      [a.id]: [{ route: 'L', headsign: '8 Av', times: [300] }],
      [union.id]: [{ route: 'N', headsign: 'Astoria-Ditmars Blvd', times: [100, 700] }, { route: 'W', headsign: 'Astoria-Ditmars Blvd', times: [900] }],
    };
    const trips = rank(ps, boards, stations);
    const t = trips.find((x) => x.legs.length === 2);
    expect(t).toBeTruthy();
    expect(t.legs[0].route).toBe('L');
    expect(['N', 'Q', 'R', 'W']).toContain(t.legs[1].route);
    // the second train must leave after the first arrives plus the change: the 100 s N is too early, so 700 s or later
    expect(t.legs[1].boardIn).toBeGreaterThanOrEqual(t.legs[0].boardIn + t.legs[0].ride + 2 - 1);
  });

  it('says nothing is possible when no train heads the right way', () => {
    expect(rank(pairs, {}, stations)).toEqual([]);
  });
});

describe('a walk longer than the live board reaches', () => {
  const from = { lat: 40.7309, lon: -73.9816 }, to = { lat: 40.7347, lon: -73.9899 };
  const pairs = pairsFor(from, to, stations, entrances);
  const a = byName('1 Av');

  it('still plans a trip, marked as an estimate, when every listed train leaves before you can get there', () => {
    const boards = { [a.id]: [{ route: 'L', headsign: '8 Av', times: [0, 10] }] };
    const t = rank(pairs, boards, stations).find((x) => x.a.id === a.id && x.legs[0].route === 'L');
    expect(t).toBeTruthy();
    expect(t.legs[0].est).toBe(true);
    expect(t.legs[0].boardIn * 60).toBeGreaterThan(10);
  });

  it('does not guess when the board is empty or the walk is far past it', () => {
    expect(rank(pairs, { [a.id]: [] }, stations).filter((x) => x.a.id === a.id)).toHaveLength(0);
    const far = { [a.id]: [{ route: 'L', headsign: '8 Av', times: [0] }] };
    for (const x of rank(pairs, far, stations).filter((y) => y.a.id === a.id)) expect(x.legs[0].boardIn).toBeLessThan(40);
  });

  it('a listed train is never marked as an estimate', () => {
    const t = rank(pairs, { [a.id]: [{ route: 'L', headsign: '8 Av', times: [400] }] }, stations).find((x) => x.a.id === a.id);
    expect(t.legs[0].est).toBe(false);
  });
});

describe('walking and addresses', () => {
  it('offers a walk only when it is short', () => {
    expect(walkOnly({ lat: 40.7309, lon: -73.9816 }, { lat: 40.7347, lon: -73.9899 }).minutes).toBeGreaterThan(5);
    expect(walkOnly({ lat: 40.7309, lon: -73.9816 }, { lat: 40.9, lon: -73.8 })).toBeNull();
  });
  it('reads GeoSearch answers and builds the request for what was typed', () => {
    const places = parsePlaces({ features: [{ properties: { label: '350 5th Avenue, Manhattan, New York, NY, USA' }, geometry: { coordinates: [-73.985656, 40.748441] } }, { properties: {}, geometry: { coordinates: [1, 2] } }] });
    expect(places).toEqual([{ label: '350 5th Avenue, Manhattan, New York, NY, USA', lon: -73.985656, lat: 40.748441 }]);
    expect(geocodeUrl('350 5th Ave')).toBe('https://geosearch.planninglabs.nyc/v2/search?text=350%205th%20Ave&size=5');
  });
});

describe('trains that are not regular service (nights, weekends) are still offered when one is really coming', () => {
  const dekalb = stations.find((s) => s.id === 'sub:R30'), union = stations.find((s) => s.id === 'sub:R32');
  it('keeps the D out of the page list at DeKalb Av, but knows it stops there', () => {
    expect(dekalb.routes).toEqual(expect.arrayContaining(['B', 'Q', 'R']));
    expect(dekalb.routes).not.toContain('D');
    expect(dekalb.also).toContain('D');
  });
  it('plans a 1 AM trip on the D (a synthetic board: the D stops at DeKalb Av only at night)', () => {
    const pairs1 = pairsFor({ lat: dekalb.lat, lon: dekalb.lon }, { lat: union.lat, lon: union.lon }, stations, entrances);
    const boards = { [dekalb.id]: [{ route: 'D', headsign: 'Coney Island-Stillwell Av', times: [240, 1500] }] };
    const trips = rank(pairs1, boards, stations);
    expect(trips.length).toBeGreaterThan(0);
    expect(trips[0].legs[0].route).toBe('D');
    expect(trips[0].legs[0].headsign).toBe('Coney Island-Stillwell Av');
  });
  it('plans nothing on a night train when none is coming', () => {
    const pairs1 = pairsFor({ lat: dekalb.lat, lon: dekalb.lon }, { lat: union.lat, lon: union.lon }, stations, entrances);
    expect(rank(pairs1, { [dekalb.id]: [] }, stations)).toEqual([]);
  });
});
