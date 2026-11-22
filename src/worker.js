// Cloudflare Worker entry. All politician data comes from the generated
// registry (npm run build); there are no per-politician code paths.
import { politicians } from './generated/registry.js';
import { createApp } from './app.js';

const app = createApp(politicians);

export default {
  fetch: (request, env, ctx) => app.fetch(request, env, ctx),
  scheduled: (event, env, ctx) => app.scheduled(event, env, ctx),
};
