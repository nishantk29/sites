import { describe, expect, it } from 'vitest';
import { mergeProviders, normalizeProviderList, normalizeRegions, normalizeSearch, normalizeTitle } from '../src/shared/normalize';
import { fixtureProviders, fixtureRegions, fixtureSearch, fixtureTitle } from '../src/fixtures';

describe('normalizeSearch', () => {
  it('keeps movies and tv, drops people', () => {
    const raw = {
      results: [
        { id: 1, media_type: 'movie', title: 'A', release_date: '2001-02-03', poster_path: '/a.jpg', overview: 'o' },
        { id: 2, media_type: 'person', name: 'P' },
        { id: 3, media_type: 'tv', name: 'B', first_air_date: '', poster_path: null },
      ],
    };
    expect(normalizeSearch(raw)).toEqual([
      { id: 1, type: 'movie', title: 'A', year: '2001', poster: '/a.jpg', overview: 'o' },
      { id: 3, type: 'tv', title: 'B', year: null, poster: null, overview: '' },
    ]);
  });
  it('drops the fictional person in fixtures', () => {
    const items = normalizeSearch(fixtureSearch('lantern'));
    expect(items.map((i) => i.title)).toEqual(['The Lantern Keepers']);
  });
  it('rejects non-path poster values', () => {
    const [item] = normalizeSearch({ results: [{ id: 1, media_type: 'movie', title: 'x', poster_path: 'https://evil/x.jpg' }] });
    expect(item!.poster).toBeNull();
  });
});

describe('normalizeTitle', () => {
  it('maps TMDB offer keys to our types and collects providers', () => {
    const t = normalizeTitle(
      {
        id: 7,
        title: 'T',
        release_date: '1999-01-01',
        runtime: 90,
        genres: [{ id: 1, name: 'Drama' }],
        'watch/providers': {
          results: {
            DE: { link: 'https://www.themoviedb.org/movie/7/watch?locale=DE', flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.png' }], rent: [{ provider_id: 2, provider_name: 'Apple TV Store' }] },
            xx: { flatrate: [{ provider_id: 8, provider_name: 'Netflix' }] },
            FR: { link: 'javascript:alert(1)', ads: [{ provider_id: 300, provider_name: 'Pluto TV' }] },
          },
        },
      },
      'movie',
    );
    expect(t.year).toBe('1999');
    expect(t.runtime).toBe(90);
    expect(t.genres).toEqual(['Drama']);
    expect(t.regions).toEqual([
      { cc: 'DE', link: 'https://www.themoviedb.org/movie/7/watch?locale=DE', offers: { stream: [8], rent: [2] } },
      { cc: 'FR', link: null, offers: { ads: [300] } },
    ]);
    expect(Object.keys(t.providers).sort()).toEqual(['2', '300', '8']);
  });
  it('reads tv seasons and episode runtime', () => {
    const t = normalizeTitle(fixtureTitle('tv', 900102), 'tv');
    expect(t.title).toBe('Saltwater Hymn');
    expect(t.seasons).toBe(3);
    expect(t.runtime).toBe(52);
    expect(t.regions.length).toBeGreaterThan(10);
  });
});

describe('lists', () => {
  it('normalizes regions sorted by name', () => {
    const r = normalizeRegions(fixtureRegions());
    expect(r[0]).toEqual({ cc: 'AR', name: 'Argentina' });
    expect(r.every((x) => /^[A-Z]{2}$/.test(x.cc))).toBe(true);
  });
  it('merges provider lists by id with the best priority', () => {
    const merged = normalizeProviderList(
      { results: [{ provider_id: 8, provider_name: 'Netflix', display_priority: 5 }] },
      { results: [{ provider_id: 8, provider_name: 'Netflix', display_priority: 1 }, { provider_id: 9, provider_name: 'Prime', display_priority: 2 }] },
    );
    expect(merged.map((p) => [p.id, p.priority])).toEqual([[8, 1], [9, 2]]);
    expect(normalizeProviderList(fixtureProviders()).length).toBeGreaterThan(10);
  });
});

describe('same service under several TMDB ids', () => {
  const ref = (id: number, name: string, extra: Record<string, unknown> = {}) => ({ provider_id: id, provider_name: name, logo_path: `/${id}.png`, ...extra });
  const raw = {
    id: 1,
    'watch/providers': {
      results: {
        US: { link: 'https://www.themoviedb.org/tv/1/watch?locale=US', flatrate: [ref(9, 'Amazon Prime Video')], buy: [ref(10, 'Amazon Video')], ads: [ref(2100, 'Amazon Prime Video with Ads')] },
        GB: { flatrate: [ref(119, 'amazon prime video '), ref(582, 'Paramount+ Amazon Channel')] },
        CA: { flatrate: [ref(9, 'Amazon Prime Video'), ref(119, 'Amazon Prime Video')] },
      },
    },
  };

  it('merges same-name ids into one provider with the lowest id and all ids', () => {
    const d = normalizeTitle(raw, 'tv');
    expect(d.providers['9']).toMatchObject({ id: 9, name: 'Amazon Prime Video', ids: [9, 119] });
    expect(d.providers['119']).toBeUndefined();
    const gb = d.regions.find((r) => r.cc === 'GB')!;
    expect(gb.offers.stream).toEqual([9, 582]);
    expect(d.regions.find((r) => r.cc === 'CA')!.offers.stream).toEqual([9]);
  });

  it('keeps the buy store, the ads tier and channel add-ons separate', () => {
    const d = normalizeTitle(raw, 'tv');
    expect(Object.keys(d.providers).sort((a, b) => +a - +b)).toEqual(['9', '10', '582', '2100']);
    expect(d.providers['10']!.ids).toBeUndefined();
  });

  it('merges a provider list the same way', () => {
    const list = normalizeProviderList({ results: [ref(119, 'Amazon Prime Video', { display_priority: 2 }), ref(10, 'Amazon Video', { display_priority: 5 })] }, { results: [ref(9, 'Amazon Prime Video', { display_priority: 7 })] });
    expect(list.map((p) => [p.id, p.name, p.ids])).toEqual([
      [9, 'Amazon Prime Video', [9, 119]],
      [10, 'Amazon Video', undefined],
    ]);
    expect(list[0]!.priority).toBe(2);
  });

  it('mergeProviders treats Disney+ and Disney Plus as one service', () => {
    const merged = mergeProviders([{ id: 122, name: 'Disney+', logo: null, priority: 5 }, { id: 337, name: 'Disney Plus', logo: '/d.png', priority: 3 }]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.ids).toEqual([122, 337]);
    expect(merged[0]!.name).toBe('Disney Plus');
  });

  it('mergeProviders folds a title provider into a list entry by name', () => {
    const merged = mergeProviders([{ id: 119, name: 'Amazon Prime Video', logo: null }, { id: 9, name: 'Amazon Prime Video', logo: '/a.png', ids: [9] }]);
    expect(merged).toEqual([{ id: 9, name: 'Amazon Prime Video', logo: '/a.png', ids: [9, 119] }]);
  });
});

describe('fixtures', () => {
  it('list Prime Video under two ids but show one provider with the union of countries', () => {
    const d = normalizeTitle(fixtureTitle('tv', 900102), 'tv');
    const prime = Object.values(d.providers).filter((p) => p.name === 'Amazon Prime Video');
    expect(prime).toHaveLength(1);
    expect(prime[0]!.ids).toEqual([9, 119]);
    expect(normalizeProviderList(fixtureProviders()).filter((p) => p.name === 'Amazon Prime Video')).toHaveLength(1);
  });
});
