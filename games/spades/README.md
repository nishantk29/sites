# Spades

Four-player partnership Spades. Play with a computer partner against two computer opponents, or pass the phone with two or four people.

Play at [spades.hatethespurs.com](https://spades.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

## Deploy note

The Worker name and route in `wrangler.jsonc` belong to this app only. `npm run check-deploy-names` fails if another app reuses them (Gin Rummy did on 2026-12-14 and overwrote the live Spades Worker until this redeploy).
