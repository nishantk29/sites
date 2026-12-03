# Last Letter design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#5BD6C0`, the one accent. Used only for the primary button fill on a screen. |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` (the kit's Rubik; no other font file) |
| `--f-bg` / `--f-ink` | cream `#F5F1EA` on ink `#16130F` in light; `#0B0B0D` and `#F5F1EA` in dark. Follows the system colour scheme, no toggle. |

Two tokens are overridden on purpose in `public/styles.css`:

| Variable | Light | Dark | Why |
| --- | --- | --- | --- |
| `--f-danger` | `#B42318` (5.8:1 on the cream) | kit `#F26B66` (6.6:1) | The kit red is 2.6:1 on cream, which fails for red-outlined text. |
| `--f-line` | `#857C70` (3.7:1 on the cream) | `#8A8378` (5.2:1) | Hairlines and field borders need 3:1 as non-text contrast. The kit's line is white at 36%, which disappears on cream. |

Focus rings are ink, not the accent: the accent is 1.6:1 on cream, so a teal ring would be invisible in light mode.

## Look

- Flat surfaces with 1px hairlines. No cards, no nested boxes, no gradients, no glows, no emoji, no pill badges.
- One radius scale from the kit (`--f-r-field`, `--f-r-inset`, `--f-r-round`). Buttons use the kit's pill radius; they are buttons, not badges.
- Spacing from `--f-s1` to `--f-s8` only. Type from `--f-fs-*` only.
- Three button looks only: filled primary (one per screen, at the bottom), outlined secondary, red-outlined danger. Letter keys on the pad are outlined secondary.
- Labels and copy are sentence case, with no exclamation marks. The voice is plain: "Time's up. Sam loses a life."
- Phone-first at 390px: the pad is seven columns, the lives list is two columns, nothing scrolls sideways.

## The one standout moment: the letter change

The current letter is shown huge in the display face. When the letter changes, the new letter rises 12px and fades in over 280ms on the kit's ease. It runs once per change, not on the other re-renders. Under `prefers-reduced-motion` it is instant. Nothing else on the play screen animates, apart from the timer bar, which is a plain width change written every 100ms.

## Accessibility

- Text contrast is at least 4.5:1 in both modes; touch targets are at least 44px (`--f-tap`, `--f-btn-h-sm`).
- The timer is a progressbar with the seconds as its value. The numbers beside it are hidden from screen readers so they are not read every second.
- The status line is a polite live region. Focus moves to the turn heading after each turn, so keyboard users land on the new turn.
- Read aloud is a feature: the toggle is hidden where speech synthesis is missing.

## Exceptions

- Light-mode `--f-danger` and `--f-line` are darker than the kit default (see above).
- No theme toggle: the shape test forbids it, and the design follows the system scheme.
