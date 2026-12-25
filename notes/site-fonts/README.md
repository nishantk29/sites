# Site font research

A proposal only. Nothing here changes a site, and the picks are not approved yet. Not meant to be merged.

| Site | Headline + text | Download, Latin (Geist today: 68 KB) | Reason |
|---|---|---|---|
| sites-hub | Young Serif + Familjen Grotesk | about 66 KB | reads like a personal page |
| nyc-trains | Barlow Semi Condensed + Barlow | about 77 KB | drawn from road signs; narrow headlines |
| promise-tracker | Newsreader + Public Sans | about 85 KB | newspaper and public record; already in the receipts-trim branch |
| reelmap | Big Shoulders + Instrument Sans | about 125 KB | marquee headlines; reelmap-redesign uses Figtree today |
| manuals | Atkinson Hyperlegible Next | about 49 KB | tells apart 0/O and 1/l/I; conflicts with rule R-108 (device fonts) |

Alternative shown for Policy Receipts: Source Serif 4.

- All are SIL OFL from Google Fonts. Fontshare terms were not checked.
- `check.py` (needs `fonttools` and `brotli`) checks licence, character coverage, size and tabular figures. Atkinson lacks Ō, which Manuals does not use. Japanese in Manuals falls back to the device font.
- `shoot.js` (needs Playwright WebKit) screenshots each live site as it is and with the fonts swapped in. It does not cover Newsreader + Public Sans; edit its list for that.
- Not checked: dark mode, inner pages, the Trains map. Sizes and weights are not tuned.
- Rule R-048 ("Geist only") has to stop applying to sites; pull request 331 is meant to do that.
