# Game Night home

A small static home page that links to the Game Night games. It is served at
`games.hatethespurs.com` by a Cloudflare Worker with static assets.

## Layout

- `public/` : the page (`index.html`, `styles.css`, `app.js`), fonts and the favicon.
- `src/worker.js` : passes every request to the assets binding.
- `wrangler.jsonc` : Worker config (`games-home`, assets from `./public`).

No libraries, no analytics. Fonts are SIL OFL (license texts in `public/fonts/`).

## Look

Copies the iPhone Transit app's visual language (no assets copied): near-black base, big stacked
rounded cards, each a saturated solid colour block with a chunky SVG icon badge, a huge Rubik 900
title and big player numerals.

- **Mafia Night**: noir red and gold.
- **Quest Night**: royal navy and gold.
- **The Gilded Chamber**: warm orange deco with deep red and muted blue.

Each card is built from SVG layers at different `translateZ` values inside a perspective list. Cards
tilt with the pointer or touch (and `deviceorientation` where allowed) through one rAF-driven spring
loop (transform and opacity only), and press down then spring back with overshoot. A tap pops the card
toward the viewer, then a Liquid Glass bottom sheet springs up (grab handle, drag down, backdrop tap
or Esc to close; focus returns to the card) with a pill Play button. Each card is a plain link, so
without JavaScript it goes straight to the game.

Reduced motion, 4 or fewer cores or 4 GB or less memory (`hardwareConcurrency`, `deviceMemory`)
get the flat mode (`html.flat`): no tilt, no springs, no blur, solid sheet. Browsers without
`backdrop-filter` also get a solid sheet.

Font: Rubik variable (SIL OFL, license in `public/fonts/`), self-hosted.

## Local preview

```sh
npx wrangler dev
```

## Deploy

```sh
npx wrangler deploy
```

## After the DNS move

The games are moving to their own domains. When that happens, update the three
Play links in `public/index.html`:

| Game | Current link | New link |
| --- | --- | --- |
| Mafia Night | `https://mafia-app.hatethespurs.workers.dev` | `https://mafia.hatethespurs.com` |
| Quest Night | `https://quest-night.hatethespurs.workers.dev` | `https://avalon.hatethespurs.com` |
| The Gilded Chamber | `https://council-night.hatethespurs.workers.dev` | `https://secrethitler.hatethespurs.com` |
