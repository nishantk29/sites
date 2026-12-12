import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

// A deployed site without a TMDB token also runs in preview mode: set PREVIEW=1 with BASE_URL.
const preview = !process.env.BASE_URL || process.env.PREVIEW === '1';

const offerTypes = (page: Page) =>
  page.locator('.offer').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-offer') ?? ''))].sort());

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('home shows the preview banner and samples', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watch any show from anywhere');
  await expect(page.getByRole('list', { name: 'How it works' })).toContainText('Pick your country.');
  if (preview) {
    await expect(page.getByTestId('preview-banner')).toContainText('Preview mode: these are sample titles until live data is connected.');
    await expect(page.getByTestId('featured-grid').locator('li')).toHaveCount(8);
  }
  // The TMDB logo and notice moved out of the footer to the About page.
  await expect(page.locator('footer')).not.toContainText('TMDB');
});

test('the TMDB notice and logo sit on the About page, not the footer', async ({ page }) => {
  await page.goto('/about');
  const notice = page.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.');
  await expect(notice).toHaveCount(1);
  await expect(page.locator('main a[href="https://www.themoviedb.org"] img')).toBeVisible();
  await expect(page.locator('a[href="https://www.justwatch.com"]')).toHaveCount(0);
  await expect(page.locator('.tmdb-logo')).toHaveCount(1);
});

test('home is a search: no How it works or Tips on it, and no empty Recently viewed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'How it works' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Tips' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Recently viewed' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'See how it works' })).toHaveAttribute('href', '/about');
});

// Every search field's magnifier must sit inside its input's box, with the input's left padding clear of it, so text and
// the placeholder never run under the icon. Catches the icon dropping onto its own line when the kit CSS is missing or stale.
const iconInsideField = async (page: Page, where: string) => {
  const fields = page.locator('label.nk-search__field:visible');
  const count = await fields.count();
  expect(count, `${where}: a search field is on the page`).toBeGreaterThan(0);
  const boxes = await fields.evaluateAll((els) =>
    els.map((el) => {
      const input = el.querySelector('input')!;
      const a = input.getBoundingClientRect();
      const b = el.querySelector('svg')!.getBoundingClientRect();
      return { pad: parseFloat(getComputedStyle(input).paddingLeft), input: { x: a.x, y: a.y, w: a.width, h: a.height }, icon: { x: b.x, y: b.y, w: b.width, h: b.height } };
    }),
  );
  boxes.forEach(({ input, icon, pad }, i) => {
    expect(icon.x, `${where} #${i} icon left`).toBeGreaterThanOrEqual(input.x);
    expect(icon.x + icon.w, `${where} #${i} icon right`).toBeLessThanOrEqual(input.x + input.w);
    expect(icon.y, `${where} #${i} icon top`).toBeGreaterThanOrEqual(input.y);
    expect(icon.y + icon.h, `${where} #${i} icon bottom`).toBeLessThanOrEqual(input.y + input.h);
    expect(pad, `${where} #${i} left padding clears the icon`).toBeGreaterThanOrEqual(icon.x + icon.w - input.x);
    expect(input.h, `${where} #${i} field is one row, not stacked under its icon`).toBeLessThanOrEqual(60);
  });
};

test('the search icon sits inside the field on home, title and the services sheet', async ({ page }) => {
  await page.goto('/');
  await iconInsideField(page, 'home');
  await page.getByRole('combobox').fill('the');
  await expect(page.locator('.search-anchor [role="listbox"] [role="option"]').first()).toBeVisible();
  await iconInsideField(page, 'home with results');
  await page.goto('/title/movie/900110');
  await iconInsideField(page, 'title page');
  // The lead is a scrolling flex column beside the panes: its picture must keep its 16:9 frame, not squash to a bar.
  const media = (await page.locator('.pane.lead .media, .pane.lead .lead-poster').first().boundingBox())!;
  expect(media.height).toBeGreaterThan(media.width * 0.5);
  await page.getByRole('button', { name: /my services/i }).first().click();
  await expect(page.getByTestId('services-search')).toBeVisible();
  await page.waitForTimeout(500);
  await iconInsideField(page, 'services sheet');
});

test('the design-system css links carry a content hash, so a cached old copy cannot pair with the new app', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('link[rel="stylesheet"][href^="/ds/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThanOrEqual(4);
  for (const href of hrefs) expect(href).toMatch(/\.css\?v=[0-9a-f]{10}$/);
});

