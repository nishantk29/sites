# Manuals design

A reference utility with its own look (owner, 2026-12-21: sites do not share one design language). The page exists to get a person from a brand or model number to the maker's PDF, saved under a clear name.

- Search first. Home is one search box, then every brand in one plain alphabetical list (2 columns on a phone, 3 on a tablet, 4 on a laptop). No letter grid, no groups to open.
- Type is the device's own: `system-ui` for text, `ui-monospace` for file names. No web font is loaded. Sizes come from the shared type scale.
- Neutral ground, hairline rules, one filled button per page in ink: "Search" on home, "Download PDF" on a model. Blue is for text links only. Colours live at the top of `public/site.css`, light and dark.
- Rows, not cards. A search result or a brand's model is one full-width link to the model page.
- Every download shows the exact file name it will save as, in mono, before the click.
- Light and dark follow the device. The choice (Automatic, Light, Dark) is on `/settings`, linked from the footer and Help. There is no theme button in the header and no inline script: the Worker reads the family `theme` cookie and writes `data-theme` on `<html>`.
- Motion: a button press (80ms) and a row's hover tint. Nothing else moves. Both stop under reduced motion.
- No client JavaScript of its own. Search is a GET form, the suggestions are a `<datalist>`, Settings is a POST form.
- Controls and rows are 52px tall; plain links in lists are 44px. Text contrast is 4.5:1 or better in light and dark.
- The top bar and footer are the shared markup (`packages/nk-design-system/chrome`, with `theme: false`), restyled here. `public/ds` is a synced copy; do not edit it.
- Copy follows `docs/voice.md`: plain words, short sentences, sentence case, no em dash.
