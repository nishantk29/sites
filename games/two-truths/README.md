# Two Truths

Two truths and a lie, run by the phone. One phone on the table, 3 to 10 people, no score sheet and no prompts to think of.

Play at [twotruths.hatethespurs.com](https://twotruths.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Files

- `public/index.html`, `public/styles.css`: the page and its look. `family.css` and the Geist font come from `packages/game-kit`; do not edit them here.
- `public/js/engine.js`: the rules, with no DOM. Shuffles take a seeded generator so tests can replay them.
- `public/js/prompts.js`: the prompt deck. Ids must not change once a game has been logged.
- `public/js/app.js`: the screens, the round steps and the timer.
- `public/sw.js`: the offline cache. Its `FILES` list must name every file a player needs.

## Rules

See [RULES.md](RULES.md).

## Offline and updates

The service worker caches the game on first visit, so it works with no signal. After any change in `public/`, bump `VERSION` in `public/sw.js` (for example `two-truths-v3` to `two-truths-v4`). Add any new file to `FILES`. The offline test fails if a listed file is missing or a module in `public/js` is not cached.

## Tests

```bash
npm test
```

This runs `node --test test/*.test.js`. The unit suite needs no network and no browser. `npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
