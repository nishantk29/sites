import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS helper shared by the repo's tests
import { headersFor, redirectFor } from '../../../scripts/static-rules.mjs';
import { isAppRoute } from '../src/worker/app';
import { SECURITY_HEADERS } from '../src/worker/headers';

const pub = fileURLToPath(new URL('../public/', import.meta.url));

describe('the pages served as files', () => {
  it('carry the same security headers as the Worker answers', () => {
    const want = Object.fromEntries(Object.entries(SECURITY_HEADERS).map(([k, v]) => [k.toLowerCase(), v]));
    expect(headersFor(pub, '/')).toEqual(want);
  });
  it("serve the app at every address it draws, and leave the rest to the 404 page", () => {
    for (const path of ['/about', '/settings', '/search', '/title/movie/603', '/title/tv/1399']) {
      expect(isAppRoute(path), path).toBe(true);
      expect(redirectFor(pub, path), path).toEqual({ status: 200, to: '/' });
    }
    for (const path of ['/nope', '/title/603', '/aboutx']) expect(redirectFor(pub, path), path).toBe(null);
  });
});
