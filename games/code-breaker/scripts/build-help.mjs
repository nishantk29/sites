// Writes public/help.html, the standard How to play page, from the text in public/js/faq.js.
// Run `node scripts/build-help.mjs` after changing faq.js (test/help.test.js fails on a stale page), then restamp sw.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHelpPage } from '../public/js/faq.js';

const SHELL_TOP = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>How to play | Code Breaker</title>
<meta name="description" content="How to play Code Breaker, a puzzle for one player.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#F4EFE6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#171613" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/family.css">
<link rel="stylesheet" href="/styles.css">
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
</head>
<body class="f-std">
<a class="f-skip" href="#main">Skip to content</a>
<header class="f-header f-header--std">
  <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
  <span class="f-header-title">Code Breaker</span>
  <a class="f-header-help" href="/help">Help</a>
</header>
<main id="main" class="f-page f-page--narrow">
`;
const SHELL_BOTTOM = `
</main>
<footer class="f-footer">
  <div class="f-footer__in">
    <p class="f-muted">A Game Night game by Hate the Spurs. <a href="/fonts/LICENSE-geist.txt">Font licence</a></p>
  </div>
</footer>
</body>
</html>
`;

export const helpHtml = () => SHELL_TOP + renderHelpPage() + SHELL_BOTTOM;

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(here, '..', 'public', 'help.html'), helpHtml());
  console.log('public/help.html written');
}
