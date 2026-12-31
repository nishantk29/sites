# Agent instructions

One rulebook for every coding agent in this repo (Claude Code, Grok Bot, Grok Build, anything added later). `CLAUDE.md` just points here, so there is one copy to maintain. If a rule is wrong, fix it here in a PR rather than working around it.

## Where the other rules and records live

- Notion is the shared memory for every agent. Start at the Agent guide: https://app.notion.com/p/40fc298520838131b9f7de4381336f41
- The "Websites" and "Game Night" memories in Notion record each site's domain, Worker and status, and the standing decisions (who may deploy, what is frozen). Read them before touching a live site.
- `docs/voice.md` is the voice guide: how every page, button, error and How to play should read. Follow it for any text a player or visitor sees.
- This file is the code and design rulebook. If Notion and this file disagree on code or design, this file wins; on deploys, money and approvals, Notion wins. Fix whichever is stale.
- Docs, Sheets and Slides go in Google Drive, not in this repo.

## Layout

- `games/<name>/`: party games. Each has its own `wrangler.jsonc` and deploys from its own folder with `npx wrangler deploy`. `games/hub` is the Game Night front page. Folders with only a README are placeholders.
- `sites/<name>/`: other websites (reelmap, nyc-trains, promise-tracker, sites-hub).
- `packages/nk-design-system`: the shared design language for the sites.
- `packages/card-table`: the shared card-table kit (deck, seeded shuffle, piles, turns, undo log, pass-the-phone curtain, scoring interface, card rendering). Plain ES modules, no dependencies; see its README and `demo/`.
- `packages/foundation`: the one token set and shared components (type scale, 52px controls, search, text pages, 404) behind both the games' kit and the sites' design system. Edit it, run `npm run sync-foundation`, then `npm run sync-kit` and `npm run sync-ds`.
- `archive/<name>/`: apps that are no longer live, kept with their history (Black Aces). Not deployed, tested or checked.
- Root `package.json` is an npm workspace over `games/*`, `sites/*` and `packages/*`.

## Philosophy

- Small, plain and phone-first. Vanilla HTML, CSS and JS; ES modules on the server; no framework, and mostly no build step.
- Few dependencies. Add one only when you can say why in the PR. Games are Cloudflare Workers with static assets, and Durable Objects where a game needs a room.
- Works offline as an installable PWA, and without JavaScript where the page is just links.
- Accessible by default: keyboard and focus work, text contrast of at least 4.5:1 in light and dark, 48px touch targets, and everything respects `prefers-reduced-motion`.
- Finish what you touch. A change comes with its tests, and the docs it makes wrong get fixed in the same PR.

## Design rules

