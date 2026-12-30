// Only /feedback runs this; every other file is served without it (wrangler.jsonc), with the headers in public/_headers.
import { feedback } from './feedback.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/feedback' || pathname === '/feedback/') return feedback(request, env);
    return env.ASSETS.fetch(request);
  },
};
