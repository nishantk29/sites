# Word ladder

Change one letter at a time, from a start word to an end word. Every step must be a real word from the list. Solo, daily plus unlimited practice, offline PWA.

- Live address (once deployed): https://wordladder.hatethespurs.com
- Rules: [RULES.md](RULES.md). Design notes: [DESIGN.md](DESIGN.md).
- Engine: `public/js/engine.js` (pure logic, seeded daily pair, BFS par). Word list: `public/js/words.js`.
- Tests: `npm test` from this folder. Deploy is blocked until the tests pass (`npm run deploy`).
- Service worker: `VERSION` stays `'dev'` in `public/sw.js`; the deploy build stamps a content hash (`scripts/stamp-assets.mjs`).
