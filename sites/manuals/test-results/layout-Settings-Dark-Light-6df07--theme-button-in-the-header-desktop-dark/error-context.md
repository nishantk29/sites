# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: layout.spec.js >> Settings: Dark, Light and Automatic each take effect and stick; there is no theme button in the header
- Location: test/e2e/layout.spec.js:78:1

# Error details

```
Error: locator.check: Error: Not a checkbox or radio button
Call log:
  - waiting for getByLabel('Dark').first()
    - locator resolved to <a href="/settings" aria-current="page" title="Light or dark" aria-label="Light or dark" class="nk-top__icon-link nk-top__settings">…</a>

```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - link "Skip to content" [ref=f1e2] [cursor=pointer]:
    - /url: "#main"
  - banner [ref=f1e3]:
    - generic [ref=f1e4]:
      - link "Manuals" [ref=f1e5] [cursor=pointer]:
        - /url: /
      - button "Site menu" [ref=f1e8] [cursor=pointer]
  - search [ref=f1e12]:
    - generic [ref=f1e13]:
      - generic [ref=f1e14]: Brand or model
      - searchbox "Brand or model" [ref=f1e15]
    - button "Search" [ref=f1e16] [cursor=pointer]
  - main [ref=f1e20]:
    - heading "Settings" [level=1] [ref=f1e22]
    - generic [ref=f1e23]:
      - generic [ref=f1e24]:
        - group "Light or dark" [ref=f1e25]:
          - generic [ref=f1e27] [cursor=pointer]:
            - radio "Automatic Follows your device" [checked] [ref=f1e28]
            - generic [ref=f1e29]: Automatic
            - generic [ref=f1e30]: Follows your device
          - generic [ref=f1e31] [cursor=pointer]:
            - radio "Light" [ref=f1e32]
            - generic [ref=f1e33]: Light
          - generic [ref=f1e34] [cursor=pointer]:
            - radio "Dark" [ref=f1e35]
            - generic [ref=f1e36]: Dark
        - button "Save" [ref=f1e37] [cursor=pointer]
      - paragraph [ref=f1e38]: Your choice is kept in a cookie for a year. The other hatethespurs sites use the same one.
  - contentinfo [ref=f1e39]:
    - generic [ref=f1e40]:
      - link "Credits" [ref=f1e41] [cursor=pointer]:
        - /url: https://sites.hatethespurs.com/credits/#manuals
      - link "Made by hatethespurs" [ref=f1e42] [cursor=pointer]:
        - /url: https://sites.hatethespurs.com/
