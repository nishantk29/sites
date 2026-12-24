# Phone Help

Common phone problems, fixed in moving pictures, for people who find phones hard. Not live: there is no `wrangler.jsonc`, so merging deploys nothing.

- `public/js/fixes.js`: the fixes, step by step, per kind of phone, with the maker's help page and the date each was checked.
- `public/js/draw.js`, `player.js`: the drawn phone and its moving pictures. Every drawing is our own SVG. `frame(t)` draws any moment, so reduced motion shows a still.
- `public/js/search.js` with `public/data/`: the search. It runs on the page, sends nothing anywhere, and answers with one picture, two or three to choose from, or "no pictures yet".
- `public/lang/<code>.json`: every word on the page. `{blank}` is filled in; `[[Word]]` is a word printed on the phone. It shows in the maker's own translation only when all of that fix's words are confirmed (`LABELS` in `fixes.js`), otherwise in English.
- `public/fonts/`: Noto Sans, one file per script. Only the script on the page is loaded.

`npm test` runs the checks. `npm run hit-rate` scores the search on questions it has not been given as examples.

## Add a language

Copy `en.json`, translate every value, add a line to `languages.json`, example questions to `data/phrases.json`, words to `data/concepts.json`, and test questions to `test/`. A native speaker should read it before it goes live; the first five have not been read by one yet.

## Add a fix

Check the steps on the maker's help page first, then add it to `FIXES` with the page and date. Never add a step that erases the phone.
