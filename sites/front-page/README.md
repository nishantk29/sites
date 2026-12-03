# Front page (preview)

The planned front page for hatethespurs.com: three lists, Games, Helper tools and Sites. Game Night is one card that links to the hub, not one card per game.

- `data/groups.json`: the cards. Only live games, helper tools and sites go here. Hidden or undeployed games stay out. Two cards may share a host (Game Night and Helper tools both link to the hub), so names must be unique, not hosts.
- `npm run build`: writes `public/index.html` from the data.
- `npm test`: checks the links, the headings, that the Worker has no route, and that the design-system copy matches packages/nk-design-system.
- `public/ds/`: a pinned copy of the shared design system (see `public/ds/ds.lock`). Don't edit it here.

**Preview only.** `wrangler.jsonc` has no route and serves only at its workers.dev address (`workers_dev: true`), so deploying it would not change hatethespurs.com. Taking over the bare domain is a live change and needs Nishant's explicit yes.
