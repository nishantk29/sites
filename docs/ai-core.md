# Search-AI core (computer opponents)

One shared, game-agnostic engine for the Easy, Medium and Hard computers, in `packages/card-table/ai/`. Pure ES modules, no DOM, no
`Math.random`, no globals: it runs offline in the browser and in Node, and is deterministic for a fixed seed.

## Adapter

A game passes `search(adapter, state, opts)` an object of pure functions (full contract at the top of `ai/ismcts.js`):
`legalMoves(state, seat)`, `apply(state, move)`, `isTerminal(state)`, `reward(state, seat)` (0 to 1), `currentSeat(state)` and
`determinize(state, seat, rng)`, which re-deals every hand the seat cannot see from what is unseen and may read an opponent's real
hand for its size only. `opts`: `iterations`, `maxMillis`, `exploration` (UCB1, 0.7), `seed`, `rolloutPolicy`.
It returns `{ move, iterations, ms, children }`. The deadline is checked inside rollouts too, so `maxMillis` is kept to within
about 15%. A fixed seed with an iteration limit gives the same move every time; a time cut-off depends on the device.

`createSearch(adapter, state, opts)` is the same search run a piece at a time, for the browser: `step(sliceMillis)` runs whole
iterations for about that long and returns true when the search is finished, and `result()` is what `search` returns. A page
calls `step(40)` and yields between calls so it never freezes. It is one tree and one random stream, so with an iteration limit
the move is the same however the search is sliced (Gin Rummy and Cribbage use it as `chooseMoveAsync`).

## Levels

`levelConfig(level)` in `ai/levels.js`: Easy has no search (the game uses its own heuristic) and plays a random legal move 20% of
the time; Medium searches 60 iterations or 80 ms; Hard searches 600 iterations or 280 ms. `loadLevel(gameKey)` and
`saveLevel(gameKey, level)` use `localStorage` (key `gn:ai-level:<game>`), fall back safely when it is blocked, and default to Hard.

## Win-rate bars (each game's AI PR must test these on its own engine, 200 seeded games)

Hard beats Easy at least 90%. Hard beats Medium at least 65%. Medium beats Easy at least 70%. `ai/arena.js` has
`playSeeded(adapter, strategies, seeds, { duplicate })` and `levelStrategy(adapter, level, heuristic)` for this. With `duplicate`
each deal is played from every seat, which cancels deal luck. A game adapter also needs `initial(seed, seats)`.

## Using it in a game

`sync-kit` copies only the listed kit files into each game, so `ai/` is not in any game yet and `card-table/index.js` does not
export it (a copied index would import files the game lacks). A game opts in by adding the `ai/` files to its copy list.

## Credit

The design is our own. Algorithm reference: Cowling, Powley and Whitehouse, "Information Set Monte Carlo Tree Search", IEEE
Transactions on Computational Intelligence and AI in Games, 2012. For ideas we also read the MIT-licensed grwhitehead/jsmcts and
johnameyer/ismcts. We copied no code from either.
