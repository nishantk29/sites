# Front page (preview)

The planned front page for hatethespurs.com: one list of equal tiles: Game Night and each site. No per-game list.

- `data/groups.json`: the cards. Only live games and sites go here. Hidden or undeployed games stay out. Every link must be unique.
- `npm run build`: writes `public/index.html` from the data.
- `npm test`: checks the links, the list, that the Worker has no route, and that the design-system copy matches packages/nk-design-system.
- `public/ds/`: a pinned copy of the shared design system (see `public/ds/ds.lock`). Don't edit it here.

**Preview only.** `wrangler.jsonc` has no route and serves only at its workers.dev address (`workers_dev: true`), so deploying it would not change hatethespurs.com. Taking over the bare domain is a live change and needs Nishant's explicit yes.


`docs/ROUTE-SWITCH.md` is the runbook for making this page the root of hatethespurs.com. Nothing in it has been run.
