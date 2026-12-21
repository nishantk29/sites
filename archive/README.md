# Archive

Apps that are no longer live, kept here with their full history so nothing lives in a separate repo.

Nothing in this folder is deployed, tested by CI or checked by the site checklist: it is outside the npm workspace (`games/*`, `sites/*`, `packages/*`) and the deploy workflows only look at `games/` and `sites/`. To bring an app back, move it into `games/` and give it what the rulebook in `AGENTS.md` asks for.

- `black-aces/`: the original standalone Black Aces storyteller app, from the `nishantk29/black-aces` repo (5 commits, archived on GitHub). Playing with a regular deck is now Mafia Night's cards mode, at https://mafianight.hatethespurs.com/?mode=cards. No `black-aces` Worker is deployed.
- `front-page/`: an early Hate the Spurs front page that never got a domain (preview only on workers.dev). The sites hub at https://sites.hatethespurs.com does its job. Archived 2026-12-21; its `hatethespurs-home` Worker was deleted the same day.
