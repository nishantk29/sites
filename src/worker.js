// games-home worker (assets binding, run_worker_first). The same behaviour is embedded in the deploy file by scripts/embed.mjs.
const HOME = 'https://gamenight.hatethespurs.com';

async function page(e, request, path, status) {
  const res = await e.ASSETS.fetch(new Request(new URL(path, request.url)));
  const headers = new Headers(res.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(res.body, { status, headers });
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
      return res;
    } catch (err) {
      try { return await page(e, r, '/error.html', 500); } catch (_) { return new Response('Something went wrong', { status: 500 }); }
    }
  }
};
