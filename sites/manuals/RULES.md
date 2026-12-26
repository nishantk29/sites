# Manuals rules

- A download comes from the catalog only. The `/dl/` route never fetches a URL taken from the request.
- A file is sent only if the maker answers 200, the size is under 150 MB and the body starts with `%PDF-`. Otherwise the visitor is sent to the maker's own page.
- We keep no library of files. Cloudflare's edge cache may hold a copy for 24 hours at most.
- The weekly job removes a link only when the maker answers 404 or 410 twice. Anything else is reported and kept.
- Light and dark follow the device unless the visitor picks one on `/settings`.
- File names follow `Brand Model - Document type (LANG).pdf`, with characters that break file systems removed.
- Search needs every word to match. A model written `DDJ-FLX4`, `ddj flx4` or `DDJFLX4` is the same model.
- A brand and a kind of device (`samsung tv`, `washing machine`) goes to that page of manuals, when there is one. Any other word in the search and it is searched as typed.
- Add a manual by editing `data/catalog/*.json`, then run `npm run verify` and `npm test`.
