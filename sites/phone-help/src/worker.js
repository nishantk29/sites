// Serves the pages with security headers. env.ASSETS is the static-assets binding.
// Everything comes from this address. A finished question goes to /api/meaning (src/meaning.js) and its cleaned words to /api/asked
// (src/asked.js), and nowhere else. The one inline script is the shared theme script,
// allowed by its hash (test/worker.test.mjs fails when page and hash drift apart). Styles may be inline because the drawings
// carry their own colours. The microphone is allowed for this page only, so a question can be spoken.
import { answer, meaning, refuse, unpack } from './meaning.js';
import { keep } from './asked.js';
import learned from './meaning.json' with { type: 'json' };
import concepts from '../public/data/concepts.json' with { type: 'json' };
import { setConcepts } from '../public/js/search.js';
import languages from '../public/lang/languages.json' with { type: 'json' };

setConcepts(concepts); // so that a call for help is recognised here too
const table = unpack(learned), langs = languages.map((l) => l.code);
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; script-src 'self' 'sha256-d1MPocpW1PMnDwX9h24HDS9G21OBIfItLdjxZWh/iHg=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(self), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
async function asked(request, env) {
  const no = await refuse(request, env);
  if (no) return answer(no);
  try { return answer(await keep(env.DB, await request.json(), { names: table.names, langs }) ? 201 : 200); } catch { return answer(503); }
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/meaning') return meaning(request, env, table);
    if (pathname === '/api/asked') return asked(request, env);
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
