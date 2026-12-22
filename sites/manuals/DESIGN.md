# Manuals design

A reference book you search, built for a library far larger than today's (owner, 2026-12-21: sites do not share one design language; 2026-12-22: a huge library, much better headers and footers, fewer boxes).

- The top bar is the search. A safety-yellow band holds it on every page and stays put; on the front page it opens into the whole first screen. It is this site's own bar (`scripts/site-identity.json`), with no theme button.
- Two ways in under the search: the device type, drawn as line art, and the maker, by a letter index (`/brands/<letter>`). The front page never lists every brand.
- The drawings are one set, made by `tools/art` from simple solids: ink lines over one yellow part. They are CSS masks, so one file serves light and dark.
- Rows, not cards. A result is one full-width link that says what it is, how many files it has and where they come from ("Maker's own" or "Internet Archive scan").
- Long results can be narrowed by type and brand, and are paged at 40.
- Every page about a search or a model offers other places to look.
- One filled button per page. Every download shows the exact file name it will save as, in mono, before the click.
- The footer is the back cover: black, with what the site promises about its files.
- Type is the device's own: `system-ui` for text, `ui-monospace` for file names. No web font is loaded. Sizes come from the shared type scale.
- Light and dark follow the device. The choice (Automatic, Light, Dark) is on `/settings`. No inline script: the Worker reads the family `theme` cookie and writes `data-theme` on `<html>`.
- Motion: a button press, a row's hover tint, and a drawing lifting on hover. All stop under reduced motion.
- No client JavaScript of its own. Search is a GET form, the suggestions are a `<datalist>`, Settings is a POST form.
- Controls and rows are 52px tall; plain links in lists are 44px. Text contrast is 4.5:1 or better in light and dark.
- Copy follows `docs/voice.md`: plain words, short sentences, sentence case, no em dash.
