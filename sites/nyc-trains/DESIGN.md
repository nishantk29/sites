# NYC Trains design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

The subway's own materials: a station's name laid in glazed tile, highway-sign lettering, and the line colours. Your first stop's name is the station sign.

## Colours

| Use | Light | Dark |
|---|---|---|
| Header and footer | `#101010` with white text | same |
| Page | `#ffffff`, ink `#101318` | `#0d1016`, ink `#f2f4f8` |
| Blue band | `#0039a6` | `#0a2a6b` |

Line colours and bullets come from the MTA's and PATH's own data.

## Fonts

Righteous for headings and the name, round built shapes that sit well in station tile. Overpass, drawn from highway signs, for reading.

## Art

- A wall of glazed tile with the first saved stop's name over a bridge. The tiles never move: a train's lights cross them when a train really pulls in (`public/station-wall.js`, `public/wall/`).
- Saved bike docks get a tile wall too, with one tile for each space.
- The live map, with stations marked by shape and line colour.

## What to avoid

- Boxes and outlines round stations. A station is a colour, a name and its times.
- Line colours that differ from the official ones.
- Tiles that drift or loop with no train there.
- Glass headers or footers.

## Other choices made on purpose

- Tabs are plain words with the current one underlined, in one row on the black band under the header, on the front page and the learn pages alike. Changing tabs never moves them. On a phone the learn row swipes and fades at its edges.
- The page opens on its tab before the first paint (the small script at the end of `main` in index.html, same rule as `showView`), so nothing jumps.
- How the map and live data work: `README.md`.
