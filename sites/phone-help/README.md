# Phone Help

Common phone problems, fixed in moving pictures, for people who find phones hard. Live at phonehelp.hatethespurs.com; merging to main deploys it.

- `public/js/fixes.js`: the fixes, step by step, per kind of phone, with the maker's help page and the date each was checked.
  Steps that only open menus are written by `menu()`. A lesson has one list for every phone (`all`) and says how it ends (`end`). `GROUPS` is the front page.
- `public/js/draw.js`, `player.js`: the drawn phone and its moving pictures. `props.js` draws the other things (a plug, a key), `stories.js` moves them, `tiles.js` is the front page pictures. Every drawing is our own SVG. `frame(t)` draws any moment, so reduced motion shows a still.
- `public/js/search.js` with `public/data/`: the search. It runs on the page, sends nothing anywhere, and answers with one picture, two or three to choose from, or "no pictures yet".
- `public/lang/<code>.json`: every word on the page. `{blank}` is filled in; `[[Word]]` is a word printed on the phone. It shows in the maker's own translation only when all of that fix's words are confirmed (`LABELS` in `fixes.js`), otherwise in English.
- `public/fonts/`: Noto Sans, one file per script. Only the script on the page is loaded.

`npm test` runs the checks. `npm run hit-rate` scores the search on `test/questions.json`, which the search never learns from. On those 354 questions it is right first for 63% and right or among the choices for 92%; the version before it scored 48% and 90%. `test/questions-safety.json` holds 60 harder questions about scams, links, accounts and passwords: 5 of them still get a lone phone fix (7 before it was tuned on them), so every answer also links to the scam lesson. Claude wrote all the questions, so real people will differ.

## Teach the search

The examples live in `search/`: `phrases.json` and four sets of questions. After changing them or `public/data/concepts.json`, run `npm run train` (about 15 seconds) and commit `public/data/search.json`. `node search/train.mjs --check` picks the limits in `search.js` by hiding a fifth of the questions at a time. Never move a question from `test/` into `search/` to raise the score.

## Matching by meaning (off until the site is live)

`src/meaning.js` sends a finished question to Google's EmbeddingGemma 2 on Cloudflare Workers AI, after `clean()` has taken out numbers, codes and addresses, and blends the answer with the page's own scores. If it is slow (2 seconds), over the free allowance or broken, the page answers by itself. With it, the test questions go from 63% right first to 73%, and from 92% to 95% right or among the choices; 1 of the 60 safety questions gets a lone phone fix instead of 5. That was measured with a home copy of the model, not on Cloudflare.

Before switching it on (the steps are at the top of `src/meaning.js`):

1. Check the Cloudflare account's plan. On the free plan it stops at 10,000 neurons a day; on the paid plan it would bill past that, so it needs a daily stop first.
2. Ask Cloudflare's own model a few of the test questions and compare the answers with `npm run hit-rate`. Cloudflare retires models (the first one tried here went on 20 November 2026); a new model needs new weights from `search/train-meaning.mjs`.

After changing the examples in `search/`, train `src/meaning.json` again as well.

## Add a language

Copy `en.json`, translate every value, add a line to `languages.json`, example questions to `search/phrases.json`, words to `public/data/concepts.json`, test questions to `test/`, and run `npm run train`. A native speaker should read it before it goes live; none has been read by one yet, and the page says so (`help.translated`).

## Add a fix

Check the steps on the maker's help page first, then add it to `FIXES` with the page and date. Give it a place in `GROUPS`, a name, `ask.q.<id>`, a picture in `tiles.js` and example questions in `search/phrases.json`, then run `npm run train`. Never add a step that erases the phone.
