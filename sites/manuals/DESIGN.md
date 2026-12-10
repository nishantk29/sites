# Manuals design

Plain, fast and ad free. The page exists to get a person from a model number to the right PDF.

- Tokens and base styles come from the shared design system in `public/ds` (Geist, ink outlines, warm paper). Do not edit the copy. Site rules live in `public/site.css`.
- One accent (blue). One primary button per page: "Download PDF". The maker's own page is the outlined secondary.
- No client JavaScript. Search is a plain GET form, so it works everywhere and can be linked.
- Every download shows the exact file name it will save as, before the click.
- Targets are 44px or more. Text contrast is 4.5:1 or better in light and dark.
- Sentence case labels, no all caps, no emoji, no gradients.
- Copy follows `docs/voice.md`: plain words, short sentences, no em dash.
