# CLAUDE.md

The public site is now City Hall Explained, the city guide (start with the top of `README.md`). What follows describes the promise tracker, which is kept but not shown.

Policy Receipts: a public record of what New York City's mayor has done, checked against the City's own record. The site shows an item only when it has a written rule (`criteria`) and an agreeing check in `data/checks.json`; `src/visible.js` is the one place that decides this, and every public route goes through it. Dates on pages come from `data/checks.json`, never from the clock. The site has its own design (`public/tokens.css`, Newsreader and Public Sans), not the family's. Read `FEATURES.md` first: it maps each feature to its files and lists the test commands. Open only what the task needs.

## Default: verify first
- Start every run with a review pass: `npm run test:quick` and `npm run check`, then read the files `FEATURES.md` names for the task. Report what you found before you edit.
- Reproduce a bug with a failing test before fixing it.
- Keep generation scoped to the task: no drive-by refactors, no new dependencies, no new comments that explain a workaround (fix the cause instead).
- Done means `npm run test:quick` and `npm run check` pass, plus `npm run test:e2e` and 390 px / 1280 px screenshots when the UI changed. Paste the command output, not a summary.
- Prefer official sources for promise status. Preview changes before they go live; nothing publishes without approval.
- Never commit `.extract-work/` (the check enforces it).

## Enforced in code, not here
`npm run check` (`scripts/guard.mjs`) fails on the owner's real name (use "Hate the Spurs"), internal helper names, machine-local paths, a light/dark switch anywhere but the Settings page (theme follows the device), a `.sh` file at the repo root, and likely secrets. Fix the cause; add to `guard.config.json` "allow" only for a real false positive.

## Never
- Push to main, merge, deploy, or change repo settings. Open a PR.
- Commit secrets, `.dev.vars` or local work folders.

When compacting, keep: the task and what done means, decisions and why, files touched, and the last test output.
