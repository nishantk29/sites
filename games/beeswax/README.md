# Beeswax

Polish the museum before it opens. The exhibits would rather you didn't.

Play at [beeswax.hatethespurs.com](https://beeswax.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
