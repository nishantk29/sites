// Cloudflare Worker entry. All politician and seat data comes from the
// generated registry (npm run build); there are no per-politician code paths.
import { politicians, seats } from './generated/registry.js';
import boroughs from '../data/geo/nyc-boroughs.json';
import zips from '../data/geo/nyc-zips.json';
import { createApp } from './app.js';

const app = createApp(politicians, { seats, zips, boroughs });

export default {
  fetch: (request, env, ctx) => app.fetch(request, env, ctx),
  scheduled: (event, env, ctx) => app.scheduled(event, env, ctx),
};
