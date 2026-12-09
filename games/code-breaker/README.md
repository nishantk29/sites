# Code Breaker

A Mastermind puzzle for one player, part of Game Night. Pick a rank and work out a secret code of pegs. Every case has a new random code, and there is no daily puzzle, streak or timer.

All games: [gamenight.hatethespurs.com](https://gamenight.hatethespurs.com/)

## Ranks

| Rank | Level | Slots | Symbols | Repeats | Guesses |
| --- | --- | --- | --- | --- | --- |
| Rookie | Easy | 4 | 6 | no | 10 |
| Detective | Medium | 4 | 6 | yes | 10 |
| Inspector | Hard | 4 | 8 | yes | 10 |
| Mastermind | Expert | 5 | 8 | yes | 12 |

Every peg has its own colour, letter and shape, so colour is never the only clue. Hints are optional and never penalised. The case file logs every guess, hint and deduction during play and in the final reveal. Codes you played in the last four hours are never dealt again.

## Develop

```sh
npm install
npm test                      # node --test test/*.test.js, the deploy gate
npm run dev                   # wrangler dev --local
node scripts/stamp-sw.mjs     # after changing any file in public/ (test/pwa.test.js fails on a stale sw.js)
node scripts/make-icons.mjs   # redraw the PNG icons
node scripts/build-embedded.mjs && node scripts/build-deploy.mjs /tmp/deploy-code-breaker.js
```

`public/family.css` is the shared Game Night file: an identical copy lives in every game. Do not edit it here.

## Layout

- `public/js/engine.js`: pure game logic (no DOM): scoring, difficulty table, fresh code generator, hints, case file.
- `public/js/dossiers.js`: 65 noir vault dossiers.
- `public/js/app.js`, `pegs.js`, `faq.js`: UI.
- `RULES.md`: the rules; `DESIGN.md`: the look (Game Night hub look, Geist, gold accent).
- `src/worker.js`: serves static assets plus security headers. No Durable Object.
- `scripts/`: embedded build, deploy-config, deploy file writer, test gate, sw stamper, icon drawer.
