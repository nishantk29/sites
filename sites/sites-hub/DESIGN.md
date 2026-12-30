# Homepage design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

A directory of the sites, where each one gets a band and a screen in its own colour, lettering and art. The page takes its looks from the sites themselves (each site's `card.json`).

## Colours

| Use | Light | Dark |
|---|---|---|
| Page and text | `#ffffff`, `#0d0f13` | `#0c0e12`, `#f2f4f8` |
| Header and footer | `#2b0a16` with `#fff4f6` text | `#220812` |
| Button | `#c8102e` | `#ff574b` |

Each site's band and screen use that site's own colours.

## Fonts

Shrikhand for the title, the list and the header name. Gabarito for reading. Each site's name is set in that site's own lettering.

## Art

Each site's own art, laid straight on its colour with no frame, moving where the site's art moves. Stills stand in without JavaScript or WebGL and under reduced motion.

## What to avoid

- Cards, boxes or frames round the pictures.
- A look for a site that the site itself does not have.
- Gradients, pill badges and glass.

## Other choices made on purpose

- The intro line ends with one plain underlined question, "Why hate the Spurs?", that goes to the rivalry page on the club history site. It sits in the same paragraph so it takes no extra room above the list.
- The layout stays: a first screen that lists every site, then one screen per site, settling one screen at a time. A name in the list opens that site straight away (2026-12-30); the row of marks goes to a site's screen. When the list is taller than the screen, it scrolls like any page to its last row before the sites begin (2026-12-30). On a phone the picture and its colour move with the finger.
- On each site's screen the picture, the words and the row of marks share one left and one right edge. Held upright, the picture is drawn to the room the words leave and the count stands above the marks. The description and the fact under it use the same width. `test/e2e/spacing.spec.js` measures it on every screen.
- How the cards are built and how to add a site: `README.md`.
