# Top Rung design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root. The look is the hub's **flat paper**: warm paper ground, ink type, 2px ink outlines, hard offset ink shadows with no blur, and one accent. `games/hub/DESIGN.md` is the reference; the clue tiles are the hub's boxes.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#4F6D8F` (violet; a fill only: tiles, the clue card, the player in control) |
| `--f-on-accent` | `#FFFFFF` (7.4:1 on the accent) |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`. Follows the phone, no toggle |

Also set, as the hub does: `--f-line` (ink, for the outlined buttons), `--f-danger` (`#A4161A` light, `#FF8F88` dark, both 4.5:1 or better on paper), `--paper-2` (a raised panel) and `--muted` (7.7:1 light, 8.6:1 dark).

## Page shell

Every page wears the standard top bar (`public/js/header.js`, docs/design-standard.md): All games, Top Rung, Help. Help opens How to play in place, so a game in progress is never lost, and `/help` is the same text as a page of its own. The 404 is the kit's template.

The rules, the question editor and the room pages use the kit's frame (`screen()` in `public/js/dom.js`): a lead pane (the hero, the board or the clue) and a side pane (everything you act on). On a phone they stack in that order. From 60rem wide, and on a phone held sideways, they sit side by side. The body's `f-std` class carries the safe-area insets.

## The pieces

Every in-game screen is a scene and what to press (`scene()` in `public/js/dom.js`): the scene is the night-blue wall the ladders lean on, running straight on from the top bar, and the buttons are on the page under it, or beside it on a laptop. It is the same by day and in the dark theme. Amber is the lamp: the rung you can climb, the points in the pot, the answer.

- **Ladders.** On phones each category is a ladder on its side: its name, then five rungs from easy to hard between two rails. From 48rem it is six standing ladders with the easy rung at the bottom. Only the next rung is lit and tappable; higher rungs stand in the dark; climbed ones leave the bare rung.
- **The question.** The question is the largest thing on the screen (28 to 64px, smaller when it is long), with the ladder it belongs to beside or under it. The answer appears under it in amber.
- **The climber.** One plain playing piece. It stands on the score of whoever's turn it is, walks to the ladder they pick and climbs it (`public/js/motion.js`, the kit's copy). Scores and the pot count up. A new question is drawn first and the climber sets off one frame later, closed panels are only filled when opened, and the game is saved just after the screen is drawn, so nothing hitches on a slow phone.
- **Pot.** A large amber number above the two choices, Bank (primary) and Climb.
- **Scores.** Up to five to a row at the top of the scene. Whoever's turn it is is filled in and holds the piece, and "Climbs" is there for a screen reader, so colour is never the only signal.
- **Who is playing, and the end.** Players stand on the rungs of one ladder. At the end the winner is on the top rung.
- **Buzz button.** The one primary on a player's phone, amber when it can be pressed, a third of the screen high.
- **TV.** The scene alone, the full width of the screen.
- **Rooms.** The code card, room bar and late-joiner note come from `packages/rooms`. Don't edit those copies.
- **Buttons.** The kit's three looks only. One primary per screen. Sentence case.

## Motion

Tiles lift 2px on hover (hover-capable pointers) and press to .97 in 120ms. A new question rises in once, the climber and the names glide, and numbers count up. One ease. Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`. Nothing animates layout.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. Status text is `role="status"`; errors are `role="alert"`. Every non-ASCII character is checked against Rubik's glyphs. Names and clues are inserted as text, never HTML.

## Secrecy of the starter clues

`public/data/categories.json` is a public static file: the starter answers are visible to anyone who opens it, so only a Host's screens read it (a player's phone and the TV never show it). The service worker does precache it, so every installed copy holds it: playing on one phone with no signal matters more than keeping a public file off players' phones. The room's board, including a Host's own editor clues, goes from the Host to the server in the start message and from the server only as views that hide answers.

## Exceptions

- The Host's answer is hidden behind **Peek at answer** instead of always showing, so a laptop on the TV never leaks it.
- The product is called a "Wager clue" and the "Final clue" in the UI, not the names a TV show uses.

## The table look

Top Rung wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a slate blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Titan One, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
