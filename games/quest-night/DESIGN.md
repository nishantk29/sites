# Quest Night design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css`, `public/table.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## The field and the round table

One deep blue field (`--field`, `#17317E`) runs edge to edge under the header and leads every page with a drawn picture. What you act on sits under it on phones, with the next button pinned to the bottom, and beside it on laptops (7 parts field, 5 parts choices). There are no boxes on the field.

- **The round table** (`tableTop` in `public/js/art.js`, `roundTable` in `public/js/app.js`) is the picture for the lobby, the party, the vote and the Hunter's strike. One wedge per seat; the wedge and the shield turn gold when that player is on the party. The crown stands on the leader's shield. The middle of the table says what is being counted.
- **Shields** (`SHIELD`) are players and roles. Pale blue is Loyal and red is Evil, always with an icon and a name, so colour is never the only signal.
- **Banners** are the five quests: a number until played, then a flag for a success or a dagger for a failure.
- **The end** takes the winner's colour. Loyal stays blue and Evil turns the field deep red. `court()` shows every player's shield with their role. There is no pop-up over it.
- **Secret moments** (your card, your vote, your quest card) are all field, with the drawn card in the middle.

Colours used only on the field: gold `#E0AE52`, ice `#DCE7FF`, Loyal `#8EBAF3`, Evil `#D8404B`. Text on it is white. In dark mode the choices sit on `#0D1C52`; the field does not change.

## Motion

Short springs from `public/js/fx.js`: seats pop when picked, cards turn over, votes land, and the winners' crest and court arrive once. Only transform and opacity move, each step is 400ms or less, nothing loops, and all of it is off under `prefers-reduced-motion` or the game's own animation switch.

## Files

`public/redesign.css` holds the field, the table, the cards and the end. `public/setup.css` holds the four setup steps. `public/fx.css` holds motion only.

## Title face (2026-12-25)

Titles use Medievalsharp, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
