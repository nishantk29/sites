# Brass Wallet

A phone wallet for Brass: Birmingham, for 2 to 4 players. The board stays on the table. The app keeps money, spending, income, loans and VP, works out the turn order and pays income. It does not check board moves: players do what the board says and tap what they paid or gained.

This file describes what the code does today. Every number lives in `public/js/rules.js`. The game logic is the reducer in `public/js/table.js` (`reduce`), the same code offline and in the room. Who may do what over a socket is in `public/js/room.js`. The Room Durable Object is in `src/worker.js`. Tests are in `test/`. "rules" means `test/rules.test.js`, "rules-doc" means `test/rules-doc.test.js`, "host" means `test/host.test.js`, "once" means `test/once-per-message.test.js`, "fixes" means `test/fixes.test.js`, "rules-2026-12-10" means `test/rules-2026-12-10.test.js`.

A table keeps the `RULES_VERSION` it started with (`newTable`). Today there is only version 1.

## Two ways to play

- **Host a game** makes a room with a four-letter code and a QR code (`src/worker.js` `/api/create`). Each seat plays on the Host's phone or on its own phone. A room is deleted 24 hours after its last change (`Room.save`, `alarm`).
- **Play on this phone only** runs the whole table on one phone with no room. It is saved on the phone, and **Pick up the saved table** resumes it (`public/js/app.js` `startLocal`). On this phone the player always acts as the Host.
- A phone keeps one saved table. If one is saved, **Play on this phone only** asks first: the sheet names the saved table (its players and where it got to) and says its wallets and log will be lost. The choices are **Pick up the saved table**, **Start a new table** or **Cancel** (`table.js` `describeTable`). Tests: fixes `3. ...`.

## Who does what

- **The Host** holds the Host phone. It runs every seat marked "this phone", adds and arranges seats, closes rounds, types era scores, fixes wallets and starts another game. The Host phone always has its own seat, added when the room first opens (`app.js` `onView`, `addSeat` with `isHost`).
- **A player on their own phone** changes only their own wallet, and can undo their own last change. Everything else is the Host's (`table.js` `canActOn`). Tests: rules `permissions: ...`.
- The Host can see every wallet but can't spend, loan or end a turn for a seat on another phone. It can fix that seat or undo its last change (see Fixes and undo).
- Money, VP and the log are open to everyone. Only the seat tokens and the host key are secret, and no view contains them (`table.js` `viewFor`, `room.js` `broadcastPlan`). Tests: host `every view says how long...`; game-invariants (shared kit, no leaks).

## Setup

1. The Host adds seats on the Host phone with **Add a seat on this phone**. A seat with no name gets "Player 2", "Player 3" and so on (`addSeat`).
2. Players join on their own phones with the code or QR code and type a name (`join`). Names are trimmed to 20 characters and must differ, ignoring case.
3. Each seat gets the first free colour of red, yellow, purple and teal. Picking a colour another seat has swaps the two (`colour`).
4. In seat options, the Host can rename a seat, move a seat on another phone to this phone (**Play on this phone instead**), open a seat on this phone so someone can join on their own phone (**Let them join on their own phone**), or remove a seat. The Host's own seat can't be opened or removed (`toLocal`, `release`, `remove`).
5. The Host taps **Start the canal era**. That needs 2 to 4 seats and no open seat (`start`).

At the start every seat has £17, income space 10 (income £0), 0 VP and no loans. The first turn order is random. The era has 10 rounds with 2 players, 9 with 3 and 8 with 4 (`R.roundsFor`). Tests: rules `setup limits: ...`, `new table: ...`, `constants: ...`, `rounds, actions and turn order`.

Once the game starts, seats can't be added or removed, and a new name can't join. A phone can still take an open seat; it keeps that seat's name. Tests: rules-doc `seats can only be added or removed before the start`, `after the start a new name can’t join...`.

## A round

1. Everyone takes their turn at the board and taps what happened on their wallet. The canal link coin costs £3. The rail link coins cost £5 for one link and £15 for two (two links plus 1 beer). **Other cost** takes any whole amount (`spend`).
2. The action counter at the top goes from 0 to the number of actions this round: 1 in the first canal round, 2 otherwise. It is a reminder only. It isn't logged or undone (`action`, `R.actionsFor`).
3. Each player taps **End my turn** (or the Host taps **End *name*’s turn** for a seat on the Host phone). That resets the counter. A turn can end only once a round (`endTurn`).
4. **Turn order is not enforced, on purpose.** Any seat can spend, end its turn or take a change at any time. Brass Wallet is a money tracker: the character tiles on the board's turn order track decide who plays next, and the players follow them. The order on screen is the app's working of the next order, shown as a guide.
5. When every seat has ended its turn, the round closes. The Host can close it early with **End the round now**, which ends every turn that is still open (`endRound`).
6. The end of round screen shows the next turn order and what each player gets or pays. Then the Host taps **Pay income, start round *n*** (`collect`).

