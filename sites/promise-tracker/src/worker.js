// Cloudflare Worker entry. Politician promise files come from the generated
// registry. The official roster, votes and bills are generated alongside
// (`npm run build`) and loaded per request from static assets so a free-plan
// isolate does not parse the full legislation corpus on every page.
import { politicians, seats } from './generated/registry.js';
import { rosterPeople } from './generated/roster-people.js';
import { rosterSeats } from './generated/roster-seats.js';
import zctaCd from './generated/nyc-zcta-cd.json';
import zips from '../data/geo/nyc-zips.json';
import { createApp } from './app.js';
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

const app = createApp(politicians, { seats, zips, rosterPeople, rosterSeats, zctaCd });

export default {
  // A page load on an old address goes to the new name-matching address (packages/hosts).
  fetch: (request, env, ctx) => redirectOldHost(request) ?? app.fetch(request, env, ctx),
  scheduled: (event, env, ctx) => app.scheduled(event, env, ctx),
};
