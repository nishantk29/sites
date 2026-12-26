# Slack Tide design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`): a deep petrol band for
the top, the foot and the front picture, a pale water ground by day and a deep one by night, no boxes, one filled button.
Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#1FA6B8` |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |

## Pieces
Five full-colour square tiles, each with one creature in a second colour and a shape that reads without colour. Each lands
its own way at the end of its fall, from the top of the pool (kelp sways, mussel closes, starfish turns, urchin bristles, crab sidesteps), once, under 500ms, and not at all
under reduced motion. No ambient background.

## The water
The table is one solid scene, the same by day and night: lit water with the three currents, a swell, then deep water with
your pool on a strip of sand. It runs edge to edge. Inside `.sl-water` the kit's page and ink colours are turned over, so
the kit's own buttons stay clear on it. Pieces are sized from the height of the screen (`--piece`), so a whole move fits a
small iPhone with the buttons in reach. A picked creature is outlined where it lies in its current: solid for the next one
to place, dashed for the ones after, faded once it has a column. The end screen opens on the winner's pool.

## TV
No footer. Type is sized from the screen height so it reads from a sofa and nothing scrolls. Nothing is typed on the TV.

## Title face (2026-12-25)

Titles use Fondamento, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
