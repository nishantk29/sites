# Top Rung design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root. The look is the hub's **flat paper**: warm paper ground, ink type, 2px ink outlines, hard offset ink shadows with no blur, and one accent. `games/hub/DESIGN.md` is the reference; the clue tiles are the hub's boxes.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#4F6D8F` (violet; a fill only: tiles, the clue card, the player in control) |
| `--f-on-accent` | `#FFFFFF` (7.4:1 on the accent) |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`. Follows the phone, no toggle |

Also set, as the hub does: `--f-line` (ink, for the outlined buttons), `--f-danger` (`#A4161A` light, `#FF8F88` dark, both 4.5:1 or better on paper), `--paper-2` (a raised panel) and `--muted` (7.7:1 light, 8.6:1 dark).

## Page shell

Every page wears the standard top bar (`public/js/header.js`, docs/design-standard.md): All games, Top Rung, Help. Help opens How to play in place, so a game in progress is never lost, and `/help` is the same text as a page of its own. The 404 is the kit's template.

Every screen is the kit's frame (`screen()` in `public/js/dom.js`): a lead pane (the hero, the board or the clue) and a side pane (everything you act on). On a phone they stack in that order. From 60rem wide, and on a phone held sideways, they sit side by side. The game screen puts the room bar in a row across the top, widens the frame to 88rem and gives the board three quarters of it, with the scores and the Host's tools at the right. The body's `f-std` class carries the safe-area insets.

## The pieces

- **Ladders.** On phones each category is a row: its name, then five tiles from easy to hard. From 48rem it is six columns with the easy rung at the bottom. Only the next rung of a ladder is filled and tappable; higher rungs stand back; climbed ones are dashed outlines.
- **Question card.** One big block in the accent: category, rung and points, then the question.
- **Pot.** A large number above the two choices, Bank (primary) and Climb.
- **Scores.** A wrapping strip. Whoever's turn it is takes the accent and says "Climbs" in words, so colour is never the only signal.
- **Buzz button.** The one primary on a player's phone, at least 40% of the screen high.
- **Rooms.** The code card, room bar and late-joiner note come from `packages/rooms`. Don't edit those copies.
- **Buttons.** The kit's three looks only. One primary per screen. Sentence case.

## Motion

Tiles lift 2px on hover (hover-capable pointers) and press to .97 in 120ms. One ease. Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`. Nothing animates layout.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. Status text is `role="status"`; errors are `role="alert"`. Every non-ASCII character is checked against Geist's glyphs. Names and clues are inserted as text, never HTML.

## Secrecy of the starter clues

`public/data/categories.json` is a public static file: the starter answers are visible to anyone who opens it, so only a Host's screens read it (a player's phone and the TV never show it). The service worker does precache it, so every installed copy holds it: playing on one phone with no signal matters more than keeping a public file off players' phones. The room's board, including a Host's own editor clues, goes from the Host to the server in the start message and from the server only as views that hide answers.

## Exceptions

- The Host's answer is hidden behind **Peek at answer** instead of always showing, so a laptop on the TV never leaks it.
- The product is called a "Wager clue" and the "Final clue" in the UI, not the names a TV show uses.

## The table look

Top Rung wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a slate blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

