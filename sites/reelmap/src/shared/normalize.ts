/**
 * Turns raw TMDB v3 JSON into the compact shapes the client uses.
 * The Worker runs this on live data and the preview mode runs it on fixtures,
 * so both paths share one code path.
 */
import { providerIds, type MediaType, OfferType, Provider, Region, RegionOffers, SearchItem, TitleDetail } from './types';

type Json = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {});
const path = (v: unknown): string | null => {
  const s = str(v);
  return s.startsWith('/') && s.length < 200 ? s : null;
};
const yearOf = (date: unknown): string | null => {
  const m = /^(\d{4})/.exec(str(date));
  return m ? m[1]! : null;
};

export function normalizeSearch(raw: unknown): SearchItem[] {
  const out: SearchItem[] = [];
  for (const r of arr(obj(raw).results)) {
    const o = obj(r);
    const type = o.media_type;
    if (type !== 'movie' && type !== 'tv') continue; // drops people and anything else
    const id = num(o.id);
    if (!id) continue;
    out.push({
      id,
      type,
      title: str(type === 'movie' ? o.title : o.name) || str(o.original_title ?? o.original_name) || 'Untitled',
      year: yearOf(type === 'movie' ? o.release_date : o.first_air_date),
      poster: path(o.poster_path),
      overview: str(o.overview),
    });
  }
  return out;
}

/** TMDB key in watch/providers payloads mapped to our offer types. */
const OFFER_KEYS: Record<string, OfferType> = {
  flatrate: 'stream',
  free: 'free',
  ads: 'ads',
  rent: 'rent',
  buy: 'buy',
};

export function normalizeProviderRef(raw: unknown): Provider | null {
  const o = obj(raw);
  const id = num(o.provider_id);
  const name = str(o.provider_name).trim();
  if (!id || !name) return null;
  const p: Provider = { id, name, logo: path(o.logo_path) };
  const prio = num(o.display_priority);
  if (prio !== null) p.priority = prio;
  return p;
}

/** Same real service: TMDB sometimes lists one service under several ids (Prime Video is 9 and 119). */
const serviceKey = (name: string): string => {
  const k = name.trim().toLowerCase().replace(/\s+/g, ' ');
  // Spelling variants of one service (TMDB lists Disney+ as 122 and Disney Plus as 337).
  return k === 'disney+' ? 'disney plus' : k;
};

/**
 * Collapses providers with the same name into one entry. The lowest id wins and `ids` keeps all of them,
 * so a service saved under either id still matches. Distinct names (Amazon Video, "... with Ads",
 * "... Amazon Channel") are never merged. Keeps the first-seen order of the winners.
 */
export function mergeProviders(list: readonly Provider[]): Provider[] {
  const groups = new Map<string, Provider[]>();
  for (const p of list) {
    const k = serviceKey(p.name);
    const g = groups.get(k);
    if (g) g.push(p);
    else groups.set(k, [p]);
  }
  return [...groups.values()].map((g) => {
    if (g.length === 1 && !g[0]!.ids) return g[0]!;
    const ids = [...new Set(g.flatMap(providerIds))].sort((a, b) => a - b);
    const best = g.reduce((a, b) => ((b.priority ?? 999) < (a.priority ?? 999) ? b : a));
    const merged: Provider = { id: ids[0]!, name: best.name.trim(), logo: best.logo ?? g.find((p) => p.logo)?.logo ?? null };
    if (best.priority !== undefined) merged.priority = best.priority;
    if (ids.length > 1) merged.ids = ids;
    return merged;
  });
}

export function normalizeWatchProviders(raw: unknown): { providers: Record<string, Provider>; regions: RegionOffers[] } {
  const results = obj(obj(raw).results);
  const seen = new Map<number, Provider>();
  const parsed: { cc: string; link: string; offers: [OfferType, number[]][] }[] = [];
  for (const cc of Object.keys(results).sort()) {
    if (!/^[A-Z]{2}$/.test(cc)) continue;
    const r = obj(results[cc]);
    const offers: [OfferType, number[]][] = [];
    for (const [key, type] of Object.entries(OFFER_KEYS)) {
      const ids: number[] = [];
      for (const pr of arr(r[key])) {
        const p = normalizeProviderRef(pr);
        if (!p) continue;
        if (!seen.has(p.id)) seen.set(p.id, { id: p.id, name: p.name, logo: p.logo });
        if (!ids.includes(p.id)) ids.push(p.id);
      }
      if (ids.length) offers.push([type, ids]);
    }
    if (offers.length) parsed.push({ cc, link: str(r.link), offers });
  }
  const providers: Record<string, Provider> = {};
  const canon = new Map<number, number>();
  for (const m of mergeProviders([...seen.values()])) {
    providers[m.id] = m;
    for (const id of providerIds(m)) canon.set(id, m.id);
  }
  const regions: RegionOffers[] = parsed.map(({ cc, link, offers }) => {
    const out: RegionOffers['offers'] = {};
    for (const [type, ids] of offers) out[type] = [...new Set(ids.map((id) => canon.get(id)!))];
    return { cc, link: /^https:\/\/www\.themoviedb\.org\//.test(link) ? link : null, offers: out };
  });
  return { providers, regions };
}

export function normalizeTitle(raw: unknown, type: MediaType): TitleDetail {
  const o = obj(raw);
  const isMovie = type === 'movie';
  const runtimes = arr(o.episode_run_time).map(num).filter((n): n is number => n !== null);
  const { providers, regions } = normalizeWatchProviders(o['watch/providers']);
  return {
    id: num(o.id) ?? 0,
    type,
    title: str(isMovie ? o.title : o.name) || 'Untitled',
    year: yearOf(isMovie ? o.release_date : o.first_air_date),
    runtime: isMovie ? num(o.runtime) || null : runtimes[0] ?? null,
    seasons: isMovie ? null : num(o.number_of_seasons),
    episodes: isMovie ? null : num(o.number_of_episodes),
    genres: arr(o.genres).map((g) => str(obj(g).name)).filter(Boolean),
    overview: str(o.overview),
    tagline: str(o.tagline),
    poster: path(o.poster_path),
    backdrop: path(o.backdrop_path),
    providers,
    regions,
  };
}

export function normalizeRegions(raw: unknown): Region[] {
  return arr(obj(raw).results)
    .map((r) => {
      const o = obj(r);
      return { cc: str(o.iso_3166_1).toUpperCase(), name: str(o.english_name) || str(o.native_name) };
    })
    .filter((r) => /^[A-Z]{2}$/.test(r.cc) && r.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Merges one or more provider-list payloads, same-name ids merged, ordered by priority then name. */
export function normalizeProviderList(...raws: unknown[]): Provider[] {
  const all: Provider[] = [];
  for (const raw of raws) {
    for (const r of arr(obj(raw).results)) {
      const p = normalizeProviderRef(r);
      if (p) all.push(p);
    }
  }
  return mergeProviders(all).sort((a, b) => (a.priority ?? 999) - (b.priority ?? 999) || a.name.localeCompare(b.name));
}