```

# Test source

```ts
  1   | // Computed-style and bounding-box checks on the live pages: run `npm run dev` (port 8788), then `npm run e2e`.
  2   | import { test, expect } from '@playwright/test';
  3   | 
  4   | const PAGES = ['/', '/brands', '/brands/s', '/t/audio', '/b/pioneer-dj', '/b/apple', '/m/apple/airpods-pro-3', '/m/pioneer-dj/ddj-flx4', '/search?q=pioneer', '/search?q=zzqxkvj', '/settings', '/help', '/nope'];
  5   | 
  6   | async function audit(page) {
  7   |   return page.evaluate(() => {
  8   |     const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
  9   |     const weights = new Set(), small = [], short = [];
  10  |     const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  11  |     for (let n = walker.nextNode(); n; n = walker.nextNode()) {
  12  |       if (!n.textContent.trim()) continue;
  13  |       const e = n.parentElement; if (!e || !vis(e) || e.closest('details:not([open]) > :not(summary)')) continue;
  14  |       const cs = getComputedStyle(e);
  15  |       weights.add(cs.fontWeight);
  16  |       if (parseFloat(cs.fontSize) < 15) small.push(`${e.tagName}.${e.className} ${cs.fontSize} "${n.textContent.trim().slice(0, 20)}"`);
  17  |     }
  18  |     // Controls and rows are 52px; plain links in lists and the crumb are 44px (a radio counts through its 52px label).
  19  |     for (const e of document.querySelectorAll('main input:not([type=radio]), main .nk-btn, main .row, main .choice, main .support a, main .doc__maker')) {
  20  |       if (!vis(e)) continue;
  21  |       const r = e.getBoundingClientRect();
  22  |       if (r.height < 51.5 || (e.matches('.nk-btn, input') && r.width < 51.5)) short.push(`${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
  23  |     }
  24  |     for (const e of document.querySelectorAll('main .brands a, main .crumbs a, main .links a, .nk-foot a')) {
  25  |       if (!vis(e)) continue;
  26  |       const r = e.getBoundingClientRect();
  27  |       if (r.height < 43.5) short.push(`${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
  28  |     }
  29  |     const fonts = new Set([...document.querySelectorAll('body, h1, .nk-btn, .nk-foot__made, input')].map((e) => getComputedStyle(e).fontFamily));
  30  |     return { weights: [...weights], small, short, fonts: [...fonts], webfonts: performance.getEntriesByType('resource').filter((r) => /\.woff2?($|\?)/.test(r.name)).length, overflow: document.documentElement.scrollWidth - innerWidth };
  31  |   });
  32  | }
  33  | 
  34  | for (const path of PAGES) {
  35  |   test(`${path}: weights 400/700/900, no text under 15px, 52px controls, 44px links, system fonts, no overflow`, async ({ page }) => {
  36  |     await page.goto(path);
  37  |     const a = await audit(page);
  38  |     for (const w of a.weights) expect(['400', '700', '900'], `weight ${w}`).toContain(w);
  39  |     expect(a.small).toEqual([]);
  40  |     expect(a.short).toEqual([]);
  41  |     expect(a.overflow).toBeLessThanOrEqual(0);
  42  |     for (const f of a.fonts) expect(f, 'no web font').not.toMatch(/Geist|Instrument/);
  43  |     expect(a.webfonts, 'font files fetched').toBe(0);
  44  |   });
  45  | }
  46  | 
  47  | test('a letter of brands is one plain list, nothing to open, in columns that read down', async ({ page }) => {
  48  |   await page.goto('/brands/s');
  49  |   await expect(page.locator('details')).toHaveCount(0);
  50  |   const links = page.locator('.brands a');
  51  |   for (const a of await links.all()) await expect(a).toBeVisible();
  52  |   const names = await page.locator('.brands__name').allTextContents();
  53  |   expect(names.length).toBeGreaterThan(3);
  54  |   expect(names).toEqual([...names].sort((x, y) => x.localeCompare(y)));
  55  |   const cols = new Set(await links.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left))));
  56  |   const w = page.viewportSize().width;
  57  |   expect(cols.size).toBeLessThanOrEqual(w >= 1024 ? 4 : w >= 640 ? 3 : 2);
  58  | });
  59  | 
  60  | test('a result row is one link, as wide as the list', async ({ page }) => {
  61  |   await page.goto('/search?q=pioneer');
  62  |   const row = page.locator('.rows .row').first();
  63  |   const [r, list] = [await row.boundingBox(), await page.locator('.rows').boundingBox()];
  64  |   expect(r.width).toBeGreaterThanOrEqual(list.width - 1);
  65  |   await expect(row.locator('a, button')).toHaveCount(0);
  66  |   await page.locator('.rows .row', { hasText: 'DDJ-FLX4' }).click();
  67  |   await expect(page).toHaveURL(/\/m\/pioneer-dj\/ddj-flx4$/);
  68  |   await expect(page.getByRole('link', { name: 'Download PDF' }).first()).toBeVisible();
  69  | });
  70  | 
  71  | test('typing a model in full goes straight to its page', async ({ page }) => {
  72  |   await page.goto('/');
  73  |   await page.locator('input[type="search"]').fill('ddj flx4');
  74  |   await page.keyboard.press('Enter');
  75  |   await expect(page).toHaveURL(/\/m\/pioneer-dj\/ddj-flx4$/);
  76  | });
  77  | 
  78  | test('Settings: Dark, Light and Automatic each take effect and stick; there is no theme button in the header', async ({ page }) => {
  79  |   await page.goto('/');
  80  |   await expect(page.locator('[data-theme-toggle]')).toHaveCount(0);
  81  |   await page.getByRole('button', { name: 'Site menu' }).click();
  82  |   await page.getByRole('link', { name: 'Light or dark' }).click();
  83  |   await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  84  |   await page.waitForLoadState('load');
  85  |   const ground = () => page.evaluate(() => { for (const el of [document.body, document.documentElement]) { const c = getComputedStyle(el).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') return c; } return ''; });
> 86  |   const save = async (label) => { await page.getByLabel(label, { exact: false }).first().check(); await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Save' }).click()]); await expect(page.getByRole('status')).toHaveText('Saved.'); };
      |                                                                                          ^ Error: locator.check: Error: Not a checkbox or radio button
  87  |   const system = await ground();
  88  |   await save('Dark');
  89  |   await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  90  |   expect(await ground()).toBe('rgb(18, 19, 21)');
  91  |   await page.goto('/');
  92  |   await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  93  |   await page.goto('/settings');
  94  |   await expect(page.getByLabel('Dark')).toBeChecked();
  95  |   await save('Light');
  96  |   expect(await ground()).toBe('rgb(251, 251, 250)');
  97  |   await save('Automatic');
  98  |   expect(await page.locator('html').getAttribute('data-theme')).toBeNull();
  99  |   expect(await ground()).toBe(system);
  100 | });
  101 | 
  102 | test('model page: support link names the product, the arrow stays on the text line', async ({ page }) => {
  103 |   await page.goto('/m/apple/airpods-pro-3');
  104 |   const link = page.locator('.support a');
  105 |   await expect(link).toHaveText(/^Apple support page for AirPods Pro 3$/);
  106 |   await expect(page.locator('main')).not.toContainText('for this earbuds');
  107 |   const { text, icon } = await link.evaluate((a) => {
  108 |     const t = a.querySelector('span').getBoundingClientRect(), i = a.querySelector('svg').getBoundingClientRect();
  109 |     return { text: { top: t.top, bottom: t.bottom }, icon: { top: i.top, bottom: i.bottom } };
  110 |   });
  111 |   expect(icon.top).toBeGreaterThanOrEqual(text.top - 2);
  112 |   expect(icon.bottom).toBeLessThanOrEqual(text.bottom + 2);
  113 | });
  114 | 
  115 | test('home has the one search field and its Search button', async ({ page }) => {
  116 |   await page.goto('/');
  117 |   await expect(page.locator('input[type="search"]')).toHaveCount(1);
  118 |   await expect(page.getByRole('button', { name: 'Search' })).toHaveCount(1);
  119 |   // the example text fits the box, down to a 320px phone
  120 |   await page.setViewportSize({ width: 320, height: 640 });
  121 |   const fits = await page.locator('input[type="search"]').evaluate((el) => { el.value = el.placeholder; return el.scrollWidth <= el.clientWidth; });
  122 |   expect(fits).toBe(true);
  123 | });
  124 | 
```