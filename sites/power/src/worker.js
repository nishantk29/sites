// Serves the static pages with security headers. env.ASSETS is the static-assets binding.
// script-src has 'self' because the cost page loads /js/app.js; connect-src 'self' lets it read /data/inputs.json.
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src 'self' 'sha256-nBZ5x21bWFKRuVnnhr8a4NrU4HRn3HWS+IgM49Bf+2E=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
export default {
  async fetch(request, env) {
    // The Prices page is gone; prices now sit on the home page. Temporary (302), so the address can be used again.
    const url = new URL(request.url);
    if (/^\/prices(\/(index\.html)?)?$/.test(url.pathname)) {
      return new Response(null, { status: 302, headers: { ...HEADERS, location: new URL('/', url).href } });
    }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
