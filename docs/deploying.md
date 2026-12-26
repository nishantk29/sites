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
3. Click **Run workflow**, type the game's folder name (for example `odd-card`) in the **game** box, and click the green **Run workflow** button. The first step refuses a name that is not a deployable game and lists the ones that are.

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

- **Hub (`games/hub`)** is not in this list. It has its own workflow, `.github/workflows/deploy-hub.yml`, named **Deploy hub** in the Actions tab. It runs the hub's tests, a build check (the test gate and the service-worker stamp), `wrangler deploy` and a live check that `sw.js` carries a stamp. It uses the same two secrets. `scripts/build-deploy.mjs` only writes an upload file as a check; the workflow never uploads that file.
- **Mafia Night** is not in the list. It has its own workflow, `.github/workflows/deploy-mafia-night.yml`, which runs the same steps and then a live smoke test. It runs by itself when a change under `games/mafia-night` merges to main, and can also be started from its own entry in the Actions tab. The file `games/mafia-night/.github/workflows/deploy.yml` is an old, inactive copy.
- Folders with only a README (no `wrangler.jsonc`) have nothing to deploy and are not in the list.

## Sites from GitHub: "Deploy site"

Workflow file: `.github/workflows/deploy-site.yml`, named **Deploy site** in the Actions tab. It works like **Deploy game**: start it by hand, pick the site, and it runs the site's tests if it has any, installs packages if it has a lockfile, then runs `wrangler deploy` from that site's folder. It uses the same two secrets.

Sites in the list: `battles`, `manuals`, `nyc-trains`, `over-the-line`, `power`, `promise-tracker`, `sites-hub`.

- `manuals` is preview only: no route, `workers_dev: true`. It first needs its catalog built (`npm run build` does that, and the deploy runs the tests, which build it). A domain needs Nishant's explicit yes.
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

- `blackaces.hatethespurs.com`: redirects to Mafia Night (see `archive/black-aces`). No Worker serves it.
- `promise-tracker-preview`: a Worker and its KV namespace `promise-tracker-preview-queue`, made on Nov 23 for a
  preview and not in this repo.
- Worker secrets (`wrangler secret`), which are never committed. The code reads them from `env`; reelmap's and
  promise-tracker's READMEs list theirs.

Changing any of these is a dashboard change, so it needs Nishant's yes first.

## The daily request limit

The Cloudflare account is on the free plan: 100,000 Worker requests a day across every site and game together, reset at midnight UTC. Over it, any address that runs a Worker answers with Cloudflare's error 1027 until the reset (this took most sites down on 2026-12-25). Files served without running a Worker are free, unlimited and keep working.

- A site with no server code has no `main` in `wrangler.jsonc`. Its headers are in `public/_headers` and its old addresses in `public/_redirects`.
- An app that needs code for some paths lists only those in `assets.run_worker_first`, such as `["/api/*", "/ws/*"]`, with `"not_found_handling": "404-page"` so that requests for files that don't exist don't run it either. Never `true`.
- `_headers` applies to files only. An answer made by the Worker sets its own headers.
- Test on `wrangler dev`, not the live site, and keep live checks to a few page loads.

## Service-worker stamps

A game's service worker names its cache after `VERSION`. When any file changes, `VERSION` must change, or installed apps keep the old files.

**Stamped at build time (most plain games, and every new game).** The committed `public/sw.js` holds `const VERSION = 'dev';` and never changes for a content edit. `wrangler.jsonc` runs `scripts/stamp-assets.mjs` as its custom build (`"build": { "command": "node ../../scripts/stamp-assets.mjs", "watch_dir": ["./public"] }`) and serves `./dist/public`. On every `wrangler deploy` and `wrangler dev` the script copies `public/` to `dist/public/` (gitignored) and writes `<folder>-<10 hex>` into `dist/public/sw.js`: the first 10 hex of a SHA-256 over every file in `public/` (sorted path and bytes, `sw.js` included). Nothing to run or commit by hand, and nothing in a commit can go stale.

