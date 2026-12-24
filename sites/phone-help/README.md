# Phone Help

Common phone problems, fixed in moving pictures, for people who find phones hard. Not live: there is no `wrangler.jsonc`, so merging deploys nothing.

- `public/js/fixes.js`: the fixes, step by step, per kind of phone, with the maker's help page and the date each was checked.
  Steps that only open menus are written by `menu()`. A lesson has one list for every phone (`all`) and says how it ends (`end`). `GROUPS` is the front page.
- `public/js/draw.js`, `player.js`: the drawn phone and its moving pictures. `props.js` draws the other things (a plug, a key), `stories.js` moves them, `tiles.js` is the front page pictures. Every drawing is our own SVG. `frame(t)` draws any moment, so reduced motion shows a still.
- `public/js/search.js` with `public/data/`: the search. It runs on the page, sends nothing anywhere, and answers with one picture, two or three to choose from, or "no pictures yet".
- `public/lang/<code>.json`: every word on the page. `{blank}` is filled in; `[[Word]]` is a word printed on the phone. It shows in the maker's own translation only when all of that fix's words are confirmed (`LABELS` in `fixes.js`), otherwise in English.
- `public/fonts/`: Noto Sans, one file per script. Only the script on the page is loaded.

`npm test` runs the checks. `npm run hit-rate` scores the search on questions kept in `test/`. First scores, before anything was tuned on them: with 5 topics, 82% right first and 94% within the two or three choices (260 questions); with 26 topics, 54% and 78% (246 harder questions in `questions-3` and `questions-4`). Claude wrote the questions, so real people will differ.

## Add a language

Copy `en.json`, translate every value, add a line to `languages.json`, example questions to `data/phrases.json`, words to `data/concepts.json`, and test questions to `test/`. A native speaker should read it before it goes live; the first five have not been read by one yet.

## Add a fix

Check the steps on the maker's help page first, then add it to `FIXES` with the page and date. Give it a place in `GROUPS`, a name, `ask.q.<id>`, a picture in `tiles.js` and example questions. Never add a step that erases the phone.
