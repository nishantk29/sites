import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const fixture = (name) => readFileSync(join(ROOT, 'test', 'fixtures', name), 'utf8');
export const fixtureJson = (name) => JSON.parse(fixture(name));

/**
 * Frozen copy of the original three-item Mamdani file. The render, matcher and
 * job tests assert exact rows against it, so they stay stable while the real
 * data file in data/politicians/ grows.
 */
export const seedPoliticians = () => [fixtureJson('seed/zohran-mamdani.json')];

/** In-memory stand-in for a Workers KV namespace, recording every write. */
export class FakeKV {
  constructor() {
    this.store = new Map();
    this.writes = [];
  }
  async get(key, type) {
    const v = this.store.get(key);
    if (v === undefined) return null;
    return type === 'json' ? JSON.parse(v) : v;
  }
  async put(key, value) {
    if (typeof value !== 'string') throw new Error('FakeKV only accepts strings');
    this.writes.push(key);
    this.store.set(key, value);
  }
  async list({ prefix = '', cursor } = {}) {
    const keys = [...this.store.keys()].filter((k) => k.startsWith(prefix)).sort();
    const start = cursor ? Number(cursor) : 0;
    const page = keys.slice(start, start + 2);
    const done = start + 2 >= keys.length;
    return { keys: page.map((name) => ({ name })), list_complete: done, cursor: done ? undefined : String(start + 2) };
  }
}

const jsonResponse = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Fake fetch serving the real nyc.gov fixtures (page 1) and empty later pages. */
export function nycgovFetch() {
  const calls = [];
  const pages = {
    'press-releases': fixtureJson('nycgov-articlesearch-press-releases.json'),
    'executive-orders': fixtureJson('nycgov-articlesearch-executive-orders.json'),
  };
  const fn = async (input) => {
    const url = new URL(String(input));
    calls.push(url.toString());
    if (url.hostname !== 'www.nyc.gov') return new Response('unexpected host', { status: 500 });
    const type = url.searchParams.get('types');
    const page = Number(url.searchParams.get('currentPage'));
    const data = pages[type];
    if (!data || page > 1) return jsonResponse({ pageSize: 50, currentPage: page, totalResults: 0, totalPages: data?.totalPages || 0, results: [] });
    return jsonResponse(data);
  };
  fn.calls = calls;
  return fn;
}

export const basic = (password, user = 'reviewer') => `Basic ${btoa(`${user}:${password}`)}`;

export const ACCESS = {
  team: 'access.test.cloudflareaccess.com',
  aud: 'test-aud-promise-tracker-review',
  emails: 'nishant2911@gmail.com,nishantpk29@gmail.com',
};

export function accessEnv(extra = {}) {
  return {
    ACCESS_TEAM: ACCESS.team,
    ACCESS_AUD: ACCESS.aud,
    ACCESS_EMAILS: ACCESS.emails,
    ...extra,
  };
}

export async function makeTestAccessKey(kid = 'test-key-1') {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  publicJwk.kid = kid;
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';
  return { kid, privateKey: pair.privateKey, jwks: { keys: [publicJwk] } };
}

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signAccessJwt(key, claims = {}, headerExtra = {}) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: [ACCESS.aud],
    email: 'nishant2911@gmail.com',
    exp: now + 3600,
    nbf: now - 10,
    iat: now - 10,
    iss: `https://${ACCESS.team}`,
    type: 'app',
    sub: 'nishant2911@gmail.com',
    ...claims,
  };
  const header = { alg: 'RS256', typ: 'JWT', kid: key.kid, ...headerExtra };
  const enc = (obj) => b64url(new TextEncoder().encode(JSON.stringify(obj)));
  const signingInput = `${enc(header)}.${enc(payload)}`;
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key.privateKey, new TextEncoder().encode(signingInput)));
  return `${signingInput}.${b64url(sig)}`;
}

export function accessHeaders(jwt, extra = {}) {
  return { 'Cf-Access-Jwt-Assertion': jwt, ...extra };
}

