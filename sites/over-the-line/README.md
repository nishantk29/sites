# Over the Line

https://overtheline.hatethespurs.com. Type a Premier League claim and see if it is true: yes, no or it depends, with the numbers drawn on a pitch. A ball on a goal line gives the verdict, by the laws of the game: all of it has to be over.

Everything runs in the reader's browser. There is no server code (`public/_headers` holds the security headers), no model and no account.

## Parts

- `public/js/read.js` turns a sentence into clubs, players, seasons, numbers and intent. `ask.js` hands that to `future.js` (this season), `myths.js` (sayings), `clubs.js`, or `men.js` (players), and refuses what the data does not hold.
- `public/js/roles.js` answers "best right winger" and "better than" from this season: everyone in the same job, ranked on five or six measures and placed by the average. `scripts/roles.mjs` works out each regular's job at build time, because the source only says goalkeeper, defender, midfielder or forward. `form.through` in `people.json` is the date of those numbers, and `due.mjs` also asks for a refresh when the weekly player file is newer.
- `public/js/league.js` and `people.js` count from the files in `public/data/`.
- `public/js/charts.js` draws the charts, `scene.js` the goal line, `rows.js` the claims whose balls roll to their answers, `glossary.js` the football words. `app.js` lays out the page.
- `public/data/` is built. `node scripts/sources.mjs` downloads the open data into `.raw/`, then `node scripts/build-data.mjs` rebuilds league, people and forecast. `pitch.json` (2017/18 touches) is built once by `build-pitch.mjs`.
- `public/js/model.js` is the forecast's arithmetic. The build runs it 10,000 times for `forecast.json`; `/simulations/` (`public/js/sims.js`) runs the same code with the same ratings and seed in the reader's browser, so it lands on the same chances.
- `/matches/` (`public/js/matches.js`) shows the latest round and a prediction for every match left. `scripts/rounds.mjs` works both out from the season's fixtures (`scripts/fixtures.mjs`) into `round.json` and `predictions.json`. A prediction is final two hours before kick-off and later builds keep it, so never delete `predictions.json`: it is the record of how they did.
- `scripts/backtest.mjs` runs the forecast on past seasons and writes `record.json`, which `/method/` quotes.
- The site refreshes itself after every round. Each morning `.github/workflows/over-the-line-refresh.yml` runs `scripts/due.mjs`, which says whether a round has finished that the site does not have; if so it rebuilds, tests, opens a pull request, waits for CI, merges, deploys and checks the live file. If any step fails the site keeps its old numbers and the run shows red. To run it by hand, tick `force` in the Actions tab.

## Tests

`npm test`. `records.test.js` checks season records against the record books. `claims.test.js` checks claims against answers worked out by hand (`claims.js`), recounted from the raw files with a separate script. Answers about the current season are only compared while the data is from the day they were checked.
