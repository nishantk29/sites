import { test, expect, setUp } from './fixtures';
import type { Page } from '@playwright/test';

// A deployed site without a TMDB token also runs in preview mode: set PREVIEW=1 with BASE_URL.
const preview = !process.env.BASE_URL || process.env.PREVIEW === '1';
const NETFLIX = 8;
const TITLE = '/title/movie/900110';

const offerTypes = (page: Page) =>
  page.locator('.offer').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-offer') ?? ''))].sort());
const openEverything = async (page: Page) => {
  const all = page.getByTestId('everything');
  if (!(await all.evaluate((el) => (el as HTMLDetailsElement).open))) await all.locator('summary').click();
  await expect(page.getByTestId('services').locator('.service').first()).toBeVisible();
};

// Every test but the first-run ones starts with the first-run questions answered and no services ticked.
test.beforeEach(async ({ page }) => {
  await setUp(page);
});

test.describe('first run', () => {
  test('"Start searching" is on the first screen of a small phone and of a laptop', async ({ page }) => {
    test.skip(!preview, 'uses sample services');
    await page.evaluate(() => localStorage.clear());
    for (const [width, height] of [[360, 640], [390, 844], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      const done = page.getByTestId('setup-done');
      await expect(done).toBeVisible();
      const b = (await done.boundingBox())!;
      expect(b.y + b.height, `${width}px`).toBeLessThanOrEqual(height);
    }
  });

  test('the buttons at the foot never cover the services on the first screen', async ({ page }) => {
    test.skip(!preview, 'uses sample services');
    await page.evaluate(() => localStorage.clear());
    // An iPhone SE with the browser's bars showing, a phone, and two short laptops, with how many services stand clear.
    await page.goto('/');
    await expect(page.locator('.setup-services-q .tile').first()).toBeVisible();
    // A fully solid bar over the foot of the sign's canvas makes Chrome drop the top of the sign.
    expect(Number(await page.locator('.setup-bar').evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(1);
    await page.evaluate(() => document.getElementById('banner')?.remove()); // only the preview build has this line
    for (const [width, height, least] of [[375, 548, 4], [375, 667, 6], [430, 739, 6], [1280, 640, 12], [1280, 720, 12]] as const) {
      await page.setViewportSize({ width, height });
      const clear = await page.evaluate(() => {
        const foot = document.querySelector('.setup-bar')!.getBoundingClientRect().top;
        return [...document.querySelectorAll('.setup-services-q .tile')].filter((t) => t.getBoundingClientRect().bottom <= foot).length;
      });
      expect(clear, `${width}x${height}`).toBeGreaterThanOrEqual(least);
    }
  });

  test.skip(!preview, 'uses sample services');

  test('asks which services you pay for and your VPN, saves them, then shows the search', async ({ page }) => {
    await page.evaluate(() => localStorage.clear());
    await page.goto('/');
    const setup = page.getByTestId('setup');
    await expect(setup.getByRole('heading', { level: 1 })).toHaveText('Which services do you pay for?');
    await expect(setup.getByRole('heading', { level: 2 })).toHaveText('Which VPN do you use?');
    await expect(page.getByRole('combobox')).toHaveCount(0);

    await setup.getByRole('checkbox', { name: 'Netflix' }).check({ force: true });
    await expect(setup.getByTestId('services-count')).toHaveText('1 picked');
    await setup.getByTestId('services-search').fill('disney');
    await setup.getByRole('checkbox', { name: 'Disney Plus' }).check({ force: true });
    await setup.getByTestId('services-search').fill('');
    await expect(setup.getByRole('checkbox', { name: 'Netflix' })).toBeChecked();
    await setup.getByRole('radio', { name: 'NordVPN' }).check({ force: true });
    await setup.getByTestId('setup-done').click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watch any show from anywhere');
    await expect(page.getByRole('combobox')).toBeVisible();
    const strip = page.getByTestId('your-setup');
    await expect(strip).toContainText('NordVPN');
    await expect(strip.getByRole('link', { name: 'Change' })).toHaveAttribute('href', '/settings');
    expect(await page.evaluate(() => [localStorage.getItem('reelmap:v1:setup'), localStorage.getItem('reelmap:v1:vpn')])).toEqual(['true', '"nordvpn"']);

    // It does not ask again, and the title page leads with one of those services.
    await page.reload();
    await expect(page.getByTestId('setup')).toHaveCount(0);
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-primary')).toContainText(/^Watch on (Netflix|Disney Plus)/);
  });

  test('Skip for now goes straight to the search and does not ask again', async ({ page }) => {
    await page.evaluate(() => localStorage.clear());
    await page.goto('/');
    await page.getByTestId('setup-skip').click();
    await expect(page.getByRole('combobox')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('setup')).toHaveCount(0);
  });

  test('a link to a title or a search opens without the questions', async ({ page }) => {
    await page.evaluate(() => localStorage.clear());
    await page.goto(TITLE);
    await expect(page.getByTestId('title-heading')).toHaveText('The Last Projectionist');
    await expect(page.getByTestId('watch-setup')).toHaveText('Pick my services');
    await page.goto('/search?q=the');
    await expect(page.getByTestId('results-grid')).toBeVisible();
  });
});

test('home is a search with sample titles, and nothing else', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watch any show from anywhere');
  await expect(page).toHaveTitle('Reelmap: watch any show with your own subscription');
  if (preview) {
    await expect(page.getByTestId('preview-banner')).toContainText('sample titles');
    await expect(page.getByTestId('featured-grid').locator('li')).toHaveCount(8);
  }
  await expect(page.getByRole('heading', { name: 'How it works' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Recently viewed' })).toHaveCount(0);
  await expect(page.locator('footer')).not.toContainText('TMDB');
});

test('the cinema sign leads home, is hidden from screen readers, and the Fever Pitch surprise is said in words', async ({ page }) => {
  await page.goto('/');
  const sign = page.getByTestId('sign');
  await expect(sign).toHaveAttribute('aria-hidden', 'true');
  await expect(sign.locator('canvas, img')).toBeVisible();
  const search = page.locator('.home input[type=search]');
  await search.fill('Fever Pitch');
  await expect(page.locator('.lede')).toContainText('Anfield, 26 May 1989');
  await search.fill('Fever');
  await expect(page.locator('.lede')).toContainText('Pick a show');
});

test('the TMDB notice and logo sit on the About page, not the footer', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.')).toHaveCount(1);
  await expect(page.locator('main a[href="https://www.themoviedb.org"] img')).toBeVisible();
  await expect(page.locator('.tmdb-logo')).toHaveCount(1);
});

// Every search field's magnifier must sit inside its input's box, with the input's left padding clear of it, so text and
// the placeholder never run under the icon. Catches the icon dropping onto its own line when the kit CSS is missing or stale.
const iconInsideField = async (page: Page, where: string) => {
  const fields = page.locator('label.nk-search__field:visible');
  await expect(fields.first(), `${where}: a search field is on the page`).toBeVisible();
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

test('the search icon sits inside the field on home, title, the country filter and the services sheet', async ({ page }) => {
  await page.goto('/');
  await iconInsideField(page, 'home');
  await page.goto(TITLE);
  await openEverything(page);
  await iconInsideField(page, 'title page');
  await page.getByTestId('watch-setup').click();
  await expect(page.getByTestId('services-sheet')).toBeVisible();
  await iconInsideField(page, 'services sheet');
});

test('the design-system css links carry a content hash, so a cached old copy cannot pair with the new app', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('link[rel="stylesheet"][href^="/ds/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThanOrEqual(4);
  for (const href of hrefs) expect(href).toMatch(/\.css\?v=[0-9a-f]{10}$/);
});

// The header is a logo, the name and one Menu button; Home, All sites, Settings and Help are the rows under it.
const openMenu = async (page: Page) => {
  await page.getByRole('button', { name: 'Site menu' }).click();
  await expect(page.locator('.nk-nav')).toBeVisible();
};

test('the menu opens How Reelmap works and Settings', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.nk-top').getByRole('button')).toHaveCount(1);
  await expect(page.locator('.nk-top .nk-top__in > a')).toHaveCount(1);
  await openMenu(page);
  await expect(page.locator('.nk-nav a')).toHaveText(['Home', 'All sites', 'Settings', 'Help']);
  await page.locator('.nk-nav a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How Reelmap works');
  await expect(page.getByRole('heading', { level: 2, name: 'Three steps' })).toBeVisible();
  await expect(page.locator('.nk-nav a[href="/about"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('link', { name: 'Search for a show' })).toHaveAttribute('href', '/');
  await openMenu(page);
  await page.locator('.nk-nav a[href="/settings"]').click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await expect(page.locator('.nk-nav a[href="/settings"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.nk-nav a[href="/about"]')).not.toHaveAttribute('aria-current', 'page');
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

test('on a phone no choice sits alone beside a hole, and frames and fields end where the text does', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 660 });
  await page.goto('/settings');
  const rights = await page.locator('.tiles-radio').evaluateAll((sets) => sets.map((set) => {
    const last = [...set.children].at(-1)!.getBoundingClientRect(), box = set.getBoundingClientRect();
    return Math.round(box.right - last.right);
  }));
  expect(rights).toEqual([0, 0]);
  await page.goto('/');
  await page.locator('.cards .poster').first().waitFor();
  const gap = await page.evaluate(() => {
    const p = document.querySelector('.cards .poster')!, frame = parseFloat(getComputedStyle(p).marginLeft);
    return Math.round(p.getBoundingClientRect().left - frame - document.querySelector('h1')!.getBoundingClientRect().left);
  });
  expect(gap).toBe(0);
  // Change stands beside the services it changes.
  const row = await page.getByTestId('your-setup').evaluate((el) => {
    const link = el.querySelector('a')!.getBoundingClientRect(), box = el.getBoundingClientRect();
    return link.top < box.top + box.height / 2;
  });
  expect(row).toBe(true);
});

test.describe('title page', () => {
  test.skip(!preview, 'uses sample titles');

  test('leads with the watch action for your service, with the steps for your VPN', async ({ page }) => {
    await setUp(page, [NETFLIX], 'nordvpn');
    await page.goto(TITLE);
    await expect(page.getByTestId('title-heading')).toHaveText('The Last Projectionist');
    await expect(page.locator('.title-meta')).toHaveText('Movie · 2025 · 1 h 52 min');
    const cta = page.getByTestId('watch-primary');
    await expect(cta).toHaveText(/^Watch on Netflix via (the )?[A-Z][A-Za-z ]+$/);
    const country = (await cta.textContent())!.replace(/^Watch on Netflix via (the )?/, '');
    await expect(page.locator('#watch-h')).toHaveText(new RegExp(`^Netflix has it in (the )?${country}$`));
    const steps = page.getByTestId('watch-steps').locator('li');
    await expect(steps.first()).toContainText('NordVPN');
    await expect(steps.first()).toContainText(country);
    await expect(page.getByTestId('watch-steps')).toContainText('Fully close and reopen');
    // The watch card comes before the full list, which starts closed.
    const order = await page.evaluate(() => {
      const y = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
      return y('[data-testid="watch-card"]') < y('[data-testid="everything"]');
    });
    expect(order).toBe(true);
    expect(await page.getByTestId('everything').evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
    // Exactly one filled button on the page.
    await expect(page.locator('main .nk-btn--primary')).toHaveCount(1);
  });

  test('with no services picked it asks for them, and picking one brings the watch action', async ({ page }) => {
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-primary')).toHaveCount(0);
    await expect(page.getByTestId('watch-alts')).toBeVisible();
    await page.getByTestId('watch-setup').click();
    const sheet = page.getByTestId('services-sheet');
    await sheet.getByRole('checkbox', { name: 'Netflix' }).check({ force: true });
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId('watch-primary')).toContainText('Watch on Netflix');
    await page.reload();
    await expect(page.getByTestId('watch-primary')).toContainText('Watch on Netflix');
  });

  test('a service that does not carry the title says so and lists the ones that do', async ({ page }) => {
    await setUp(page, [999999]);
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-none')).toContainText('not in any of your subscriptions');
    await expect(page.getByTestId('watch-alts').locator('li').first()).toBeVisible();
    expect(await page.getByTestId('everything').evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
  });

  test('every service and country: grouped by service, sorted by country count', async ({ page }) => {
    await page.goto(TITLE);
    await openEverything(page);
    const cards = page.getByTestId('services').locator('.service');
    const nums = (await cards.locator('.svc-count').allTextContents()).map((c) => parseInt(c, 10));
    expect(nums.length).toBeGreaterThan(4);
    expect([...nums].sort((a, b) => b - a)).toEqual(nums);
    expect(await offerTypes(page)).toEqual(['ads', 'buy', 'free', 'rent', 'stream']);
    await expect(page.locator('.jw a[href="https://www.justwatch.com"]').first()).toBeVisible();
  });

  test('type filters are multi-select chips with counts', async ({ page }) => {
    await page.goto(TITLE);
    await openEverything(page);
    const stream = page.getByRole('button', { name: /^Stream \d+$/ });
    const rent = page.getByRole('button', { name: /^Rent \d+$/ });
    await expect(stream).toHaveAttribute('aria-pressed', 'false');
    await stream.click();
    await expect(stream).toHaveAttribute('aria-pressed', 'true');
    expect(await offerTypes(page)).toEqual(['stream']);
    await rent.click();
    expect(await offerTypes(page)).toEqual(['rent', 'stream']);
    await stream.click();
    await rent.click();
    expect(await offerTypes(page)).toEqual(['ads', 'buy', 'free', 'rent', 'stream']);
  });

  test('a type with nothing in it shows no chip', async ({ page }) => {
    await page.goto(TITLE);
    await openEverything(page);
    for (const q of ['', 'germ', 'zz']) {
      await page.getByTestId('country-filter').fill(q);
      await expect(page.getByTestId('summary')).not.toBeEmpty();
      await page.waitForTimeout(200);
      const counts = await page.locator('.chips .chip-count').allTextContents();
      expect(counts.map(Number).filter((n) => n === 0), `filter "${q}"`).toEqual([]);
    }
  });

  test('your services are marked, sorted first, and Only my services filters to them', async ({ page }) => {
    await setUp(page, [NETFLIX]);
    await page.goto(TITLE);
    await openEverything(page);
    const first = page.getByTestId('services').locator('.service').first();
    await expect(first.locator('.svc-name')).toContainText('Netflix');
    await expect(first.locator('.mine-tag')).toHaveText('Yours');
    await page.getByTestId('only-mine').click();
    await expect(page.getByTestId('only-mine')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('services').locator('.service')).toHaveCount(1);
    await page.reload();
    await openEverything(page);
    await expect(page.getByTestId('only-mine')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('services').locator('.service')).toHaveCount(1);
  });

  test('a sheet opens with the focus on its title, not a ring round Close', async ({ page }) => {
    await setUp(page, [NETFLIX], 'nordvpn');
    await page.goto(TITLE);
    await page.getByTestId('watch-primary').click();
    await expect(page.locator('.sheet-title')).toBeFocused();
  });

  test('the country filter narrows the chips and says when nothing matches', async ({ page }) => {
    await page.goto(TITLE);
    await openEverything(page);
    await page.getByTestId('country-filter').fill('germ');
    await expect(page.getByTestId('summary')).toContainText('1 country');
    expect(new Set(await page.locator('.cc-name').allTextContents())).toEqual(new Set(['Germany']));
    await page.getByTestId('country-filter').fill('atlantis');
    await expect(page.locator('.country-hint')).toContainText('No country matching "atlantis"');
    await expect(page.locator('.empty-card')).toContainText('No services match these filters.');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('services').locator('.service').first()).toBeVisible();
  });

  test('watch sheet: steps you tick off, the service link, the shortcut; no command line', async ({ page }) => {
    await setUp(page, [NETFLIX], 'protonvpn');
    await page.goto(TITLE);
    await page.getByTestId('watch-primary').click();
    const sheet = page.getByTestId('watch-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.sheet-title')).toHaveText('Watch on Netflix');
    await expect(sheet.getByTestId('watch-vpn')).toHaveValue('protonvpn');

    const steps = sheet.getByTestId('manual-steps');
    await expect(steps).toContainText('Proton VPN');
    await expect(steps).toContainText('Fully close and reopen the streaming app so it re-detects your region.');
    const first = steps.locator('input[type="checkbox"]').first();
    await first.check({ force: true });
    await expect(first).toBeChecked();

    await expect(sheet.getByTestId('open-service')).toHaveAttribute('href', 'https://www.netflix.com/search?q=The%20Last%20Projectionist');
    await expect(sheet.getByTestId('open-service')).toHaveAttribute('target', '_blank');
    await expect(sheet.getByTestId('run-shortcut')).toHaveAttribute('href', /^shortcuts:\/\/run-shortcut\?name=Reelmap%20Watch&input=text&text=[A-Z]{2}%7Chttps/);
    // Nothing for a terminal, and no raw input string to copy.
    await expect(sheet.locator('pre, code, [data-testid="cli"], [data-testid="shortcut-input"]')).toHaveCount(0);
    await expect(sheet).not.toContainText(/command line|terminal/i);

    // Changing the country and the VPN rewrites the steps; both are remembered.
    await sheet.getByTestId('watch-country').selectOption('JP');
    await expect(steps).toContainText('Japan');
    await sheet.getByTestId('watch-vpn').selectOption('mullvad');
    await expect(steps).toContainText('Mullvad');
    expect(await page.evaluate(() => localStorage.getItem('reelmap:v1:vpn'))).toBe('"mullvad"');

    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId('watch-primary')).toHaveText('Watch on Netflix via Japan');
  });

  test('a country chip opens the watch sheet for that service and country', async ({ page }) => {
    await page.goto(TITLE);
    await openEverything(page);
    await page.getByTestId('country-filter').fill('germ');
    // the filter applies after a short pause: click only once the first chip is the filtered one
    await expect(page.locator('.service[data-provider="8"] .cc').first()).toHaveAttribute('aria-label', /Germany/);
    await page.locator('.service[data-provider="8"] .cc').first().click();
    const sheet = page.getByTestId('watch-sheet');
    await expect(sheet.getByTestId('watch-country')).toHaveValue('DE');
    await expect(sheet.getByTestId('manual-steps')).toContainText('Germany');
  });

  test('Share copies the link where there is no share sheet', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has a share sheet');
    await page.goto(TITLE);
    await page.getByTestId('share').click();
    await expect(page.getByTestId('share')).toHaveText('Link copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(TITLE);
  });

  test('unknown title shows a clear message', async ({ page }) => {
    await page.goto('/title/movie/123');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Title not found');
  });
});

test('a service is a dark case on the wall until you tick it, then it is lit like the sign', async ({ page }) => {
  test.skip(!preview, 'uses sample services');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  const tile = page.locator('.tile').filter({ hasText: 'Netflix' }), lit = () => tile.evaluate((e) => getComputedStyle(e).backgroundColor);
  await expect(tile).toBeVisible();
  const before = await lit();
  await tile.getByRole('checkbox').check({ force: true });
  await expect.poll(lit).toBe('rgb(255, 243, 214)');
  expect(before).not.toBe('rgb(255, 243, 214)');
});

test.describe('settings', () => {
  const GROUND = { light: 'rgb(219, 234, 234)', dark: 'rgb(13, 37, 41)' } as const;
  const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

  test('no header switch: the page follows the device until you choose on Settings', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('[data-theme-toggle]')).toHaveCount(0);
      await expect(page.locator('.nk-nav [data-theme-toggle]')).toHaveCount(0);
      await expect(page.locator('html')).not.toHaveAttribute('data-theme');
      expect(await ground(page)).toBe(GROUND[scheme]);
    }
  });

  test('Appearance: Dark and Light stick across pages and reloads; Automatic hands back to the device', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/settings');
    const options = page.getByTestId('theme-options');
    await expect(options.getByRole('radio', { name: /Automatic/ })).toBeChecked();
    await options.getByRole('radio', { name: 'Dark' }).check({ force: true });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await ground(page)).toBe(GROUND.dark);
    expect(await page.evaluate(() => document.cookie)).toContain('theme=dark');
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await ground(page)).toBe(GROUND.dark);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/settings');
    await expect(options.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await options.getByRole('radio', { name: 'Light' }).check({ force: true });
    expect(await ground(page)).toBe(GROUND.light);
    await page.reload();
    expect(await ground(page)).toBe(GROUND.light);

    await options.getByRole('radio', { name: /Automatic/ }).check({ force: true });
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    expect(await ground(page)).toBe(GROUND.dark);
    expect(await page.evaluate(() => [document.cookie.includes('theme='), localStorage.getItem('theme')])).toEqual([false, null]);
    await page.reload();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  });

  test('My services and My VPN can be changed and are remembered', async ({ page }) => {
    test.skip(!preview, 'uses sample services');
    await page.goto('/settings');
    await expect(page.getByTestId('my-services')).toContainText('No services picked yet.');
    await page.getByTestId('open-services').click();
    const sheet = page.getByTestId('services-sheet');
    await sheet.getByTestId('services-search').fill('disney');
    await sheet.getByRole('checkbox', { name: 'Disney Plus' }).check({ force: true });
    await expect(sheet.getByRole('status')).toHaveText('1 picked');
    await sheet.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByTestId('my-services')).toContainText('Disney Plus');
    await page.getByTestId('vpn-options').getByRole('radio', { name: 'Surfshark' }).check({ force: true });
    await page.reload();
    await expect(page.getByTestId('my-services')).toContainText('Disney Plus');
    await expect(page.getByTestId('vpn-options').getByRole('radio', { name: 'Surfshark' })).toBeChecked();
    await page.goto('/');
    await expect(page.getByTestId('your-setup')).toContainText('Surfshark');
  });
});