test('the help icon opens a page of its own with how it works, tips and about', async ({ page }) => {
  await page.goto('/');
  await page.locator('.nk-top a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Reelmap works');
  for (const name of ['How it works', 'Tips', 'About']) await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Search a title' })).toHaveAttribute('href', '/');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('search with keyboard: slash, arrows, escape, enter', async ({ page }) => {
  test.skip(!preview, 'uses sample titles');
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('/');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  await input.pressSequentially('the');
  const options = page.getByRole('option');
  await expect(options).toHaveCount(3);
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(options.first()).toContainText('The Last Projectionist');

  await page.keyboard.press('ArrowDown');
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', (await options.nth(1).getAttribute('id')) ?? '');

  await page.keyboard.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/title\/movie\/900101$/);
  await expect(page.getByTestId('title-heading')).toHaveText('The Lantern Keepers');

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watch any show from anywhere');
  await expect(page.getByTestId('recent-grid')).toContainText('The Lantern Keepers');
});

test('search empty state, people dropped, results page', async ({ page }) => {
  test.skip(!preview, 'uses sample titles');
  await page.goto('/');
  const input = page.getByRole('combobox');
  await input.fill('zzqx');
  await expect(page.locator('.results-status')).toContainText('Nothing matches "zzqx"');
  await input.fill('Marguerite');
  await expect(page.locator('.results-status')).toContainText('Nothing matches');
  await input.fill('hymn');
  await expect(page.getByRole('option')).toHaveCount(1);
  await input.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=hymn/);
  await expect(page.getByTestId('results-grid')).toContainText('Saltwater Hymn');
});

