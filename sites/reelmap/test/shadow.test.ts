import { describe, expect, it } from 'vitest';
import world from '../src/client/world.json';
import { VPN_COUNTRIES } from '../src/shared/pick';

const shapes = world.shapes as Record<string, number[][]>;
const at = world.at as unknown as Record<string, [number, number]>;

/** A ring is a start point and then steps from it, in tenths of a degree. */
const corners = (ring: number[]) => {
  let x = 0;
  let y = 0;
  const out: [number, number][] = [];
  for (let i = 0; i < ring.length; i += 2) {
    x += ring[i]!;
    y += ring[i + 1]!;
    out.push([x / 10, y / 10]);
  }
  return out;
};

describe('the map behind the globe shadow', () => {
  it('has a place to turn to for every country a VPN step can name', () => {
    for (const cc of VPN_COUNTRIES) expect(at[cc], cc).toBeDefined();
  });

  it('keeps every outline on the globe and closed', () => {
    for (const [cc, rings] of Object.entries(shapes)) {
      for (const ring of rings) {
        const line = corners(ring);
        expect(line.at(-1), cc).toEqual(line[0]);
        for (const [lon, lat] of line) {
          expect(Math.abs(lon), cc).toBeLessThanOrEqual(180);
          expect(Math.abs(lat), cc).toBeLessThanOrEqual(90);
        }
      }
    }
  });

  it('puts the turning point near the country it belongs to', () => {
    for (const cc of VPN_COUNTRIES.filter((c) => shapes[c])) {
      const line = shapes[cc]!.flatMap(corners);
      const lons = line.map((c) => c[0]);
      const lats = line.map((c) => c[1]);
      const [lon, lat] = at[cc]!;
      expect(lon >= Math.min(...lons) && lon <= Math.max(...lons), cc).toBe(true);
      expect(lat >= Math.min(...lats) && lat <= Math.max(...lats), cc).toBe(true);
    }
  });
});
