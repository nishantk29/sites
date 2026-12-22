/**
 * Picks where to watch a title with the services you pay for. Pure, so it is unit tested directly.
 *
 * Only offers that a subscription covers count (stream, free, with ads); rent and buy are never "your service".
 * Order: a service that has it in the country you are in (no VPN switch), then your saved country, then a fixed
 * list of countries most VPNs carry, then the rest by code.
 */
import { isMineProvider, type OfferType, type Provider, type TitleDetail } from './types';

export const INCLUDED: readonly OfferType[] = ['stream', 'free', 'ads'];

/** Countries most VPN apps list, roughly by how many servers they have there. */
export const VPN_COUNTRIES: readonly string[] = ['US', 'GB', 'CA', 'AU', 'DE', 'FR', 'NL', 'JP', 'IE', 'SE', 'ES', 'IT', 'CH', 'SG', 'BR', 'MX', 'IN', 'KR'];

export interface WatchPick {
  provider: Provider;
  /** The country to watch from. */
  cc: string;
  type: OfferType;
  /** False when cc is the country you are in. */
  needsVpn: boolean;
  /** Every country where this service has the title in your subscription, best first. */
  countries: string[];
}

export interface PickContext {
  /** Saved TMDB provider ids. */
  mine: ReadonlySet<number>;
  /** The country the visitor is in, when known. */
  home: string | null;
  /** The country they last chose to watch from. */
  preferred: string | null;
}

function countryRank(cc: string, ctx: PickContext): number {
  if (cc === ctx.home) return -2;
  if (cc === ctx.preferred) return -1;
  const i = VPN_COUNTRIES.indexOf(cc);
  return i < 0 ? VPN_COUNTRIES.length : i;
}

/** One entry per service of yours that has the title, best first. Empty when none does. */
export function pickWatch(detail: Pick<TitleDetail, 'regions' | 'providers'>, ctx: PickContext): WatchPick[] {
  const byProvider = new Map<number, { provider: Provider; best: Map<string, number> }>();
  for (const region of detail.regions) {
    INCLUDED.forEach((type, typeRank) => {
      for (const pid of region.offers[type] ?? []) {
        const provider = detail.providers[pid];
        if (!provider || !isMineProvider(provider, ctx.mine)) continue;
        let e = byProvider.get(provider.id);
        if (!e) byProvider.set(provider.id, (e = { provider, best: new Map() }));
        const had = e.best.get(region.cc);
        if (had === undefined || typeRank < had) e.best.set(region.cc, typeRank);
      }
    });
  }
  const picks: WatchPick[] = [];
  for (const { provider, best } of byProvider.values()) {
    const countries = [...best.keys()].sort((a, b) => countryRank(a, ctx) - countryRank(b, ctx) || best.get(a)! - best.get(b)! || a.localeCompare(b));
    const cc = countries[0]!;
    picks.push({ provider, cc, type: INCLUDED[best.get(cc)!]!, needsVpn: cc !== ctx.home, countries });
  }
  const typeRank = (p: WatchPick) => INCLUDED.indexOf(p.type);
  return picks.sort(
    (a, b) => Number(a.needsVpn) - Number(b.needsVpn) || typeRank(a) - typeRank(b) || countryRank(a.cc, ctx) - countryRank(b.cc, ctx) || a.provider.name.localeCompare(b.provider.name),
  );
}

/** Services that are not yours but have the title in a subscription, most countries first. For "none of yours has it". */
export function otherServices(detail: Pick<TitleDetail, 'regions' | 'providers'>, ctx: PickContext, limit = 3): WatchPick[] {
  const all = new Set<number>();
  for (const p of Object.values(detail.providers)) for (const id of p.ids ?? [p.id]) all.add(id);
  return pickWatch(detail, { ...ctx, mine: all })
    .filter((p) => !isMineProvider(p.provider, ctx.mine))
    .sort((a, b) => b.countries.length - a.countries.length || a.provider.name.localeCompare(b.provider.name))
    .slice(0, limit);
}
