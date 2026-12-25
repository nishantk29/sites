# Manuals

Type a brand or model, get the maker's own manual, saved under a clear file name like `Pioneer DJ DDJ-FLX4 - User manual (EN).pdf`. The pages are plain HTML and work with scripts off.

Live at https://manuals.hatethespurs.com (custom domain on the Worker; the workers.dev address is off).

## How it works

- `data/catalog/*.json` is the catalog: brand, model, aliases, category, a support page, and the maker's own PDF links. Every link is on the maker's own domain.
- `scripts/build-catalog.mjs` checks the data and writes `src/generated/catalog.js`. It refuses duplicates, non-https links and unknown document types.
- Files in `public/` are served without the Worker, so only the page itself counts toward the daily request limit (`docs/deploying.md`); `public/_headers` holds their security headers.
- `src/worker.js` serves the pages. Search is a plain GET form (`/search?q=`), so it works without JavaScript. A query that names one model or one brand exactly goes straight to that page; anything else lists matching brands, then models.
- Browsing: `/t/<type>` (device types, grouped in `src/groups.js`) and `/brands/<letter>`. Results can be narrowed by `type` and `brand` and are paged at 40. The drawings are strokes in `public/ink` (the pen, the drawings, the player); `npm run build-ink` writes their stills to `public/art`, and a test fails if they are stale.
- `/settings` holds the light or dark choice (Automatic, Light, Dark). Saving sets or clears the family `theme` cookie; the Worker reads it and writes `data-theme` on `<html>`. There is no header button and no inline script, so the Content-Security-Policy needs no hash.
- `/dl/<brand>/<model>/<doc>` (save) and `/v/<brand>/<model>/<doc>` (view in the browser) is the download. It looks the document up in the catalog, fetches the maker's PDF, checks it starts with `%PDF`, and streams it with `Content-Disposition` set to the clean name. The route takes no URL from the request, so it can't be used as an open proxy.
- If the maker's server refuses (a bot block, an error, an HTML page), the visitor gets a redirect to the maker's own file instead of an error. The reason is in the `x-manuals-fallback` header.
- We keep no library of files. Cloudflare's edge cache may hold a fetched file for up to a day so a second download is fast.

## File names

`src/lib/names.js` builds them: `Brand Model - Document type (LANG).pdf`. Path separators and reserved characters are removed, a repeated brand is dropped, length is capped, and the header carries an ASCII `filename=` and the real UTF-8 `filename*=`. The tests cover odd models and accented brands.

## Add or fix a manual

1. Add the entry to a file in `data/catalog/`. Use the maker's own PDF link.
2. `npm run verify` fetches every link the same way the download route does and reports dead or non-PDF links. `npm run verify:prune` removes them and stamps `checked` and `bytes` on the good ones.
3. `npm test` rebuilds the catalog and runs the tests.

## Dead links

Makers move their PDFs. `.github/workflows/manuals-links.yml` runs every Monday (and by hand from the Actions tab): `node scripts/verify.mjs --prune-dead` removes only the links a maker answers 404 or 410 for, twice, and opens a pull request that lists each one. A refusal, a timeout or a bot wall is listed but kept. If more than a fifth of the links fail, the run changes nothing, because that is a blocked runner and not a dead catalog. The job needs the repository setting that lets Actions open pull requests.

## Commands

```sh
npm test            # build the catalog, run the unit tests (no network)
npm run dev         # wrangler dev on http://localhost:8788
npm run verify      # network: check every catalog link
npm run e2e         # browser layout checks: start `npm run dev` first (BASE_URL and CHROME_PATH override the defaults)
```

## The bigger library (in progress)

`import/` turns free archive listings into one entry per product, with its manuals together. Each source is one adapter in `import/adapters/`; `import/clean.mjs` reads brand, model, device type and kind from a title and drops what it cannot place; `import/group.mjs` merges copies and takes the brands in `import/brands.mjs` order. We link to each archive and copy nothing. Tech is indexed here and furniture comes from makers through `data/catalog` (none added yet); cars, tools and toys are sent to the best place for them (`bestPlace` in `src/lib/elsewhere.js`). `src/lib/elsewhere.js` lists the other places to search, and sends IKEA searches to archives that hold its instructions.

Timed on 2026-12-22 (`import/sample/reading-time.json`): the Internet Archive reader showed a first page in about 10 seconds on a phone slowed to 1.6 Mbit/s, for files from 1 MB to 60 MB; one scan with very large pages took 20 seconds. The archive's picture of page one (`reading().firstPageUrl`) appeared in 1.2 to 4.2 seconds on the same slowed phone and 0.8 to 1.4 unslowed (`first-page-time.json`), so the reading page should show it while the reader loads.

`src/lib/ai-search.js` (sentence to brand and type on Workers AI, capped, with plain search as the fallback), `src/lib/reader.js` (what the reading page needs) and `src/lib/live.js` (real Internet Archive results for fields we do not index) are tested with stand-ins only: no AI binding or shared usage counter is set up.

Not done: the Internet Archive adapter has not run against the live API, accuracy has not been measured on a real sample, nothing writes to a database yet, and no page uses any of this.

## Not done yet

- Coverage is a seed catalog, not "every device". Models the catalog doesn't have link out to an Internet Archive search and a web search.
- No installable PWA yet (the repo's usual offline setup).

## Misses

When a search finds nothing, the Worker asks Notice Facile (free API, no key) and links out to its pages for exact model matches only, labelled as not checked by us. Nothing from Notice Facile is fetched or served. Results are cached at the edge for a day because the API takes about 4 seconds.

### The library's state (2026-12-22)
The D1 database `manuals-library` exists, is bound in `wrangler.jsonc` and holds 26,138 rows (25,797 products, 16 brands, 11 MB). The sync stays off until the site is approved: then give `CLOUDFLARE_API_TOKEN` permission to edit D1 if it lacks it, set the repository variable `MANUALS_SYNC` to `on`, and run "Sync the Manuals library" once a day until it adds nothing.

Car searches use the carmaker's own page and, at search time, whatever the Internet Archive really returns. The NHTSA make and model list is not used.
