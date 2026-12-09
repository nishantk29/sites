# Black Aces

> **Status:** superseded. Playing with a regular deck is now a mode of [Mafia Night](https://mafianight.hatethespurs.com/?mode=cards), and blackaces.hatethespurs.com redirects there. This repo keeps the original standalone version.

An original werewolf-style social deduction game for **5-14 players plus a storyteller**, played with a regular 52-card deck. The app is the storyteller: one person (the host) runs it on their phone, does not play, and reads out exactly the lines and gestures it shows. No accounts, no server state, no network calls after load. Progress is saved to `localStorage`, so a refresh resumes.

## How to play
1. **Deal.** Pull the cards the app lists, shuffle them face down, deal one to each player. Players look, keep it secret, and put it face down.
2. **Night.** "Everyone, close your eyes." The wolves, Healer and Seer wake in turn and point silently; the host taps their choices (night 1 also identifies who is who, and the Hunter in games of 7+). Dead roles are still called so the table can't tell who died.
3. **Dawn.** The host announces who died (or "Nobody died tonight"). The dead flip their card and stay silent.
4. **Day.** Optional discussion timer (3 min default), then accuse and vote. A simple majority of the living eliminates one player, at most one per day.
5. **Win.** Village: every wolf is dead. Wolves: living wolves >= living non-wolves. Checked after every death (a dying Hunter takes their shot first).

## Cards
| Players | Wolves | Seer | Healer | Hunter | Villagers |
|---|---|---|---|---|---|
| 5-6 | A♠ | Q♥ | K♥ | none | number cards 2-10 |
| 7-9 | A♠ A♣ | Q♥ | K♥ | J♦ | number cards 2-10 |
| 10-14 | A♠ A♣ K♠ | Q♥ | K♥ | J♦ | number cards 2-10 |

The Healer may not protect the same player two nights in a row (self-protection is allowed). A protected victim means nobody dies.

## Local preview and deploy
```
npx wrangler dev      # local preview
npx wrangler deploy   # deploy
npm test              # node --test test/
```
No dependencies and no build step.

## Layout
- `src/worker.js`: serves the static assets.
- `public/index.html`, `public/styles.css`: shell and styles (Rubik font in `public/fonts/`, OFL license included).
- `public/js/engine.js`: pure game logic: `createGame`, `apply` (reducer, includes undo), `describeStep`, `setupCards`, `checkWin`, cue helpers.
- `public/js/app.js`: UI (home, setup, deal, night/day screens, menu, timeline, FAQ, win pop-up).
- `public/js/art.js`: inline SVG title art and role icons. `public/js/faq.js`: FAQ content.
- `test/`: engine, scripted full games and static-file tests.
