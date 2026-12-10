# Odd One Out design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root. The look is the hub's **flat paper**: warm paper ground, ink type, 3px ink outlines, hard offset ink shadows with no blur, and one accent. `games/hub/DESIGN.md` is the reference; the four items are the hub's boxes.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#0A6E9C` (a teal-blue, distinct from every other game's colour; a fill only: the odd item, the room code box, the best reason) |
| `--f-on-accent` | `#FFFFFF` (4.6:1 on the accent) |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`. Follows the phone, no toggle |

Also set, as the hub does: `--f-line` (ink, for the outlined buttons), `--f-danger` (`#A4161A` light, `#FF8F88` dark), `--paper-2` (a raised panel) and `--muted`.

## The pieces

- **The four items.** Two by two on a phone, four across from 48rem. Each is a hub box in small: paper-2 fill, 3px ink outline, `5px 5px 0` ink shadow, the word in Geist 900, at least 7.5rem tall. A letter (A to D) sits in the corner for the talk afterwards. On the reveal the odd one takes the accent and says "Odd one out" in words; a player's own pick gets a dashed outline and says "Your pick".
- **Timer.** Large tabular numbers beside the round count while a player is picking. It is decoration for the player; the score uses the time at the tap.
- **Rows.** Players, results and reasons are outlined rows with a hard shadow. The best reason takes the accent.
- **Code box.** The room code in the accent with a hard shadow.
- **Buttons.** The kit's three looks only (filled primary, outlined secondary, red-outlined danger), with the hub's 3px outline and 4px corners. One primary per screen. Sentence case.
- **Mark.** Three ink tiles and one accent tile turned out of line.
- **Fields.** The hub's search-box look. Number of rounds is a number field with its help text under it, never buttons.

## Motion

The items lift 2px on hover (hover-capable pointers) and press to .97 in 120ms. One ease. Nothing loops, nothing runs over 400ms, all of it is off under `prefers-reduced-motion`. The running timer changes its text, not its layout.

## Accessibility

Text is 4.5:1 or better in light and dark (`test/design.test.js`). Taps are at least 44px. Focus rings are 3px ink. Status text is `role="status"`; errors are `role="alert"`. Items are real buttons with a letter and the word in their label. Names and reasons are inserted as text, never HTML. Every non-ASCII character is checked against Geist's glyphs.

## Exceptions

None. The hub's menu link back to the family is the "All games" button on the home and final screens.
