# City Hall Explained design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

Plain questions first: who decides what in New York, and who still has to say yes. The land is coloured by how far upstream a decision sits, and a river is the site's art. Nobody needs to understand the drawing to find an answer.

## Colours

| Use | Light | Dark |
|---|---|---|
| Page (city land) | `#ffc933`, ink `#0b1a52` | `#0a1238`, ink `#ffe08a` |
| Header and footer | `#0b1a52` | `#060b26` |
| Water and yes bar | `#1f45d8` | `#3f6bff` |
| Red mark (not yet) | `#d92d24` | `#ff5a4c` |

Other levels have their own land: Washington `#cfdcff`, Albany `#7fd6a0`, State authorities `#cfe05a`, your street `#ffb0ca` (in dark `#1c2440`, `#07332c`, `#28330d`, `#3a1033`).

## Fonts

Gloock for headings and the name. Libre Franklin for text.

## Art

A river seen from straight above, in flat bands of colour (`public/river.js`), down the left of the inside pages. It is decoration. The water rests when the page is left alone and does not move under reduced motion. A flat blue channel stands in without WebGL or scripts.

## What to avoid

- Anything that makes a reader decode a drawing to get an answer.
- Colours that don't mean a level of government.
- A yes without a record that links to its source, or without the date checked.
- Photos of politicians on the guide.
- Charts, cards and boxes where plain words and a list can say it.

## Other choices made on purpose

- `public/tokens.css` and `styles.css` still serve the older promise tracker, which is kept but not shown. The guide's look is `upstream.css` and `guide.css`.
- The front page opens with five plain questions, then who has said yes to each featured plan: a blue bar runs beside those who have and stops at a red mark.
- Every page carries the same four-item menu, marked where you are.
- The river is drawn twice life size on a phone or tablet, at the size it is shown, so each place's land starts beside the words about it. It draws only as many dots as flat colour needs, so a slow phone still scrolls smoothly.
- On a phone a page's title is one step larger than the headings under it, and every block is the same distance from the next.
