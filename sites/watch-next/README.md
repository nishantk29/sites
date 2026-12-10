# Watch Next

Name a few movies or shows you like, pick a mood, and get picks with a reason for each. Plain HTML, CSS and JavaScript, one Cloudflare Worker, no framework and no dependencies.

## How it works

- **Sample mode (no setup).** The page uses `public/data/sample.json`, a short built-in list with approximate genres. Search filters that list. Picks are computed in the browser.
- **Live mode.** When the Worker has a TMDB read token, search and the candidate pool come from TMDB through `/api/*`. The token never reaches the browser.

The ranking is in `public/js/recommend.js`. A title scores on three things: how many of your likes share its genres (most weight), whether its genres fit the mood you picked, and its TMDB rating when it has one. Each pick lists up to two reasons, such as "Shares Crime and Drama with Heat".

## Set up the TMDB token (you run this, not the chat)

From this folder, in a terminal, and paste the token only at the prompt:

```sh
npx wrangler secret put TMDB_READ_ACCESS_TOKEN
```

Without the token, the site still works in sample mode.

## Test

```sh
npm test     # node --test: ranking, normalizing, sample list, Worker API
npm run check   # repo guard: secrets, banned names, dark-mode toggles
```

## Not in this version

- Where to stream. Reelmap already does that; the footer links to it.
- A custom domain. `wrangler.jsonc` has no route yet. Nothing here is deployed.

## Credit

This product uses the TMDB API but is not endorsed or certified by TMDB.
