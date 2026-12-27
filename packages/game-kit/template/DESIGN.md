# __TITLE__ design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `__ACCENT__` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `var(--f-ui-font)` until the game has a title face of its own |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.
