# Feint design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#6B2D5C` (plum, the one primary action colour) |
| `--f-on-accent` | `#FFFFFF` |
| `--f-display-font` | the kit UI font (Geist) |
| `--f-bg` / `--f-ink` | warm paper `#F4EFE6` / `#1B1A17`; dark swaps them. Follows the kit's theme toggle and the system setting |

## Choices made on purpose

- Role art is five plain line icons (coin stack, blade, sail, two squares, shield) drawn in the ink colour. Roles are told apart by icon and name, never by colour, so one accent holds.
- Controls are 52px tall, 3px border, 4px radius; nothing has a shadow at rest.
- A face-up card is a struck-through name in the player's row; a hidden card is a dashed "Hidden" chip. No card is drawn for anyone else's hand.
- Pass the phone: a hand is drawn only after the privacy screen, and only on the three prompts that need it (your turn, losing a card, a swap). Calling or blocking a claim shows no cards, so it has no privacy screen.
- The computer level picker sits on the setup step (not home), default Hard, remembered under `gn:ai-level:feint`.
- On a laptop the players sit in a left column and the prompt, log and your cards in a wider right column.
