# Football History design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

Football history, told from where it happened. Clubs are the first section, and each club is told from its own past and old ground. Arsenal: cannons and Highbury. Chelsea: Stamford Bridge in 1905. Liverpool: the roofed Kop of 1928. Manchester City: Maine Road in the rain. Manchester United: Old Trafford beside the railway, in Newton Heath's green and gold. Tottenham: White Hart Lane at dusk, with the gas lamp of 1882 and a timbered gable; no cockerel. Other kinds of history get their own section once there is something to put in it, never an empty "coming soon".

## Voice

An Arsenal supporter telling a friend about it over a drink. They know the dates, they take a side, and they are honest when the other side has a point.

- Say "we" and "us" for Arsenal where a supporter would. On other clubs' pages, tell it straight, with the same warmth.
- Say who a person is the first time: "a property developer called Henry Norris", not "Norris".
- A score needs what was at stake, or it can go.
- Feeling comes from what happened, not from adjectives or a clever last line.
- Every fact, date, number and name comes from a source listed on the page.

## Colours

| Use | Light | Dark |
|---|---|---|
| Page | `#f7f4ef`, ink `#1d1416` | `#161112`, ink `#f6efe8` |
| Highbury red | `#b3111f` | `#a50f1c`, `#ff6a62` for accents |
| Evening sky behind the stand | `#2b1a3a` | `#100a1c` |
| White stone | `#f2ebdd` | `#d9d0be` |
| Europe marks in the trophy table | `#2e7d43` | `#5fb878` |
| Pitch green | `#2e7d43` | `#1f5a30` |

The top bar and the footer are Highbury red, except on Chelsea, where they are royal blue (`.club-chelsea` in site.css), and Liverpool, where they are a deep crimson (`.club-liverpool`), darker than Highbury's, and Manchester City, where they are sky blue with navy words (`.club-city`), and Manchester United, where they are dark green with gold words (`.club-united`), and Tottenham, where they are navy (`.club-tottenham`). Bronze (`#c59a45`) is the metal.

## Fonts

Limelight, an Art Deco face, for headings, the years and the name in the top bar. Figtree for text. Chelsea headings are in Abril Fatface, an Edwardian poster face. Liverpool headings are in Alfa Slab One, a heavy slab like painted terrace signs. Manchester City headings are in Yeseva One, a 1920s display face. Manchester United headings are in Arvo, a slab like railway lettering. Tottenham headings are in Old Standard TT, a face of the 1890s.

## Art

Drawn in `pages/art.mjs`: the Art Deco stand, a field gun you can fire, a map of the 1913 move, Stamford Bridge with its running track, the Kop with its ship's mast, Maine Road, and Old Trafford with its train.

## What to avoid

- Club crests and badges, and copied photos.
- Card grids, glass and paper texture.
- Words over the picture.
