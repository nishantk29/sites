// Verify Cloudflare Access application JWTs (Cf-Access-Jwt-Assertion).
// RS256 against the team's JWKS, with an in-memory key cache.
const JWKS_TTL_MS = 60 * 60 * 1000;
const SKEW_S = 60;
const MAX_TOKEN_BYTES = 16 * 1024;

const cache = { team: '', exp: 0, keys: null, inflight: null };

export function resetJwksCache() {
  cache.team = '';
  cache.exp = 0;
  cache.keys = null;
  cache.inflight = null;
}

function b64urlToBytes(s) {
  if (!s || typeof s !== 'string' || /[^A-Za-z0-9_-]/.test(s)) throw new Error('bad b64');
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const padded = pad + '='.repeat((4 - (pad.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToJson(bytes) {
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function parseJwt(token) {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_BYTES) throw new Error('bad token');
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) throw new Error('malformed');
  const header = bytesToJson(b64urlToBytes(parts[0]));
  const payload = bytesToJson(b64urlToBytes(parts[1]));
  if (!header || typeof header !== 'object' || Array.isArray(header)) throw new Error('malformed');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('malformed');
  return { header, payload, signingInput: `${parts[0]}.${parts[1]}`, signature: b64urlToBytes(parts[2]) };
}

export function teamIssuer(team) {
  const host = String(team || '').trim().replace(/^https:\/\//i, '').replace(/\/+$/, '');
  if (!host) throw new Error('no team');
  return { host, iss: `https://${host}`, certsUrl: `https://${host}/cdn-cgi/access/certs` };
}

async function fetchJwks(url, fetcher) {
  const res = await fetcher(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`jwks http ${res.status}`);
  const body = await res.json();
  if (!body || !Array.isArray(body.keys)) throw new Error('jwks malformed');
  return body.keys.filter((k) => k && k.kty === 'RSA' && k.kid && k.n && k.e);
}

async function loadKeys(host, fetcher, { force = false } = {}) {
  const now = Date.now();
  if (!force && cache.keys && cache.team === host && now < cache.exp) return cache.keys;
  if (!force && cache.inflight && cache.team === host) return cache.inflight;
  const { certsUrl } = teamIssuer(host);
  const pending = fetchJwks(certsUrl, fetcher).then((keys) => {
    cache.team = host;
    cache.keys = keys;
    cache.exp = Date.now() + JWKS_TTL_MS;
    cache.inflight = null;
    return keys;
  }, (err) => {
    cache.inflight = null;
    throw err;
  });
  cache.team = host;
  cache.inflight = pending;
  return pending;
}

function audList(aud) {
  if (typeof aud === 'string') return [aud];
  if (Array.isArray(aud)) return aud.map(String);
  return [];
}

export async function verifyAccessJwt(token, { team, aud, now = Date.now(), fetch: fetcher = globalThis.fetch, jwks } = {}) {
  const { host, iss } = teamIssuer(team);
  const { header, payload, signingInput, signature } = parseJwt(token);
  if (header.alg !== 'RS256') throw new Error('alg');
  if (header.typ && header.typ !== 'JWT') throw new Error('typ');
  if (!header.kid || typeof header.kid !== 'string') throw new Error('kid');

  let keys = jwks?.keys || await loadKeys(host, fetcher);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk && !jwks) {
    keys = await loadKeys(host, fetcher, { force: true });
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new Error('unknown kid');

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, new TextEncoder().encode(signingInput));
  if (!ok) throw new Error('sig');

  const nowS = Math.floor(now / 1000);
  if (typeof payload.exp !== 'number' || nowS >= payload.exp + SKEW_S) throw new Error('exp');
  if (typeof payload.nbf === 'number' && nowS < payload.nbf - SKEW_S) throw new Error('nbf');
  if (payload.iss !== iss) throw new Error('iss');
  if (!aud || !audList(payload.aud).includes(aud)) throw new Error('aud');
  return payload;
}
