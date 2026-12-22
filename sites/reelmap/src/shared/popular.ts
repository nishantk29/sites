import { providerIds, type Provider } from './types';

// The services most people here pay for, first. TMDB's own priority is one list for the whole world, which put services most
// visitors have never heard of ahead of Disney Plus and Max in the first tiles.
const FIRST = [8, 9, 337, 1899, 350, 15, 531, 386, 283, 11, 73, 300];

const rank = (p: Provider) => {
  const i = FIRST.findIndex((id) => providerIds(p).includes(id));
  return i >= 0 ? i : FIRST.length + (p.priority ?? 999);
};

export const byPopularity = (a: Provider, b: Provider) => rank(a) - rank(b) || a.name.localeCompare(b.name);
