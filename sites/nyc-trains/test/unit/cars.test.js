import { describe, it, expect } from 'vitest';
import { consistOf, alongPlan, carSpans, carSvg, MODELS } from '../../public/cars.js';
import { LINES } from '../../public/train-layer.js';
import { legOf } from '../../public/trains.js';

// A straight kilometre of track running north.
const leg = legOf([[-73.99, 40.7], [-73.99, 40.7 + 1000 / 111320]]);
const plan = { legs: [leg], at: [0, leg.len], start: leg.pts[0] };
const metres = (a, b) => Math.hypot((b.lon - a.lon) * 84300, (b.lat - a.lat) * 111320);

describe('which car runs where', () => {
  it('has a car for every line in the picker, and for the express and shuttle routes', () => {
    for (const route of [...LINES.filter((l) => l !== 'S'), 'GS', 'FS', 'H', '6X', '7X', 'FX']) {
      const c = consistOf(route);
      expect(c, route).toBeTruthy();
      for (const m of c.models) expect(MODELS[m], `${route} ${m}`).toBeTruthy();
    }
    expect(consistOf('??')).toBeNull();
  });
  it('keeps trains to their real lengths', () => {
    expect(consistOf('1').cars).toBe(10);
    expect(consistOf('7').cars).toBe(11);
    expect(consistOf('G').cars).toBe(5);
    expect(consistOf('FS').cars).toBe(2);
    for (const route of LINES.filter((l) => l !== 'S')) expect(consistOf(route).lengthM, route).toBeLessThan(190);
  });
});

describe('the cars of a drawn train', () => {
  it('lays them behind each other, front first, centred on the train', () => {
    const c = consistOf('1'), spans = carSpans(plan, 500, c);
    expect(spans).toHaveLength(10);
    for (const [front, back] of spans) expect(metres(front, back)).toBeCloseTo(c.carM - 1, 1);
    expect(spans[0][0].lat).toBeGreaterThan(spans[9][1].lat);
    expect((spans[0][0].lat + spans[9][1].lat) / 2).toBeCloseTo(alongPlan(plan, 500).lat, 6);
  });
  it('runs the track straight on past either end, so no car sits on another', () => {
    const spans = carSpans(plan, 0, consistOf('1'));
    for (const [front, back] of spans) expect(metres(front, back)).toBeGreaterThan(14);
    expect(metres(alongPlan(plan, -50), alongPlan(plan, 0))).toBeCloseTo(50, 1);
    expect(metres(alongPlan(plan, leg.len), alongPlan(plan, leg.len + 50))).toBeCloseTo(50, 1);
  });
});

describe('the side view', () => {
  it('draws every car with its own length and door count', () => {
    for (const [name, m] of Object.entries(MODELS)) {
      const svg = carSvg(name);
      expect(svg.match(/class="car-door"/g), name).toHaveLength(m.doors);
      expect(svg).toContain(`width="${m.ft}" height="13"`);
    }
    expect(carSvg('R999')).toBe('');
  });
});
