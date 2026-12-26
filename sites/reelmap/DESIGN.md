# Reelmap design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

The front of a cinema. The sign hangs over a fluted teal wall, your services are light cases, and posters hang in the sign's red frames.

## Colours

| Use | Light | Dark |
|---|---|---|
| Wall | `#dbeaea`, ink `#0b1b1e` | `#0d2529`, ink `#edf4f4` |
| Header and footer | `#0b2b2e` | `#061a1c` |
| Main button | `#0b2b2e` with white text | `#edf4f4` with dark text |
| Accent | `#0b6b72` | `#74d4da` |

The sign and frames use a deep red (`#a5101c`, `#8c1019` in dark) and milk glass (`#fff3d6`).

## Fonts

Stint Ultra Condensed for headings, the name and poster titles, tall and narrow like film credits. Josefin Sans for reading. Big Shoulders only for the letters on the sign.

## Art

- The marquee sign, drawn by `src/client/marquee.ts`: bulbs light the wall by night, and it throws a shadow by day.
- The wall is one repeating flute (`scripts/wall.mjs`).
- Real posters for the week's popular titles.

## What to avoid

- The old globe design.
- Glass or see-through headers and sheets.
- Motion beyond sheets sliding up, results settling and steps ticking.
- A light or dark button in the header; the choice lives in Settings.

## Other choices made on purpose

- Unpicked service cases are dark; picked ones are lit.
- One watch button on a title page. Features and data: `README.md`.
- The wall steps back behind Settings and How Reelmap works, where there is more to read.
- Red frames and the search field end where the page's text does. On a phone the odd choice out takes a whole row.
- Countries are named in full beside their flags, never by a two-letter code.
