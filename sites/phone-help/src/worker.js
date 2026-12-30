// Answers the two addresses the page sends questions to; every other file is served without running this (wrangler.jsonc), with
// the headers in public/_headers. A finished question goes to /api/meaning (src/meaning.js) and its cleaned words to /api/asked
// (src/asked.js), and nowhere else.
import { answer, meaning, refuse, unpack } from './meaning.js';
import { keep } from './asked.js';
import learned from './meaning.json' with { type: 'json' };
import concepts from '../public/data/concepts.json' with { type: 'json' };
import { NAMED, setConcepts } from '../public/js/search.js';
import languages from '../public/lang/languages.json' with { type: 'json' };

setConcepts(concepts); // so that a call for help is recognised here too
const table = unpack(learned), langs = languages.map((l) => l.code);
async function asked(request, env) {
  const no = await refuse(request, env);
  if (no) return answer(no);
  try { return answer(await keep(env.DB, await request.json(), { names: [...table.names, ...Object.keys(NAMED)], langs }) ? 201 : 200); } catch { return answer(503); }
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/meaning') return meaning(request, env, table);
    if (pathname === '/api/asked') return asked(request, env);
    return env.ASSETS.fetch(request);
  },
};
