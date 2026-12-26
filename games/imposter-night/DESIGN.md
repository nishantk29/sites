# Imposter Night design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root. The look is the hub's **flat paper**: warm paper ground, ink type, 3px ink outlines, hard offset ink shadows with no blur, and one accent. `games/hub/DESIGN.md` is the reference.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#D81E78` (magenta, with white text; a fill only: the imposter card, the room code card, the timer bar, a picked option) |
| `--f-on-accent` | `#1B1A17` (ink on the accent, 5.6:1) |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`. Follows the phone, no toggle |

Also set, as the hub does: `--f-line`, `--f-danger`, `--paper-2` and `--muted`. The accent is pink so it stays clear of every other box on the hub shelf (the test checks the colour distance).

## Page shell

Every page wears the standard top bar (`public/js/header.js`, docs/design-standard.md): All games, Imposter Night, Help. Help opens How to play in place, so a game in progress is never lost, and `/help` is the same text as a page of its own. The 404 is the kit's template.

Every screen is the kit's frame: a lead pane (the turn, the timer, the drawing) and a side pane (everything you act on). On a phone they stack in that order in one column. From 60rem wide, and on a phone held sideways, they sit side by side. A play screen gives the drawing the wider pane; the canvas stays square and no taller than the screen. The body's `f-std` class carries the safe-area insets.

## The pieces

- **Canvas.** A square SVG on a 1000 by 1000 board: a white sheet in both colour schemes, no outline or shadow. Lines are 9 units wide with round caps; stickers are outlines with a light fill. Each player has a number and a colour from a ten-colour palette (`PALETTE` in `public/js/board.js`). Every mark carries its player's number in a badge, so colour is never the only signal.
- **Role.** No box: a pawn, the category and the word, large, on the field. The imposter's pawn is pink and masked, over "You are the imposter".
- **Timer.** Seconds left as text plus a bar whose `scaleX` is set by script. It is not animated, so there is no loop and no transition.
- **Vote list.** One button per player, two to a row on an upright phone so every name and Lock in vote share one screen. Picking a player fades everyone else's marks. Beside a wide drawing each button also says in words what that player added.
- **Buttons.** The kit's three looks only. One primary per screen. Sentence case. Selected options use `aria-pressed` and take the accent fill.
- **Mark.** A small canvas with one wavy line. On its own it sits on the accent in a hub box; on the home hero, which is already the accent, it drops the box.
- **Rooms.** The make-or-join page, the lobby (code, QR code, link, players, Start), the room bar and Play again are the shared Game Night room screens (`public/rooms/`, from packages/rooms), drawn in this game's colours. They sit in the same two panes as every other screen: the code (or the hero) on the left, everything you act on at the right. In a game, the Room menu holds End this round, Leave game and this phone's settings.

## Motion

Presses (120ms in, 90ms out, scale .97, one ease), and one arrival per new screen (`arrive()` in app.js): the big pawn steps up 36px and its words follow, or the line-up lands one by one with the imposter last. A redraw of the same screen moves nothing. Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. The canvas is focusable: in sticker mode the arrow keys move the sticker and Enter places it. "Read the drawing as text" describes every mark by position. Status text is `role="status"`; errors are `role="alert"`. Names are inserted as text, never HTML. Every non-ASCII character is checked against Rubik's glyphs.

## Exceptions

- The canvas is paper-coloured in dark mode on purpose: stroke colours are chosen for light paper.
- Settings show their help text under the field, always visible.

## The table look

Imposter Night wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep rose: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## The field and the pawns

- **The field** (`--field`, `#86164C`) is the lead pane: one deep rose from the top bar to both edges, holding the turn, the timer and the drawing. On an upright phone the buttons sit under it on the page colour; on a laptop it fills its half to the foot.
- **A moment** (`.is-moment`: passing the phone, a role, a guess) is all field, buttons too. The crew and the imposter get the same field on purpose: a different colour would light the player's face and give them away across the table.
- **Pawns** (`pawn()` in board.js) are the flat cousins of the front picture's pieces. Everyone's is the same, on a base in their own colour with their number. The masked pink pawn is only drawn where the screen already says who it is.
- **The dock** (`.dock`) holds the button for the next step and stays at the foot of an upright phone.

## Title face (2026-12-25)

Titles use Metamorphous, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
