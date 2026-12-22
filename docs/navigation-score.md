# Navigation score

How cluttered a page is and how easy it is to get around, out of 10. It is a review score for the people building the sites; visitors never see it.

Judge the phone (390px) first, then the laptop (1280px), and report both. Each check scores 1, 0.5 or 0. `node scripts/nav-score.mjs <url> [screenshot folder]` does the counting for one page; follow the main task by hand for the rest.

## Clutter (5)

| Check | 1 | 0.5 | 0 |
| --- | --- | --- | --- |
| Header controls besides the name | phone 0 to 2, laptop 0 to 5 | one more | two or more over |
| Choices on the first screen (links, buttons, fields; header included) | 7 or fewer | 8 to 12 | 13 or more |
| Words on the first screen | 60 or fewer | 61 to 100 | over 100 |
| Footer | 4 links or fewer and under half a screen | one of the two | neither |
| Layout, by eye | one thing clearly leads, no box inside a box | some competition or nesting | crowded |

## Ease (5)

| Check | 1 | 0.5 | 0 |
| --- | --- | --- | --- |
| The control that starts the main task | on the first screen | partly there, or its finishing button is below it | needs scrolling or another page |
| Taps from opening the site to the main result (returning visitor, typing not counted) | 2 or fewer | 3 | 4 or more |
| Knowing where you are and getting back | every inner screen says, and Back and home work | one gap | lost |
| Labels, by eye | plain words or well-known icons | one unclear | two or more unclear |
| Tap size and width | every target 44px, no sideways scroll | one or two small targets | more, or sideways scroll |

## Reporting

For each site give the score at both sizes, the reason for every point lost, and the one fix that would raise it most. Score the page a first visit shows and the page a returning visit shows, and keep the lower mark for each check. Say what could not be seen.

A games front page's main task is starting a game. A site's is the one thing it is for (find where to watch, find a manual, see when the train comes).

## Scores

| Site | Date | Phone | One fix |
| --- | --- | --- | --- |
| Reelmap | 2026-12-22 | 9 (clutter 4.5, ease 4.5) | Keep "Start searching" in view on the first visit; it sits about a screen below the fold. |
