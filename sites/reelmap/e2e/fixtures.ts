import { test as base, expect } from '@playwright/test';

/** Fails any test that logs a console error or warning, or throws. */
export const test = base.extend<{ consoleGuard: void; allowConsole: RegExp | null }>({
  // Each test is a visitor of its own. The Worker counts requests per address, and the whole suite from one address looks like a flood.
  extraHTTPHeaders: async ({}, use, info) => use({ 'CF-Connecting-IP': `198.51.100.${1 + (parseInt(info.testId.slice(-4), 16) % 250)}` }),
  /** A pattern for console lines a test expects (for example a deliberate 404). */
  allowConsole: [null, { option: true }],
  consoleGuard: [
    async ({ page, allowConsole, browserName }, use) => {
      const problems: string[] = [];
      // WebKit applies upgrade-insecure-requests to localhost too, which the plain http test server cannot answer.
      if (browserName === 'webkit') {
        await page.context().route('**/*', async (route) => {
          if (route.request().resourceType() !== 'document') return route.continue();
          try {
            const res = await route.fetch();
            const headers = { ...res.headers() };
            if (headers['content-security-policy']) headers['content-security-policy'] = headers['content-security-policy'].replace(/upgrade-insecure-requests;?\s*/, '');
            await route.fulfill({ response: res, headers });
          } catch {
            /* the page closed while the request was in flight */
          }
        });
      }
      // WebKit logs this one warning on every page that is not cross-origin isolated (it wants a Cross-Origin-Embedder-Policy
      // header this site has no reason to send). It says nothing about the app, so allow exactly that message, in WebKit only.
      // Every other warning and error still fails the test.
      const webkitIsolationWarning = /^This document is not cross-origin isolated because the Cross-Origin-Embedder-Policy header is missing \(it must be 'require-corp'\)\. window\.crossOriginIsolated is false and SharedArrayBuffer is unavailable\.$/;
      page.on('console', (m) => {
        if (m.type() !== 'error' && m.type() !== 'warning') return;
        if (allowConsole && allowConsole.test(m.text())) return;
        if (browserName === 'webkit' && m.type() === 'warning' && webkitIsolationWarning.test(m.text())) return;
        problems.push(`${m.type()}: ${m.text()}`);
      });
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
      await use();
      expect(problems, 'console should be clean').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Marks the first-run questions as answered, with these services ticked, so a test starts on the search. */
export async function setUp(page: import('@playwright/test').Page, services: number[] = [], vpn?: string): Promise<void> {
  await page.goto('/about');
  await page.evaluate(
    ([ids, v]) => {
      localStorage.clear();
      localStorage.setItem('reelmap:v1:setup', 'true');
      localStorage.setItem('reelmap:v1:services', JSON.stringify(ids));
      if (v) localStorage.setItem('reelmap:v1:vpn', JSON.stringify(v));
    },
    [services, vpn ?? null] as const,
  );
}
