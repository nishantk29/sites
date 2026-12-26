# Football History (clubs.hatethespurs.com)

Football history. Clubs are the first section: Arsenal and the rivalry with Tottenham first. Files only, no Worker.

- Words and drawings are in `pages/`. `node build.mjs`, then `npm run sync-ds` at the root, writes `public/`.
- To add a club: `pages/<club>.mjs` with its sources in `pages/sources.mjs`, link it from `pages/home.mjs` and add it to `build.mjs`.
  Each club gets its own look from its own past and ground, drawn here. No crests, kit marks or copied photos.
- Every date and score needs a source on the page. Where history is disputed, give both sides.
