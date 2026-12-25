// Translations of the guide: every page builds in every language, keeps its sources and numbers' slots, stays in its
// language and says no native speaker has read it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.js';
import guide from '../src/generated/guide.js';
import { createApp } from '../src/app.js';
import { DICTIONARIES } from '../src/guide/i18n.js';

const politician = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));
const app = createApp([politician], { guide });
const get = (path) => app.fetch(new Request(`https://receipts.hatethespurs.com${path}`));
const paths = ['/', '/about/', '/credits/', '/settings/', ...guide.parts.map((p) => `/government/${p.id}/`), ...Object.keys(guide.policyPages).map((id) => `/policies/${id}/`)];
const sources = (html) => (html.match(/<ol class="up-sources">[\s\S]*?<\/ol>/g) || []).join('').replaceAll(' lang="en" dir="ltr"', '');
const marks = (s) => (s.match(/<\/?\d+\/?>|\{\d\}/g) || []).sort().join();

describe('other languages', () => {
  it('keeps the link and number slots of the English', () => {
    for (const [code, words] of Object.entries(DICTIONARIES)) {
      for (const [en, to] of Object.entries(words)) expect(marks(to), `${code}: ${en}`).toBe(marks(en));
    }
  });

  it('serves every page in every language, with its sources as written and a note that nobody has read it', async () => {
    for (const path of paths) {
      const english = await (await get(path)).text();
      for (const code of Object.keys(DICTIONARIES)) {
        const res = await get(`/${code}${path}`);
        expect(res.status, `/${code}${path}`).toBe(200);
        const html = await res.text();
        expect(html).toContain(`<html lang="${code}"`);
        expect(html).toContain('class="i18n-note"');
        expect(sources(html), `/${code}${path}`).toBe(sources(english));
        if (path.startsWith('/policies/')) expect(html).toContain(`href="/${code}/policies/`);
      }
    }
  });

  it('forwards a moved address inside its language', async () => {
    const res = await get('/es/about');
    expect(res.headers.get('location')).toBe('https://receipts.hatethespurs.com/es/about/');
  });
});
