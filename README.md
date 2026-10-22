# Game Night home

A small static home page that links to the Game Night games. It is served at
`games.hatethespurs.com` by a Cloudflare Worker with static assets.

## Layout

- `public/` : the page (`index.html`, `styles.css`, `app.js`), fonts and the favicon.
- `src/worker.js` : passes every request to the assets binding.
- `wrangler.jsonc` : Worker config (`games-home`, assets from `./public`).

No libraries, no analytics. Fonts are SIL OFL (license texts in `public/fonts/`).

## Each card

Each card copies its game's palette and type (read from the game repos, not shared code):

- **Mafia Night**: blood-red card, brass pill. Tap flips the card like a role reveal.
- **Quest Night**: royal navy card, gold pill. Tap lifts the card with a gold shimmer.
- **The Gilded Chamber**: gold card, red-orange pill. Tap fans out deco lines and zooms the card.

A tap runs the card's animation for about 500 ms, then opens one shared modal with the
game's name, player count and a short description, a Play button and a close button.
The modal closes with the close button, Esc, or a tap outside it; focus returns to the card.
Cards are flat colour blocks with no glass. Presses spring on transform only. The modal panel is the
only Liquid Glass: it tilts a little with the pointer, and its Play pill is full width at the bottom. Devices with
4 or fewer cores or memory (`navigator.hardwareConcurrency` or `navigator.deviceMemory`), and
browsers without `backdrop-filter`, get a flat pop, no tilt and solid panels.
With `prefers-reduced-motion` there is no animation: the modal just appears. Without
JavaScript, the Play links are plain links and go straight to the game.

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
