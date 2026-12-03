# Front page (preview)

The planned front page for hatethespurs.com: two lists, Games and Sites, each linking to its subdomain.

- `data/groups.json`: the cards. Only live games and sites go here. Hidden or undeployed games stay out.
- `npm run build`: writes `public/index.html` from the data.
- `npm test`: checks the links, the headings, that the Worker has no route, and that the design-system copy matches packages/nk-design-system.
- `public/ds/`: a pinned copy of the shared design system (see `public/ds/ds.lock`). Don't edit it here.

**Preview only.** `wrangler.jsonc` has no route, so deploying it would not change hatethespurs.com. Taking over the bare domain is a live change and needs Nishant's explicit yes.
