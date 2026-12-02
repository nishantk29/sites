# Deploying Game Night

The hub is one Cloudflare Worker named `games-home` (see `wrangler.jsonc`). It has no bindings beyond static assets, no Durable Objects and no migrations.

## With Wrangler

```sh
npm test
npx wrangler deploy
```

Wrangler needs a Cloudflare API token with Workers edit access (`CLOUDFLARE_API_TOKEN`, plus `CLOUDFLARE_ACCOUNT_ID` if the token can see more than one account).

## Test-gated API deploy file

```sh
npm run build-deploy -- /tmp/deploy-games-home.js
```

`scripts/build-deploy.mjs` writes one async function that uploads the Worker through the Cloudflare API. The function expects a runner that provides `cloudflare.request` and `accountId`. The script refuses to write anything when:

- any test in `test/*.test.js` fails (there is no flag to skip the gate),
- the `VERSION` in `public/sw.js` does not match the content hash of `public/`,
- `wrangler.jsonc` is not named `games-home`, or does not set `workers_dev` and `preview_urls` to explicit booleans.

The function PUTs the Worker module, then POSTs the workers.dev subdomain settings exactly as `wrangler.jsonc` declares them.

## Gotchas

- **Two copies of the routing.** The deploy file does not use the assets binding. `scripts/embed.mjs` inlines every file of `public/` as base64 into a single module, with the same behavior as `src/worker.js`: the `games.hatethespurs.com` 301, `404.html` for unknown paths, and `error.html` on a throw. If you change one, change the other. `test/worker.test.js` runs the same routing tests against both.
- **workers.dev settings are never guessed.** `workers_dev` and `preview_urls` in `wrangler.jsonc` must match the live Worker. `test/deploy-workersdev.test.js` pins them, so turning one off is a deliberate two-file change.
- **Service worker version.** `public/sw.js` holds `VERSION`, a hash of every precached file, so installed PWAs pick up new files. Any change under `public/` makes it stale and blocks the deploy file. Recompute it with `computeVersion()` in `scripts/sw-version.mjs`, which uses the same algorithm as the generator. Update both `VERSION` and the `PRECACHE` list if files were added.
- **Caching in the deploy file.** HTML, `sw.js` and the manifest are served `no-cache`. Other files get `max-age=300`. The 404 and error pages are always `no-cache`.

## Domains

- `gamenight.hatethespurs.com` is the canonical custom domain for the Worker.
- `games.hatethespurs.com` is routed to the same Worker, which 301-redirects it to the canonical domain with the path and query intact.
