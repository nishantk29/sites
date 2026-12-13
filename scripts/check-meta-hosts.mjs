// Every app's HTML points its canonical link, og:url, og:image and twitter:image at the app's own host (host.canonical in its
// app.json). A stale hostname there sends link previews and search engines to the wrong place (R-074).
//   node scripts/check-meta-hosts.mjs      exit 1 and list each page whose meta disagrees with its app.json
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TAG = /<(link|meta)\b[^>]*>/gi;

// The URLs a page's head gives for canonical, og:url, og:image and twitter:image, as [name, url].
export function metaUrls(html) {
  const out = [];
  for (const [tag] of html.matchAll(TAG)) {
    const attr = (n) => tag.match(new RegExp(`\\b${n}="([^"]*)"`, 'i'))?.[1];
    const key = /^<link/i.test(tag) ? (attr('rel') === 'canonical' ? 'canonical' : null) : (attr('property') || attr('name'));
    if (!['canonical', 'og:url', 'og:image', 'twitter:image'].includes(key)) continue;
    out.push([key, attr(/^<link/i.test(tag) ? 'href' : 'content')]);
  }
  return out;
}

// Problems for one page: any absolute meta URL whose host is not the app's canonical host.
export function pageProblems(html, canonical) {
  const problems = [];
  for (const [key, url] of metaUrls(html)) {
    if (!/^https?:\/\//.test(url || '')) continue; // relative or empty: nothing to disagree
    const host = new URL(url).hostname;
    if (host !== canonical) problems.push(`${key} is ${host}, app.json says ${canonical}`);
  }
  return problems;
}

export function checkAll(base = root) {
  const failures = [];
  for (const top of ['games', 'sites']) {
    const dir = join(base, top);
    if (!existsSync(dir)) continue;
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      const appJson = join(dir, d.name, 'app.json');
      const pub = join(dir, d.name, 'public');
      if (!d.isDirectory() || !existsSync(appJson) || !existsSync(pub)) continue;
      const canonical = JSON.parse(readFileSync(appJson, 'utf8')).host?.canonical;
      if (!canonical) continue;
      for (const f of readdirSync(pub).filter((n) => n.endsWith('.html'))) {
        for (const p of pageProblems(readFileSync(join(pub, f), 'utf8'), canonical)) failures.push(`${top}/${d.name}/public/${f}: ${p}`);
      }
    }
  }
  return failures;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const failures = checkAll();
  if (failures.length) {
    console.error(`Meta hostnames disagree with app.json:\n${failures.map((f) => `  ${f}`).join('\n')}`);
    process.exit(1);
  }
  console.log('Meta hostnames match each app.json.');
}