Tests: rules `round end: ...`, rules-doc `the action counter goes from 0 to the round’s maximum...`; sim-games (2, 3 and 4 player games to the end).

## Wallet changes

All of these happen only while turns are being taken, and each goes in the log and the seat's undo list (`table.js` `wallet`).

- **Spend**: a whole amount from £1 to £999, no more than the player has. The amount also counts toward this round's spending. A player who can't pay is told to take a loan first, or have the Host fix the balance.
- **Take a loan**: +£30, and income drops 3 levels to the top space of the new level. A loan that would take income below −£10 is refused (`R.spaceAfterLoan`).
- **Warrington bonus**: +£5 (the Warrington merchant beer bonus).
- **Oxford bonus**: the income marker moves 2 spaces up (the Oxford merchant beer bonus, `R.MERCHANT_BONUS_SPACES`), stopping at space 99. The other merchant beer bonuses aren't money or income: Nottingham and Shrewsbury give VP (use **Add VP**) and Gloucester is a free develop at the board. Tests: fixes `7. ...`.
- **Change income**: move the income marker a number of spaces, up or down. The marker stays between space 0 and 99.
- **Add VP**: add or take away whole VP.

Income spaces map to income levels on `R.INCOME_TRACK`, as printed on the board's Progress Track:

| Spaces | Income levels | Spaces a level |
|---|---|---|
| 0 to 10 | −£10 to £0 | 1 |
| 11 to 30 | £1 to £10 | 2 |
| 31 to 60 | £11 to £20 | 3 |
| 61 to 96 | £21 to £29 | 4 |
| 97 to 99 | £30 | 3 |

Source, checked 2026-12-10: Roxley's Brass: Birmingham rulebook v2018.11 (roxley.com/brass-birmingham-rulebook) sets the marker's start on space 10 at income £0 (Board setup), caps income at level 30 (Increasing your income), floors loans at level −10 and puts a loan on the highest space of the new level (Loan action). The rulebook text doesn't list the spaces per level; they are printed beside the track on the board, and the table above matches them. An independent open-source implementation (github.com/npow/brass-birmingham, `js/gameData.js` `incomeLevelFromSpace`) gives the same level for every space from 0 to 99, so this question is closed. Nothing needed changing. Tests: rules-2026-12-10 `income track: every space matches the reference levels`; fixes `8. ...`, rules `income track: ...`, `income track is continuous...`, `README sample: ...` (2), `loan is refused below level −10...`, `a loan is refused at level −8...`, `spend, loan, merchant, income, vp change the wallet...`.

## Turn order and income

- The next turn order puts the least spent first. Ties keep their current order (`R.nextOrder`).
- Each player then collects their income level in £, or pays it if it is negative. A player who can't pay all of it pays what they have, goes to £0, and the log says how much they were short.
- **Shortfall**: the amount short waits on that player's wallet (`owed`, added up if a second round is short before it is settled). They sell their own industry tiles at the board for half their cost, rounded down, then tap **Settle the shortfall** and type what the tiles raised (£0 if none). The tiles pay the debt first; each £1 still owed costs 1 VP, and VP never goes below 0. Money ends at £0, plus anything the tiles raised above the debt (`R.settleShortfall`, `table.js` `settle`). The seat's owner or the Host (for a seat on the Host phone) can settle it, during turns, the end of a round or era scoring, and it can be undone like any other change. Tests: rules-2026-12-10 `shortfall: ...`.
- The last round of the rail era pays no income. Every other round does, including the last canal round.
- Spending, turn ends and action counters reset for the next round, and every undo list is cleared (`collect`).

Tests: rules `round end: ...`, `last round of the game pays no income...`; sim-games `sim: income paid in rail last round is zero...`; rules-doc `undo works until the round is collected...`.

## Era scoring

After the last round of an era, the Host types each player's link VP and tile VP from the board. The app adds them to the player's VP (`score`, `continue`). **Start the rail era** (or **Finish the game**) stays off until every row has both numbers. **Count blanks as 0** fills the empty boxes with 0 (`scoreZero`).

After the canal era, the rail era starts at round 1 with the same turn order. After the rail era the game is over. Tests: rules `era scoring needs every row...`.

## Winning

Most VP wins. A tie goes to the higher income level, then to more money (`table.js` `ranking`). Tests: rules `tie-break: ...`, `era scoring needs every row...`.

