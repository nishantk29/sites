# Manuals design

A reference book you search, built for a library far larger than today's (owner, 2026-12-21: sites do not share one design language; 2026-12-22: a huge library, much better headers and footers, fewer boxes).

- Header and footer are reading glasses (`glass.css`, `ink/glass.js`): the name under a bar magnifier and the menu under a round one, black frames, black ink on clear glass. On the front page the camera passes under them and is made bigger there. The page ends in a row of drawings with a magnifier that slides over them as they come up. Without the script or WebGL both pieces are plain and the footer is a plain band.
- The top bar is the family's one row (name, one menu) in safety yellow. Under it, the search: on the front page as part of the first screen, elsewhere as one row in the same band. Light or dark is a page (`/settings`), reached from the menu, so no script is needed.
- The front page leads with a picture of the things themselves, then the search.
- Two ways in under it: the device type, each with its object, and the maker, by a letter index (`/brands/<letter>`). The front page never lists every brand.
- The drawings are one set of pen and ink, original to this site: the front page's camera, taken apart along its lens, and one object per device type. A drawing is a list of strokes in `public/ink` (each with its own pressure, heavier away from the light, broken where the light falls), not an outline with a wobble added. Ink only: no fills, no paper, no colour. It takes the page's text colour, so dark mode is light ink on the dark ground.
- Each drawing does the one thing its manual is about: the bonnet lifts, the shutter closes, the thermostat turns up, the kettle pours. It is inked afresh for every frame, 12 a second, and rests still.
- Rows, not cards. A result is one full-width link that says what it is, how many files it has and where they come from ("Maker's own" or "Internet Archive scan").
- Long results can be narrowed by type and brand, and are paged at 40.
- Every page about a search or a model offers other places to look.
- One filled button per page. Every download shows the exact file name it will save as, in mono, before the click.
- The footer is the shared one (the site's name, Credits, Made by hatethespurs) in the same band, under its drawings.
- Dark is a deep shade of the same yellow.
- Headings and the name are Jost 700, like an old instruction book. Everything else is Atkinson Hyperlegible Mono, which keeps 0 and O apart in model numbers. Both ship with the site in `public/fonts/`. Vietnamese and Hausa use the device's own fonts. Sizes come from the shared type scale.
- Light and dark follow the device. The choice (Automatic, Light, Dark) is on `/settings`. No inline script: the Worker reads the family `theme` cookie and writes `data-theme` on `<html>`.
- Motion: a button press, a row's hover tint, and the drawings. One drawing moves at a time: the front picture first, each device once as it comes into view, then any one that is pointed at or focused. Nothing loops. All of it stops under reduced motion.
- Two small scripts: `public/ink/play.js` moves the drawings and `public/ink/glass.js` draws the glass; every page is whole without them. Search is a GET form, the suggestions are a `<datalist>`, Settings is a POST form.
- Controls and rows are 52px tall; plain links in lists are 44px. Text contrast is 4.5:1 or better in light and dark.
- Copy follows `docs/voice.md`: plain words, short sentences, sentence case, no em dash.
