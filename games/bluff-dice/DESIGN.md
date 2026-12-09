# Bluff Dice design

Looks like the Game Night hub (`games/hub/DESIGN.md`): warm paper, ink type, Geist 900 headings, 3px ink outlines, 4px corners, hard offset shadows. The game keeps its own gold as its one accent. Uses the family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

Five variables on `:root` in `public/styles.css`, plus the hub's extras:

| Variable | Light | Dark (system) |
| --- | --- | --- |
| `--f-accent` | `#E0AE52` (gold: the primary button fill and the one hero surface) | same |
| `--f-on-accent` | `#1B1410` (about 8.9:1 on the gold) | same |
| `--f-display-font` | `"Geist"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |
| `--f-line` | ink (the family outlined button uses it) | ink |
| `--muted` | `#4D4A42` | `#B9B2A4` |
| `--paper-2`, `--wash` | `#EAE4D7`, 8% ink | `#24221D`, 10% ink |
| `--f-danger` | `#B3261E` (darkened for contrast) | `#F26B66` (kit value) |

The page follows the system colour scheme. There is no toggle.

## Look

- Geist only. Headings 900, tight tracking. Every control inherits the font.
- Buttons: the three family looks. Filled gold primary (52px), outlined secondary, red-outlined danger; 3px ink border, 4px corner, weight 700, sentence case. Small controls (Remove, Up, Down, Fewer, More, Menu, the six faces) are secondary buttons at 44px. A chosen face takes the primary fill, as the hub's pressed filters do.
- One accent surface per screen: the `.hero` card (gold, 3px ink outline, `5px 5px 0` ink shadow, dark text). Home, winner, cup and 404 pages use it for the title; the play screen uses it for the line of play.
- Other surfaces (`.sheet`, `.qr`, dice) use the same outline and a hard shadow. No blur, no gradients anywhere.
- Focus ring: 3px ink, offset 3px. Taps 44px minimum.
- Motion: only the kit's press feedback; all of it is off under `prefers-reduced-motion`. Nothing loops.

## Exceptions

- Dice keep a paper face and ink pips in both schemes (they use `--f-bg` and `--f-ink`, so the dark die is cream-outlined on dark paper).
- The QR code stays black on white so scanners can read it; it carries the ink outline and shadow.
- In dark mode the cream outline against the gold fill is below 3:1; the gold fill against the dark paper is above it, so the shape still reads.

## Offline

`public/sw.js` caches every served file except licence text, so the game plays with no signal. `VERSION` is a content hash. After any change under `public/`, run `node scripts/stamp-sw.mjs` (`test/design.test.js` fails on a stale stamp or a missing file in `FILES`). `public/manifest.webmanifest` makes it installable.

## Tests

`test/design.test.js` computes contrast from the hex values in `styles.css` (4.5:1 text and primary button, 3:1 outlines, light and dark), checks Geist glyph coverage, no other fonts, 4px radii, hard shadows, no gradients, button looks, focus, reduced motion, and the offline files.
