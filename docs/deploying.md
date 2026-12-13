# Deploying a game

This page explains how to put a game live on Cloudflare using the shared deploy workflow.

## Words used here

- **GitHub Actions**: GitHub's built-in robot. It runs scripts for this repo on GitHub's computers when you ask it to.
- **Secret**: a private value (like a password) stored in GitHub. The workflow can use it, but nobody can read it back on the website.
- **Workflow**: a script file in `.github/workflows/` that tells GitHub Actions what to do.
- **Wrangler**: Cloudflare's command-line tool. "Deploy" means uploading a game's files to Cloudflare so the public address serves the new version.

## Start a deploy

1. Open the repo on GitHub and click the **Actions** tab.
2. In the list on the left, click **Deploy game**.
3. Click **Run workflow**, pick the game from the **game** list, and click the green **Run workflow** button.

The deploy only runs when you do this. Nothing deploys on a push, a pull request or a timer.

## What the workflow does

1. Downloads the repo.
2. Installs the game's packages, if the game has a `package-lock.json`.
3. Runs the game's tests, if the game has a `test` script. **A failing test stops the deploy.**
4. Runs `wrangler deploy` in that game's folder.

It does not run a live smoke test (a check of the public site after the deploy). Check the live site yourself after a deploy.

Two deploys of the same game never run at once. A second one waits for the first to finish.

## Secrets

The workflow needs two repo secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Set them in the repo on GitHub under **Settings > Secrets and variables > Actions**. Only people with admin access to the repo can add or change them. Never paste their values into a file, a commit or a chat.

## Games not in the list

- **Hub (`games/hub`)** is not in this list. It has its own workflow, `.github/workflows/deploy-hub.yml`, named **Deploy hub** in the Actions tab. It runs the hub's tests, a build check, and then `wrangler deploy`. It uses the same two secrets. `scripts/build-deploy.mjs` only writes an upload file as a check; the workflow never uploads that file.
- **Mafia Night** is not in the list. It has its own workflow, `.github/workflows/deploy-mafia-night.yml`, which runs the same steps and then a live smoke test. It runs by itself when a change under `games/mafia-night` merges to main, and can also be started from its own entry in the Actions tab. The file `games/mafia-night/.github/workflows/deploy.yml` is an old, inactive copy.
- Folders with only a README (no `wrangler.jsonc`) have nothing to deploy and are not in the list.

## Sites from GitHub: "Deploy site"

Workflow file: `.github/workflows/deploy-site.yml`, named **Deploy site** in the Actions tab. It works like **Deploy game**: start it by hand, pick the site, and it runs the site's tests if it has any, installs packages if it has a lockfile, then runs `wrangler deploy` from that site's folder. It uses the same two secrets.

Sites in the list: `front-page`, `manuals`, `nyc-trains`, `power`, `promise-tracker`, `sites-hub`.

- `manuals` is preview only, like `front-page`: no route, `workers_dev: true`. It first needs its catalog built (`npm run build` does that, and the deploy runs the tests, which build it). A domain needs Nishant's explicit yes.
- `front-page` is preview only. Its `wrangler.jsonc` has no route and `workers_dev: true`, so it deploys to its `workers.dev` address and does not touch hatethespurs.com. Taking over the bare domain needs Nishant's explicit yes and a route change.
- `reelmap` is not in the list. Its config is `wrangler.toml` (not `wrangler.jsonc`), and it routes to `reelmap.hatethespurs.com` (with the old `watch.hatethespurs.com` kept), so it needs its own decision before this workflow can deploy it.

The test `scripts/deploy-site-workflow.test.mjs` checks the trigger is manual only and that the list matches the sites with a `wrangler.jsonc`.

## Addresses

Every app's address matches its name. `packages/hosts/hosts.js` is the one list of each app's address and the old
addresses it used to have. Each app's wrangler config lists the new address first and the old ones after it, and a
test in `packages/hosts` checks the two agree. On an old address the Worker sends page loads (a browser opening a
page) to the new address with a 301, keeping the path and query; room, API and WebSocket calls are served on both, so
games already in progress and installed home-screen apps keep working.

### What lives only in Cloudflare

