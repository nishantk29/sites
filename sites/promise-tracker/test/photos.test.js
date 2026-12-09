import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { runJob } from '../src/job.js';
import { politicians } from '../src/generated/registry.js';
import { acceptPhoto, findPhotoCandidate, MAX_PHOTO_BYTES, parseCommonsSearch, photoCandidateKey, photoMetaKey, runPhotoSearch, servePhoto } from '../src/photos.js';
import { forgetOverlayCache, withOverlays } from '../src/overlays.js';
import { FakeKV, accessEnv, accessHeaders, makeTestAccessKey, signAccessJwt } from './helpers.js';

const app = createApp(politicians);
const req = (path, init = {}) => new Request(`https://promises.example${path}`, init);
const mayor = politicians.find((p) => p.id === 'zohran-mamdani');
const TITLE = 'Zohran Mamdani at City Hall.jpg';
const IMAGE = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

function commonsPage(over = {}) {
  const info = {
    thumburl: 'https://upload.wikimedia.org/thumb/800/zm.jpg',
    thumbwidth: 800,
    thumbheight: 1000,
    width: 3000,
    height: 3750,
    mime: 'image/jpeg',
    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Zohran_Mamdani_at_City_Hall.jpg',
    extmetadata: {
      LicenseShortName: { value: 'CC BY-SA 4.0' },
      Artist: { value: '<a href="https://example.org/u">Jane Photographer</a>' },
    },
    ...over.info,
  };
  return { query: { pages: { 1: { title: `File:${TITLE}`, index: 1, imageinfo: [info], ...over.page } } } };
}

/** Fake network: a Commons search response and an image file. */
function commonsFetch({ search = commonsPage(), image = IMAGE, imageType = 'image/jpeg' } = {}) {
  return async (input) => {
    const url = String(input);
    if (url.startsWith('https://commons.wikimedia.org/w/api.php')) return Response.json(search);
    if (url.startsWith('https://upload.wikimedia.org/')) return new Response(image, { status: 200, headers: { 'content-type': imageType } });
    return new Response('unexpected', { status: 500 });
  };
}

describe('parseCommonsSearch', () => {
  it('accepts an openly licensed JPEG and keeps the credit', () => {
    const c = parseCommonsSearch(commonsPage(), 'Mamdani');
    expect(c.license).toBe('CC BY-SA 4.0');
    expect(c.credit).toBe('Jane Photographer, CC BY-SA 4.0, via Wikimedia Commons');
    expect(c.sourceUrl).toMatch(/commons\.wikimedia\.org/);
    expect(c.width).toBe(800);
  });

  it('refuses non-commercial and no-derivatives licences, other types, small files and other people', () => {
    expect(parseCommonsSearch(commonsPage({ info: { extmetadata: { LicenseShortName: { value: 'CC BY-NC 2.0' }, Artist: { value: 'x' } } } }), 'Mamdani')).toBeNull();
    expect(parseCommonsSearch(commonsPage({ info: { extmetadata: { LicenseShortName: { value: 'CC BY-ND 4.0' }, Artist: { value: 'x' } } } }), 'Mamdani')).toBeNull();
    expect(parseCommonsSearch(commonsPage({ info: { mime: 'image/gif' } }), 'Mamdani')).toBeNull();
    expect(parseCommonsSearch(commonsPage({ info: { thumbwidth: 200 } }), 'Mamdani')).toBeNull();
    expect(parseCommonsSearch(commonsPage(), 'Adams')).toBeNull();
  });
});

describe('findPhotoCandidate', () => {
  it('returns a candidate from a fake Commons search, and null when the request fails', async () => {
    const cand = await findPhotoCandidate(mayor, commonsFetch());
    expect(cand.imageUrl).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
    expect(await findPhotoCandidate(mayor, async () => new Response('down', { status: 503 }))).toBeNull();
  });
});

describe('runPhotoSearch', () => {
  it('stores one candidate for a politician with no photo, and skips politicians who have one', async () => {
    const kv = new FakeKV();
    const noPhoto = { ...mayor, id: 'new-councillor', name: 'Ada Mamdani', photo: undefined };
    const log = await runPhotoSearch({ kv, politicians: [mayor, noPhoto], fetch: commonsFetch() });
    expect(log.found).toBe(1);
    expect(kv.store.has(photoCandidateKey('zohran-mamdani'))).toBe(false);
    expect(JSON.parse(kv.store.get(photoCandidateKey('new-councillor'))).status).toBe('new');
    // a second run does not replace the pending candidate
    const again = await runPhotoSearch({ kv, politicians: [noPhoto], fetch: commonsFetch() });
    expect(again.checked).toBe(0);
  });

  it('skips members of Congress, who already have their official roster photo', async () => {
    const kv = new FakeKV();
    const member = { ...mayor, id: 's000148', name: 'Charles E. Schumer', photo: undefined };
    const log = await runPhotoSearch({ kv, politicians: [member], fetch: commonsFetch() });
    expect(log.checked).toBe(0);
    expect(kv.store.has(photoCandidateKey('s000148'))).toBe(false);
  });
});

