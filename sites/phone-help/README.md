# Phone Help

Help with phones, WhatsApp, tricks and AI apps in moving pictures, for people who find phones hard: 144 answers in six languages. Live at phonehelp.hatethespurs.com; merging to main deploys it.

- `public/js/fixes.js`: the first answers, step by step, per kind of phone, with the maker's help page and the date each was checked.
  Steps that only open menus are written by `menu()`. A lesson has one list for every phone (`all`) and says how it ends (`end`). `GROUPS` is the subjects and `TOP` the front page's most asked. It also colours the answers in `more.js`.
- `public/js/more.js`: the other answers, in the short forms of `steps.js` (`tap`, `on`, `off`, `open`, `press`, `say`). A step's picture is named in words: `'btn|Settings'` is a button, `'no|cash'` a crossed-out note. `shows.js` lists and draws them, `icons.js` holds the drawings. `only: 'in'` keeps an answer for India.
- `public/js/draw.js`, `player.js`: the drawn phone and its moving pictures. `props.js` draws the other things (a plug, a key), `stories.js` moves them, `tiles.js` is the front page pictures. Every drawing is our own SVG. `frame(t)` draws any moment, so reduced motion shows a still.
- `public/js/search.js` with `public/data/`: the search. It runs on the page, sends nothing anywhere, and answers with one picture, two to four to choose from, or "no pictures yet".
- `public/lang/<code>.json`: every word on the page. `{blank}` is filled in; `[[Word]]` is a word printed on the phone. It shows in the maker's own translation only when all of that fix's words are confirmed (`LABELS` in `fixes.js`), otherwise in English.
- `public/fonts/`: Noto Sans, one file per script. Only the script on the page is loaded.

`npm test` runs the checks. `npm run hit-rate` scores the search on `test/questions.json`, and `node test/hit-rate.mjs questions-more.json` on a second set. The search never learns from either. Over both (1,105 questions) the right answer comes first for 74%, and is shown, alone or among two to four pictures, for 91%; English is weakest at 86%. `test/questions-safety.json` holds 60 harder questions about scams, links, accounts and passwords: 2 of them get only phone fixes, so every answer also links to the scam lesson. Claude wrote all the questions, so real people will differ.

## Teach the search

The examples live in `search/`: `phrases.json` and four sets of questions. After changing them or `public/data/concepts.json`, run `npm run train` (about two minutes) and commit `public/data/search-*.json`, one file for each way of writing. `node search/train.mjs --check` picks the limits in `search.js` by hiding a fifth of the questions at a time. Never move a question from `test/` into `search/` to raise the score.

## Matching by meaning (off)

It knows only the first 26 answers. Train `src/meaning.json` again before switching it on.

`src/meaning.js` sends a finished question to Google's EmbeddingGemma 2 on Cloudflare Workers AI, after `clean()` has taken out numbers, codes and addresses, and blends the answer with the page's own scores. If it is slow (2 seconds), over the free allowance or broken, the page answers by itself. On the first 26 answers, the test questions went from 63% right first to 73%, and from 92% to 95% right or among the choices; 1 of the 60 safety questions got a lone phone fix instead of 5. That was measured with a home copy of the model, not on Cloudflare.

Before switching it on (the steps are at the top of `src/meaning.js`):

1. Check the Cloudflare account's plan. On the free plan it stops at 10,000 neurons a day; on the paid plan it would bill past that, so it needs a daily stop first.
2. Ask Cloudflare's own model a few of the test questions and compare the answers with `npm run hit-rate`. Cloudflare retires models (the first one tried here went on 20 November 2026); a new model needs new weights from `search/train-meaning.mjs`.

After changing the examples in `search/`, train `src/meaning.json` again as well.

## Add a language

Copy `en.json`, translate every value, add a line to `languages.json`, example questions to `search/phrases.json`, words to `public/data/concepts.json`, test questions to `test/`, and run `npm run train`. A native speaker should read it before it goes live; none has been read by one yet, and the page says so (`help.translated`).

## Add a fix

Check the steps on the maker's help page first, then add it to `more.js` with the page. Give it a place in `GROUPS`, a name, `ask.q.<id>`, a `tile` (one or two drawings) and example questions in `search/phrases.json`, then run `npm run train`. Never add a step that erases the phone.
