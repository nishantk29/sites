import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { headersFor } from '../../../../scripts/static-rules.mjs';
import worker from '../../src/worker.js';
import { CSP } from '../../src/lib/csp.js';
import { tipText } from '../../public/tip.js';

const SECURITY = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': CSP,
};
// Stands in for both Workers Static Assets and the deploy's embedded entry module.
const env = {
  ASSETS: {
    fetch: async (req) => {
      const path = new URL(req.url).pathname;
      if (path === '/etag') return new Response(null, { status: 304, headers: { etag: '"abc"' } });
      return new Response('<!doctype html>', { headers: { 'content-type': 'text/html', 'cache-control': 'no-cache' } });
    },
  },
};
const ctx = { waitUntil() {} };
const get = (path) => worker.fetch(new Request(`https://example.test${path}`), env, ctx);

describe('security headers', () => {
  it('are added to HTML and asset responses and keep the asset headers', async () => {
    for (const path of ['/', '/app.js']) {
      const r = await get(path);
      for (const [k, v] of Object.entries(SECURITY)) expect(r.headers.get(k)).toBe(v);
      expect(r.headers.get('cache-control')).toBe('no-cache');
      expect(await r.text()).toBe('<!doctype html>');
    }
  });
  it('are the same on the files, which are served without the Worker', () => {
    const files = headersFor(fileURLToPath(new URL('../../public/', import.meta.url)));
    expect(files).toEqual({ ...SECURITY, 'permissions-policy': 'camera=(), microphone=(), payment=()' });
  });
  it('pass a 304 through unchanged apart from the headers', async () => {
    const r = await get('/etag');
    expect(r.status).toBe(304);
    expect(r.headers.get('etag')).toBe('"abc"');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });
  it('are added to API responses too', async () => {
    for (const [path, status] of [['/api/health', 200], ['/api/nope', 404], ['/api/board', 400]]) {
      const r = await get(path);
      expect(r.status).toBe(status);
      for (const [k, v] of Object.entries(SECURITY)) expect(r.headers.get(k)).toBe(v);
    }
  });
});

describe('content security policy (MapLibre)', () => {
  const directives = Object.fromEntries(CSP.split('; ').map((d) => { const [name, ...v] = d.split(' '); return [name, v]; }));
  it('allows only our own workers and the OpenFreeMap tile host, with no eval and no blob', () => {
    expect(directives['worker-src']).toEqual(["'self'"]);
    expect(directives['child-src']).toEqual(["'self'"]);
    expect(directives['connect-src']).toEqual(["'self'", 'https://tiles.openfreemap.org', 'https://geosearch.planninglabs.nyc']);
    expect(directives['img-src']).toEqual(["'self'", 'data:', 'https://tiles.openfreemap.org']);
    expect(CSP).not.toMatch(/unsafe-eval|blob:|\*/);
  });
  it('keeps the other directives that protect every page', () => {
    expect(directives['frame-ancestors']).toEqual(["'none'"]);
  });
});

describe('tipText', () => {
  const el = (attrs) => ({ getAttribute: (k) => (k in attrs ? attrs[k] : null) });
  it('does not describe a button with the text of its own aria-label', () => {
    expect(tipText(el({ 'aria-label': 'Remove Hoboken', 'data-tip': '' }))).toEqual({ text: 'Remove Hoboken', describe: false });
  });
  it('describes the button only when data-tip says something different', () => {
    expect(tipText(el({ 'aria-label': 'Close', 'data-tip': 'Close (Esc)' }))).toEqual({ text: 'Close (Esc)', describe: true });
    expect(tipText(el({ 'aria-label': 'Close', 'data-tip': 'Close' }))).toEqual({ text: 'Close', describe: false });
  });
});
