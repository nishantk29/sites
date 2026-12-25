// Serves the pages with security headers. env.ASSETS is the static-assets binding.
// Everything comes from this address and nothing typed here is sent anywhere. The one inline script is the shared theme script,
// allowed by its hash (test/worker.test.mjs fails when page and hash drift apart). Styles may be inline because the drawings
// carry their own colours. The microphone is allowed for this page only, so a question can be spoken.
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; script-src 'self' 'sha256-d1MPocpW1PMnDwX9h24HDS9G21OBIfItLdjxZWh/iHg=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(self), geolocation=()',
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
