# Table Questions design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#F59E6C` (the one primary action colour, used only on the primary button) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` (the only typeface) |
| `--f-bg` / `--f-ink` | light `#F5F1EA` / `#16130F`, dark `#0B0B0D` / `#F5F1EA`, from `public/styles.css`; follows the system colour scheme, no toggle |

## Layout rules

- One primary button per screen. Start, Next question, Back to cards and Back to start are the primary buttons.
- Buttons are the kit's three looks only: filled primary, outlined secondary, red-outlined danger (Remove in Saved questions).
- Labels are sentence case, with no exclamation marks and no emoji.
- The primary action sits at the bottom of the play screen, in the thumb zone.
- Everything is flat, with 1px hairline borders and the kit's radius scale. No gradients, glows, pill badges or nested cards.
- Spacing comes from the kit's `--f-s*` tokens only.
- Tap targets are at least 44px.
- Text contrast is at least 4.5:1 in light and dark.

## The standout moment

The question card. The question is the largest text on screen (`--f-fs-3xl` for short questions, `--f-fs-2xl` for long ones), centred in a hairline-bordered card. When the card changes, the question slides in 24px and fades over `--f-dur-fast` (160ms) on `--f-ease`. Under `prefers-reduced-motion` it changes instantly.

## Exceptions

- Focus rings are ink, not the accent. The accent is too close to the light page colour to meet the 3:1 focus contrast.
- The "Kept" state on Keep uses a heavier ink border and bold type, not the accent, so the accent stays on one button.
