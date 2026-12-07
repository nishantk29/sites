# Table Questions design

Wears the Game Night hub look: warm paper, ink outlines, hard offset shadows, Geist 900 headings. Uses the family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist copy here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Light | Dark |
| --- | --- | --- |
| `--f-accent` | `#F59E6C` (peach, the game's identity) | same |
| `--f-on-accent` | `#1B1A17` (8.3:1 on the peach) | same |
| `--f-display-font` | `"Geist"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |

Hub extras, also set on `:root`: `--f-line` (the ink), `--muted` (`#4D4A42` / `#B9B2A4`), `--paper-2` (`#EAE4D7` / `#24221D`), `--wash`, and `--f-danger` (`#B3261E` light, `#F26B66` dark, both above 4.5:1). Dark follows the system; there is no toggle.

## Rules

- The accent fills exactly two things per screen: the one primary button and one hero surface (the header card on the start screen, the question card on the play screen), each with a 3px ink outline.
- Buttons are the kit's three looks: filled primary, outlined secondary, red-outlined danger (Remove in Saved questions). 3px ink border, 4px corners, weight 700, no pills.
- Cards (hero, question, saved items) are 3px ink border, 4px corners and a `5px 5px 0` ink shadow. No blur, no gradients.
- Labels are sentence case; no emoji. UI text is ASCII (a `/` separates crowd and level), so every glyph exists in Geist.
- Taps are at least 44px (52px for primary and text fields). Focus ring is 3px ink offset 3px.
- Text contrast is at least 4.5:1 in light and dark; `test/design.test.js` computes it.

## The standout moment

The question card: peach, ink outline, hard shadow, and the question in Geist 900 (`--f-fs-3xl` for short questions, `--f-fs-2xl` for long). When the card changes the question slides in 24px and fades over 160ms on `--f-ease`. Under `prefers-reduced-motion` it changes instantly. Nothing loops.

## Exceptions

- A chosen option (crowd, level, current level) is filled with ink, not the accent, so the accent stays on one button.
- The peach cards keep ink text in dark mode (the on-accent colour does not change), with the outline in the paper ink.
- The 404 page repeats the tokens inline, because it loads before any game CSS.
