import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://localhost:8787';
const chrome = { browserName: 'chromium', launchOptions: { executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' } };
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1280, height: 900 } };

export default defineConfig({
  testDir: 'test/e2e',
  timeout: 30_000,
  retries: 0,
  workers: 2,
  reporter: [['failures'], ['html', { onlyFailures: true, open: 'never' }]],
  use: { baseURL, ...chrome, trace: 'retain-on-failure' },
  projects: [
    // Safari's engine: foreground-return refetch, the map SVG, sheet scrolling and the line pages.
    ...['light', 'dark'].flatMap((colorScheme) => [
      { name: `webkit-phone-${colorScheme}`, testMatch: /(wake|near|lines|browse|live-map|bikes)\.spec\.js/, use: { browserName: 'webkit', launchOptions: {}, ...phone, colorScheme } },
      { name: `webkit-desktop-${colorScheme}`, testMatch: /(near|lines|browse|live-map|bikes)\.spec\.js/, use: { browserName: 'webkit', launchOptions: {}, ...desktop, colorScheme } },
    ]),
    { name: 'phone-light', use: { ...phone, colorScheme: 'light' } },
    { name: 'phone-dark', use: { ...phone, colorScheme: 'dark' } },
    { name: 'desktop-light', use: { ...desktop, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { ...desktop, colorScheme: 'dark' } },
  ],
});
