# Health Care design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

See inside the US medical system, the way an X-ray sees inside a hand. One story, a broken wrist, ties the pages together, and every page says it covers the United States only.

## Colours

| Use | Light | Dark |
|---|---|---|
| Header, footer and opening "film" | `#1c1a5a` with `#f1f3ff` text | same |
| Page | `#eef2fb`, ink `#10122e` | `#0f1130`, ink `#f1f3ff` |
| Chart bars | `#4a57b5`, `#b63a24` | `#8f9bf2`, `#ff8a75` |

## Fonts

B612 Mono for headings and the name, B612 for reading. Both were drawn for aircraft instrument panels, so they stay clear at small sizes.

## Art

- An X-ray of a hand with a broken wrist on the front page, arteries in red.
- Everyday things seen through, such as a wallet or a piggy bank, beside each page's title (`tools/objects.py`). Light mode inverts them where they sit on a pale ground.

## What to avoid

- Cartoon doctors, stock photos and medical cross icons.
- A grid of equal bright tiles with icons that mean nothing.
- A chart where a sentence would do. There are two charts on the whole site.
- A figure with no year and source.

## Other choices made on purpose

- Say a figure in a sentence first. The invented patient and prices are labelled as invented.
