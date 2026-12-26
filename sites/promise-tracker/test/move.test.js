// The guide moved from receipts.hatethespurs.com to cityhall.hatethespurs.com (promises.hatethespurs.com came before
// both). Every saved link has to land on the same page at the new address.
import { describe, expect, it } from 'vitest';
import worker from '../src/worker.js';
import guide from '../src/generated/guide.js';

const NEW = 'https://cityhall.hatethespurs.com';
const OLD = ['https://receipts.hatethespurs.com', 'https://promises.hatethespurs.com'];
const get = (url, mode = 'navigate') => worker.fetch(new Request(url, { headers: { 'sec-fetch-mode': mode } }), {});
const PAGES = ['/', '/about/', '/credits/', '/settings/',
  ...guide.parts.map((p) => `/government/${p.id}/`), ...guide.policies.map((p) => `/policies/${p.id}/`)];

describe('old links', () => {
  it('reach the same page at the new address, query and all', async () => {
    for (const host of OLD) for (const path of [...PAGES, '/zohran-mamdani/?from=a', '/img/upstream.jpg']) {
      const res = await get(`${host}${path}`);
      expect(res.status, `${host}${path}`).toBe(301);
      expect(res.headers.get('location')).toBe(`${NEW}${path}`);
    }
  });

  it('and that page is there, naming the new address as its own', async () => {
    for (const path of PAGES) {
      const res = await get(`${NEW}${path}`);
      expect(res.status, path).toBe(200);
      expect(await res.text()).not.toMatch(/(receipts|promises)\.hatethespurs\.com/);
    }
  });

  it('keeps the private review page on receipts, where its sign-in is set up', async () => {
    for (const path of ['/review', '/review.json', '/review/approve']) {
      expect((await get(`https://receipts.hatethespurs.com${path}`)).status, path).not.toBe(301);
    }
  });
});
