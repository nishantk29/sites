# games

Every Game Night game lives here, one folder each. Live apps keep their own `wrangler.jsonc` and deploy from their folder.

To add a game, touch only its folder: `npm run new-game -- <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"`, then fill in
its `app.json` (hub box, address, credits, template, the status line below) and run `npm run build-registry`. The
table below is generated from each `app.json` ("readme"); see docs/deploying.md, "Adding a game".

| Folder | Status |
| --- | --- |
| `arcade` | Built, not live yet (nine offline arcade games, 300 levels each; hub entry hidden until approved) |
| `beeswax` | Built, not live yet (hidden until approved) |
| `bluff-dice` | Live |
| `brass-wallet` | Live |
| `clue-board` | Live |
| `code-breaker` | Live (freight yard puzzle, was Code Breaker) |
| `code-duel` | Placeholder (README only) |
| `council-night` | Live (The Gilded Chamber) |
| `cribbage` | Built, not live yet (you against the computer, or pass the phone; rooms later; hub entry hidden until approved) |
| `deduce` | Placeholder (README only) |
| `early-round` | Built, not live yet (hidden until approved) |
| `eights-wild` | Built, not live yet (pass the phone or play the computer; rooms later; hub entry hidden until deploy) |
| `four-groups` | Built, not live yet (solo daily word-grouping puzzle; hub entry hidden until approved) |
| `front-room` | Built, not live yet (hidden until approved) |
| `gin-rummy` | Built, not live yet (you against the computer or pass the phone; rooms later; hub entry hidden until approved) |
| `hearts` | Live (three computers, pass the phone, or a room on everyone's own phones) |
| `hub` | Live: Game Night front page |
| `imposter-night` | Built, deploy pending (drawing imposter game, rooms and pass the phone) |
| `last-letter` | Live |
| `lines-down` | Built, not live yet (hub entry hidden until deploy) |
| `mafia-night` | Live |
| `number-path` | Solo daily path puzzle (once called Number path) |
| `odd-card` | Live |
| `odd-one-out` | Placeholder (README only) |
| `on-the-hour` | Built, not live yet (hub entry hidden until deploy) |
| `property-deal` | Built, not live yet (pass the phone or play the computer; rooms come later; hub entry hidden until deploy) |
| `quest-night` | Live |
| `right-of-way` | Built, not live yet (hub entry hidden until deploy) |
| `slack-tide` | Built, not live yet (hidden until approved) |
| `spades` | Built, not live yet (you and a computer partner against two computers, or pass the phone; rooms later; hub entry hidden until approved) |
| `spark` | Placeholder (README only) |
| `table-questions` | Live |
| `table-tools` | Built, not live (score keeper, turn timer, first player picker; hidden until approved) |
| `two-truths` | Live |
| `wards` | Built, not live yet (hub entry hidden until deploy) |
| `waystone` | Built, not live yet (play the computers or pass the phone; hub entry hidden until approved) |
| `whodunit-grid` | Solo daily liar puzzle (once called Whodunit grid) |
| `word-ladder` | Built, not live yet (solo daily word ladder; hub entry hidden until deploy) |