It fails closed. The build stops, and so does the deploy, when `public/sw.js` has no placeholder (or two), or when the output still holds it. `scripts/stamp-assets.test.mjs` pins this and checks every such app's wiring; after each deploy, the `Service-worker stamp check` step in `deploy-on-merge.yml` and `deploy-game.yml` fetches the live `sw.js` and fails unless it carries a real stamp. Apps on this scheme: the hub (`games/hub`; `build-deploy.mjs` stamps `dist/public` first and embeds that copy), clue-board, imposter-night, bluff-dice, eights-wild, last-letter, number-path, property-deal, table-questions, two-truths, whodunit-grid, word-ladder.

**Still committed (not migrated yet).** Mafia Night, Council Night, Quest Night, Code Breaker, Odd Card and Brass Wallet still commit their stamp: after a change in `public/`, restamp as the game's README says (or `npm run precheck -- --fix-stamps`). Their `build-embedded.mjs` / `build-deploy.mjs` inline `public/` into one worker file, and each has its own stamp script (some hash only the precached files in PRECACHE order) and tests that pin that hash, so moving them is a separate change.

## Generated files: `npm run regen`

Many committed files are generated: the kit, design-system and foundation copies, every `public/sw.js` (shared core and precache list), logo copies, the registry lists (`games.js`, `hosts.js`, credits, the template list, the games README table) and the six committed stamps. They change on unrelated merges, so a branch often conflicts in them.

- `npm run regen` rewrites all of them in dependency order (foundation, kit, design system, service workers, logos, registry, requirements check, committed stamps) in a few seconds. `npm run regen -- --check` (`npm run check-generated`) changes nothing and fails when one is stale.
- After `git merge origin/main` stops on conflicts, run `npm run regen -- --resolve`. It settles every conflict in a generated file (pure copies and registry lists are rebuilt from the merged sources; a committed `VERSION` line is merged as if it were the placeholder and then restamped; a branch that still edits the old `docs/requirements.json` has its new rules and edits moved into files in `docs/requirements/`; the same field edited on both sides is left to you), regenerates, stages what it settled, and lists only the conflicts that are real source edits. Fix those by hand, `git add` them, run it again, then `git commit --no-edit`.
- Why not a `.gitattributes` merge driver: GitHub's mergeability check and merge button ignore merge drivers, so a PR would still show as conflicting. The conflict has to be settled on a checkout, and `--resolve` makes that one command. Removing a file from git entirely (build-time generation) is the only way to stop GitHub reporting it; that is done for the plain games' `VERSION` (below) and is the next step for the six committed stamps.

## Ready to push: `npm run ready`

`npm run ready` runs what CI runs for the apps you changed, cheapest first, and stops at the first failure with the command that fixes it: generated files current, the quick checks (`precheck`), the repo tests when a shared file changed, then basics and the design source scan for the changed apps. `npm run ready -- --browser` adds the browser guards for those apps (smoke, header edges, no resting shadow). CI's result table (the `test` job summary) names the same commands for each failing job, and the browser guards list each failure as app, page and width, problem, and the command to reproduce it (`scripts/ci-report.mjs`).

## Precheck: run the quick checks before you push

`npm run precheck` runs what CI's `quick` and `unit` jobs run, for the apps you changed against `origin/main` (commits, staged, unstaged and new files), in a few seconds:

- service-worker stamps of the changed games (the hub included): a build-time-stamped game must stamp cleanly, any other must be fresh,
- kit, design-system, foundation and logo copies (drift),
- the registration and marker tests (credits, security headers, the theme head script, cache policy, shared chrome),
- the site checklist, the lockfile when a `package.json` changed, and each changed app's unit tests.

It runs every check even after one fails and ends with a list: each problem and the command that fixes it (`npm run sync-kit`, `npm run sync-ds`, `npm run precheck -- --fix-stamps` and so on). `--base <ref>` compares with another ref and `--apps "games/hub sites/power"` names the apps. It changes no file unless you pass `--fix-stamps`.

