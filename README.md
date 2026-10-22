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

- **Mafia Night**: dark room, brass button. Tap flips the card like a role reveal.
- **Quest Night**: navy and gold. Tap lifts the card with a gold shimmer.
- **The Gilded Chamber**: cream card, red-orange button. Tap fans out gold deco lines and zooms the card.

Taps run for about 500 ms and then navigate. With `prefers-reduced-motion`, or without
JavaScript, the Play links navigate at once. The Play buttons are real `<a href>` links.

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
