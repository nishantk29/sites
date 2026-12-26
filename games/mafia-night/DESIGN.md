# Mafia Night: design

Mafia Night follows the Game Night design standard in full: **[docs/design-standard.md](../../docs/design-standard.md)**.
The shared kit (`public/family.css`, a synced copy of `packages/game-kit/family.css`; never edit the copy) owns the page
shell, the kit top bar (logo and name to the game, Game Night and a help icon to `/help`; static markup in `index.html`, outside `#app`), buttons, forms, boxes, sheets, lists, type,
the footer and the 404 / error / rules / print pages. `scripts/design-standard-check.mjs` and the root tests enforce it.

The older noir spec (Limelight wordmark, blood drips, Rubik, 2x motion) is retired; it is in git history
(`git show 9bf5a48^:DESIGN.md` for the long 2026-10 version).

## What Mafia keeps

- **Colour.** Only the five kit variables on `:root` in `styles.css`: gold accent `#E0AE52`, burgundy-black ground, pale ink.
  Night turns the ground midnight blue (`html[data-phase="night"]`). The printed guide (`print.css`) sets the same five on
  cream paper and keeps the burgundy top bar.
- **The town (2026-12-24, `public/js/town.js`, `public/town.css`, loaded last).** One full field of sky, edge to edge, leads
  each screen, with a row of roofs and lit windows along its foot: burgundy with the sun by day, deep blue with the moon at
  night, the winners' colour at the end. The roofs are the colour of the ground, so the page grows out of them. The choices
  sit under the field on phones and beside it on laptops. It is the same picture for the living and the dead, for every role.
  Its colours are variables on `body`, not `:root`. The sun or moon sits behind the roofs at the right, never behind words.
- **Playing cards.** Players are cards: on the green table, in the Host's pickers and in the news that someone is out. A
  role card's back is burgundy with a gold line and the mask.
- **Art.** The low-opacity night and day scenery behind the page (`.bg-scene`, the only place an endless animation is
  allowed), the role cards and card art, the seating table, the Mafia mark, and the team inks: town `#8DB6E8`, mafia
  `#F26B66`, third side `#B996F0`. These are literals in the CSS, not extra `:root` variables.

## Rules on top of the standard

1. **One filled primary per screen** (`.f-btn--primary`), Start night included; everything else is `.f-btn--secondary`, and `.f-btn--danger` is
   only for ending a game. `test/one-gold.test.js` checks it on the host screens.
2. **Play screens put their tools in a play bar** (`div.f-playbar` above the console, sticky under the top bar): room code, Undo / Redo,
   roles, menu. On a phone the title gives way and the chips show icons only.
3. **No leaks.** Day and night, living and dead, host and player show the same layout and no role or death info.
   Host-private notes are visibly marked private.
4. **Home.** The standard two panes: a hero box with the wordmark and the single "Host a game" primary, the other ways
   to play as a kit list, then How to play in a box. Sentence case, no gradients or glows on content or buttons.
5. **Motion** uses the kit durations and easing, transform and opacity only, nothing over 400 ms, and none under reduced
   motion or with Animations off.

## Hosting screens (2026-12-23)

- Step 1 is the room code card (code, QR, link), who has joined, a line to seat someone without a phone, and Next. No table,
  tabs or second copy of the code. On a laptop all of it shows without scrolling.
- The table comes in from step 2, the log from night 1.
- No "Install app" offer during setup, joining or play (`html[data-pwa-quiet="1"]`).

## TV view

`#/tv/CODE` (`public/tv.css`, `public/js/tv.js`) is the one screen that leaves the kit's page shell: it hides the top bar, footer and scenery so the room fits, is always dark, has no controls, and uses only the 28 / 40 / 64px steps (20 / 28 / 40 under 700px). It draws only what `viewForTv` sends. Rules: `test/tv-view.test.js` (no secret) and `test/tv-layout.test.js`; measure it with `test/e2e/tv-layout.e2e.mjs`.

## QA checklist

- [ ] `node scripts/design-standard-check.mjs` reports nothing for games/mafia-night.
- [ ] 390px and 1280px: no horizontal overflow, nothing clipped (room code, header chips, buttons), taps 44px or more.
- [ ] `npm test` here and at the repo root are green.
- [ ] Screenshot review of home, lobby, rules, a sheet, 404 and print at phone and desktop widths.

## The day vote on phones (2026-12-23)
By day each player's phone leads with what to do now. At the vote step, living players on their own phones tap who they want out; picks stay hidden until everyone is in, or the Host shows them. The Host still taps who is out, and pointing works as before. The ballot lives beside the room (`src/ballot.js`), so it is not an Undo step, does not change saved rooms and never reaches the TV.

## Title face (2026-12-25)

Titles use Federo, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
