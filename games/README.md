# games

Every Game Night game lives here, one folder each. Live apps keep their own `wrangler.jsonc` and deploy from their folder.

To add a game, touch only its folder: `npm run new-game -- <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"`, then fill in
its `app.json` (hub box, address, credits, template, the status line below) and run `npm run build-registry`. The
table below is generated from each `app.json` ("readme"); see docs/deploying.md, "Adding a game".

| Folder | Status |
| --- | --- |
| `arcade` | Built, not live yet (five offline arcade games; hub entry hidden until approved) |
| `bluff-dice` | Live |
| `brass-wallet` | Live |
| `clue-board` | Live |
| `code-breaker` | Live (solo Mastermind) |
| `code-duel` | Placeholder (README only) |
| `council-night` | Live (The Gilded Chamber) |
| `cribbage` | Built, not live yet (you against the computer, or pass the phone; rooms later; hub entry hidden until approved) |
| `deduce` | Placeholder (README only) |
| `eights-wild` | Built, not live yet (pass the phone or play the computer; rooms later; hub entry hidden until deploy) |
| `four-groups` | Built, not live yet (solo daily word-grouping puzzle; hub entry hidden until approved) |
| `gin-rummy` | Built, not live yet (you against the computer or pass the phone; rooms later; hub entry hidden until approved) |
| `hearts` | Built, not live yet (solo against 3 computers or pass the phone; rooms later; hub entry hidden until approved) |
| `hub` | Live: Game Night front page |
| `imposter-night` | Built, deploy pending (drawing imposter game, rooms and pass the phone) |
| `last-letter` | Live |
| `mafia-night` | Live |
| `number-path` | Built, not live yet (solo daily path puzzle; hub entry hidden until deploy) |
| `odd-card` | Live |
| `odd-one-out` | Placeholder (README only) |
| `property-deal` | Built, not live yet (pass the phone or play the computer; rooms come later; hub entry hidden until deploy) |
| `quest-night` | Live |
| `rare-answer` | Built, not live yet (step 1: engine and prompt bank; no UI) |
| `spades` | Built, not live yet (you and a computer partner against two computers, or pass the phone; rooms later; hub entry hidden until approved) |
| `spark` | Placeholder (README only) |
| `table-questions` | Live |
| `two-truths` | Live |
| `waystone` | Built, not live yet (play the computers or pass the phone; hub entry hidden until approved) |
| `whodunit-grid` | Built, not live yet (solo daily logic grid; hub entry hidden until deploy) |
| `word-ladder` | Built, not live yet (solo daily word ladder; hub entry hidden until deploy) |
