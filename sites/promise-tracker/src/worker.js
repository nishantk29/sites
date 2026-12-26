// Cloudflare Worker entry. Politician files come from the generated registry; data/checks.json holds the result of the
// last record check (scripts/check-records.mjs) and decides what the public pages show.
import { politicians } from './generated/registry.js';
import checks from '../data/checks.json';
import guide from './generated/guide.js';
import { createApp } from './app.js';
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

const app = createApp(politicians, { checks, guide });

const isReview = (request) => {
  const { hostname, pathname } = new URL(request.url);
  return hostname === 'receipts.hatethespurs.com' && /^\/review($|[./])/.test(pathname);
};

export default {
  // A page load on an old address goes to the new name-matching address (packages/hosts). The private review page is
  // not forwarded: its Cloudflare Access sign-in is set up for the receipts address, and would refuse the new one.
  fetch: (request, env, ctx) => (isReview(request) ? null : redirectOldHost(request)) ?? app.fetch(request, env, ctx),
  scheduled: (event, env, ctx) => app.scheduled(event, env, ctx),
};
