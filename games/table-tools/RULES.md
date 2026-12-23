# Table Tools: what each sheet counts

These are our own tools. A sheet adds up what an owner counts at the table; it is not the game and holds none of its art, card text or rulebook text. Each was checked on 2026-12-23 against the source named. Base games only, no expansions unless said.

| Game | What the sheet does | Tie break | Source |
| --- | --- | --- | --- |
| 7 Wonders | Military (may be below zero), 1 per 3 coins, wonder, blue, science (each symbol squared, 7 per set of three, wild symbols placed for the most), yellow, guilds | Coins | [Base game rules](https://www.world-of-board-games.com.sg/docs/7-Wonders.pdf) (a hosted copy) |
| Ark Nova | Appeal minus the target: 114 less 2 per conservation point up to 10, then 3 per point | Projects supported | [Publisher's rulebook](https://www.feuerland-spiele.de/fileadmin/game/Arche_Nova/Arche_Nova_Rules_EN_Low_2022_01.pdf); its two worked examples are tests. The rule for the first ten points comes from the [track's 114 start](https://eriktwice.com/en/2022/11/13/ark-nova-how-does-the-scoring-work/), not the rulebook's text |
| Carcassonne | Roads 1 a tile; cities 2 a tile and shield when finished, 1 when not; monasteries 9 finished; farms 3 a finished city | None on the sheet | [Publisher's rulebook](https://www.hans-im-glueck.de/wp-content/uploads/2023/06/Carc-Big-Box_Rulebook_EN-komprimiert.pdf-komprimiert_1.pdf) |
| Everdell | Cards, point tokens, purple bonuses, journey, events | Events, then resources | [Rulebook](https://lot.ahml.info/Everdell_Rules.pdf) (a hosted copy) |
| Scythe | Popularity 0 to 6, 7 to 12, 13 to 18 pays 3/4/5 a star, 2/3/4 a territory, 1/2/3 per two resources; the Factory counts as three territories; coins and building bonus added | Workers, mechs and buildings, power, popularity, resources, territories, stars | [Rules summary](https://lehi-innovation.github.io/boardgame-rules/rules/scythe/) and [quick guide](https://www.orderofgamers.com/downloads/Scythe_v2.4.pdf); not read from the publisher's own page |
| Splendor | Card points, 3 a noble | Fewest cards bought | [Rules](https://lot.ahml.info/Splendor.pdf) (a hosted copy) |
| Terraforming Mars | Rating, awards 5 and 2, milestones 5, greenery 1, 1 per greenery by a city, cards | MegaCredits | [Rules summary](https://www.orderofgamers.com/downloads/TerraformingMars_v1.pdf); its tie symbol did not come through, so MegaCredits is from memory |
| Ticket to Ride | Routes of 1 to 6 score 1, 2, 4, 7, 10, 15; tickets add or take away; longest path 10 | Tickets completed, then longest path | [Publisher's rules](https://cdn.svc.asmodee.net/production-daysofwonder/uploads/2025/07/7201N_TICKET2RIDEV2_RULES_EN_20250425_WEB.pdf); United States map |
| Wingspan | Birds, bonus cards, round goals, eggs, cached food, tucked cards | Unused food | [Rulebook](https://cs.uwaterloo.ca/~dtompkin/archive/dtlib/base/Wingspan.pdf) (a hosted copy) |

## The other tools

- **Who starts:** `crypto.getRandomValues` with rejection sampling, so every seat or finger has exactly the same chance. Shuffling uses Fisher-Yates on the same draw.
- **Timer:** the time is worked out from the wall clock when the turn started, never counted in ticks.
