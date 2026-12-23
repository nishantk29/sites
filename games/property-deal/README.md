# Rooftops

Build a town from cards, charge rent, and raise your roofs first. The folder and address keep the earlier name, property-deal.

Play at [propertydeal.hatethespurs.com](https://propertydeal.hatethespurs.com) once it is deployed. Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
