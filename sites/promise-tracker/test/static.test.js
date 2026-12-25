// What the live site serves as files (scripts/build-dist.mjs), and the few paths left to the Worker.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { headersFor } from '../../../scripts/static-rules.mjs';
import worker from '../src/worker.js';
import guide from '../src/generated/guide.js';

const root = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');

describe('files', () => {
  it('are sent with the same security headers as the Worker answers', async () => {
    const res = await worker.fetch(new Request('https://cityhall.hatethespurs.com/'), {});
    const headers = headersFor(fileURLToPath(new URL('public/', root)));
    expect(Object.keys(headers).length).toBe(6);
    for (const [name, value] of Object.entries(headers)) expect(res.headers.get(name), name).toBe(value);
  });

  it('leave the review page, photos and every old promise address to the Worker', () => {
    const paths = JSON.parse(/"run_worker_first": (\[[^\]]*\])/.exec(read('wrangler.jsonc'))[1]);
    expect(paths).toEqual(['/review', '/review.json', '/review/*', '/photo/*', ...guide.people.flatMap((p) => [`/${p}`, `/${p}/*`])]);
  });
});

describe('a page opened on an old address', () => {
  const open = (hostname, pathname) => {
    let to = null;
    const location = { hostname, pathname, search: '?a=1', hash: '#x', replace: (u) => { to = u; } };
    new Function('location', 'document', read('public/app.js'))(location, { querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, documentElement: {} });
    return to;
  };
  it('goes to the same page at the new one, except for the review page', () => {
    for (const host of ['receipts', 'promises']) expect(open(`${host}.hatethespurs.com`, '/about/')).toBe('https://cityhall.hatethespurs.com/about/?a=1#x');
    expect(open('receipts.hatethespurs.com', '/review')).toBe(null);
    expect(open('cityhall.hatethespurs.com', '/')).toBe(null);
  });
});
