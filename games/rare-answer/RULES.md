# Rare answer rules

Seven prompts. Say something few others would.

## Answers
- Each prompt has an answer table in `data/prompts.json`, each with a tier from 1 (common) to 6 (very rare). Tiers are an honest estimate of how often a typical person would say it.
- Tier points: 1 Very common 10, 2 Common 15, 3 Uncommon 30, 4 Rare 60, 5 Very rare 85, 6 Extremely rare 100.
- An answer is matched after normalising: case, accents, punctuation, a leading a, an or the, and simple plurals are ignored. Canonical answers and aliases both match.
- An answer one letter off a listed answer (6 or more letters) gets a "Did you mean X?" confirm. Nothing scores until the player says Yes. No sends the player back to type it again.
- An answer the bank does not list is accepted if it passes the basic rules (2 to 40 characters, a letter or number). It scores a fixed 30 points (the same as tier 3, Uncommon), is labelled "Not in our list" rather than a tier, and is flagged unverified. It is deliberately below Rare (60), so typing nonsense can never beat a real rare answer.
- Basic rules: not empty, 2 to 40 characters, at least one letter or number. No dictionary check in solo play.

## Room game (2 to 12 players, not built yet)
- Seven prompts, 25 seconds each. Everyone types one answer per prompt.
- At reveal, answers that match another player's score 0 for all of them.
- A unique answer scores its tier points. A blank or invalid answer scores 0.
- Any player can challenge an answer at reveal. The answer is invalid only if more of the other players vote invalid than valid. A tie is valid. An invalid answer scores 0.

## Solo daily
- The same seven prompts for everyone each UTC day, chosen by a seeded shuffle of the bank (`dailyPrompts` in `public/js/engine.js`). The set is stable for a date.
- Each prompt: 3 seconds of category preview, then 25 seconds to answer. One answer, Enter locks it in.
- At zero the typed answer counts if it is valid and not an unconfirmed typo; otherwise it scores 0.
- One play per UTC day per device, saved in the browser. A save from another day is dropped.
- Timing is stored as deadlines, so a reload cannot add time. The confirm sheet pauses the clock.
- The shared tally that refines scores is planned, not built.

## Practice
- Seven random prompts from the bank, as many times as you like. Never saved.
