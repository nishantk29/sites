// Turns a sentence such as "my black Samsung fridge with the water dispenser" into words the ordinary search understands.
// The model only ever picks a brand, a device type and a model number. It never writes a link: results come from the
// index alone. It runs on Workers AI's free daily allowance and stops itself well short of it, and every failure falls
// back to the visitor's own words.
export const MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
export const DAILY_CAP = 1500; // the free allowance is about 2,000 searches a day (an estimate from the listed prices)
export const VISITOR_CAP = 20;

const PROMPT = `Read what someone typed to find a product manual. Answer with JSON only: {"brand":"","type":"","model":""}.
Use an empty string for anything they did not say. Never guess a model number. "type" is one of: TYPES.`;

// A model number or a brand and model is already a good search; only a sentence needs the AI.
export const needsAi = (q) => String(q ?? '').trim().split(/\s+/).length >= 4;

const plain = (q) => ({ used: false, q, brand: '', type: '', model: '' });

function parse(text, { brands, types, q }) {
  const found = JSON.parse(String(text).match(/\{[^{}]*\}/)?.[0] ?? '');
  const pick = (list, value) => list.find((x) => x.toLowerCase() === String(value ?? '').trim().toLowerCase()) ?? '';
  const brand = pick(brands, found.brand);
  const type = pick(types, found.type);
  // A model is kept only when the visitor typed it: a made-up one would send them to the wrong manual.
  const squash = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const model = squash(found.model).length > 1 && squash(q).includes(squash(found.model)) ? String(found.model).trim().slice(0, 30) : '';
  return { brand, type, model };
}

// `usage` counts calls: add(key) returns the new total for that key. It must be shared storage in production.
// `cache` is anything with get and set.
export async function understand(q, { ai, usage, cache, visitor = 'anon', brands, types, now = new Date() }) {
  const words = String(q ?? '').trim().slice(0, 200);
  if (!needsAi(words) || !ai) return plain(words);
  try {
    const key = words.toLowerCase();
    const saved = await cache?.get(key);
    if (saved) return saved;
    const day = now.toISOString().slice(0, 10); // the free allowance resets at 00:00 UTC
    if ((await usage.add(`${day}|${visitor}`)) > VISITOR_CAP || (await usage.add(day)) > DAILY_CAP) return { ...plain(words), limited: true };
    const out = await ai.run(MODEL, {
      messages: [{ role: 'system', content: PROMPT.replace('TYPES', types.join(', ')) }, { role: 'user', content: words }],
      max_tokens: 80,
      temperature: 0,
    });
    const { brand, type, model } = parse(out?.response, { brands, types, q: words });
    if (!brand && !type && !model) return plain(words);
    const result = { used: true, q: [brand, model].filter(Boolean).join(' ') || words, brand, type, model };
    await cache?.set(key, result);
    return result;
  } catch {
    return plain(words);
  }
}
