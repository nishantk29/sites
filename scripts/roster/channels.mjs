// Extract and canonicalize official-channel URLs. Only keep profile URLs, never
// share buttons, embeds, or tweet/status links. Every kept channel must name
// the page that verified it.

const HOST_TYPE = new Map([
  ['x.com', 'x'],
  ['twitter.com', 'x'],
  ['instagram.com', 'instagram'],
  ['facebook.com', 'facebook'],
  ['fb.com', 'facebook'],
  ['m.facebook.com', 'facebook'],
  ['youtube.com', 'youtube'],
  ['m.youtube.com', 'youtube'],
  ['youtu.be', 'youtube'],
  ['tiktok.com', 'tiktok'],
  ['bsky.app', 'bluesky'],
]);

const SKIP = /sharer|share\.php|\/share\/|intent\/(?:tweet|follow)|\/embed\/|feature=oembed|\/status\/|\/posts\/|\/videos\/|\/watch\?|\/reel\/|\/p\/|utm_|mibextid=/i;

const INSTITUTIONAL_NYC_COUNCIL = new Set([
  'twitter.com/nyccouncil',
  'x.com/nyccouncil',
  'instagram.com/nyccouncil',
  'facebook.com/nyccouncil',
  'bsky.app/profile/council.nyc.gov',
  'youtube.com/channel/ucu8awlhspgiftkvhi_tfhog',
]);

export function hostPath(url) {
  return String(url).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '').toLowerCase().split('?')[0].split('#')[0];
}

function hostOf(url) {
  const m = String(url).match(/^https?:\/\/(?:www\.)?([^/]+)/i);
  return m ? m[1].toLowerCase() : '';
}

export function channelType(url) {
  return HOST_TYPE.get(hostOf(url)) || null;
}

/** Clean a raw href into a profile URL, or null if it is not one. */
export function canonicalizeChannel(raw) {
  if (!raw) return null;
  let url = String(raw).trim();
  url = url.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  url = url.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  url = url.replace(/\\+$/, '').replace(/[.,);}'"&\]{}]+$/, '');
  if (!/^https?:\/\//i.test(url)) {
    if (url.startsWith('//')) url = `https:${url}`;
    else return null;
  }
  url = url.replace(/^http:\/\//i, 'https://');
  if (SKIP.test(url)) return null;
  const type = channelType(url);
  if (!type) return null;
  // Drop query/fragment except YouTube channel IDs which don't need them.
  const noHash = url.split('#')[0];
  const [base, query] = noHash.split('?');
  url = base.replace(/\/+$/, '');
  // twitter -> keep original host as found (verified URL), path only
  if (type === 'x') {
    const m = url.match(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)$/i);
    if (!m || ['intent', 'share', 'i', 'home', 'search', 'explore'].includes(m[1].toLowerCase())) return null;
    url = `https://x.com/${m[1]}`;
  }
  if (type === 'instagram') {
    const m = url.match(/^https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)$/i);
    if (!m || ['p', 'reel', 'reels', 'stories', 'explore', 'accounts'].includes(m[1].toLowerCase())) return null;
    url = `https://www.instagram.com/${m[1]}`;
  }
  if (type === 'tiktok') {
    const m = url.match(/^https?:\/\/(?:www\.)?tiktok\.com\/(@[A-Za-z0-9._]+)$/i);
    if (!m) return null;
    url = `https://www.tiktok.com/${m[1]}`;
  }
  if (type === 'bluesky') {
    const m = url.match(/^https?:\/\/(?:www\.)?bsky\.app\/profile\/([A-Za-z0-9.-]+)$/i);
    if (!m) return null;
    url = `https://bsky.app/profile/${m[1]}`;
  }
  if (type === 'facebook') {
    if (/\/sharer|\/share\/|\/dialog\//i.test(url)) return null;
    // keep people/ pages and username pages; strip trailing query already removed
  }
  if (type === 'youtube') {
    if (/\/embed\//i.test(url) || /youtu\.be\//i.test(url)) return null;
    // keep @handle, /channel/ID, /c/name, /user/name, or a plain username path
    if (!/youtube\.com\/(@|channel\/|c\/|user\/|[A-Za-z0-9_\-]+$)/i.test(url)) return null;
  }
  void query;
  return { type, url };
}

const SOCIAL_HREF = /https?:\/\/(?:www\.)?(?:x\.com|twitter\.com|instagram\.com|facebook\.com|fb\.com|m\.facebook\.com|youtube\.com|youtu\.be|tiktok\.com|bsky\.app)\/[^\s"'<>\\]+/gi;

export function extractChannelsFromHtml(html, verifiedBy, { ignoreInstitutional = false } = {}) {
  if (!html) return [];
  const seen = new Set();
  const out = [];
  const matches = String(html).match(SOCIAL_HREF) || [];
  for (const raw of matches) {
    const rec = canonicalizeChannel(raw);
    if (!rec) continue;
    if (ignoreInstitutional && INSTITUTIONAL_NYC_COUNCIL.has(hostPath(rec.url))) continue;
    const key = `${rec.type}:${hostPath(rec.url)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ type: rec.type, url: rec.url, verifiedBy });
  }
  return out;
}

export function officialChannel(type, url, verifiedBy) {
  if (!url || !verifiedBy) return null;
  if (type === 'contact' && /^mailto:/i.test(url)) return { type, url, verifiedBy };
  if (!/^https:\/\//i.test(url)) return null;
  return { type, url, verifiedBy };
}