At game over nothing else can change. The Host can tap **Play again**: the same seats stay on the same phones, every wallet goes back to the start and the log is cleared (`again`). Tests: rules-doc `at game over only Play again works...`.

If the Host phone drops at game over, a player on their own phone still gets the **Take over as Host** bar, and the game over screen tells them to take over to start another game. Once they are the Host they can tap **Play again** (`room.js` `takeoverBar`). Tests: fixes `1. ...`.

## Fixes and undo

- **Fix wallet** (Host only): set a seat's money (£0 or more), income space or VP to the right number, with an optional reason. Income is set by the exact space on the board (0 to 99), shown with its income, so the marker lands where it is on the board rather than at the top of its level (`table.js` `fixMessage`). The Host opens it from a wallet during turns, or by tapping a player's name on the era scoring screen. Each fix is logged as "Host fixed..." with the old and new space in that seat's log and the table log, and can be undone (`fix`).
- **Undo last change**: the seat's owner or the Host undoes that seat's last change, one at a time, up to 30 changes back. It works during turns and at the end of a round, until the Host pays income. During era scoring the only changes are the Host's fixes, and the last fix can be undone from the Fix wallet sheet; scoring moves on with **Start the rail era** or **Finish the game**, which clears the list. The log says who undid it (`undo`, `R.UNDO_DEPTH`).

Tests: rules `fix and undo: ...`; rules-doc `undo works until the round is collected...`; fixes `4. ...`, `5. ...`.

## Phones dropping and coming back

- **Reconnecting**: a phone keeps its seat token (or the host key) and sends it when it reconnects, so it gets the same seat back. It reconnects at once when it wakes or comes back online. A wrong or old token is refused, and the phone has to join again (`room.js` `hello`, `public/js/wake.js`). Tests: rules-doc `rejoin: ...`; wake (4 tests).
- **Changes apply once**: each change carries an ID, and the same ID again changes nothing. A double tap within 0.4 seconds reuses the ID (`table.js` `reduce`, `midStamper`). Tests: once (all 9 tests).
- **Seat takeover**: if a player's phone drops, the Host can tap **Move to this phone**. The wallet and log stay, and the old phone loses the seat (`toLocal`). A phone whose seat moved or was opened is disconnected and told to join again (`room.js` `isStale`, `socketsToDrop`; `src/worker.js` `broadcast`). Tests: rules `seat takeover moves a remote seat...`; rules-doc `a socket whose seat moved...`.
- **Leave game** (Menu) on a player's own phone opens their seat and goes back to the start screen. The wallet and log stay, the old phone's seat token stops working, and anyone (the same person included) can take the open seat with the code. If they never come back, the Host can still move the seat to the Host phone or remove it before the start (`table.js` `leave`, `app.js` `leaveTable`). It works in every phase, game over included. Tests: fixes `2. ...` (2).
- **Leave game** on the Host phone just closes the connection; the Host's seats stay on the Host phone. The Host can come back with the code, or a player takes over as Host after the wait below.

## Take over as host and hand over

- **Take over as Host**: when the last Host phone connection closes, the room notes the time. A player on their own phone sees a bar in every phase, and after 15 seconds can tap **Take over as Host** (`room.js` `canClaimHost`, `takeoverBar`; `src/worker.js` `webSocketClose`, `moveHost`). The 15 seconds is one constant, `TAKEOVER_MS` in `room.js`, which the server check and the phone's bar both use. Tests: fixes `1. ...`, `6. ...`.
- **Hand over**: the Host can tap **Make them the Host** on a player whose own phone is connected right now (`src/worker.js` `moveHost`).
- Either way, the new Host's phone gets a new host key, their seat moves onto it, and every seat that was on the old Host phone goes with it. Wallets don't change. The old Host phone is disconnected and its key stops working (`table.js` `makeHost`). Only a player on their own phone, not an open seat, can become the Host. A phone message can't move the role by itself; only the Room can.

Tests: host (the first 7 tests); fixes `1. ...`, `6. ...`.

## Open questions

1. **No How to play page.** The app has no How to play page. `scripts/checklist-known.json` already lists the gap. The player-facing text that exists (the setup, round, scoring and game over screens) matches the code.

Settled on 2026-12-10 (each is now a rule above): the income track was checked against the board and a second implementation, the shortfall is settled on the wallet (tiles, then VP, never below 0), the Oxford bonus is a button, a scoring fix can be undone, an income fix keeps the exact space, the Host dropping at game over can be taken over, Leave game opens the seat, a new one-phone table asks before replacing the saved one, turn order is left to the board on purpose, and the takeover wait is one constant.
