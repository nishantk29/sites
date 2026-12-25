# Rooftops

Build a town from cards, charge rent, and raise your roofs first. The folder and address keep the earlier name, property-deal.

Play at [rooftops.hatethespurs.com](https://rooftops.hatethespurs.com). The old address, propertydeal.hatethespurs.com, still works and carries saved games over (`public/js/moved.js`). Part of [Game Night](https://gamenight.hatethespurs.com).

## Rules

See [RULES.md](RULES.md).

## Tests

```bash
npm test
```

`npm run deploy` runs the tests first and will not call Wrangler if one fails. Deploy also needs `CLOUDFLARE_API_TOKEN`. Only Nishant starts a deploy.
