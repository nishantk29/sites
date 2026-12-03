# Deploying the sites and games

Deploys go to Cloudflare Workers. Two ways to start one:

1. **From GitHub (no laptop needed).** Open the repo's Actions tab, pick the workflow, press Run workflow and choose the site or game. Nothing deploys on a push, a pull request or a schedule.
2. **From a terminal.** `cd` into the app folder and run `npx wrangler deploy`. Use this only for the hub, which deploys by its own README path.

## Sites from GitHub: "Deploy site"

Workflow file: `.github/workflows/deploy-site.yml`.

- Choose one site: `nyc-trains`, `promise-tracker` or `sites-hub`. Only sites with a `wrangler.jsonc` appear in the list.
- The workflow installs dependencies if the site has a lockfile, runs its `npm test` if it has one, then runs `wrangler deploy` from that site's folder.
- A failing test stops the deploy before anything is uploaded.
- Two deploys of the same site never run at once; a second one waits.

From the command line:

```sh
gh workflow run deploy-site.yml --repo nishantk29/sites -f site=sites-hub
```

Not in the list yet:

- `reelmap` has no `wrangler.jsonc` on `main`, so it cannot be deployed this way.
- `front-page` is not on `main` yet. When its PR merges, it can be added to the list. Its preview must go to its `workers.dev` address only, not the root domain.

## Games

Mafia Night deploys from its own manual workflow, `.github/workflows/deploy-mafia-night.yml`. It also runs a live smoke test afterwards. Other games are still deployed from their own folder with `npx wrangler deploy`. A "Deploy game" workflow is in an open PR (#27 branch) and is not on `main` yet.

## Secrets

Both workflows need two repository secrets, set under Settings, then Secrets and variables, then Actions:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token that can edit Workers on the account.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account id.

Never put either value in a file or in a chat.

## Who starts a deploy

Only Nishant starts a deploy. Merging a pull request does not deploy anything. A workflow file that changes is not a deploy.

## Checks

Before a deploy, the repo's tests run: `npm test` at the root checks the workflow files, and each site's own `npm test` runs when it has one. The live site is not checked after a deploy by these workflows; check the URL in a browser afterwards.
