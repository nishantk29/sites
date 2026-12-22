# Playthrough

Seeded full-game playthroughs for every game with an engine. The owner asked for it on 2026-12-21: "Each game needs
several playthroughs to avoid bugs."

Each game keeps an adapter in `games/<game>/test/playthrough.adapter.js` and a one-line test,
`test/playthrough.test.js`, so its own `npm test` plays 50 seeded games. The root script runs deeper:

```sh
npm run playthrough                         # 50 games of every game, one game at a time, with the time each took
npm run playthrough -- --games=500          # a deep run
npm run playthrough -- --game=hearts,spades # some games
npm run playthrough -- --game=hearts --seed=hearts-17   # replay one seed exactly
PLAYTHROUGH_GAMES=500 npm test --prefix games/hearts    # the same through a game's own tests
PLAYTHROUGH_SEED=hearts-17 npm test --prefix games/hearts
```

## What every game gets

For each seed (`<game>-1` .. `<game>-N`, fixed strings, so 500 covers the 50) the harness plays one game to the end and
fails with the seed, the move number and a replay command if any of these break:

- No exception from the engine or the bot, and the bot's move is in the engine's own legal-move list (when it has one).
- The game ends within a step cap, and ends with a winner or a score.
- After every move the state is plain JSON: no NaN or Infinity, Map, Set, Date, class instance, function or cycle.
- The game's own invariants (the adapter's `check`) hold after every move.
- Resume from a save: the game is set up again from the seed (it must come out identical), played to a seeded move,
  saved and loaded through JSON, and the rest of the recorded moves must finish in exactly the same state. Hidden
  randomness (`Math.random`, the clock) or state that a save loses shows up here.

## Adapter

```js
export default {
  name: 'hearts',             // the seed prefix and the label in reports
  stepCap: 4000,              // moves before the game counts as stuck
  create(seed, rng) {},       // a new game for this seed
  isOver(state) {},
  apply(state, move) {},      // the engine's move function; must not change `state`
  pick(state, rng) {},        // the bot: the game's own computer where it has one, or legal-random moves
  legal(state) {},            // optional: the engine's legal moves; the bot's move must be one of them
  result(state) {},           // the winner or scores; null means the game ended without one
  check(state, { prev, move, seed, step }) {}, // the game's invariants: return a problem string, or null
  load(json) {},              // optional: turn a JSON save back into a state (defaults to the JSON itself)
};
```

Randomness the engine takes as an argument (dice rolls, prompts, hints) travels inside the move as a seed, so `apply`
stays a pure function and a resumed game replays exactly.

Helpers: `deckProblem(cards, n)` (every card exactly once), `refuses(apply, state, move, InvalidMove)` (an illegal move
is refused), `wildness(seed)` (how often the bots play a random legal move instead of the computer: every third seed
plays fully at random), `pickOne`, `rngFor`, `canonical`.

`test/harness.test.mjs` plants bugs in a toy game (a broken invariant, an endless loop, an exception, an illegal move,
a Set in the state, hidden randomness, no winner) and proves each one fails with a seed that replays it.
