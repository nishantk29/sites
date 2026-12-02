// games-home worker (assets binding, run_worker_first). The same behaviour is embedded in the deploy file by scripts/embed.mjs.
const HOME = 'https://gamenight.hatethespurs.com';
// Same set as SECURITY_HEADERS in scripts/embed.mjs (test/worker.test.js checks both builds). Nothing frames the hub.
const SEC = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "frame-ancestors 'none'",
};

function secure(res, status = res.status, extra = {}) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries({ ...SEC, ...extra })) headers.set(k, v);
  return new Response(res.body, { status, headers });
}

async function page(e, request, path, status) {
  const res = await e.ASSETS.fetch(new Request(new URL(path, request.url)));
  return secure(res, status, { 'cache-control': 'no-cache' });
}

export default {
  async fetch(r, e) {
    try {
      const url = new URL(r.url);
      if (url.hostname === 'games.hatethespurs.com') {
        return Response.redirect(HOME + url.pathname + url.search, 301);
      }
      const res = await e.ASSETS.fetch(r);
      if (res.status === 404) return await page(e, r, '/404.html', 404);
      return secure(res);
    } catch (err) {
      try { return await page(e, r, '/error.html', 500); } catch (_) { return new Response('Something went wrong', { status: 500, headers: SEC }); }
    }
  }
};
