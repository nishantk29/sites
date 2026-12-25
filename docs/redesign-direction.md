# Redesign direction (approved as a look on 2026-12-22; going live is a separate yes)

The two worked examples are the sites front page (`sites/sites-hub`) and Gin Rummy (`games/gin-rummy` with `packages/game-kit/table.css`).

## Grounds and colour
- Full areas of one clear colour, the width of the screen. Each site and game picks its own from its subject.
- Light mode: white or a clean tint with near-black ink. Dark mode: a deep shade of the same colour.
- No cream or beige grounds, no paper texture, no printed or aged look.

## Lead picture
- Every front page opens on one large picture of the thing itself (its pieces, its machine, its data), drawn for it. Pictures first, words after.
- The picture sits directly on the colour, with no frame. It must be fully visible on the first screen of a laptop and not cut off on a phone.

## Header

One row, one solid band in the site's own deep colour: the name, modest, on the left (no logo since 2026-12-25); one menu button on the right; nothing else (Nishant, 2026-12-22: "I like the header tho", on the NYC Trains mock-up). The menu holds Home, the family link (games: Game Night), light or dark, and help. It is built once: `menu()` in `packages/foundation/components.mjs`, turned on with `"menu": true` in a kit or design-system header marker. A page has one headline and never repeats the name as a second title. Leave clear room before the first picture.

## Footer

Short and elegant (Nishant, 2026-12-22: "And the footer can be elegant"): one band in the same deep colour with generous space; "Made by hatethespurs" set small in the site's heading face; Credits and All sites as quiet links. At most one fine detail that belongs to the site (the front page: a thin rule in the seven sites' colours; Gin Rummy: a thin rule in its green). No pictures, grids, art strips or big type. Games turn on All sites with `"sites": true` in the footer marker.

## Type
- The site's own display face for names and headings (games: Geist). The same face signs the footer.

## Buttons
- One filled primary button per page. Other ways in are bold words with an underline. No outlined boxes.

## Layout
- Nothing in a box, and never a box in a box. Space and size separate things.
- On a laptop, use the width (picture beside words). Check every page to the very bottom: no empty bands or gaps.

## Avoid
Boxy cards, hairline rules, paper or newspaper looks, one bar restyled for every site, stock gradients, pill badges, emoji as icons, scattered motion.
