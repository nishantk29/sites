# Whodunit grid design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#9ABF74` (the light colour of the game's hub tile, written by `npm run sync-logos`; fills only) |
| `--f-on-accent` | `#1B1A17` (8.4:1 on the accent) |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

Room colours are set in `public/styles.css` (`--wd-r0` to `--wd-r4`) with a letter and a pattern on each room, so colour is never the only cue.

## Exceptions

- Mansion cells use fixed room tints and a pattern per room, not the accent colour.
