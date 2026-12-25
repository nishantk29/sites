# CLAUDE.md

Reelmap: watch any show with the subscriptions and VPN you already have. It has its own look (the front of a cinema: a sign on a fluted wall, light cases, red poster frames; Josefin Sans text, Stint Ultra Condensed headings; token overrides at the top of `src/client/styles.css`), not the family paper-and-ink one. Read `FEATURES.md` first: it maps each feature to its files and lists the test commands. Open only what the task needs.

## Default: verify first
- Start every run with a review pass: `npm run test:quick` and `npm run check`, then read the files `FEATURES.md` names for the task. Report what you found before you edit.
- Reproduce a bug with a failing test before fixing it.
- Keep generation scoped to the task: no drive-by refactors, no new dependencies, no new comments that explain a workaround (fix the cause instead).
- Done means `npm run test:quick` and `npm run check` pass, plus `npm run test:e2e` and screenshots at 320 to 1920 px in light and dark (`node scripts/shots.mjs <dir>`, WebKit) when the UI changed, each one looked at. Paste the command output, not a summary.
- The TMDB token stays a Worker secret; it never reaches the client, a response or a cache key (`test/worker.test.ts` checks this).

## Enforced in code, not here
`npm run check` (`scripts/guard.mjs`) fails on the owner's real name (use "Hate the Spurs"), internal helper names, machine-local paths, a light/dark switch outside the Settings page (theme follows the system; the manual choice is on `/settings`, never in the header), a `.sh` file at the repo root, and likely secrets. Fix the cause; add to `guard.config.json` "allow" only for a real false positive.

## Never
- Push to main, merge, deploy, or change repo settings. Open a PR.
- Commit secrets, `.dev.vars` or local work folders.

When compacting, keep: the task and what done means, decisions and why, files touched, and the last test output.