describe('acceptPhoto and serving', () => {
  it('copies the image into KV with its credit, then serves the bytes', async () => {
    const kv = new FakeKV();
    const cand = { politicianId: 'zohran-mamdani', ...parseCommonsSearch(commonsPage(), 'Mamdani') };
    const res = await acceptPhoto(kv, cand, commonsFetch());
    expect(res.ok).toBe(true);
    expect(res.meta.src).toBe('/photo/zohran-mamdani');
    expect(JSON.parse(kv.store.get(photoMetaKey('zohran-mamdani'))).credit).toMatch(/Jane Photographer/);
    const served = await servePhoto(kv, 'zohran-mamdani');
    expect(served.headers.get('content-type')).toBe('image/jpeg');
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(IMAGE);
  });

  it('refuses a file that is not a JPEG or PNG, or is too large', async () => {
    const cand = { politicianId: 'zohran-mamdani', ...parseCommonsSearch(commonsPage(), 'Mamdani') };
    expect((await acceptPhoto(new FakeKV(), cand, commonsFetch({ imageType: 'text/html' }))).ok).toBe(false);
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
    expect((await acceptPhoto(new FakeKV(), cand, commonsFetch({ image: big }))).error).toMatch(/2 MB/);
  });

  it('serves nothing while the kill switch is on', async () => {
    const kv = new FakeKV();
    const cand = { politicianId: 'zohran-mamdani', ...parseCommonsSearch(commonsPage(), 'Mamdani') };
    await acceptPhoto(kv, cand, commonsFetch());
    kv.store.set('flag:overlays-off', '1');
    expect(await servePhoto(kv, 'zohran-mamdani')).toBeNull();
  });
});

describe('photo through the app', () => {
  let key;
  beforeAll(async () => {
    key = await makeTestAccessKey();
  });
  const envFor = (kv, extra = {}) => accessEnv({ QUEUE: kv, __testJwks: key.jwks, ...extra });

  it('approval on /review publishes the photo with its credit, and the route serves it', async () => {
    const kv = new FakeKV();
    const cand = { politicianId: 'zohran-mamdani', status: 'new', ...parseCommonsSearch(commonsPage(), 'Mamdani') };
    kv.store.set(photoCandidateKey('zohran-mamdani'), JSON.stringify(cand));
    const jwt = await signAccessJwt(key);
    const body = new FormData();
    body.set('key', photoCandidateKey('zohran-mamdani'));
    const res = await app.fetch(req('/review/photo', { method: 'POST', headers: accessHeaders(jwt), body }), envFor(kv, { __photoFetch: commonsFetch() }));
    expect(res.status).toBe(303);
    expect(JSON.parse(kv.store.get(photoCandidateKey('zohran-mamdani'))).status).toBe('approved');

    const served = await app.fetch(req('/photo/zohran-mamdani'), { QUEUE: kv });
    expect(served.status).toBe(200);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(IMAGE);

    const data = await (await app.fetch(req('/zohran-mamdani/data.json'), { QUEUE: kv })).json();
    expect(data.photo.src).toBe('/photo/zohran-mamdani');
    expect(data.photo.credit).toMatch(/Jane Photographer/);
  });

  it('a skipped photo stays skipped: the weekly search does not offer it again', async () => {
    const kv = new FakeKV();
    kv.store.set(photoCandidateKey('zohran-mamdani'), JSON.stringify({ politicianId: 'zohran-mamdani', status: 'new', ...parseCommonsSearch(commonsPage(), 'Mamdani') }));
    const jwt = await signAccessJwt(key);
    const body = new FormData();
    body.set('key', photoCandidateKey('zohran-mamdani'));
    const res = await app.fetch(req('/review/photo/skip', { method: 'POST', headers: accessHeaders(jwt), body }), envFor(kv));
    expect(res.status).toBe(303);
    expect(JSON.parse(kv.store.get(photoCandidateKey('zohran-mamdani'))).status).toBe('dismissed');
    const noPhoto = { ...mayor, photo: undefined };
    const log = await runPhotoSearch({ kv, politicians: [noPhoto], fetch: commonsFetch() });
    expect(log.checked).toBe(0);
  });

  it('refuses /review/photo without a valid Access token, and an unknown photo', async () => {
    const kv = new FakeKV();
    const body = new FormData();
    body.set('key', photoCandidateKey('zohran-mamdani'));
    expect((await app.fetch(req('/review/photo', { method: 'POST', body }), envFor(kv))).status).toBe(401);
    expect((await app.fetch(req('/photo/nobody'), { QUEUE: kv })).status).toBe(404);
  });

  it('withOverlays swaps in an approved photo only, leaving the input unchanged', async () => {
    const kv = new FakeKV();
    kv.store.set(photoMetaKey('zohran-mamdani'), JSON.stringify({ src: '/photo/zohran-mamdani', credit: 'X', license: 'CC0', sourceUrl: 'https://example.org', alt: 'a', width: 1, height: 1 }));
    forgetOverlayCache(kv);
    const out = await withOverlays(politicians, { QUEUE: kv }, ['zohran-mamdani']);
    expect(out.find((p) => p.id === 'zohran-mamdani').photo.src).toBe('/photo/zohran-mamdani');
    expect(mayor.photo.src).not.toBe('/photo/zohran-mamdani');
  });
});

describe('weekly job', () => {
  it('searches for photos only when the job runs with photoSearch on, and only for politicians without one', async () => {
    const kv = new FakeKV();
    const noPhoto = { ...mayor, id: 'new-councillor', name: 'Ada Mamdani', photo: undefined, sourceAdapters: [] };
    const result = await runJob({ env: { QUEUE: kv }, politicians: [mayor, noPhoto], fetch: commonsFetch(), now: new Date('2026-11-23T13:00:00Z'), adapters: {}, linkCheck: false });
    expect(result.photos.found).toBe(1);
    expect(kv.store.has(photoCandidateKey('new-councillor'))).toBe(true);
  });
});
