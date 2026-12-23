import { describe, expect, it } from 'vitest';
import { byPopularity } from '../src/shared/popular';
import type { Provider } from '../src/shared/types';

const p = (id: number, name: string, priority: number, ids?: number[]): Provider => ({ id, name, logo: null, priority, ...(ids ? { ids } : {}) });

describe('service order', () => {
  it('puts the big services ahead of TMDB priority, and keeps TMDB order for the rest', () => {
    // priorities as the live list sent them on 2026-12-22
    const live = [p(2782, 'Filmtap', 0), p(2149, 'CG TV STREAMING', 1), p(8, 'Netflix', 1), p(9, 'Amazon Prime Video', 2, [9, 119]), p(1899, 'HBO Max', 27), p(337, 'Disney Plus', 37)];
    expect(live.sort(byPopularity).map((x) => x.name)).toEqual(['Netflix', 'Amazon Prime Video', 'Disney Plus', 'HBO Max', 'Filmtap', 'CG TV STREAMING']);
  });
  it('matches a merged service by any of its ids', () => {
    expect([p(5, 'Other', 0), p(119, 'Prime Video', 9, [119, 9])].sort(byPopularity)[0]!.id).toBe(119);
  });
});