- Games use the family kit in `packages/game-kit` (`family.css` tokens and the Rubik font). Each game sets only five variables on `:root`: `--f-accent`, `--f-on-accent`, `--f-display-font`, `--f-bg`, `--f-ink`. Never edit a game's copy of `family.css` or Geist: change the kit, run `npm run sync-kit`, commit the copies. `npm test` fails if a copy drifts.
- New game: `npm run new-game -- <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"` scaffolds a static, offline-capable game from the kit template.
- Every game uses the one games template (Nishant, 2026-12-10): the kit top bar (the game's name to its home, Game Night and help icons; no logo in the bar, Nishant 2026-12-25), the kit footer (credits, "Made by hatethespurs") and the kit home screen (`homeHtml()`: hero and one action panel; How to play and the FAQ live on `/help`). No "All games" links. `docs/design-standard.md` has the details.
- Games also use the play helpers in `packages/game-kit/play.js` (`public/js/play.js`): `savedGame` (save after every move, Resume on home), `backStack` (Back goes to the previous screen or closes the sheet), `guardLeave` (header links confirm mid-game) and `mountMenu` (the Host menu, with the items that fit the game; matrix in `docs/design-standard.md`). `scripts/foundation-check.mjs` enforces the type scale, 52px controls and these helpers; unmigrated pages are listed under `pending` in `scripts/games-template.json` and `scripts/sites-template.json`, and the list only shrinks.
- Sites use `packages/nk-design-system` tokens (`var(--ink)`, `var(--s6)` and so on), not raw values.
- Every site page uses the one shared top bar and footer from `packages/nk-design-system/chrome` (rules in `docs/design-standard.md`, "Sites"). Change them there, run `npm run sync-ds`, commit the copies. `npm test` fails if a copy drifts or a site page has its own header or footer.
- Each page has one accent and one primary button. Buttons come in three looks only: filled primary, outlined secondary, red-outlined danger. Labels are sentence case, never all caps.
- Type, games: each game has one title face of its own, self-hosted and set with `--f-display-font`, and everything else is Rubik (Nishant, 2026-12-25). The shared footer's "Made by hatethespurs" sign-off stays in Instrument Serif. Don't add a third face.
- Type and colour, sites: each site may have its own faces and palette (Nishant, 2026-12-21; `scripts/design-scope.json` lists what applies to games only). Ship the font files with the site; never load them from Google. Contrast, light and dark, and tap sizes still apply.
- Every control inherits the page font.
- Lines fill the width and end only when the next word will not fit (owner, 2026-12-31). Never tie words with a no-break space or a nowrap span, and never use `text-wrap: balance` or `pretty`. The only ties: a number and what it counts, a month and its day. A last word may stand alone. `scripts/lines-check.mjs` opens every page of every changed app and fails the merge; there is no list of known faults.
- A text box and the button that sends it stay above a phone's keyboard, and nothing but a map or a game's own playing field may stop a swipe scrolling the page. The same check covers both.
- No gradients on content, no pill badges, no emoji as UI, no equal card grids for stats.
- One standout moment per page (one animated hero or one interactive background), not several.
- Motion is short, uses one ease, and turns off under reduced motion.
- Ambient backgrounds may loop slowly (decided by Nishant, 2026-12-05). A background is decorative scenery behind the game, not UI feedback, so it may loop. It uses transform and opacity only, stays at low opacity so text and buttons keep their contrast, and turns off under reduced motion and when `data-fx` is not `on`. Each game's background follows that game's theme. Motion tests that cap a run at 400ms or forbid loops still apply to UI motion; a background must be exempted in them explicitly, with a comment that says why.
- Don't ship a library's default look. Set the radius, colors and type to match the product.
- Don't hand-roll tricky behavior (toasts, drawers, command menus, focus traps) if it will break keyboard use. Use a small proven library, name it in the PR, and install it so the code lives in the repo.
- Design detector (Impeccable, `scripts/check-impeccable.mjs`): every app you change should come out with zero findings, in how it looks and in what it says. `.impeccable/config.json` waives only the family look Nishant chose on purpose (Rubik, the footer's Instrument Serif sign-off, the warm paper ground of the games, hard offset shadows); anything else it flags gets fixed, not waived.
- Site checklist (`scripts/check-checklist.mjs`) runs over every app on every PR: How to play, the family header, a laptop layout, a 404 page, no endless motion outside an ambient background, no all caps, rooms only where a Durable Object holds them, no NaN or em dash in page text, and money and units written one way ($5,000 and 5 MWh, not $ 5000 or 5Mwh). A gap that can't be fixed in the same PR goes in `scripts/checklist-known.json` with a reason; the list may only shrink, and CI fails when a listed gap is fixed but still listed.
- Every screen size: phones from 360px, a phone on its side, tablets and laptops. On a laptop, use the width (two panes, a wider board, a side panel for scores or rules) rather than a phone-width strip in the middle. The browser smoke test screenshots 360, 390, landscape, 768 and 1280.
- Read the app's own `DESIGN.md` before changing its UI. It records choices made on purpose, and tests may enforce them.

## Coding rules

- Match the style of the file you're in. Keep functions small and names plain. Comments explain why, not what.
- Test with Node's built-in runner (`node --test`). No network or browser in the unit suite; browser checks live in `test/e2e/` and are separate.
- Don't weaken, skip or delete a test to get green. Fix the cause.
- Game rules live in each game's `RULES.md` and its engine, and tests cover them. Change both together.
- Service-worker stamps: the plain games (and every new game) stamp `VERSION` at build time (`scripts/stamp-assets.mjs`; the committed `sw.js` keeps `const VERSION = 'dev';`, never edit it to a real stamp). Games not yet migrated still commit theirs: after a change in their `public/`, restamp as the app's README says. `docs/deploying.md`, "Service-worker stamps", lists which is which.
- Stale assets: pages, CSS, JS, the manifest and `sw.js` revalidate on every load (Cloudflare's default `max-age=0, must-revalidate`; a worker that sets its own header says `no-cache`). Only content-hashed files, fonts and icons may be cached long. Service workers: playable on a very slow or absent link (Nishant, 2026-12-17), and a phone holding an old copy gets the new one by itself, never a mix of two (2026-12-26). One cache is one whole build: it installs with every page, script and stylesheet or not at all, and nothing writes one of those into it later. Opening a page asks the small `/sw.js` which build is live (1.5 s cap); a newer build opens if it is whole within 3 s, else the saved one does. A finished build takes over at once and never reloads an open window. Uncached requests get a 3 s cap. No `modulepreload`: Safari answers it past the worker, from an older build. One shared core, `packages/game-kit/sw-core.js`, is written into every `public/sw.js` by `npm run sync-sw`; plain games get their PRECACHE generated from `public/`. `scripts/cache-policy.test.mjs` and `scripts/sw-precache.test.mjs` (every file the pages load is precached, every precached path exists) enforce this; `scripts/sw-offline.e2e.mjs` and `scripts/cache-stale.e2e.mjs` prove it in WebKit.

## Working rules

- Work on a branch and open a pull request. Never push to `main`, and never force-push or rewrite history.
- Keep a change inside one app folder where you can. Say so in the PR if it touches several.
- Don't change `wrangler.jsonc` names, routes, domains or Durable Object bindings unless asked. Changing them can break live domains and saved game state.
- Don't deploy or run `wrangler deploy` unless asked.
- Never commit secrets: `.env`, `.dev.vars`, tokens or keys. Keep them in `.gitignore`.
- In the PR, say which tests you ran.
- Subagent model: use Haiku for mechanical work and most tasks. Use Sonnet only for design or logic judgment, and only when the owner approves. Don't use Opus.
- Time cap: every agent brief sets a time cap of about 20 to 60 minutes and says what to do at the cap: report the PR link and what is still pending.
- Don't wait on slow local runs: run the app's own tests and the one check you touched, push, and let CI be the full check. The root `npm test` and long browser runs time out under load.
- Usage budget: run one agent at a time unless the owner says otherwise. Keep briefs short, don't rerun work that is already green in CI, and stop and ask before going over a stated budget.
- Look at what you ship: open every screenshot you cite, say what you did not view, and never report "checks pass" as "it looks right".
- Worktrees: work in your own `git worktree` and never in the main checkout. Finished worktrees move to a timestamped `.backups/` folder outside the repo; they are never deleted.

## Requirements ledger

`docs/requirements/` holds every standing rule and owner ask, one file each, with the check that enforces it, or an honest `gap` or `manual`. `npm run build-requirements` writes `docs/requirements.md` to read; it is not committed.

- Every new owner ask or standing rule gets an entry in the same change: `node scripts/requirements.mjs --add "<rule>" --source "owner ask <date>" --check <path>`. It writes a file named by the date and a few words. New rules have no number. No check yet? Leave `--check` out and it is recorded as a gap.
- A branch that still has changes in the old `docs/requirements.json`: `git merge origin/main`, then `npm run regen -- --resolve`, then `git commit --no-edit`. It moves the branch's rules into files.
- `npm run check-requirements` (part of `precheck` and the CI `quick` job) fails on a malformed entry or an `enforced` entry whose check path is missing or is run by no GitHub workflow (that is `manual`).
- Do not mark a game ready, and do not flip it visible in the hub, until the PR's Done checklist (`.github/pull_request_template.md`) is filled in: ledger IDs touched, what you viewed live (phone, laptop, TV, dark, rules source), and what you did not verify.

## Releasing a change to looks

The author and a second reader look at the pictures before it merges. Never ask the owner to look for faults (owner, 2026-12-31: "Im not going to do that - you need to"); they still see new looks and anything they asked to decide.

1. `node scripts/pictures.mjs --base origin/main --out /tmp/pictures <apps>` (in a cloud thread, `source scripts/layout-check-webkit.sh` first). It pictures on an iPhone each page type in `scripts/page-types.json` that now looks different, released beside new. A new kind of screen goes on that list in the same change.
2. Open every picture. Under `## What I saw` in the pull request's description, write one line a page: `- sites/power:home: what you saw`.
3. Give the same pictures to a fresh agent that did not make the change, told only to read them as a first-time visitor on a phone and say what is confusing, broken or ugly. Do not tell it what changed. Fix what it finds, then write its lines under `## Fresh look`.
4. The `pictures` check in CI fails until both headings have a line for every page it pictured. It reads the description when it runs, so after editing it, re-run the failed jobs.

## Run and test

Before showing or releasing a page, run the layout check and open every sheet it makes: `node scripts/layout-check.mjs --out /tmp/layout <url>` (live or local; small and large iPhone with Safari's bars, iPad, laptop; WebKit and Chromium; light and dark). Give `--steps` the buttons a visitor taps in order: an automated click scrolls to a button by itself, so it never shows that the button was off the screen. CI runs `scripts/first-screen.e2e.mjs`, which fails when a game's first button is off or covered on a small iPhone's first screen. In a cloud thread, get WebKit first with `source scripts/layout-check-webkit.sh`.

Each app has its own scripts. Read that app's `package.json` and README first. For example, in `games/hub`:

```sh
npm test   # node --test test/*.test.js
```

## Known gotchas

- Mafia Night deploys from .github/workflows/deploy-mafia-night.yml, which runs by itself when a change under games/mafia-night merges to main (Nishant decided this on 2026-12-09), and can still be started by hand from the Actions tab. It needs the repo secrets named in that file. games/mafia-night/.github/workflows/deploy.yml is an inactive old copy.
- Some `DESIGN.md` files mention `/workspace/code-team/shared/...` paths from the old setup. Those paths don't exist here; use the copies inside the repo.
