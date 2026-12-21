# Making this page the front door (runbook, not run)

Goal: hatethespurs.com shows this page, and sites.hatethespurs.com redirects to it. Nothing here has been run. Each step needs Nishant's yes.

## Before
1. Preview the page on its workers.dev address and at 390 px and desktop width. Nishant signs off.
2. Check the zone's DNS for the bare domain and for mail. Note every MX, SPF, DKIM and DMARC record. None of them change.

## Switch the root route (needs a yes)
1. Add the route to `wrangler.jsonc`, for the apex only:
   `"routes": [{ "pattern": "hatethespurs.com", "custom_domain": true }]`
   Remove the "no route" comment and change `test/front-page.test.mjs` in the same PR, so the test matches the new state.
2. Deploy with `npx wrangler deploy` from this folder, and only when Nishant asks.
3. Check the apex in a browser, then in a private window.

## Retire sites.hatethespurs.com
1. Add a Cloudflare redirect rule for `sites.hatethespurs.com/*` to `https://hatethespurs.com/`, status 301. Keep the old sites-hub Worker running until the redirect has been checked.
2. Once the redirect works, remove the sites-hub Worker from Cloudflare, then remove the `sites/sites-hub` folder from the repo by PR.

## Rollback
- Remove the `routes` entry and redeploy. The workers.dev address keeps working throughout.
- Disable the redirect rule to bring sites.hatethespurs.com back.
