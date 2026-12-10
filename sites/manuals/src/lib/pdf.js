// Fetches an official manual and checks that it really is a PDF before anything is streamed to the visitor.
// Used by the download route and by scripts/verify.mjs, so the build check and the live check agree.

export const USER_AGENT = 'Mozilla/5.0 (compatible; ManualsFetcher/1.0; +https://hatethespurs.com)';
export const MAX_BYTES = 150 * 1024 * 1024;
const SNIFF_BYTES = 1024;

function hasPdfMagic(bytes) {
  // A PDF may have a little junk before the header; the spec allows it within the first 1024 bytes.
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, SNIFF_BYTES));
  return head.includes('%PDF-');
}

// Returns { ok: true, body, length, type } or { ok: false, reason }. The body is a stream that starts
// with the bytes already read, so nothing is lost. Never buffers the whole file.
export async function fetchPdf(url, { fetchFn = fetch, maxBytes = MAX_BYTES, signal } = {}) {
  let res;
  try {
    res = await fetchFn(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'application/pdf,*/*;q=0.8' },
      redirect: 'follow',
      signal,
      // Edge cache only: Cloudflare keeps the origin file for a day so repeat downloads are fast. Nothing is stored by us.
      cf: { cacheEverything: true, cacheTtl: 86400 },
    });
  } catch (err) {
    return { ok: false, reason: `network: ${err?.message ?? err}` };
  }
  if (!res.ok) {
    res.body?.cancel?.();
    return { ok: false, reason: `http ${res.status}` };
  }
  // A compressed response has a content-length that does not match the bytes we stream, so report none.
  const length = res.headers.get('content-encoding') ? 0 : Number(res.headers.get('content-length')) || 0;
  if (length > maxBytes) {
    res.body?.cancel?.();
    return { ok: false, reason: 'too-large' };
  }
  if (!res.body) return { ok: false, reason: 'empty' };

  const reader = res.body.getReader();
  let first;
  try {
    first = await reader.read();
  } catch (err) {
    return { ok: false, reason: `read: ${err?.message ?? err}` };
  }
  if (first.done || !first.value?.length || !hasPdfMagic(first.value)) {
    reader.cancel().catch(() => {});
    return { ok: false, reason: 'not-a-pdf' };
  }

  let pending = first.value;
  let seen = 0;
  const body = new ReadableStream({
    async pull(controller) {
      if (pending) {
        seen += pending.length;
        controller.enqueue(pending);
        pending = null;
        return;
      }
      const { done, value } = await reader.read();
      if (done) return controller.close();
      seen += value.length;
      if (seen > maxBytes) {
        reader.cancel().catch(() => {});
        return controller.error(new Error('too-large'));
      }
      controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  return { ok: true, body, length, type: res.headers.get('content-type') ?? '' };
}

// Cheap check for the verify script: reads only the first chunk, then stops.
export async function probePdf(url, opts = {}) {
  const result = await fetchPdf(url, opts);
  if (!result.ok) return result;
  result.body.cancel().catch(() => {});
  return { ok: true, length: result.length };
}
