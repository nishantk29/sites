// Cloudflare Worker entry. Politician promise files come from the generated
// registry. The official roster, votes and bills are generated alongside
// (`npm run build`) and loaded per request from static assets so a free-plan
// isolate does not parse the full legislation corpus on every page.
import { politicians, seats } from './generated/registry.js';
import { rosterPeople } from './generated/roster-people.js';
import { rosterSeats } from './generated/roster-seats.js';
import zctaCd from './generated/nyc-zcta-cd.json';
import boroughs from '../data/geo/nyc-boroughs.json';
import zips from '../data/geo/nyc-zips.json';
import { createApp } from './app.js';

const app = createApp(politicians, { seats, zips, boroughs, rosterPeople, rosterSeats, zctaCd });

export default {
  fetch: (request, env, ctx) => app.fetch(request, env, ctx),
  scheduled: (event, env, ctx) => app.scheduled(event, env, ctx),
};
