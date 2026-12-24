// Serves the static directory with security headers. env.ASSETS is the static-assets binding.
const HEADERS = {
  // Cloudflare Web Analytics is injected at the zone edge, so its script and beacon are allowed.
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'self' 'sha256-nBZ5x21bWFKRuVnnhr8a4NrU4HRn3HWS+IgM49Bf+2E=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com https://manuals.hatethespurs.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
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
