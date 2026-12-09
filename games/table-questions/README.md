# Table Questions

Conversation cards for dinner. One phone in the middle of the table, 2 to 12 people, and nobody scores.

Play at [tablequestions.hatethespurs.com](https://tablequestions.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Layout

- `public/js/engine.js`: the rules as plain functions (decks, levels, favorites, names). No DOM.
- `public/js/cards.js`: the question bank, 25 questions per level per crowd.
- `public/js/app.js`: the screens.
- `public/styles.css`: the game's accent and the hub paper/ink tokens. Everything else comes from `public/family.css`, which is copied from `packages/game-kit`.
- `public/sw.js`: the offline cache. Its `FILES` list must name every file the game serves; `test/offline.test.js` checks it.

## Tests

```bash
npm test
```

The tests use Node's built-in runner and need no network. `test/engine.test.js` covers the deck rules, levels, favorites and the question bank. `test/offline.test.js` checks the offline cache list. `test/shape.test.js` checks the 404 page, the color scheme and the kit. `test/design.test.js` enforces the hub look (tokens, Geist only, buttons, shadows, contrast in light and dark, motion).

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.

## Offline cache

After any change under `public/`, bump `VERSION` in `public/sw.js` (`table-questions-vN`) and keep `FILES` in step with the files served.

## Live questions

Checked 2026-12-09 and not added. The only no-key sources of conversation prompts found (truth-or-dare bots, advice APIs) have no family-safe guarantee, no stated rate limit or uptime, and do not map onto the crowd and level decks that saved favorites point into by position. The bundled bank stays the only source.
