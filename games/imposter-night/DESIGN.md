# Imposter Night design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root. The look is the hub's **flat paper**: warm paper ground, ink type, 3px ink outlines, hard offset ink shadows with no blur, and one accent. `games/hub/DESIGN.md` is the reference.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#D81E78` (magenta, with white text; a fill only: the imposter card, the room code card, the timer bar, a picked option) |
| `--f-on-accent` | `#1B1A17` (ink on the accent, 5.6:1) |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`. Follows the phone, no toggle |

Also set, as the hub does: `--f-line`, `--f-danger`, `--paper-2` and `--muted`. The accent is pink so it stays clear of every other box on the hub shelf (the test checks the colour distance).

## Page shell

Every page wears the standard top bar (`public/js/header.js`, docs/design-standard.md): All games, Imposter Night, Help. Help opens How to play in place, so a game in progress is never lost, and `/help` is the same text as a page of its own. The 404 is the kit's template.

Every screen is the kit's frame: a lead pane (the hero, the role card, the drawing) and a side pane (everything you act on). On a phone they stack in that order in one column. From 60rem wide, and on a phone held sideways, they sit side by side. A play screen (drawing, watching, voting) puts the turn, the timer and the room bar in a row across the top and gives the drawing the wider pane; the canvas stays square and no taller than the screen. The body's `f-std` class carries the safe-area insets.

## The pieces

- **Canvas.** A square SVG on a 1000 by 1000 board: light paper in both colour schemes (it is paper), 3px ink outline, `5px 5px 0` shadow. Lines are 9 units wide with round caps; stickers are outlines with a light fill. Each player has a number and a colour from a ten-colour palette (`PALETTE` in `public/js/board.js`). Every mark carries its player's number in a badge, so colour is never the only signal.
- **Role card.** A hub box: crew on paper-2 with the word in Geist 900, imposter on the accent and the words "You are the imposter".
- **Timer.** Seconds left as text plus a bar whose `scaleX` is set by script. It is not animated, so there is no loop and no transition.
- **Vote list.** One full-width outlined button per player: number, name and a plain-words summary of what they added. This is the non-drawing way to vote.
- **Buttons.** The kit's three looks only. One primary per screen. Sentence case. Selected options use `aria-pressed` and take the accent fill.
- **Mark.** A small canvas with one wavy line. On its own it sits on the accent in a hub box; on the home hero, which is already the accent, it drops the box.
- **Rooms.** The make-or-join page, the lobby (code, QR code, link, players, Start), the room bar and Play again are the shared Game Night room screens (`public/rooms/`, from packages/rooms), drawn in this game's colours. They sit in the same two panes as every other screen: the code (or the hero) on the left, everything you act on at the right. In a game, the Room menu holds End this round, Leave game and this phone's settings.

## Motion

Presses only (120ms in, 90ms out, scale .97, one ease). Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. The canvas is focusable: in sticker mode the arrow keys move the sticker and Enter places it. "Read the drawing as text" describes every mark by position. Status text is `role="status"`; errors are `role="alert"`. Names are inserted as text, never HTML. Every non-ASCII character is checked against Geist's glyphs.

## Exceptions

- The canvas is paper-coloured in dark mode on purpose: stroke colours are chosen for light paper.
- Settings show their help text under the field, always visible.

## The table look

Imposter Night wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep rose: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

