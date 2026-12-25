# Front Room design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#3D7BFF` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## The look

- Sophisticated, not whimsical: big Rubik type on full areas of one color, nothing in boxes, no gradients, no shadows, no emoji.
- The pack is blue (`#3D7BFF` on a deep navy band, `#0A1640`). Each game owns one color, set as `--g` and `--g-ink` on its scenes: Line by Line `#FF6A3D`, Show of Hands `#27C281`, Last Word `#FFC53D`.
- A TV scene is two fields: the game color on the left (`.fr-field`) and the page ground on the right (`.fr-side`).
- A phone screen has one job and its button on the first screen of a 375 by 548 phone. A good result floods the phone with the game color (`is-good`).
- Motion is one ease, 400 ms or less, and off under reduced motion. Drawings replay by path length; under reduced motion they appear in steps.

## Choices made on purpose

- The TV picture is a fixed 1280 by 720 canvas scaled to the screen with `transform: scale()`. Type sizes in CSS therefore stay on the family type scale, and the picture is the same on every TV. Larger numerals use `zoom` on the element (`.fr-giant`) for the same reason. Do not replace this with viewport units.
- The first phone to join is the Host, because the TV makes the room and holds no seat.
- The lobby's length setting reads Short, Medium, Long because each game counts its length differently.
- With a TV in the room, phones are sent the open view without the drawing strokes. With no TV, each phone shows the stage itself.
- The service worker keeps the pages for offline, but a game needs the room, so there is no offline play.

## Exceptions

None. Record any deliberate difference from the family look here.

## Title face (2026-12-25)

Titles use Bagel Fat One, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
