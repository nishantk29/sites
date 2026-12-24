# Slack Tide

A tile-drafting game for a TV and phones. Take creatures from three currents and let them sink into your pool.
Rules: [RULES.md](RULES.md). Built, not live: hidden from Game Night until approved.

## Ways to play
- **TV and phones**: open `/?tv` on the TV (or choose Play on a TV), then scan the code with each phone.
- **One shared screen**: people take turns, computers fill the rest. Works offline.
- **Phones only**: host a room and share the code.

## Files
- `public/js/engine.js` rules and scoring; `ai.js` computer players
- `public/js/room.js` the room (packages/rooms, "Seats") and what the TV may see; `src/worker.js` adds the TV socket
- `public/js/app.js`, `play-screen.js`, `tv.js`, `draw.js`, `art.js` screens and drawings (all drawn for this game)

## Run and test
```sh
npm test                               # rules, computers, room
npx wrangler dev                       # play locally
node test/e2e/table.mjs <url> <dir>    # a whole game: TV and two phones, then one screen; saves pictures
```
