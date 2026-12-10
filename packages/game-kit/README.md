# game-kit

The one source for what every Game Night game shares, so the games feel like one family without looking alike.

- `family.css`: tokens and the three button looks, the header and footer. Each game sets only five variables on `:root`: `--f-accent`, `--f-on-accent`, `--f-display-font`, `--f-bg`, `--f-ink`.
- `fonts/`: Geist (variable, weights 100 to 900) and its licence. `family.css` sets Geist as the UI font.
- `fonts/src/`: source fonts that more than one game subsets for itself (Alegreya and Alegreya Sans, SIL OFL 1.1, used by the printable guides of Council Night and Mafia Night). They are inputs to each game's `scripts/fonts/subset.py`, not deployed and not copied by `sync-kit`.
- `template/`: the starter a new game is made from.

## Commands (run from the repo root)

- `npm run sync-kit`: copy `family.css` and the Geist font into every game that links `/family.css`.
- `npm run check-kit`: fail if any copy has drifted from this folder. `npm test` runs it.
- `npm run new-game -- <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"`: scaffold `games/<folder>` from the template, then sync the kit into it.

Edit the kit here, run `sync-kit`, and commit the copies. Never edit a copy inside a game.

## What is shared and what is not

Shared and identical: spacing, type scale, radii, tap size, buttons, header, footer, motion, the Geist font.
Per game: accent, background and ink colours, an optional display font, the art, and the rules.
