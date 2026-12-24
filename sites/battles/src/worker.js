// Serves the static pages with security headers. env.ASSETS is the static-assets binding.
// Every page is its own files: scripts, styles, fonts and pictures all come from this address, and nothing is fetched
// from anywhere else. The one inline script is the shared theme script in each page's head, allowed by its hash
// (packages/foundation/theme-hash.mjs; test/worker.test.mjs fails when the pages and this hash drift apart).
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'self' 'sha256-d1MPocpW1PMnDwX9h24HDS9G21OBIfItLdjxZWh/iHg=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
