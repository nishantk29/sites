// Builds dist/, the files the live site serves: public/ plus every page of the guide, written by the code the Worker uses.
// Only the private review page, uploaded photos and the promise tracker's old addresses run the Worker, so a page view
// doesn't count toward the account's daily request limit (docs/deploying.md). wrangler runs this after `npm run build`.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import guide from '../src/generated/guide.js';
import { GUIDE_SITE } from '../src/guide/render.js';
import { guideRoute } from '../src/guide/routes.js';
import { renderNotFound } from '../src/render.js';

const app = join(import.meta.dirname, '..'), dist = join(app, 'dist');
rmSync(dist, { recursive: true, force: true });
cpSync(join(app, 'public'), dist, { recursive: true });

const pages = ['/', '/about/', '/credits/', '/settings/',
  ...Object.keys(guide.partPages).map((id) => `/government/${id}/`), ...Object.keys(guide.policyPages).map((id) => `/policies/${id}/`)];
for (const page of pages) {
  const { body } = guideRoute(guide, page);
  mkdirSync(join(dist, page), { recursive: true });
  writeFileSync(join(dist, page, 'index.html'), body);
}
writeFileSync(join(dist, '404.html'), renderNotFound(GUIDE_SITE));
writeFileSync(join(dist, '_redirects'), ['# Built by scripts/build-dist.mjs.',
  ...['/methodology', '/about-the-score', '/help'].flatMap((p) => [p, `${p}/`]).map((p) => `${p} ${guideRoute(guide, p).to} 302`)].join('\n') + '\n');
console.log(`dist: ${pages.length} pages`);
