import { describe, expect, it } from 'vitest';
import { fit, moves } from '../src/client/letters';

const wide = (c: string, size: number) => (c === ' ' ? 0.25 : 0.5) * size;
const row = (text: string) => moves([], fit(text, 1000, 100, wide), 1000, true);

describe('letters on the cinema sign', () => {
  it('centres a short line at full size and shrinks a long one to fit', () => {
    const short = fit('CANADA', 1000, 100, wide);
    expect(short[0]!.size).toBe(100);
    const end = short[5]!.x + 50 + 3.5;
    expect(short[0]!.x).toBeCloseTo(1000 - end, 5);
    const long = fit('THE BRITISH VIRGIN ISLANDS AND MORE', 1000, 100, wide);
    expect(long[0]!.size).toBeLessThan(100);
    expect(long[0]!.x).toBeGreaterThanOrEqual(39);
  });
  it('keeps the letters already hanging and brings only the new one in', () => {
    const out = moves(row('FEVE'), fit('FEVER', 1000, 100, wide), 1000);
    expect(out.filter((l) => l.leaving)).toHaveLength(0);
    expect(out.filter((l) => l.from > 1000).map((l) => l.char)).toEqual(['R']);
  });
  it('pulls the old letters off to the left as the new ones arrive from the right', () => {
    const out = moves(row('CANADA'), fit('JAPAN', 1000, 100, wide), 1000);
    expect(out.filter((l) => l.leaving).every((l) => l.to < 0)).toBe(true);
    expect(out.filter((l) => !l.leaving).map((l) => l.char).join('')).toBe('JAPAN');
    expect(out.every((l) => l.wait >= 0 && l.wait < 1)).toBe(true);
  });
  it('starts a new move from where a letter is, not from where it was going', () => {
    const half = moves(row('AB'), fit('ABCD', 1000, 100, wide), 1000);
    const next = moves(half, fit('ABCDE', 1000, 100, wide), 1000, false, 0);
    expect(next[0]!.from).toBeCloseTo(half[0]!.from, 5);
  });
  it('never lets one letter pass another that stays', () => {
    const out = moves(row('ON YOUR SERVICES'), fit('ON NETFLIX', 1000, 100, wide), 1000);
    const at = (l: (typeof out)[number], p: number) => l.from + (l.to - l.from) * (1 - (1 - Math.max(0, Math.min(1, (p - l.wait) / (1 - l.wait)))) ** 3);
    const stay = out.filter((l) => !l.leaving), gone = out.filter((l) => l.leaving);
    for (let p = 0; p <= 1; p += 0.05) {
      for (let i = 1; i < stay.length; i++) expect(at(stay[i]!, p)).toBeGreaterThan(at(stay[i - 1]!, p));
      for (const l of gone) expect(at(l, p)).toBeGreaterThan(at(stay[2]!, p));
    }
  });
  it('takes a letter that was still arriving right off the sign', () => {
    const arriving = moves(row('AB'), fit('CD', 1000, 100, wide), 1000);
    const out = moves(arriving, fit('EF', 1000, 100, wide), 1000, false, 0);
    expect(out.filter((l) => l.leaving).every((l) => l.to < -50)).toBe(true);
  });
  it('takes an empty line', () => expect(moves(row('AB'), fit('', 1000, 100, wide), 1000).every((l) => l.leaving)).toBe(true));
});
