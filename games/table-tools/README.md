# Table Tools

Helpers for a real table, on one phone: a score keeper with sheets for named games, a turn timer and a first player picker. Not live; it would be served at tabletools.hatethespurs.com.

One app rather than three, so one icon opens mid-game, names are typed once, the picker can hand the first turn to the timer, and each new game is a sheet and not a new site.

## Adding a game

Add one entry to `public/js/games.js` (fields, what each is worth, tie breaks), a worked example to `test/games.test.js`, and its source to `RULES.md`.

## Held back

One sheet on the suggested list is not here: `scripts/banned-names.test.mjs` (R-036) bans that game's name anywhere in the repo, so it waits for the owner's say.

## Its box on Game Night

`app.json` has no `hub` entry, so Game Night does not list it. When the owner approves, add:

```json
"hub": [{ "order": 45, "id": "tabletools", "visible": true, "kind": "helper", "name": "Table Tools",
  "href": "https://tabletools.hatethespurs.com", "players": "1-10 players", "min": 1, "max": 10,
  "situations": ["living-room", "dinner"], "styles": ["one-phone"],
  "tag": "Keep score, time turns, pick who starts.",
  "about": "A score keeper, turn timer and first player picker for any game on your table, with score sheets for popular board games.",
  "color": "#F0654A", "ink": "#1B1A17",
  "mark": "<path d=\"M14 6h20v4c0 7-5 9-7 14 2 5 7 7 7 14v4H14v-4c0-7 5-9 7-14-2-5-7-7-7-14z\"/>" }]
```

then `npm run build-registry` and `node scripts/prerender-games.mjs` in `games/hub`.
