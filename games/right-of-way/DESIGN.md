# Right of Way design

Menus, home, help and the top bar use the Game Night family kit (`packages/game-kit`). Don't edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#F0A23B` (the one primary action colour, and your car) |
| `--f-on-accent` | `#1B1A17` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#4A3312`, deep sand: the top bar, the front picture's ground and the foot |

The front page wears the look every game has (`public/table.css`): the picture stands straight on its colour, with no box round it. The picture, `public/art/table.webp`, is the game's own drawing of the road into the towers, cropped to the shape every front picture has. No real building is copied.

## The drive

- A warm, clear afternoon in a simplified city: flat full colours, light worked out once, haze in the distance.
- Not wanted: photo-real, neon night racing, toy or candy colours, paper texture.
- The numbers sit on dark plates that are the same in light and dark, because they sit on the picture, not on the page.
- The camera follows the car. An upright phone gets a taller view so the road ahead stays clear of the thumbs.
- Nothing shakes or flashes.

## Left out on purpose

The Burj Khalifa is not in the city, the art, the title or any share picture. Its owner asks for approval before its likeness is used to publicise something, and the project owner has not decided yet. `tools/map.py` skips it and `test/data.test.js` checks that.

## Drawing

Our own small WebGL 2 renderer (`public/js/draw/`), no library.

## Title face (2026-12-25)

Titles use El Messiri, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
