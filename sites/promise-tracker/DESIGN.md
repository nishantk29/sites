# City Hall Explained design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

A mayor's plan is a river, and everyone who has to agree is a red gate across it. The land is coloured by how far upstream the decision sits.

## Colours

| Use | Light | Dark |
|---|---|---|
| Page (city land) | `#ffc933`, ink `#0b1a52` | `#0a1238`, ink `#ffe08a` |
| Header and footer | `#0b1a52` | `#060b26` |
| Water | `#1f45d8` | `#3f6bff` |
| Gates | `#d92d24` | `#ff5a4c` |

Other levels have their own land: Washington `#cfdcff`, Albany `#7fd6a0`, State authorities `#cfe05a`, your street `#ffb0ca` (in dark `#1c2440`, `#07332c`, `#28330d`, `#3a1033`).

## Fonts

Gloock for headings and the name. Libre Franklin for text.

## Art

A river seen from straight above, in flat bands of colour (`public/river.js`). Gates open only where that person has said yes, with the date last checked. The water rests when the page is left alone and does not move under reduced motion. A flat channel stands in without WebGL.

## What to avoid

- Colours that don't mean a level of government.
- Gates that show anything but the real, sourced position.
- Photos of politicians on the guide.
- Charts, cards and boxes where the river can say it.

## Other choices made on purpose

- `public/tokens.css` and `styles.css` still serve the older promise tracker, which is kept but not shown. The guide's look is `upstream.css` and `guide.css`.