Everything a Worker needs (name, routes, custom domains, assets, Durable Objects, KV) is in its wrangler config.
These pieces are not, because they are zone or account settings rather than Worker settings, or belong to no app here:

- `secrethitler.hatethespurs.com`: a zone Single Redirect rule sends it 301 to gilded before any Worker runs, so it
  takes two hops to reach gildedchamber and no room call can be made there. The council-night Worker already lists
  the address and redirects it itself (`packages/hosts`), so removing the zone rule would make it one hop.
- `blackaces.hatethespurs.com`: redirects to Mafia Night (see `archive/black-aces`). No Worker serves it.
- `promise-tracker-preview`: a Worker and its KV namespace `promise-tracker-preview-queue`, made on Nov 23 for a
  preview and not in this repo.
- Worker secrets (`wrangler secret`), which are never committed. The code reads them from `env`; reelmap's and
  promise-tracker's READMEs list theirs.

Changing any of these is a dashboard change, so it needs Nishant's yes first.

## Before you deploy a change to a game's `public/` folder

Rebuild that game's service-worker stamp first. Follow the game's README for the exact command. If the stamp is stale, the deploy gate fails, and installed apps would keep old files.

## Keeping this page in step

`docs/deploying.md` describes `.github/workflows/deploy-game.yml`. When you change the workflow (its choice list, its steps or its secrets), update this page in the same change. The test in `scripts/deploy-game-workflow.test.mjs` checks the trigger, the concurrency block and that the choice list matches the games that have a `wrangler.jsonc`.

## Hosted flow: no laptop needed

Two workflows run entirely on GitHub, so nothing depends on anyone's computer.

- **CI** (`.github/workflows/ci.yml`): every pull request gets a real check. It runs the repo tests, then the tests of each app the PR changes. It deploys nothing.
  - Jobs, side by side: `plan` (which apps each check covers), `checks` (repo tests, checklist, app tests, basics, design scan, browser smoke; two halves when it covers more than six apps), `rendered` (rendered design scan of changed sites, up to two groups), `browser-states` (interaction states and dark mode, plus no resting shadow for the changed apps), `no-resting-shadow` (every app, two shards, only when a shared file changed) and `test`.
  - `test` is the one required check. It waits for the others and fails if any failed or was cancelled; a job skipped because the PR does not touch what it checks counts as passed.
  - A PR whose changed files all sit inside `games/<app>/` or `sites/<app>/` (docs, root `.md` files and the deploy workflows aside) runs the browser checks for those apps only. Any other change (packages/, scripts/, `ci.yml`, root files) runs them on every app. Editing a deploy workflow does not make every app run.
  - npm (`~/.npm`) and the Playwright browsers (`~/.cache/ms-playwright`, keyed on the Playwright version) are cached.
- **Deploy on merge** (`.github/workflows/deploy-on-merge.yml`): when a change lands on `main`, each game folder it changed (and the hub) is tested, deployed and checked live at its own address. Merging the pull request is the approval. Games run in parallel and one app's failure does not stop the others.
- Sites with a `wrangler.jsonc` deploy on merge too (front-page, nyc-trains, promise-tracker, sites-hub). Not covered on purpose: Mafia Night (its own workflow with a live smoke test, which also runs on merge) and reelmap (`wrangler.toml`, needs its own decision). The manual **Deploy game**, **Deploy hub** and **Deploy site** workflows still work for a redeploy.
- A failed live check turns the run red. It does not roll back; redeploy the last good commit from the Actions tab.
- Every game with rooms then gets a room check (`scripts/room-smoke.mjs`): it makes a room and seats a host and a guest on each of the game's addresses, old ones included. The deployed game's check fails its own deploy, and a last step checks every game with rooms, so a room that broke anywhere turns the run red. Mafia Night's workflow runs the same check. To run it by hand: `node scripts/room-smoke.mjs --all`.

To work from a phone: have Claude open a pull request (Claude Code on the web does this without the laptop), wait for the green CI check, and merge it in the GitHub mobile app. The deploy starts by itself. Turning on auto-merge for pull requests (Settings > General, "Allow auto-merge") lets a green PR merge without even that tap, but it is Nishant's call.
