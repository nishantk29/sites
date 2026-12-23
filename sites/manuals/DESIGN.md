# Manuals design

A reference book you search, built for a library far larger than today's (owner, 2026-12-21: sites do not share one design language; 2026-12-22: a huge library, much better headers and footers, fewer boxes).

- The top bar is the family's one row (name, one menu) in safety yellow. Under it, the search: on the front page as part of the first screen, elsewhere as one row in the same band. Light or dark is a page (`/settings`), reached from the menu, so no script is needed.
- The front page leads with a picture of the things themselves, then the search.
- Two ways in under it: the device type, each with its object, and the maker, by a letter index (`/brands/<letter>`). The front page never lists every brand.
- The objects are one set, made by `tools/art` from rounded solids: white, charcoal and one red part, with a soft shadow. The same pictures serve light and dark.
- Rows, not cards. A result is one full-width link that says what it is, how many files it has and where they come from ("Maker's own" or "Internet Archive scan").
- Long results can be narrowed by type and brand, and are paged at 40.
- Every page about a search or a model offers other places to look.
- One filled button per page. Every download shows the exact file name it will save as, in mono, before the click.
- The footer is the shared short one (Credits, Made by hatethespurs) in the same band.
- Dark is a deep shade of the same yellow.
- Type is the device's own: `system-ui` for text, `ui-monospace` for file names. No web font is loaded. Sizes come from the shared type scale.
- Light and dark follow the device. The choice (Automatic, Light, Dark) is on `/settings`. No inline script: the Worker reads the family `theme` cookie and writes `data-theme` on `<html>`.
- Motion: a button press, a row's hover tint, and an object lifting on hover. All stop under reduced motion.
- No client JavaScript of its own. Search is a GET form, the suggestions are a `<datalist>`, Settings is a POST form.
- Controls and rows are 52px tall; plain links in lists are 44px. Text contrast is 4.5:1 or better in light and dark.
- Copy follows `docs/voice.md`: plain words, short sentences, sentence case, no em dash.
