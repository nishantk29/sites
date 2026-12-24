// The tiled wall: the layout is pure geometry, so its promises are checked without a browser.
import { describe, it, expect } from 'vitest';
import { area, layTiles, seeded, signedDistance } from '../../public/wall/lay.js';

// A 24px-wide post in a 120 x 80 wall, at one sample a pixel.
const W = 120, H = 80, alpha = new Uint8Array(W * H);
for (let y = 15; y < 65; y++) for (let x = 48; x < 72; x++) alpha[y * W + x] = 255;
const wall = (seed) => layTiles({ w: W, h: H, d: signedDistance(alpha, W, H), scale: 1, size: 6, courses: [{ from: 0, to: H, size: 6, zone: 'view' }], random: seeded(seed) });

describe('tiled wall', () => {
  it('is laid the same way every time for the same station, and differently for another', () => {
    expect(wall('a')).toEqual(wall('a'));
    expect(wall('a')).not.toEqual(wall('b'));
  });
  it('covers the letters and the wall, leaving only joints', () => {
    const tiles = wall('a');
    const sum = (z) => tiles.filter((t) => z.includes(t.zone)).reduce((s, t) => s + area(t.poly), 0);
    expect(sum(['letter']) / (24 * 50)).toBeGreaterThan(0.88);
    expect(sum(['letter', 'halo', 'view']) / (W * H)).toBeGreaterThan(0.93);
  });
  it('keeps every piece a real shape, wound the same way', () => {
    for (const t of wall('a')) { expect(t.poly.length).toBeGreaterThanOrEqual(3); expect(area(t.poly)).toBeGreaterThan(0); }
  });
});
