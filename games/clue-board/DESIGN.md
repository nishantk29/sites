# Clue Board design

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

Every page wears the standard top bar (`public/js/header.js`, docs/design-standard.md): All games, Clue Board, Help. Help opens How to play in place, so a game in progress is never lost, and `/help` is the same text as a page of its own. The 404 is the kit's template.

Every screen is the kit's frame (`screen()` in `public/js/dom.js`): a lead pane (the hero, the board or the clue) and a side pane (everything you act on). On a phone they stack in that order. From 60rem wide, and on a phone held sideways, they sit side by side. The game screen puts the room bar in a row across the top, widens the frame to 88rem and gives the board three quarters of it, with the scores and the Host's tools at the right. The body's `f-std` class carries the safe-area insets.

## The pieces

- **Board.** On phones each category is a row: its name, then five tiles. From 48rem it is six columns of five. A tile is the hub's box in small: accent fill, 2px ink outline, `3px 3px 0` ink shadow, the value in Geist 900. A played tile is a dashed empty outline. Tiles are real buttons only for whoever may pick.
- **Clue card.** One big hub box in the accent with a `5px 5px 0` shadow: category and value, then the clue in Geist 800. Buttons inside it sit on paper so they keep their contrast.
- **Answer box.** Paper-2 with a dashed outline while hidden, a solid outline and shadow when shown.
- **Scores.** A wrapping strip of small outlined boxes. The player in control takes the accent and says "Picks" in words, so colour is never the only signal.
- **Buzz button.** The one primary on a player's phone, at least 40% of the screen high. Someone watching until the next game has none.
- **Rooms.** The room code card (code, QR code, share link), the room bar with Take over as Host, the late-joiner note and the phone settings come from `packages/rooms` (`public/rooms/`). Don't edit those copies; change the package and run `npm run sync-kit`.
- **Buttons.** The kit's three looks only (filled primary, outlined secondary, red-outlined danger), with the kit's 2px outline and 4px corners. One primary per screen. Sentence case.
- **Mark.** A flat SVG of a 3 by 3 board of tiles, one accent fill.

## Motion

Tiles lift 2px on hover (hover-capable pointers) and press to .97 in 120ms. One ease. Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`. Nothing animates layout.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. Status text is `role="status"`; errors are `role="alert"`. Every non-ASCII character is checked against Geist's glyphs. Names and clues are inserted as text, never HTML.

## Secrecy of the starter clues

`public/data/categories.json` is a public static file: the starter answers are visible to anyone who opens it, so only a Host's device ever fetches it (a player's phone and the TV never do, and the service worker does not precache it). The room's board, including a Host's own editor clues, goes from the Host to the server in the start message and from the server only as views that hide answers.

## Exceptions

- The Host's answer is hidden behind **Peek at answer** instead of always showing, so a laptop on the TV never leaks it.
- The product is called a "Wager clue" and the "Final clue" in the UI, not the names a TV show uses.

## The table look

Clue Board wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a slate blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

