# Rare answer rules

Seven prompts. Say something few others would.

## Answers
- Each prompt has an answer table in `data/prompts.json`, each with a tier from 1 (common) to 6 (very rare). Tiers are an honest estimate of how often a typical person would say it.
- Tier points: 1 Plankton 10, 2 Familiar 15, 3 Schooler 30, 4 Rare 60, 5 Deep cut 85, 6 One in a thousand 100.
- An answer is matched after normalising: case, accents, punctuation, a leading a, an or the, and simple plurals are ignored. Canonical answers and aliases both match.
- An answer one letter off a listed answer (6 or more letters) gets a "Did you mean X?" confirm. Nothing scores until the player confirms.
- An answer the bank does not list is accepted if it passes the basic rules (2 to 40 characters, a letter or number). It scores tier 4 and is flagged unverified.
- Basic rules: not empty, 2 to 40 characters, at least one letter or number. Solo play has no dictionary check.

## Room game (2 to 12 players)
- Seven prompts, 25 seconds each. Everyone types one answer per prompt.
- At reveal, answers that match another player's (same canonical answer, or same unlisted text) score 0 for all of them.
- A unique answer scores its tier points. A blank or invalid answer scores 0.
- Any player can challenge an answer at reveal. The other players vote valid or invalid; the answer is invalid only if more of them vote invalid than valid. A tie is valid. An invalid answer scores 0.
- Seven different prompts per room, picked at random.

## Solo daily (planned, not in this step)
- The same seven prompts for everyone each UTC day, picked by a seeded shuffle of the bank. The day's set is stable for a date.
- A shared tally refines a tier score once 20 or more people have played that day's prompt (planned; not in this step).
