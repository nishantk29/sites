# Rent Day

A roll-and-move property game for 2 to 6 players (people or computers, one phone). Hidden on the Game Night hub until approved. Original names, art and card text. Rules: `RULES.md`. Design: `DESIGN.md`.

## Layout (the engine has no DOM; all drawing sits behind one small view interface)
- `public/js/board-data.js`: the 28 spaces, grid and ring coordinates (`row`, `col`, `x`, `y`), colour sets, ALL colours (`COLOURS`, `SETS`, `PIECES`) and the card decks. Any view reads this.
- `public/js/engine.js`: pure rules. `newGame`, `legalMoves(state, seat)`, `apply(state, move)` returns a new state whose `ev` lists what happened; `currentSeat`, `netWorth`. Dice and cards come from a seed in the state.
- `public/js/ai.js`: Easy, Medium, Hard (`computerMove`, `computerMoveAsync`) on `card-table/ai`. `describe.js` turns events into plain text.
- `public/js/view2d.js` (the only drawing file) offers: `createView2D()` returns `{ mount(container, store), render(state), animate(events), settled() }`.
  - `store = { meta: { names, kinds }, state(), act(move), isHuman(seat), thinking() }`. The view calls `store.act(move)` for every player action (moves come from `legalMoves`).
  - `render(state)` redraws the whole position. `animate(state.ev)` plays events: `roll`, `move`, `bought`, `sold`, `rent`, `build`, `card`, `lockup`, `bankrupt`, `over` (shapes in `engine.js`).
  - `settled()` resolves when pieces stop moving; `app.js` waits on it before a computer moves. A 3D view replaces `view2d.js` with the same four functions.
- `public/js/app.js`: home, setup, turn loop (computers via `computerMoveAsync`), result. Tests: `npm test`; the strength bars run with `AI_ARENA=1 npm run test:arena`.