In CI the `quick` job (everything above but the unit tests, `--checks-only`) runs first and every browser job waits for it, so a PR with a stale stamp or kit drift goes red in about a minute instead of after the full run. The `unit` job (`--unit-only`) runs the changed apps' unit tests beside the browser jobs. The required check `test` fails when `quick` or `unit` did not pass.

## Layout check (every change)

The CI `layout` job starts each changed app and opens its pages on an iPhone (393x659, what Safari leaves) and then a laptop, in WebKit and Chromium (`scripts/layout-ci.mjs`, which runs `scripts/layout-check.mjs`). Live data is switched off, so a run does not change with the trains. A new finding stops the merge. Faults that were already there are listed in `scripts/layout-known/`, one file per app; a list only shrinks, and the run fails when a listed fault is gone but still listed. A run that fails prints a `LAYOUT-FOUND` line per app with its current keys.

The full-size iPhone pictures are in the run's `layout-*` artifacts. Passing is not enough: open the picture of every screen you changed. It is a simulated phone: it has no notch and no real Safari bars.

After a release, "Deploy on merge" runs the same check on the live front page of each app it deployed (`layout-ci.mjs --live`): iPhone and WebKit only, one page load an app, pictures in the `live-layout` artifact. A finding that is not on the list turns the run red; nothing is rolled back.

## Audits (report-only)

`.github/workflows/audits.yml` runs `scripts/audits.mjs` every night (or by hand from the Actions tab) over every app: unslop-anything over the source (version pinned in the script; rules listed in `scripts/unslop-known.json` are counted as known noise) and Lighthouse, mobile and desktop, against each app under `wrangler dev --local` (performance, accessibility, best practices, SEO, LCP, CLS, TBT; budgets in `scripts/audit-budgets.json`). Results are in the job summary and the `audits-*` artifacts. It runs on no pull request, so it never blocks a merge or takes a runner from one.

To make one of these checks blocking:

1. Bring the apps to zero findings for that rule or under that budget, and remove the rule from `scripts/unslop-known.json`.
2. Make the check exit non-zero on a finding: in `scripts/audits.mjs`, collect the misses for that rule or budget and `process.exit(1)` when there are any.
3. Move that step into a job in `ci.yml` that `test` needs, and say so in the PR. Then a failure blocks the merge like any other check.

## Keeping this page in step

`docs/deploying.md` describes `.github/workflows/deploy-game.yml`. When you change the workflow (its steps or its secrets), update this page in the same change. The test in `scripts/deploy-game-workflow.test.mjs` checks the trigger, the concurrency block and that the free-form game name is validated (`node scripts/registry.mjs --deployable`) before anything else runs. There is no choice list to keep in step: any `games/<folder>` with a `wrangler.jsonc` (minus hub and mafia-night) is deployable.

## Adding a game: one folder only

A game registers itself in its own `games/<folder>/app.json`; the shared lists are generated from those files by
`npm run build-registry` (`scripts/registry.mjs`). `npm run new-game` writes a starter `app.json`. The fields:

| Field | Feeds |
| --- | --- |
| `hub` | the hub's boxes, `games/hub/public/games.js` (`order` is the shelf position; boxes with no folder live in `games/hub/app.json`) |
| `host` | `packages/hosts/hosts.js` (canonical and old addresses) |
| `credits` | `docs/credits.json` and `docs/credits.md` (`"needsReview": true` lists it for review) |
| `template` | `scripts/games-template.json` (`"kind": "game"`, and `pending` items) |
| `readme` | the status table in `games/README.md` |
| `e2e` | `{ "logoHome": true }` puts it in `scripts/logo-home.e2e.mjs` (read at run time, nothing generated) |

