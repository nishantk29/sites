# sites

One repo for everything published under hatethespurs.com.

- `games/`: party games (each its own Cloudflare Worker + `Room` Durable Object, deployed from its folder with `npx wrangler deploy`). `games/hub` is the Game Night front page. See `games/README.md` for the full list, including placeholder games.
- `sites/`: other websites (reelmap, nyc-trains, promise-tracker, sites-hub).
- `packages/`: shared code. `nk-design-system` is the one design language for all of it.

Each app keeps its own `wrangler.jsonc`, so existing domains and Durable Object state are untouched.
