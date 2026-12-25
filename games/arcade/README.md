# Arcade

Original arcade games that save to your phone and play with no signal. Hidden on Game Night until approved.

Play at [arcade.hatethespurs.com](https://arcade.hatethespurs.com) once it is deployed.

## Adding a game

1. Add `public/js/games/<id>.js` exporting `meta` (id, name, accent, field, peek, how, keys, buttons, optional options) and `create()`. Draw it with `public/js/look.js`.
2. Add one line to `public/js/registry.js` (`id: '<id>'`), then run `node tools/posters.mjs` for its home picture. The service worker reads that list to precache the game's code.

## Tests

```bash
npm test
```

`test/` covers game logic, the shell shape and the offline run (Playwright WebKit with the network cut). `npm run deploy` runs the tests first.
