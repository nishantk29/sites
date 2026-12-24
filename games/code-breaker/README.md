# Running Order

A puzzle for one player, part of Game Night. Put a train of freight cars in its secret order from what each sent train brings back. It was Code Breaker until this redesign; the folder, the Worker and the address (codebreaker.hatethespurs.com) keep the old name.

All games: [gamenight.hatethespurs.com](https://gamenight.hatethespurs.com/)

## Develop

```sh
npm install
npm test                      # node --test test/*.test.js, the deploy gate
npm run dev                   # wrangler dev --local
node scripts/build-help.mjs   # after changing public/js/faq.js
node scripts/stamp-sw.mjs     # after changing any file in public/ (test/pwa.test.js fails on a stale sw.js)
node scripts/build-embedded.mjs && node scripts/build-deploy.mjs /tmp/deploy-code-breaker.js
```

`public/family.css` and the other kit files are copies: do not edit them here.

## Layout

- `public/js/engine.js`: rules (no DOM). `app.js`: the screen. `cars.js`: the wagons as SVG. `faq.js`: How to play.
- `RULES.md`: the rules. `DESIGN.md`: the look.
- `src/worker.js`: static assets plus security headers. No Durable Object.
