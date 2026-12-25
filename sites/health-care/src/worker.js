// Serves the static pages with security headers. env.ASSETS is the static-assets binding.
// Everything a page needs comes from this address. style-src-attr is open because the charts set their widths in style
// attributes; the one inline script is the shared theme script, allowed by its hash (test/worker.test.mjs checks it).
const HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'; font-src 'self'; script-src 'self' 'sha256-d1MPocpW1PMnDwX9h24HDS9G21OBIfItLdjxZWh/iHg=' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
};
// The site is English only (owner, 2026-12-25). Addresses that once served a translation go to the same page in
// English; temporary (302), so a translation can come back to its old address.
const OLD_LANGUAGE = /^\/(?:es|de|zh-Hans|ar|hi)(?=\/|$)/;
export default {
  async fetch(request, env) {
    const old = new URL(request.url);
    if (OLD_LANGUAGE.test(old.pathname)) {
      old.pathname = old.pathname.replace(OLD_LANGUAGE, '') || '/';
      return new Response(null, { status: 302, headers: { ...HEADERS, location: old.href } });
    }
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
    return out;
  },
};
