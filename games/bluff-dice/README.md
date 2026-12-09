# Bluff Dice

Liar's dice for 2 to 4 players at one table. Pass one phone, or let the current player scan a code that shows only their dice.

Play at [bluffdice.hatethespurs.com](https://bluffdice.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md). Ones are wild. A short bid costs the bidder a die. A true bid costs the caller a die. Last cup wins.

## Tests

```bash
npm test
```

After any change under `public/`, restamp the service worker: `node scripts/stamp-sw.mjs`. The suite fails on a stale stamp.

`npm run deploy` runs that suite first and will not call Wrangler if a test fails. Deploy also needs `CLOUDFLARE_API_TOKEN` in the environment. The custom domain is `bluffdice.hatethespurs.com`.
