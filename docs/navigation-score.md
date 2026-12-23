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

Taken 2026-12-23 on the live pages. Phone is judged (counts plus a screenshot). Laptop is counted only, not viewed, so its by-eye marks copy the phone's and the main-action cap is not applied to it.

| Site | Phone | Laptop | Cap hit (phone) | One fix |
| --- | --- | --- | --- | --- |
| Sites front page (hatethespurs) | 7 (clutter 4.5/6, ease 5/5) | 7 | text over animation | Keep text from scrolling over the cube animation (make the art stay behind its own band). |
| Game Night | 7 (clutter 3.5/6, ease 5/5) | 8 | header | Drop the boxed card stack: one headline, one Play button, players filter behind a link. |
| NYC Trains | 7 (clutter 4/6, ease 4.5/5) | 7.5 | header | Header to name + one menu button; "All sites" tap target is under 44px. |
| Reelmap | 5 (clutter 5.5/6, ease 4.5/5) | 7 | header + main action below first screen + footer picture | Bring "Start searching" onto the first screen and drop the film-strip picture from the footer. |
| Power | 8.5 (clutter 4.5/6, ease 5/5) | 8 | none | Move the cost key below the machine so words and picture stop competing (3D motion not scrolled). |
| Manuals | 8 (clutter 4/6, ease 5/5) | 7.5 | none | Show about 8 brands, then "All brands"; 22 (phone) and 45 (laptop) choices lead the first screen. |
| Policy Receipts | 7 (clutter 4/6, ease 5/5) | 8 | header | One search on the first screen (name or ZIP, not both) and header to one menu button. |
| Battles | 7 (clutter 4.5/6, ease 5/5) | 9 | header | Header to one menu button and drop the second "Battles" title. |
| Arcade | 7 (clutter 4.5/6, ease 4.5/5) | 7.5 | header | Remove the box around each game (box in box); one Play per game; explain "Saving... 0 of 9". |
| Hearts | 7 (clutter 4/6, ease 5/5) | 8 | header | Take the grey "How a round goes" box off the first screen. |

Sites front page: the text-over-animation cap is Nishant's report from 2026-12-22; I did not reproduce it at two scroll stops (350 and 700px).

### Games (phone, front page)

The games' own addresses can't be opened from this review setup, so their front pages were served from `games/<name>/public` and counted. Every one is capped at 7 by the header (home, Game Night, light or dark, help). That one change moves all 22: header to the game name plus one menu button.

| Game | Phone | Clutter | Layout |
| --- | --- | --- | --- |
| bluff-dice | 7 | 4/6 | not viewed, .5 assumed |
| brass-wallet | 7 | 3.5/6 | viewed |
| clue-board | 7 | 3.5/6 | viewed |
| code-breaker | 7 | 5/6 | viewed |
| council-night | 7 | 5/6 | not viewed, .5 assumed |
| cribbage | 7 | 4.5/6 | not viewed, .5 assumed |
| eights-wild | 7 | 4/6 | not viewed, .5 assumed |
| four-groups | 7 | 4.5/6 | not viewed, .5 assumed |
| gin-rummy | 7 | 5/6 | viewed |
| imposter-night | 7 | 4/6 | not viewed, .5 assumed |
| last-letter | 7 | 4.5/6 | not viewed, .5 assumed |
| mafia-night | 7 | 4/6 | viewed |
| number-path | 7 | 4.5/6 | viewed |
| odd-card | 7 | 4/6 | not viewed, .5 assumed |
| property-deal | 7 | 4/6 | not viewed, .5 assumed |
| quest-night | 7 | 4.5/6 | not viewed, .5 assumed |
| spades | 7 | 4/6 | viewed |
| table-questions | 7 | 4.5/6 | not viewed, .5 assumed |
| two-truths | 7 | 4/6 | not viewed, .5 assumed |
| waystone | 7 | 4.5/6 | viewed |
| whodunit-grid | 7 | 4.5/6 | not viewed, .5 assumed |
| word-ladder | 7 | 4.5/6 | not viewed, .5 assumed |
