# Agent instructions

Applies to any coding agent (Grok Build, Claude Code, others) working in this repo. Grok Build also reads `CLAUDE.md`; this file is the single source, so there is no second copy.

## Layout

- `games/<name>/`: party games. Each has its own `wrangler.jsonc` and deploys from its own folder with `npx wrangler deploy`. `games/hub` is the Game Night front page. Folders with only a README are placeholders.
- `sites/<name>/`: other websites (reelmap, nyc-trains, promise-tracker, sites-hub).
- `packages/nk-design-system`: the shared design language. Reuse it; don't copy tokens into an app.
- Root `package.json` is an npm workspace over `games/*`, `sites/*` and `packages/*`.

## Working rules

- Work on a branch and open a pull request. Never push to `main`, and never force-push or rewrite history.
- Keep a change inside one app folder where you can. Say so in the PR if it touches several.
- Don't change `wrangler.jsonc` names, routes, domains or Durable Object bindings unless asked. Changing them can break live domains and saved game state.
- Don't deploy, publish or run `wrangler deploy` unless asked.
- Never commit secrets: `.env`, `.dev.vars`, tokens or keys. They are in `.gitignore`; keep it that way.
- Don't add dependencies without explaining why. The apps are vanilla JS with no framework and, mostly, no build step.

## Run and test

Each app has its own scripts. Read that app's `package.json` and README first. For example, in `games/hub`:

```sh
npm test   # node --test test/*.test.js
```

Run the tests for the app you changed before you open a PR, and say which ones you ran.

## Known gotchas

- `games/mafia-night/.github/workflows/deploy.yml` came from the old standalone repo. GitHub only reads workflows at the repo root `.github/`, so it does not run here. Ask before moving or enabling it.
