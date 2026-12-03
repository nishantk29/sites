# Two Truths design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#9BD67A` (the one accent; the primary button, the timer fill and selected marks) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light `#F5F1EA` / `#16130F`; dark `#0B0B0D` / `#F5F1EA`; follows the system colour scheme, no toggle |
| `--f-line` | light `rgba(22,19,15,.55)`; dark `rgba(245,241,234,.5)`; tuned so borders reach 3:1 |
| `--f-danger` | light `#B3261E`; dark `#F26B66`; tuned so danger text reaches 4.5:1 |
| `--card`, `--muted` | the prompt card surface and secondary text, both schemes in `public/styles.css` |

Text contrast is at least 4.5:1 in both schemes. The accent is never used as text.

## Buttons and controls

- One primary button per screen, always in the bottom bar within thumb reach. Secondary buttons are outlined; Remove and End game are red-outlined danger.
- Choices (radio options and name chips) are labels with a hidden native input, so the keyboard and screen readers still work. A chip's selected state is a filled accent box with a tick, not a fourth button look.
- Every tap target is at least 44px. Focus is a 3px ink outline.
- Labels are sentence case and no copy uses an exclamation mark.

## Spacing, radius and type

- Spacing, radii, type scale and motion come only from `family.css` tokens.
- Rubik only, from the kit. No second face.

## The one standout moment

The prompt card is the only animated thing on a screen. It is a flat hairline card with a short offset edge, and it slides in and settles once at the start of each round (280ms, the kit's ease). Skipping a prompt swaps the text with no animation. Under `prefers-reduced-motion` it appears instantly.

The timer's fill shrinks in place with no animation of its own.

## Exceptions

None. The game uses the kit's pill-shaped buttons as the kit defines them.