The generated files stay committed (the hub serves `games.js`, Workers import `hosts.js`), sorted by folder so two new
games rarely touch the same lines. If two game PRs still collide in a generated file, don't hand-merge it: take either
side and run `npm run build-registry`. `npm run check-registry` (in precheck and `scripts/registry.test.mjs`) fails when a
generated file is stale. Not covered: `package-lock.json` gains a workspace entry for a game with a `package.json`; fix a
conflict there with `npm install` at the root. The hub's `public/sw.js` no longer carries a committed stamp, so `games.js` changes never conflict there.

## Hosted flow: no laptop needed

Two workflows run entirely on GitHub, so nothing depends on anyone's computer.

- **CI** (`.github/workflows/ci.yml`): every pull request gets a real check. The `quick` job (`npm run precheck` without the unit tests) runs first; the repo tests, basics, design and browser jobs wait for it, and the `unit` job runs beside them. It deploys nothing.
  - Jobs, side by side: `plan` (which apps each check covers), `checks` (repo tests, checklist, app tests, basics, design scan, browser smoke; two halves when it covers more than six apps), `rendered` (rendered design scan of changed sites, up to two groups), `browser-states` (interaction states and dark mode, plus no resting shadow for the changed apps), `no-resting-shadow` (every app, two shards, only when a shared file changed) and `test`.
  - `test` is the one required check. It waits for the others and fails if any failed or was cancelled; a job skipped because the PR does not touch what it checks counts as passed.
  - A PR whose changed files all sit inside `games/<app>/` or `sites/<app>/` (docs, root `.md` files and the deploy workflows aside) runs the browser checks for those apps only. Any other change (packages/, scripts/, `ci.yml`, root files) runs them on every app. Editing a deploy workflow does not make every app run.
  - npm (`~/.npm`) and the Playwright browsers (`~/.cache/ms-playwright`, keyed on the Playwright version) are cached.
  - CI can also be started on a branch by hand or by a workflow, with `base` set to the commit it was cut from. A pull request opened by a workflow does not start CI by itself, so **Over the Line data refresh** (`.github/workflows/over-the-line-refresh.yml`, every morning) does this, waits for `test`, then merges and starts the deploy.
- **Deploy on merge** (`.github/workflows/deploy-on-merge.yml`): when a change lands on `main`, each game folder it changed (and the hub) is tested, deployed and checked live at its own address. An app built from a changed shared file (`packages/`, `scripts/i18n`, `scripts/stamp-assets.mjs`) is redeployed too (`scripts/deploy-apps.mjs`). Merging the pull request is the approval. Games run in parallel and one app's failure does not stop the others.
- Sites with a `wrangler.jsonc` deploy on merge too (battles, nyc-trains, over-the-line, promise-tracker, sites-hub). Not covered on purpose: Mafia Night (its own workflow with a live smoke test, which also runs on merge) and reelmap (`wrangler.toml`, needs its own decision). The manual **Deploy game**, **Deploy hub** and **Deploy site** workflows still work for a redeploy.
- A failed live check turns the run red. It does not roll back; redeploy the last good commit from the Actions tab.
- Every game with rooms then gets a room check (`scripts/room-smoke.mjs`): it makes a room and seats a host and a guest on each of the game's addresses, old ones included. The deployed game's check fails its own deploy, and a last step checks every game with rooms, so a room that broke anywhere turns the run red. Mafia Night's workflow runs the same check. To run it by hand: `node scripts/room-smoke.mjs --all`.

To work from a phone: have Claude open a pull request (Claude Code on the web does this without the laptop), wait for the green CI check, and merge it in the GitHub mobile app. The deploy starts by itself. Turning on auto-merge for pull requests (Settings > General, "Allow auto-merge") lets a green PR merge without even that tap, but it is Nishant's call.

The repo's own **Automerge** workflow merges a PR labelled `automerge` when CI finishes green, and also when the label is added to a PR whose latest CI run for its current head commit already finished green (`pull_request`, `labeled`; `pull_request_target` is blocked by GitHub on public repos), so labelling a green PR no longer needs a CI rerun. It never checks out PR code and keeps the draft, base, head-commit and same-repo guards.