test.describe('not found', () => {
  // Chrome logs the document's own 404 status; that line is expected here only.
  test.use({ allowConsole: /status of 404/ });
  test('unknown path renders the not found page with 404', async ({ page }) => {
    const res = await page.goto('/nowhere');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.getByRole('link', { name: 'Back to Reelmap' })).toHaveAttribute('href', '/');
  });
});

test('security headers and input validation', async ({ request }) => {
  const res = await request.get('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect((await request.get('/api/title/movie/abc')).status()).toBe(400);
  expect((await request.get('/settings')).status()).toBe(200);
  expect((await request.get('/fonts/josefin-sans-var.woff2')).headers()['content-type']).toContain('font/woff2');
  expect((await request.get('/fonts/stint-ultra-condensed.woff2')).headers()['content-type']).toContain('font/woff2');
});

test.describe('look and layout', () => {
  test.use({ allowConsole: /404/ }); // the not-found page's own status
  test.skip(!preview, 'uses sample titles');
  // The Worker allows 120 API calls a minute per address, and every page load makes one. The layout sweep loads 48 pages, so
  // it counts as its own address and cannot be rate limited by the tests that ran before it.
  test.use({ extraHTTPHeaders: { 'CF-Connecting-IP': '203.0.113.7' } });
  const pages = ['/', '/search?q=the', TITLE, '/settings', '/about', '/nowhere'];
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1920];

  test('its own look: Josefin Sans text under Stint Ultra Condensed headings, one wall behind the whole page, posters in the red frame of the sign', async ({ page }) => {
    await setUp(page, [NETFLIX]);
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-primary')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const look = await page.evaluate(() => {
      const cs = (sel: string) => getComputedStyle(document.querySelector(sel)!);
      return {
        font: cs('body').fontFamily.split(',')[0]!.replace(/["']/g, ''),
        heading: cs('[data-testid="title-heading"]').fontFamily.split(',')[0]!.replace(/["']/g, ''),
        loaded: document.fonts.check('16px "Josefin Sans"') && document.fonts.check('700 40px "Stint Ultra Condensed"'),
        cta: { radius: cs('[data-testid="watch-primary"]').borderRadius, shadow: cs('[data-testid="watch-primary"]').boxShadow },
        card: { border: cs('.watch-card').borderTopWidth, fill: cs('.watch-card').backgroundColor, shadow: cs('.watch-card').boxShadow },
        wall: ['html', '.title-band'].map((sel) => cs(sel).backgroundImage.includes('/img/wall-')),
        rules: [cs('.nk-top').borderBottomWidth, cs('.nk-foot').borderTopWidth],
        frame: cs('.title-art .poster').boxShadow.startsWith('rgb(165, 16, 28) 0px 0px 0px 5px'),
      };
    });
    expect(look).toEqual({ font: 'Josefin Sans', heading: 'Stint Ultra Condensed', loaded: true, cta: { radius: '20px', shadow: 'none' }, card: { border: '0px', fill: 'rgba(0, 0, 0, 0)', shadow: 'none' }, wall: [true, false], rules: ['0px', '0px'], frame: true });
  });

  test('controls are 52px, no text is under 15px, weights are 400, 600 or 700, and nothing scrolls sideways from 320 to 1920', async ({ page }) => {
    test.setTimeout(180_000);
    await setUp(page, [NETFLIX]);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
      for (const path of pages) {
        await page.goto(path);
        await expect(page.locator('main h1').first()).toBeVisible();
        if (path === TITLE) await openEverything(page);
        await page.waitForTimeout(350);
        const r = await page.evaluate(() => {
          const bad = { short: [] as string[], small: [] as string[], weights: [] as string[], out: [] as string[] };
          for (const el of document.querySelectorAll<HTMLElement>('body *')) {
            const cs = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            if (!box.width || !box.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
            const name = `${el.tagName}.${(el as unknown as SVGElement).className instanceof SVGAnimatedString ? '' : el.className}`;
            const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
            if (own && !(cs.position === 'absolute' && box.width <= 1)) {
              if (parseFloat(cs.fontSize) < 15) bad.small.push(`${name} ${cs.fontSize}`);
              if (!['400', '600', '700'].includes(cs.fontWeight) && !el.closest('.nk-top, .nk-foot')) bad.weights.push(`${name} ${cs.fontWeight}`);
            }
            const control = el.matches('button, select, input:not([type=checkbox]):not([type=radio]), .nk-btn');
            if (control && cs.position !== 'absolute' && !el.closest('.nk-top, .nk-foot') && box.height < 51.5) bad.short.push(`${name} ${box.height}`);
            if (box.right > innerWidth + 0.5 && cs.position !== 'fixed' && cs.position !== 'absolute') bad.out.push(`${name} ${Math.round(box.right)}`);
          }
          return { ...bad, overflow: document.documentElement.scrollWidth - innerWidth };
        });
        expect(r, `${path} at ${width}px`).toEqual({ short: [], small: [], weights: [], out: [], overflow: 0 });
      }
    }
  });

  test('title page: poster beside the heading on a phone, a poster column on a laptop, and the watch button fills its card', async ({ page }) => {
    await setUp(page, [NETFLIX]);
    const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-primary')).toBeVisible();
    let art = await box('.title-art');
    const head = await box('.title-head');
    let card = await box('[data-testid="watch-card"]');
    expect(art.width).toBeLessThan(110);
    expect(head.x).toBeGreaterThan(art.x + art.width);
    expect(card.y).toBeGreaterThanOrEqual(art.y + art.height);
    const cta = await box('[data-testid="watch-primary"]');
    expect(cta.y + cta.height, 'the watch button is on the first screen').toBeLessThan(844);
    expect(cta.width).toBeGreaterThan(card.width - 40);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(TITLE);
    await expect(page.getByTestId('watch-primary')).toBeVisible();
    art = await box('.title-art');
    card = await box('[data-testid="watch-card"]');
    expect(art.width).toBeGreaterThan(200);
    expect(card.x).toBeGreaterThan(art.x + art.width);
    expect(card.y).toBeLessThan(art.y + art.height);
  });

  test('the watch sheet slides up from the bottom on a phone and sits centred on a laptop; reduced motion only fades', async ({ page }) => {
    await setUp(page, [NETFLIX]);
    for (const [width, height] of [[390, 844], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(TITLE);
      await page.getByTestId('watch-primary').click();
      const sheet = page.getByTestId('watch-sheet');
      await expect(sheet).toBeVisible();
      const anim = await sheet.evaluate((el) => ({ name: getComputedStyle(el).animationName, ms: Math.round(parseFloat(getComputedStyle(el).animationDuration) * 1000) }));
      expect(anim).toEqual({ name: width < 640 ? 'sheet-up' : 'settle', ms: 240 });
      await page.waitForTimeout(350);
      const b = (await sheet.boundingBox())!;
      if (width < 640) {
        expect(Math.round(b.y + b.height)).toBe(height);
        expect(Math.round(b.width)).toBe(width);
      } else {
        expect(b.y).toBeGreaterThan(20);
        expect(Math.abs(b.x + b.width / 2 - width / 2)).toBeLessThan(2);
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(TITLE);
    await page.getByTestId('watch-primary').click();
    expect(await page.getByTestId('watch-sheet').evaluate((el) => getComputedStyle(el).animationName)).toBe('fade');
    await page.goto('/search?q=the');
    await expect(page.getByTestId('results-grid').locator('li').first()).toBeVisible();
    expect(await page.getByTestId('results-grid').locator('li').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('fade');
  });

  test('results settle in order: each poster a little after the one before, all inside 300ms', async ({ page }) => {
    await page.goto('/search?q=the');
    const items = page.getByTestId('results-grid').locator('li');
    await expect(items.first()).toBeVisible();
    const timing = await items.evaluateAll((els) => els.map((el) => ({ name: getComputedStyle(el).animationName, delay: Math.round(parseFloat(getComputedStyle(el).animationDelay) * 1000) })));
    expect(timing.every((t) => t.name === 'settle')).toBe(true);
    expect(timing.map((t) => t.delay)).toEqual([...timing.map((t) => t.delay)].sort((a, b) => a - b));
    expect(Math.max(...timing.map((t) => t.delay))).toBeLessThanOrEqual(210);
    expect(timing[1]!.delay - timing[0]!.delay).toBe(30);
  });

  test('the "Press /" hint is hidden on a phone', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone only');
    await page.goto('/');
    await expect(page.locator('.search-hint')).toBeHidden();
  });

  test('About: the TMDB logo sits on its own line above the notice', async ({ page }) => {
    await page.goto('/about');
    const logo = (await page.locator('.tmdb-logo').boundingBox())!;
    const notice = (await page.getByText('This product uses the TMDB API').boundingBox())!;
    expect(logo.y + logo.height).toBeLessThanOrEqual(notice.y + 1);
    expect(logo.height).toBeLessThanOrEqual(16);
  });
});

test.describe('settling and wide screens', () => {
  test('the page does not shift while it loads, on a phone and on a laptop', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const [width, height] of [[360, 640], [1280, 800], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      for (const path of ['/', '/about', '/settings']) {
        await page.goto(path);
        await expect(page.locator('main h1')).toBeVisible();
        await page.waitForTimeout(600);
        expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls), `${path} at ${width}px`).toBeLessThan(0.05);
      }
    }
  });

  test('a laptop uses the width: Settings and How it works are in two columns, a phone keeps one', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/settings');
    const left = await page.locator('.settings > :nth-child(1)').boundingBox();
    const right = await page.locator('.settings > :nth-child(3)').boundingBox();
    expect(right!.x).toBeGreaterThan(left!.x + left!.width);
    await page.goto('/about');
    const a = await page.locator('.nk-textpage > :nth-child(1)').boundingBox();
    const b = await page.locator('.nk-textpage > :nth-child(2)').boundingBox();
    expect(b!.x).toBeGreaterThan(a!.x + a!.width);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/about');
    const c = await page.locator('.nk-textpage > :nth-child(2)').boundingBox();
    expect(c!.x).toBeLessThan(40);
  });

  test('watch sheet: one step is a plain instruction, with no tick box', async ({ page }) => {
    test.skip(!preview, 'uses sample titles');
    // The visitor is in the country being watched from, so no VPN is needed and there is a single step.
    await page.route('**/api/meta', async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, json: { ...(await res.json()), country: 'US' } });
    });
    await setUp(page, [NETFLIX], 'protonvpn');
    await page.goto(TITLE);
    await page.getByTestId('watch-primary').click();
    const sheet = page.getByTestId('watch-sheet');
    await sheet.getByTestId('watch-country').selectOption('US');
    const steps = sheet.getByTestId('manual-steps');
    await expect(steps).toContainText('search for the title');
    await expect(steps.locator('input[type="checkbox"]')).toHaveCount(0);
    await sheet.getByTestId('watch-country').selectOption('JP');
    await expect(steps.locator('input[type="checkbox"]').first()).toBeVisible();
  });
});
