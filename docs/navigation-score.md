# Navigation score

How cluttered a page is and how easy it is to get around, out of 10 (the checks add up to 11 and are scaled). It is a review score for the people building the sites; visitors never see it.

Judge the phone (390px) first, then the laptop (1280px), and report both. Each check scores 1, 0.5 or 0. Score = total / 11 x 10, rounded to a half, then capped. `node scripts/nav-score.mjs <url> [screenshot folder]` does the counting for one page; follow the main task by hand for the rest.

## Clutter (6)

| Check | 1 | 0.5 | 0 |
| --- | --- | --- | --- |
| Header controls besides the name | phone 0 to 2, laptop 0 to 5 | one more | two or more over |
| Choices on the first screen (links, buttons, fields; header included) | 7 or fewer | 8 to 12 | 13 or more |
| Words on the first screen | 60 or fewer | 61 to 100 | over 100 |
| Footer | 4 links or fewer and under half a screen | one of the two | neither |
| Layout, by eye | one thing clearly leads, no box inside a box | some competition or nesting | crowded |
| Scrolling over motion: scroll slowly through the whole page and watch | text never crosses an animation, and nothing moves under reading text | text briefly crosses one | text sits or scrolls over an animation, or an animation lowers its contrast |

## Ease (5)

| Check | 1 | 0.5 | 0 |
| --- | --- | --- | --- |
| The control that starts the main task | on the first screen | partly there, or its finishing button is below it | needs scrolling or another page |
| Taps from opening the site to the main result (returning visitor, typing not counted) | 2 or fewer | 3 | 4 or more |
| Knowing where you are and getting back | every inner screen says, and Back and home work | one gap | lost |
| Labels, by eye | plain words or well-known icons | one unclear | two or more unclear |
| Tap size and width | every target 44px, no sideways scroll | one or two small targets | more, or sideways scroll |

## Caps

The total is added up, then scaled to 10 and capped. Take the lowest cap that applies.

| What happens | Highest score |
| --- | --- |
| The control that starts the main task is below the first screen on a first visit, or the main task takes 4 or more taps | 7 |
| Header: more than 2 controls besides the name on a phone (or more than 5 on a laptop), or the header reads as congested by eye | 7 |
| Footer: over half a screen on a phone, or more than 4 links, or pictures in it | 7 |
| Text passes over an animation while scrolling | 7 |
| Sideways scroll, or no way back from an inner screen | 6 |
| Two or more of the above | 5 |

A page cannot score 9 or more unless it has no cap and every check is a full mark.

## Reporting

For each site give the score at both sizes, the reason for every point lost, and the one fix that would raise it most. Score the page a first visit shows and the page a returning visit shows, and keep the lower mark for each check. Say what could not be seen.

A games front page's main task is starting a game. A site's is the one thing it is for (find where to watch, find a manual, see when the train comes).

## Scores

| Site | Date | Phone | Laptop | Cap hit | One fix |
| --- | --- | --- | --- | --- | --- |
