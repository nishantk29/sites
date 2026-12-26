# Right of Way

A driving game: Sheikh Zayed Road, Dubai, from the Trade Centre to the Downtown turn-off.

Its address will be rightofway.hatethespurs.com once deployed. Hidden from the Game Night front page. See [RULES.md](RULES.md) and [DESIGN.md](DESIGN.md).

## The map

`public/data/dubai.json` is made by `python3 tools/map.py` (needs `pyarrow` and `shapely`) from Overture Maps release 2026-12-16.0: roads, the metro line and building outlines with heights. Sources in this area are OpenStreetMap, Microsoft ML Buildings and TomTom, all under the Open Database License, so this file is shared under the same licence. The credit stays on the drive screen and on the Credits page.

## Tests

```bash
npm test                    # rules, map data, a simple driver finishing the route
node test/e2e/drive.mjs     # the whole route in Chromium, by touch and by keyboard, with pictures
```

Add `?fps=1` to the address to see the frame rate on a real device.

`npm run deploy` runs the tests first and will not call Wrangler if one fails.
