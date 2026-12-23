// Writes public/help.html, the How to play page, from the text in public/js/faq.js, inside the Game Night kit's
// header and footer (packages/game-kit/chrome.mjs, the same fill that `npm run sync-kit` applies).
// Run `node scripts/build-help.mjs` after changing faq.js (test/help.test.js fails on a stale page), then restamp sw.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHelpPage } from '../public/js/faq.js';
import { fill } from '../../../packages/game-kit/chrome.mjs';

const SHELL_TOP = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- gk-theme {} --><!-- /gk-theme -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>How to play | Running Order</title>
<meta name="description" content="How to play Running Order, a freight yard puzzle for one player.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#272C3F" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#272C3F" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/table.css">
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
<!-- gk-header {"name":"Running Order","menu":true} --><!-- /gk-header -->
<main id="main" class="f-textpage">
`;
const SHELL_BOTTOM = `
</main>
<!-- gk-footer {"sites":true} --><!-- /gk-footer -->
</body>
</html>
`;

export const helpHtml = () => fill(SHELL_TOP + renderHelpPage() + SHELL_BOTTOM);

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(here, '..', 'public', 'help.html'), helpHtml());
  console.log('public/help.html written');
}