test.describe('title page', () => {
  test.skip(!preview, 'uses sample titles');

  test('groups availability by service, sorted by country count', async ({ page }) => {
    await page.goto('/title/movie/900110');
    await expect(page.getByTestId('title-heading')).toHaveText('The Last Projectionist');
    await expect(page.locator('.title-meta')).toHaveText('Movie · 2025 · 1 h 52 min');
    const cards = page.getByTestId('services').locator('.service');
    await expect(cards.first()).toBeVisible();
    const nums = (await cards.locator('.svc-count').allTextContents()).map((c) => parseInt(c, 10));
    expect(nums.length).toBeGreaterThan(4);
    expect([...nums].sort((a, b) => b - a)).toEqual(nums);
    expect(await offerTypes(page)).toEqual(['ads', 'buy', 'free', 'rent', 'stream']);
    await expect(page.locator('.jw a[href="https://www.justwatch.com"]').first()).toBeVisible();
    await expect(page.getByTestId('region-panel').getByRole('link', { name: /More options/ })).toHaveAttribute('href', /themoviedb\.org\/movie\/900110\/watch/);
  });

  test('type filters are multi-select chips with counts', async ({ page }) => {
    await page.goto('/title/movie/900110');
    const stream = page.getByRole('button', { name: /^Stream \d+$/ });
    const rent = page.getByRole('button', { name: /^Rent \d+$/ });
    await expect(stream).toHaveAttribute('aria-pressed', 'false');
    await stream.click();
    await expect(stream).toHaveAttribute('aria-pressed', 'true');
    expect(await offerTypes(page)).toEqual(['stream']);
    await rent.click();
    await expect(rent).toHaveAttribute('aria-pressed', 'true');
    expect(await offerTypes(page)).toEqual(['rent', 'stream']);
    await stream.click();
    await rent.click();
    expect(await offerTypes(page)).toEqual(['ads', 'buy', 'free', 'rent', 'stream']);
  });

  test('a type with nothing in it shows no chip', async ({ page }) => {
    await page.goto('/title/movie/900110');
    for (const q of ['', 'germ', 'zz']) {
      await page.getByTestId('country-filter').fill(q);
      await expect(page.getByTestId('summary')).not.toBeEmpty();
      const counts = await page.locator('.chips .chip-count').allTextContents();
      expect(counts.map(Number).filter((n) => n === 0), `filter "${q}"`).toEqual([]);
    }
  });

  test('My services persist, sort first and filter', async ({ page }) => {
    await page.goto('/title/movie/900110');
    await page.getByTestId('open-services').click();
    const sheet = page.getByTestId('services-sheet');
    await expect(sheet).toBeVisible();
    await sheet.getByTestId('services-search').fill('disney');
    await sheet.getByLabel('Disney Plus').check();
    await expect(sheet.getByRole('status')).toHaveText('1 selected');
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(sheet).toBeHidden();

    const first = page.getByTestId('services').locator('.service').first();
    await expect(first.locator('.svc-name')).toContainText('Disney Plus');
    await expect(first.locator('.mine-tag')).toHaveText('Yours');

    await page.reload();
    await expect(page.getByTestId('services').locator('.service').first().locator('.svc-name')).toContainText('Disney Plus');
    await page.getByTestId('only-mine').click();
    await expect(page.getByTestId('only-mine')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('services').locator('.service')).toHaveCount(1);
    await page.reload();
    await expect(page.getByTestId('only-mine')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('services').locator('.service')).toHaveCount(1);
  });

  test('country search filters chips and opens the region view', async ({ page }) => {
    await page.goto('/title/movie/900110');
    await page.getByTestId('country-filter').fill('germ');
    await expect(page.getByTestId('summary')).toContainText('in 1 country');
    expect(new Set(await page.locator('.cc-code').allTextContents())).toEqual(new Set(['DE']));
    await page.getByTestId('country-jump').click();
    await expect(page.getByTestId('region-select')).toHaveValue('DE');
    await expect(page).toHaveURL(/[?&]in=DE/);
    await expect(page.getByTestId('region-panel')).toContainText('Netflix');

    await page.getByTestId('country-filter').fill('atlantis');
    await expect(page.locator('.country-hint')).toContainText('No country matching "atlantis"');
    await expect(page.locator('.empty-card')).toContainText('No services match these filters.');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('services').locator('.service').first()).toBeVisible();

    await page.getByTestId('region-select').selectOption('JP');
    await expect(page).toHaveURL(/[?&]in=JP/);
    await page.reload();
    await expect(page.getByTestId('region-select')).toHaveValue('JP');
  });

  test('Watch it: ExpressVPN by default, CLI copy, shortcut link, reopen step', async ({ page }) => {
    await page.goto('/title/movie/900110?in=US');
    await page.getByTestId('watch-primary').click();
    const sheet = page.getByTestId('watch-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('Watch on Netflix');
    await expect(sheet.getByTestId('watch-vpn')).toHaveValue('expressvpn');
    await expect(sheet.getByTestId('watch-country')).toHaveValue('US');
    await expect(sheet.getByTestId('cli-command')).toContainText('expressvpnctl get regions');

    await sheet.getByTestId('copy-cli').click();
    await expect(sheet.getByText('Copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('expressvpnctl connect');

    const target = 'https://www.netflix.com/search?q=The%20Last%20Projectionist';
    await expect(sheet.getByTestId('run-shortcut')).toHaveAttribute(
      'href',
      'shortcuts://run-shortcut?name=Reelmap%20Watch&input=text&text=' + encodeURIComponent(`US|${target}`),
    );
    await expect(sheet.getByTestId('shortcut-input')).toHaveText(`US|${target}`);
    await expect(sheet.getByTestId('manual-steps')).toContainText('Fully close and reopen the streaming app so it re-detects your region.');
    await expect(sheet.getByTestId('open-service')).toHaveAttribute('href', target);
    await expect(sheet.getByTestId('more-options')).toHaveAttribute('href', /locale=US/);
    await sheet.locator('summary', { hasText: 'Set up the shortcut once' }).click();
    await expect(sheet.locator('.recipe').first()).toContainText('Reelmap Watch');

    await sheet.getByTestId('watch-country').selectOption('DE');
    await expect(sheet.getByTestId('shortcut-input')).toContainText('DE|');
    await sheet.getByTestId('watch-vpn').selectOption('mullvad');
    await expect(sheet.getByTestId('cli-command')).toHaveText('mullvad relay set location de\nmullvad connect');
    await sheet.getByTestId('watch-vpn').selectOption('surfshark');
    await expect(sheet.getByTestId('cli-none')).toBeVisible();
    await expect(sheet.getByTestId('manual-steps')).toContainText('Fully close and reopen');

    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await page.getByTestId('open-settings').click();
    await expect(page.getByTestId('settings-sheet').getByLabel(/Surfshark/)).toBeChecked();
  });

  test('unknown title shows a clear message', async ({ page }) => {
    await page.goto('/title/movie/123');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Title not found');
  });
});

test('no theme switch: the page follows the system color scheme and ignores an old saved theme', async ({ page }) => {
  // Older versions saved a manual choice under this key.
  await page.evaluate(() => localStorage.setItem('reelmap:v1:theme', '"dark"'));
  for (const [scheme, bg] of [
    ['light', 'rgb(244, 239, 230)'],
    ['dark', 'rgb(27, 26, 23)'],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#theme-toggle')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /theme|dark|light/i })).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(bg);
  }
  expect(await page.evaluate(() => localStorage.getItem('reelmap:v1:theme'))).toBeNull();
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings-sheet').getByRole('radio', { name: /^(Dark|Light|Match system)$/ })).toHaveCount(0);
});

test.describe('masthead and tooltips', () => {
  const bar = (page: Page) =>
    page.locator('.nk-top').evaluate((el) => {
      const cs = getComputedStyle(el);
      return { position: cs.position, top: cs.top, filter: cs.backdropFilter, bg: cs.backgroundColor };
    });

  test('solid paper masthead with no blur in both themes, on every page', async ({ page }) => {
    for (const [scheme, bg] of [
      ['light', 'rgb(244, 239, 230)'],
      ['dark', 'rgb(27, 26, 23)'],
    ] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await expect(page.locator('.nk-top')).toBeVisible();
      expect(await bar(page)).toEqual({ position: 'sticky', top: '0px', filter: 'none', bg });
      await page.mouse.wheel(0, 600);
      await expect.poll(async () => (await page.locator('.nk-top').boundingBox())?.y).toBe(0);
    }
    test.skip(!preview, 'uses sample titles');
    await page.goto('/title/movie/900110');
    await expect(page.getByTestId('title-heading')).toBeVisible();
    expect(await bar(page)).toEqual({ position: 'sticky', top: '0px', filter: 'none', bg: 'rgb(27, 26, 23)' });
  });

  test('icon buttons: tooltip on keyboard focus, Escape hides it, Copy link copies and announces', async ({ page }) => {
    test.skip(!preview, 'uses sample titles');
    await page.goto('/title/movie/900110');
    const copy = page.getByTestId('copy-link');
    await expect(copy).toBeVisible();
    for (const b of [copy, page.locator('.back'), page.getByTestId('open-services'), page.getByTestId('open-settings')]) {
      const r = await b.boundingBox();
      expect(r!.width).toBeGreaterThanOrEqual(44);
      expect(r!.height).toBeGreaterThanOrEqual(44);
    }
    // Share only appears where the browser can share.
    expect(await page.getByTestId('share').count()).toBe((await page.evaluate(() => typeof navigator.share === 'function')) ? 1 : 0);

    await page.getByTestId('title-heading').focus();
    await page.keyboard.press('Tab');
    await expect(copy).toBeFocused();
    // Keyboard focus shows the tip at once. It repeats the name, so it is hidden from screen readers.
    const tip = page.locator('#tooltip');
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute('role', 'tooltip');
    await expect(tip).toHaveText('Copy link');
    await expect(tip).toHaveAttribute('aria-hidden', 'true');
    await expect(copy).not.toHaveAttribute('aria-describedby');
    await expect(copy).toHaveAccessibleName('Copy link');
    expect(await tip.evaluate((el) => (({ borderRadius, paddingTop, paddingLeft, fontWeight }) => ({ borderRadius, paddingTop, paddingLeft, fontWeight }))(getComputedStyle(el)))).toEqual({
      borderRadius: '4px',
      paddingTop: '8px',
      paddingLeft: '12px',
      fontWeight: '700',
    });
    expect(await copy.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe('3px');

    // The first Escape hides only the tip (nothing behind it sees the key); the second gets through.
    await page.evaluate(() => {
      (window as unknown as { escapes: number }).escapes = 0;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') (window as unknown as { escapes: number }).escapes++;
      });
    });
    const escapes = () => page.evaluate(() => (window as unknown as { escapes: number }).escapes);
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    expect(await escapes()).toBe(0);
    await page.keyboard.press('Escape');
    expect(await escapes()).toBe(1);

    // "Copied" says something new, so then the tip describes the button.
    await copy.click();
    await expect(page.locator('#live')).toHaveText('Copied');
    await expect(tip).toHaveText('Copied');
    await expect(copy).toHaveAttribute('aria-describedby', 'tooltip');
    await expect(tip).toHaveAttribute('aria-hidden', 'false');
    await expect(page.getByRole('tooltip')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

    // Mouse hover waits 400ms before the tip shows.
    await page.getByTestId('title-heading').focus();
    await page.mouse.move(5, 400);
    await expect(tip).toBeHidden();
    await copy.hover();
    const shownAfter = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const t0 = performance.now();
          const check = () => (document.getElementById('tooltip')?.classList.contains('is-on') ? resolve(performance.now() - t0) : requestAnimationFrame(check));
          check();
        }),
    );
    expect(shownAfter).toBeGreaterThan(250);
    await expect(tip).toHaveText(/Cop/);
  });

  test('footer links are at least 44px tall', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('.nk-foot a');
    await expect(links).toHaveCount(2); // Credits, Made by hatethespurs
    for (const a of await links.all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('not found', () => {
  // Chrome logs the document's own 404 status; that line is expected here only.
  test.use({ allowConsole: /status of 404|interest-cohort/ });
  test('unknown path renders the not found page with 404', async ({ page }) => {
  const res = await page.goto('/nowhere');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.getByRole('link', { name: 'Back to Reelmap' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'Manuals' })).toBeVisible();
  });
});

test.describe('layout', () => {
  test.skip(!preview, 'uses sample titles');
  const sizes = [
    { width: 360, height: 740, wide: false },
    { width: 844, height: 390, wide: true },
    { width: 1280, height: 800, wide: true },
  ];

  test('lead and side panes sit side by side when there is width, stack on a phone, and never scroll sideways', async ({ page }) => {
    for (const size of sizes) {
      await page.setViewportSize({ width: size.width, height: size.height });
      for (const path of ['/', '/search?q=the', '/title/movie/900110']) {
        await page.goto(path);
        await expect(page.locator('.pane.side .block, .pane.side .availability').first()).toBeVisible();
        const lead = (await page.locator('.pane.lead').boundingBox())!;
        const side = (await page.locator('.pane.side').boundingBox())!;
        if (size.wide) expect(side.x, `${path} at ${size.width}px`).toBeGreaterThan(lead.x + lead.width - 1);
        else expect(side.y, `${path} at ${size.width}px`).toBeGreaterThan(lead.y + lead.height - 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${size.width}px`).toBeLessThanOrEqual(size.width);
      }
    }
  });

  test('on a phone the title page search gets its own row under the back link', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/title/movie/900110');
    const back = (await page.locator('.title-top .back').boundingBox())!;
    const search = (await page.locator('.title-top .search').boundingBox())!;
    expect(search.y).toBeGreaterThanOrEqual(back.y + back.height - 1);
    expect(search.width).toBeGreaterThan(300);
  });

  test('the back link is a 44px target, country chips, type chips and icon buttons are 52px, at every size', async ({ page }) => {
    for (const size of sizes) {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto('/title/movie/900110');
      await expect(page.locator('.cc').first()).toBeVisible();
      const back = (await page.locator('.back').boundingBox())!;
      expect(back.width).toBeGreaterThanOrEqual(44);
      expect(back.height).toBeGreaterThanOrEqual(44);
      for (const b of [page.locator('.cc').first(), page.getByRole('button', { name: /^Stream \d+$/ }), page.getByTestId('only-mine'), page.getByTestId('copy-link'), page.locator('.cc-more').first()]) {
        const r = (await b.boundingBox())!;
        expect(r.width).toBeGreaterThanOrEqual(52);
        expect(r.height).toBeGreaterThanOrEqual(52);
      }
    }
  });

  test('the Watch it sheet uses two columns on a laptop and one on a phone', async ({ page }) => {
    for (const size of [sizes[0]!, sizes[2]!]) {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto('/title/movie/900110?in=US');
      await page.getByTestId('watch-primary').click();
      const sheet = page.getByTestId('watch-sheet');
      await expect(sheet).toBeVisible();
      const fields = (await sheet.locator('.field-row').boundingBox())!;
      const how = (await sheet.locator('.watch-how').boundingBox())!;
      if (size.wide) expect(how.x).toBeGreaterThan(fields.x + fields.width - 1);
      else expect(how.y).toBeGreaterThan(fields.y + fields.height - 1);
      await expect(sheet.getByRole('heading', { name: 'Shortcut (iPhone, iPad or Mac)' })).toBeVisible();
      await expect(sheet.getByRole('heading', { name: 'Command line' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
    }
  });
});

test('security headers and input validation', async ({ request }) => {
  const res = await request.get('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect((await request.get('/api/title/movie/abc')).status()).toBe(400);
});

test.describe('design floor: sizes, weights, labels', () => {
  test.use({ allowConsole: /404/ }); // the not-found page's own status
  test.skip(!preview, 'uses sample titles');
  const pages = ['/', '/search?q=the', '/title/movie/900110', '/about', '/nowhere'];

  test('controls are 52px, no text is under 15px (SVG included), weights are 400, 700 or 900, nothing overflows', async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      for (const path of pages) {
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();
        await page.waitForTimeout(300);
        const r = await page.evaluate(() => {
          const bad = { short: [] as string[], small: [] as string[], weights: [] as string[] };
          for (const el of document.querySelectorAll<HTMLElement>('body *')) {
            const cs = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            if (!box.width || !box.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
            const name = `${el.tagName}.${(el as unknown as SVGElement).className instanceof SVGAnimatedString ? '' : el.className}`;
            const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
            if (own && !(cs.position === 'absolute' && box.width <= 1)) {
              if (parseFloat(cs.fontSize) < 15) bad.small.push(`${name} ${cs.fontSize}`);
              if (!['400', '700', '900'].includes(cs.fontWeight)) bad.weights.push(`${name} ${cs.fontWeight}`);
            }
            const control = el.matches('button, select, input:not([type=checkbox]):not([type=radio]), .nk-btn');
            if (control && cs.position !== 'absolute' && !el.closest('.nk-top, .nk-foot, .tip') && box.height < 51.5) bad.short.push(`${name} ${box.height}`);
          }
          return { ...bad, overflow: document.documentElement.scrollWidth - innerWidth };
        });
        expect(r, `${path} at ${width}px`).toEqual({ short: [], small: [], weights: [], overflow: 0 });
      }
    }
  });

  test('My services and My VPN keep their text labels in one compact row on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const a = page.getByTestId('open-services');
    const b = page.getByTestId('open-settings');
    await expect(a).toContainText('My services');
    await expect(b).toContainText('My VPN');
    const ra = (await a.boundingBox())!;
    const rb = (await b.boundingBox())!;
    expect(Math.abs(ra.y - rb.y)).toBeLessThan(1);
    expect(ra.height).toBeGreaterThanOrEqual(52);
    expect(ra.width).toBeGreaterThan(100);
  });

  test('the country filter spans the chip row and card width; Show more is the standard secondary button', async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/title/movie/900110');
      const toolbar = (await page.locator('.toolbar').boundingBox())!;
      const field = (await page.locator('.country-field').boundingBox())!;
      expect(Math.abs(field.width - toolbar.width)).toBeLessThan(2);
      const more = page.locator('.cc-more').first();
      await expect(more).toHaveClass(/nk-btn--secondary/);
      expect(await more.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
    }
  });

  test('the "Press /" hint is hidden on a phone and shown on a laptop', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.search-hint')).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    if (await page.evaluate(() => matchMedia('(pointer: fine)').matches)) await expect(page.locator('.search-hint')).toBeVisible();
  });

  test('poster shadows are light in dark mode, not black', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const sh = await page.locator('.card-title .poster').first().evaluate((el) => getComputedStyle(el).boxShadow);
    expect(sh).not.toContain('rgb(0, 0, 0)');
    expect(sh).toContain('rgb(244, 239, 230)');
  });

  test('About: the TMDB logo sits on its own line above the notice, smaller than Reelmap\'s mark', async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/about');
      const logo = (await page.locator('.tmdb-logo').boundingBox())!;
      const text = page.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.');
      const t = (await text.boundingBox())!;
      expect(t.y).toBeGreaterThanOrEqual(logo.y + logo.height - 1);
      const lines = await text.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
      expect(lines).toBeLessThanOrEqual(2);
      const brand = (await page.locator('.nk-top__icon').boundingBox())!;
      expect(logo.height).toBeLessThan(brand.height);
    }
  });
});
