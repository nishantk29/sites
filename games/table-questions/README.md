# Table Questions

Conversation cards for dinner. One phone in the middle of the table, 2 to 12 people, and nobody scores.

Play at [table.hatethespurs.com](https://table.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Layout

- `public/js/engine.js`: the rules as plain functions (decks, levels, favourites, names). No DOM.
- `public/js/cards.js`: the question bank, 25 questions per level per crowd.
- `public/js/app.js`: the screens.
- `public/styles.css`: the game's accent, background and ink. Everything else comes from `public/family.css`, which is copied from `packages/game-kit`.
- `public/sw.js`: the offline cache. Its `FILES` list must name every file the game serves; `test/offline.test.js` checks it.

## Tests

```bash
npm test
```

The tests use Node's built-in runner and need no network. `test/engine.test.js` covers the deck rules, levels, favourites and the question bank. `test/offline.test.js` checks the offline cache list. `test/shape.test.js` checks the 404 page, the colour scheme and the kit.

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
