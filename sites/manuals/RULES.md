# Manuals rules

- A download comes from the catalog only. The `/dl/` route never fetches a URL taken from the request.
- A file is sent only if the maker answers 200, the size is under 150 MB and the body starts with `%PDF-`. Otherwise the visitor is sent to the maker's own page.
- Nothing is stored. The edge cache keeps a copy for 24 hours at most.
- File names follow `Brand Model - Document type (LANG).pdf`, with characters that break file systems removed.
- Search needs every word to match. A model written `DDJ-FLX4`, `ddj flx4` or `DDJFLX4` is the same model.
- Add a manual by editing `data/catalog/*.json`, then run `npm run verify` and `npm test`.
