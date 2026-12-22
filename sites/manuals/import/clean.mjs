// Turns a raw archive title into { brand, model, type, kind }, or null when we cannot be sure enough to show it.
// Dropping an item is better than showing a wrong one: it stays findable through the "search elsewhere" links.
import { BRANDS } from './brands.mjs';

// First match wins, so the narrower words come first ("microwave oven" before "oven").
const TYPES = [
  ['Phones and tablets', /\b(cell ?phone|smartphones?|phone|telephone|tablet|pda|pdas)\b/i],
  ['Computers and printers', /\b(laptop|notebook|computer|desktop|printer|scanner|router|switch|modem|keyboard|server|network)\b/i],
  ['TVs and video', /\b(tv|television|projector|monitor|dvd|blu[- ]?ray|vcr)\b/i],
  ['Cameras', /\b(camera|camcorder|lens)\b/i],
  ['Kitchen and laundry', /\b(washer|dryer|refrigerator|freezer|dishwasher|microwave|oven|range|cooktop|blender|mixer grinder|coffee|toaster)\b/i],
  ['Heating, cooling and cleaning', /\b(vacuum|air conditioner|furnace|heater|thermostat|humidifier|purifier|fan)\b/i],
  ['Audio and DJ', /\b(headphones?|speakers?|amplifier|receiver|stereo|radio|cassette|microphone|mixer|turntable|synthesizer|drums?|keyboard amplifier|soundbar|audio|mp3)\b/i],
  ['Games consoles', /\b(game|games|console)\b/i],
  ['Health, fitness and watches', /\b(watch|fitness|treadmill|monitor band|scale)\b/i],
];

// Fields where a good archive already exists: we send people there instead of indexing them.
const LINKED_OUT = /\b(car|truck|sedan|vehicle|motorcycle|scooter|corvette|cobalt|avensis|camry|civic|drill|saw|mower|trimmer|chainsaw|generator|tiller|tractor|blower|sewing|toy)\b/i;

const KINDS = [
  ['service-manual', /\b(service (manual|notes?|guide)|repair (manual|guide)|workshop manual|tech(nical)? sheet)\b/i],
  ['parts-list', /\b(spare )?parts? (list|catalog(ue)?|manual)\b/i],
  ['quick-start', /\b(quick[- ]?start|quick reference)( guide)?\b/i],
  ['setup-guide', /\b(install(ation)?|set[- ]?up) (manual|guide|instructions)\b/i],
  ['spec-sheet', /\b(spec(ification)?s? sheet|data ?sheet)\b/i],
  ['user-manual', /\b((owner|user|operat(or|ing|ion)|instruction)('|’)?s?('|’)? (manual|guide|book)|user guide|manual|guide|instructions)\b/i],
];

export const KIND_LABEL = {
  'user-manual': 'User manual',
  'quick-start': 'Quick start guide',
  'setup-guide': 'Setup guide',
  'service-manual': 'Service and repair',
  'parts-list': 'Parts list',
  'spec-sheet': 'Spec sheet',
};

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPELLINGS = BRANDS.flatMap((b) => [b.name, ...b.also].map((s) => ({ brand: b, re: new RegExp(`(^|[^a-z0-9])${escape(s)}(?![a-z0-9])`, 'gi'), length: s.length })))
  // Longest first, so "Pioneer DJ" is not read as "Pioneer".
  .sort((a, b) => b.length - a.length);

// A model number: letters and digits with dashes or slashes, holding at least one digit. Years and sizes are not models.
const MODEL = /^(?=.*\d)[a-z0-9][a-z0-9/.+-]{1,29}$/i;
const NOT_MODEL = /^(19|20)\d\d$|^\d+(\.\d+)?(in|inch|mm|cm|v|w|hz|gb|tb|mb)$/i;
// Words before a model number that belong to it ("DRI 1804" style lines such as "XMAX 400" or "SM 58").
const PREFIX = /^[A-Z]{2,5}$/;
const NOT_PREFIX = new Set(['TV', 'PDA', 'PDAS', 'DVD', 'VCR', 'USB', 'LCD', 'LED', 'HD', 'DJ', 'MP', 'PC', 'AC', 'DC', 'THE', 'FOR']);

export function clean(raw) {
  // "Toyota Avensis owner's manual (AVENSIS_EE (OM20B44E))": bracketed codes are print numbers, not models.
  let title = String(raw.title ?? '').replace(/_/g, ' ');
  for (let prev = ''; prev !== title; ) { prev = title; title = title.replace(/\([^()]*\)|\[[^[\]]*\]/g, ' '); }
  title = title.replace(/\s+/g, ' ').trim();

  if (LINKED_OUT.test(title)) return null;

  const hit = SPELLINGS.find((s) => { s.re.lastIndex = 0; return s.re.test(title); });
  if (!hit) return null;
  const { brand } = hit;

  const kind = KINDS.find(([, re]) => re.test(title))?.[0];
  if (!kind) return null;

  let rest = title;
  for (const s of SPELLINGS.filter((x) => x.brand === brand)) rest = rest.replace(s.re, '$1');
  for (const [, re] of KINDS) rest = rest.replace(new RegExp(re.source, 'gi'), ' ');
  const words = rest.replace(/[,:;'"’]| - /g, ' ').split(/\s+/).filter(Boolean);

  const at = words.findIndex((w) => MODEL.test(w) && !NOT_MODEL.test(w));
  if (at < 0) return null;
  let model = words[at];
  const before = words[at - 1];
  if (/^\d+$/.test(model)) {
    // A bare number needs its letters ("XMAX 400"); on its own it is as likely a page count or a series.
    if (before && PREFIX.test(before) && !NOT_PREFIX.has(before)) model = `${before} ${model}`;
    else if (model.length < 4) return null;
  } else if (before && /^[A-Z]{2,4}$/.test(before) && !NOT_PREFIX.has(before)) {
    model = `${before} ${model}`;
  }

  const type = TYPES.find(([, re]) => re.test(title))?.[0] ?? 'Everything else';
  return { brand: brand.name, priority: brand.priority, model: model.toUpperCase(), type, kind };
}
