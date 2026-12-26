# Manuals design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

A reference book you search, built for a very large library. Instruction-book yellow, and ink drawings of the things themselves.

## Colours

| Use | Light | Dark |
|---|---|---|
| Header, footer and front band | `#ffd21e`, ink `#111314` | `#372b00`, ink `#fbf6e2` |
| Page | `#fff3c4` | `#1a1500` |
| Filled button | `#111314` with `#ffd21e` text | `#ffd21e` with `#1a1500` text |
| Links | `#0b57d0` | `#9cc2ff` |

## Fonts

Jost, bold, for headings. Atkinson Hyperlegible Mono for everything else, including the name, because it keeps 0 and O apart in model numbers. Vietnamese and Hausa use the device's own fonts.

## Art

- One set of pen and ink drawings, original to this site: the front page's camera taken apart along its lens, and one object per device type.
- Each drawing is a list of strokes (`public/ink`), heavier away from the light and broken where the light falls. Ink only, in the page's text colour.
- Each does the one thing its manual is about: the bonnet lifts, the shutter closes, the kettle pours. 12 frames a second, then rest.

## What to avoid

- Fills, paper texture, colour in the drawings, or an outline with a wobble added.
- Cards and boxes round rows.
- Looping motion, or two drawings moving at once.
- More than one filled button on a page.

## Other choices made on purpose

- The top bar is the family's one row (name, one menu) in safety yellow. Under it, the search: on the front page as part of the first screen, elsewhere as one row in the same band. Light or dark is a page (`/settings`), reached from the menu, so no script is needed.
- The front page leads with a picture of the things themselves, then the search.
- Two ways in under it: the device type, each with its object, and the maker, by a letter index (`/brands/<letter>`). The front page never lists every brand.
- Rows, not cards. A result is one full-width link that says what it is, how many files it has and where they come from ("Maker's own" or "Internet Archive scan").
- Long results can be narrowed by type and brand, and are paged at 40.
- Every page about a search or a model offers other places to look.
- One filled button per page. Every download shows the exact file name it will save as, in mono, before the click.
- The footer is the shared short one (Credits, Made by hatethespurs) in the same band.
- Motion: a button press, a row's hover tint, and the drawings. One drawing moves at a time: the front picture first, each device once as it comes into view, then any one that is pointed at or focused. Nothing loops. All of it stops under reduced motion.
- One small script, `public/ink/play.js`, moves the drawings; every page is whole without it. Search is a GET form, the suggestions are a `<datalist>`, Settings is a POST form.
- Controls and rows are 52px tall; plain links in lists are 44px. Text contrast is 4.5:1 or better in light and dark.
- Copy follows `docs/voice.md`: plain words, short sentences, sentence case, no em dash.
- A search for a brand and a kind of device ("samsung tv") goes straight to that page of manuals.
- Buttons are filled or outlined, never plain words. Lists of links start on the page's left edge.
- On a phone the path at the top leaves out the page you are on: the title is right under it.
