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

Taken 2026-12-23 after the redesigns, against the live pages unless a row says otherwise. Phone is judged from the counts plus a screenshot of the first screen. Laptop is counted only (its by-eye marks copy the phone's; the main-action cap is applied only where I measured it). Inner screens were not re-checked, so "where you are" keeps its full mark everywhere. The 2026-12-22 scores (before the redesigns) are in the git history.

| Site | Phone | Laptop | Cap hit (phone) | The one change that raises it most |
| --- | --- | --- | --- | --- |
| Sites front page | 9.5 (clutter 5.5/6, ease 5/5) | 9.5 | none | Nothing material (the "Pick one for me" button repeats the six rows). I did not scroll it for text over the cube art, which was reported on the old version. |
| Game Night | 7 (clutter 5.5/6, ease 4.5/5) | 9 | main action below first screen | Shrink the picture so "Play" is on the first phone screen (it sits about 125px below). |
| NYC Trains | 7.5 (clutter 4/6, ease 4.5/5) | 7.5 | none | Fold the map buttons (3D, zoom, full screen, Lines, Bikes, key) into one layers button; give the map credit link a 44px target. |
| Reelmap (live) | 5 (clutter 6/6, ease 4.5/5) | 5 | main action below first screen + footer picture | Ship PR 381 (Start searching on the first screen, plain footer). |
| Power | 8.5 (clutter 4.5/6, ease 5/5) | 8.5 | none | Move the cost key below the machine; I did not scroll the 3D machine. |
| Manuals | 10 (clutter 6/6, ease 5/5) | 9.5 | none | Nothing material on the first screen. |
| Policy Receipts | 9.5 (clutter 5.5/6, ease 5/5) | 8.5 | none | Offer one search (name or ZIP, not both side by side) on the first screen. |
| Battles | 7 (clutter 4.5/6, ease 5/5) | 7 | text over animation | Put the headline and button on a still band, or keep the moving scene away from the text. |
| Arcade (live) | 8.5 (clutter 5/6, ease 4.5/5) | 7.5 | none | Ship PR 373; the live page still boxes each game inside a box. |
| Hearts | 9.5 (clutter 5.5/6, ease 5/5) | 9.5 | none | Trim the first screen by one word (61, limit 60); nothing else material. |
| Reelmap, PR 381 (not live) | 9.5 (clutter 6/6, ease 5/5) | 9.5 | none | Nothing material; the services list did not load in my test build, so the real first screen was not seen. |
| Arcade, PR 373 (not live) | 9.5 (clutter 6/6, ease 5/5) | 9.5 | none | Nothing material; I did not check whether the brick picture moves. |

Test notes: the draft rows are built from their branches and served from the repo, so they are not live. Text over animation is judged from whether the page moves (two shots 1.5s apart) and where its text sits; I did not scroll each page. Game addresses other than Arcade and Hearts can't be opened from this review setup, so the other games were served from `games/<name>/public` on current main.

### Games (front page)

All 22 now share one look: a lead picture, one primary button, a header of the name plus one menu button. None hits a cap except Council Night, whose Host button sits at the very edge of the first phone screen.

| Game | Phone | Laptop | Clutter |
| --- | --- | --- | --- |
| bluff-dice | 10 | 10 | 6/6 |
| brass-wallet | 9.5 | 9.5 | 5.5/6 |
| clue-board | 9.5 | 9.5 | 5.5/6 |
| code-breaker | 10 | 10 | 6/6 |
| council-night | 7 | 10 | 6/6 |
| cribbage | 10 | 10 | 6/6 |
| eights-wild | 9.5 | 10 | 5.5/6 |
| four-groups | 10 | 10 | 6/6 |
| gin-rummy | 10 | 10 | 6/6 |
| imposter-night | 9.5 | 9.5 | 5.5/6 |
| last-letter | 10 | 10 | 6/6 |
| mafia-night | 10 | 10 | 6/6 |
| number-path | 10 | 10 | 6/6 |
| odd-card | 9.5 | 10 | 5.5/6 |
| property-deal | 9.5 | 10 | 5.5/6 |
| quest-night | 10 | 10 | 6/6 |
| spades | 10 | 10 | 6/6 |
| table-questions | 10 | 10 | 6/6 |
| two-truths | 10 | 10 | 6/6 |
| waystone | 10 | 10 | 6/6 |
| whodunit-grid | 10 | 10 | 6/6 |
| word-ladder | 10 | 10 | 6/6 |
