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

Each card is flat SVG layers on a plain CSS scroll-snap feed (`y mandatory`, `snap-stop: always`, cards exactly
the scroller's height, `100svh`). Nothing is transformed or animated on scroll, and there is no tilt, no
`deviceorientation` and no IntersectionObserver: stability over effects. Only `#games` scrolls; html/body
are fixed. A slim dot rail on the right edge (44px tap targets, `aria-current`) tracks `scrollTop` and jumps
on tap. A search pill in the header (match game name plus alt names, kept in `ALT` in `app.js` or an optional
`alt: []` in `games.js`; hidden games never appear) jumps to a card. Tapping a card opens a bottom
sheet (grab handle, drag down, backdrop tap or Esc to close; focus returns to the card) with a pill Play
button. Each card is a plain link, so without JavaScript it goes straight to the game.

Reduced motion gets `html.flat` (no sheet spring); low-end devices and browsers without `backdrop-filter`
get a solid sheet.

Font: Rubik variable (SIL OFL, license in `public/fonts/`), self-hosted.

## Local preview

```sh
npx wrangler dev
```

## Deploy

```sh
npx wrangler deploy
```

## Play links

The Play links in `public/index.html` point at each game's own domain:

| Game | Play link |
| --- | --- |
| Mafia Night | `https://mafia.hatethespurs.com` |
| Quest Night | `https://avalon.hatethespurs.com` |
| The Gilded Chamber | `https://secrethitler.hatethespurs.com` |
| Black Aces | `https://blackaces.hatethespurs.com` |
| The Odd Card | `https://oddcard.hatethespurs.com` |

The home page is served at `https://gamenight.hatethespurs.com` (its canonical URL), and
`games.hatethespurs.com` redirects there with a 301 in `src/worker.js`.
