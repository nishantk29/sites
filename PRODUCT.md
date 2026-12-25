# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Game Night (games/*):** Nishant and his friends, together in one room on a game night. One person hosts on a phone or laptop and everyone joins on their own phone.
- **Sites (sites/*):** anyone on the internet. City Hall Explained (who decides what in New York City, and what the mayor's plans would take), NYC Trains (live arrivals for saved stops), Reelmap, Manuals (find a device manual and save it with the right file name) and the sites hub.

## Product Purpose

Small, single-purpose web apps from one maker. Success is a fast answer with personality: a visitor gets what they came for within about five seconds, and every app still feels like part of one recognisable family.

## Positioning

A family of hand-made sites by one person, sharing one design language across games and tools, rather than separate products with separate looks.

## Operating Context

- Games are played in person, at a table, on phones, often in dim rooms, and sometimes with a phone passed around.
- Sites are opened on a phone on the go (trains) or on a laptop for reading (receipts, manuals).
- Each app is a Cloudflare Worker in one monorepo; it deploys when its PR merges to main.

## Capabilities and Constraints

- Vanilla HTML, CSS and JS; no framework and mostly no build step. Installable and offline where it makes sense.
- Games share `packages/game-kit`; sites share `packages/nk-design-system`. Rules in `AGENTS.md` and `docs/design-standard.md`; wording in `docs/voice.md`.
- Every app has a shared header with a link to the family (games: the Game Night icon and a help icon; sites: "All sites"; the sites hub: "Game Night") and a shared footer with credits ("Made by hatethespurs" on the games).
- City Hall Explained (receipts.hatethespurs.com) explains who decides what in New York City and what each plan would take. It has no scoreboard and takes no side.

## Brand Commitments

- Nothing in the current look is fixed (Nishant, 2026-12-10): font, colours and shadows are all open to change.
- Wanted: warm colours that give a paper feel (Nishant, 2026-12-10).

## Evidence on Hand

- Credits for every app: `docs/credits.json` (built into `docs/credits.md`).
- City Hall Explained sources every statement; never invent a fact or a source.
- No testimonials, user counts or press exist; do not fabricate them.

## Product Principles

1. Answer first: the thing the visitor came for is the first thing they see.
2. One family: shared header, footer, type and colour roles across every app.
3. Honest data: every claim has a named source, and nothing contradicts itself.
4. Phone first, but use the width on a laptop.

## Accessibility & Inclusion

Keyboard and focus work everywhere, text contrast at least 4.5:1 in light and dark, 44px touch targets, and everything respects reduced motion.
