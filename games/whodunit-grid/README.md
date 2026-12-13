# Whodunit grid

Place the suspects in the mansion. Every clue must hold.

Play at [whodunit.hatethespurs.com](https://whodunit.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
