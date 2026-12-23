# Logo family

Every site, game and helper has one logo, drawn the same way, so a row of browser tabs or a phone home screen reads as one family. This is the rulebook. The drawings are in `packages/foundation/logos/`, the checks in `scripts/logo-family.test.mjs`.

Status: **draft, waiting for the owner's yes to the set** (owner ask 2026-12-23). Until then no app's own files change, and the existing "Logo tile" rules in `docs/design-standard.md` stay in force.

## What a logo is

One tile, one symbol, one colour.

- **Tile.** A 64 by 64 square with 14 unit corners (the header's 7px at 32px). The header still shows it at 32px with the 2px ring in the page ink; that part of the header does not change.
- **Colour.** The tile is the app's own colour, moved into the one lightness band the Game Night front page paints its tiles in (`tone()` in `games/hub/public/shelf.js`: lightness 0.70 to 0.78, chroma 0.11 at most). The symbol is the page ink `#1B1A17`. It is the same in light and in dark, so a tab, a header and a home screen all look alike on any ground. Ink on the tile is at least 4.5:1 (the set measures 6.2:1 or better); the tile stands off the dark ground by 3:1 and the paper by 1.5:1.
- **Symbol.** One simple picture of what the app is about, drawn with strokes of **6 units**, round ends and round corners, and nothing else:
  - strokes (lines, curves, outlines of shapes), dots (radius 3.5 to 7), and at most one solid shape;
  - at most 8 pieces, and no text, letters, numerals, gradients, shadows, images or fills other than the one ink colour;
  - kept 10 units away from every tile edge, so it fits a 44 by 44 box; its longer side is 36 to 44; it is centred on its measured middle, not on its drawing coordinates;
  - roughly the same weight as its neighbours: 10 to 30% of the tile is ink;
  - gaps and holes at least one stroke wide (6 units), or the tab-size picture clogs.
- **No two alike.** At 16px and at 32px no two symbols may overlap by more than 70% (`overlap()` in `geometry.mjs`). The test names the pair; redraw one.
- **Original.** Every symbol is drawn here from a plain idea (a hat, a ladder, a lock). Nothing is traced from a published game's logo, pieces, cards or characters, from an icon library, or from another app. The old Mafia Night mask came from game-icons.net and goes with this change.
- **Not a letter.** A symbol never spells the name. Letters on some logos and pictures on others would break the family.

## Where it shows up

One drawing feeds every place a logo appears:

| Place | File | Made from |
|---|---|---|
| Header logo, 32px | `favicon.svg` (and `favicon-dark.svg`, the same shapes) | the drawing |
| Browser tab, 16 and 32px | `favicon.svg`, `favicon-32.png` | the drawing |
| Installed app, iPhone | `apple-touch-icon.png`, 180px, square corners (iOS rounds them) | the drawing |
| Installed app, Android and desktop | `icon-192.png`, `icon-512.png` (rounded tile on transparent), `icon-maskable-512.png` (full square, symbol at 62% so it stays inside the 80% safe circle) | the drawing |
| Share picture | `share.png`, 1200 by 630: the tile colour as the field, the symbol at 260px on the left, the app name in the app's display face and one line of what it is, "Made by hatethespurs" at the foot | the drawing |

App colours: a game's colour is its colour in `app.json` (`color`), a site's is its signature colour. `entities.mjs` holds them.

## Adding a logo (new game, site or helper)

1. Draw its symbol in `packages/foundation/logos/symbols.mjs` with the kit in `geometry.mjs`: `line`, `poly`, `circle`, `rrect`, `path` (strokes), `dot`, `solid`, `turn`. Keep coordinates inside 13 to 51.
2. Add the app to `entities.mjs` (id, name, group, folder, colour).
3. `npm run logo-family -- --write <id>`, then `npm run sync-logos` for `favicon-dark.svg`, then `node scripts/make-app-icons.mjs <app>` for the PNGs.
4. `node --test scripts/logo-family.test.mjs`. It fails on a symbol off the grid, too light or too heavy, too close to another, or an app folder with no logo.

If a game is renamed or re-themed, redraw its symbol from what the game is about now, and say so in the pull request. `npm run logo-family -- --check` lists apps that still draw their own logo.

## Why these choices

- One look in light and dark: the old logos changed tile and glyph by theme, which made a tab strip look different from the header. Ink on a mid-light tile reads on both grounds.
- The hub's own colour band keeps a bright mint and a deep red equal in weight (owner ask 2026-12-21, "orange muddy vs bright mint").
- Strokes of one weight, because that is what makes drawings by different hands look like one set.
