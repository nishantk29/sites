import { describe, expect, it } from 'vitest';
import { otherServices, pickWatch } from '../src/shared/pick';
import type { Provider, RegionOffers } from '../src/shared/types';

const providers: Record<string, Provider> = {
  8: { id: 8, name: 'Netflix', logo: null },
  9: { id: 9, name: 'Prime Video', logo: null, ids: [9, 119] },
  2: { id: 2, name: 'Apple TV Store', logo: null },
  300: { id: 300, name: 'Pluto TV', logo: null },
};
const regions: RegionOffers[] = [
  { cc: 'DE', link: null, offers: { stream: [8], rent: [2] } },
  { cc: 'JP', link: null, offers: { stream: [8] } },
  { cc: 'GB', link: null, offers: { stream: [9], rent: [2] } },
  { cc: 'US', link: null, offers: { ads: [300], buy: [2], rent: [9] } },
  { cc: 'ZA', link: null, offers: { stream: [9] } },
];
const detail = { regions, providers };
const ctx = (mine: number[], home: string | null = null, preferred: string | null = null) => ({ mine: new Set(mine), home, preferred });

describe('pickWatch', () => {
  it('picks your service in the best-known VPN country', () => {
    const [p] = pickWatch(detail, ctx([8]));
    expect(p).toMatchObject({ cc: 'DE', type: 'stream', needsVpn: true, countries: ['DE', 'JP'] });
    expect(p!.provider.id).toBe(8);
  });

  it('prefers the country you are in, with no VPN step', () => {
    const [p] = pickWatch(detail, ctx([8], 'JP'));
    expect(p).toMatchObject({ cc: 'JP', needsVpn: false });
  });

  it('then the country you last chose', () => {
    expect(pickWatch(detail, ctx([8], 'US', 'JP'))[0]).toMatchObject({ cc: 'JP', needsVpn: true });
  });

  it('never counts rent or buy as your subscription', () => {
    expect(pickWatch(detail, ctx([2]))).toEqual([]);
    expect(pickWatch(detail, ctx([9], 'US'))[0]).toMatchObject({ cc: 'GB', type: 'stream' });
  });

  it('lists one entry per service: no VPN first, then stream before with ads', () => {
    const picks = pickWatch(detail, ctx([8, 9, 300], 'GB'));
    expect(picks.map((p) => [p.provider.id, p.cc])).toEqual([[9, 'GB'], [8, 'DE'], [300, 'US']]);
  });

  it('a service saved under a merged id still counts', () => {
    expect(pickWatch(detail, ctx([119]))[0]!.provider.id).toBe(9);
  });

  it('is empty with no services, none that match, or no regions', () => {
    expect(pickWatch(detail, ctx([]))).toEqual([]);
    expect(pickWatch(detail, ctx([999]))).toEqual([]);
    expect(pickWatch({ regions: [], providers }, ctx([8]))).toEqual([]);
  });
});

describe('otherServices', () => {
  it('lists subscription services that are not yours, most countries first', () => {
    expect(otherServices(detail, ctx([300])).map((p) => p.provider.id)).toEqual([8, 9]);
    expect(otherServices(detail, ctx([])).map((p) => p.provider.id)).toEqual([8, 9, 300]);
    expect(otherServices(detail, ctx([8, 9, 300]))).toEqual([]);
  });
});
