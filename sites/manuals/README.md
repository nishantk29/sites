# Manuals

Find a device's official manual and download the PDF under a clean file name, like `Pioneer DJ DDJ-FLX4 - User manual (EN).pdf`. No ads, no sign-up, no AI, no JavaScript on the page.

Live at https://manuals.hatethespurs.com (custom domain on the Worker; the workers.dev address is off).

## How it works

- `data/catalog/*.json` is the catalog: brand, model, aliases, category, a support page, and the maker's own PDF links. Every link is on the maker's own domain.
- `scripts/build-catalog.mjs` checks the data and writes `src/generated/catalog.js`. It refuses duplicates, non-https links and unknown document types.
- `src/worker.js` serves the pages. Search is a plain GET form (`/search?q=`), so it works without JavaScript.
- `/dl/<brand>/<model>/<doc>` (save) and `/v/<brand>/<model>/<doc>` (view in the browser) is the download. It looks the document up in the catalog, fetches the maker's PDF, checks it starts with `%PDF`, and streams it with `Content-Disposition` set to the clean name. The route takes no URL from the request, so it can't be used as an open proxy.
- If the maker's server refuses (a bot block, an error, an HTML page), the visitor gets a redirect to the maker's own file instead of an error. The reason is in the `x-manuals-fallback` header.
- Nothing is stored. Cloudflare's edge cache keeps a fetched file for a day so a second download is fast.

## File names

`src/lib/names.js` builds them: `Brand Model - Document type (LANG).pdf`. Path separators and reserved characters are removed, a repeated brand is dropped, length is capped, and the header carries an ASCII `filename=` and the real UTF-8 `filename*=`. The tests cover odd models and accented brands.

## Add or fix a manual

1. Add the entry to a file in `data/catalog/`. Use the maker's own PDF link.
2. `npm run verify` fetches every link the same way the download route does and reports dead or non-PDF links. `npm run verify:prune` removes them and stamps `checked` and `bytes` on the good ones.
3. `npm test` rebuilds the catalog and runs the tests.

## Commands

```sh
npm test            # build the catalog, run the unit tests (no network)
npm run dev         # wrangler dev on http://localhost:8788
npm run verify      # network: check every catalog link
```

## Not done yet

- Coverage is a seed catalog, not "every device". Models the catalog doesn't have link out to an Internet Archive search and a web search.
- No installable PWA yet (the repo's usual offline setup).

## Misses

When a search finds nothing, the Worker asks Notice Facile (free API, no key) and links out to its pages for exact model matches only, labelled as not checked by us. Nothing from Notice Facile is fetched or served. Results are cached at the edge for a day because the API takes about 4 seconds.
