// Run by scripts/stamp-assets.mjs after it has stamped a game that has i18n/site.json (only the hub): adds the front page
// in every language with a dictionary, at /<code>/. The games themselves are in English, and the page says so.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { site, languages } from './site.mjs';

const IN_ENGLISH = 'The games themselves are in English.';

export function addLanguages(app, out) {
  const tmp = mkdtempSync(join(tmpdir(), 'front-i18n-'));
  try {
    site(app).write(tmp);
    cpSync(join(tmp, 'i18n'), join(out, 'i18n'), { recursive: true });
    cpSync(join(tmp, 'index.html'), join(out, 'index.html'));
    for (const { code } of languages) {
      const page = join(tmp, code, 'index.html');
      if (!existsSync(page)) continue;
      cpSync(join(tmp, code), join(out, code), { recursive: true });
      const words = JSON.parse(readFileSync(join(app, `i18n/${code}.json`), 'utf8'));
      // The note goes under the games, so the first game stays on a small phone's first screen.
      let html = readFileSync(page, 'utf8');
      const note = /\n<p class="i18n-note">.*<\/p>/.exec(html)?.[0];
      if (note) html = html.replace(note, '').replace('</main>', () => `${note.replace('">', `">${words[IN_ENGLISH] ?? IN_ENGLISH} `)}\n</main>`);
      // The menu's light/dark row is worded by the kit's stylesheet, so its words are set here.
      const css = (w) => JSON.stringify(words[w] ?? w);
      html = html.replace('</head>', () => `<style>.f-nav > .f-theme-toggle::after{content:${css('Dark mode')}}.f-nav > .f-theme-toggle[aria-pressed="true"]::after{content:${css('Light mode')}}</style>\n</head>`);
      writeFileSync(join(out, code, 'index.html'), html);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
