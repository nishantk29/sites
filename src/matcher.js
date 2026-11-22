// Deterministic keyword matcher (no LLM). Scores a document title (and
// optional summary) against each item's match.keywords and its topics'
// keywords: case-insensitive, whole-word, with light plural stemming.

export const ITEM_KEYWORD_WEIGHT = 3;
export const TOPIC_KEYWORD_WEIGHT = 1;
export const DEFAULT_THRESHOLD = 3;
export const MAX_MATCHES = 3;

/** Very small plural stemmer: tenants->tenant, policies->policy, taxes->tax. */
const IRREGULAR = { buses: 'bus', busses: 'bus', children: 'child', people: 'person' };

export function stem(word) {
  if (IRREGULAR[word]) return IRREGULAR[word];
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(ss|x|zz|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

export function tokenize(text) {
  return (String(text || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[‘’']/g, '').match(/[a-z0-9]+/g) || []).map(stem);
}

function containsPhrase(tokens, phrase) {
  if (!phrase.length) return false;
  outer: for (let i = 0; i <= tokens.length - phrase.length; i++) {
    for (let j = 0; j < phrase.length; j++) if (tokens[i + j] !== phrase[j]) continue outer;
    return true;
  }
  return false;
}

/** Pre-tokenises keywords once per politician. */
export function compilePolitician(politician) {
  const kw = (list) => [...new Set(list || [])].map((k) => ({ term: k, tokens: tokenize(k) })).filter((k) => k.tokens.length);
  const topics = politician.topics.map((t) => ({ id: t.id, keywords: kw(t.keywords) }));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const items = politician.items.map((item) => ({
    id: item.id,
    keywords: kw(item.match?.keywords),
    topicKeywords: item.topics.flatMap((t) => topicById.get(t)?.keywords || []),
  }));
  return { topics, items };
}

/**
 * @returns {{ matches: {itemId, score, matchedTerms}[], topicHits: string[] }}
 */
export function matchDocument(doc, compiled, { threshold = DEFAULT_THRESHOLD, max = MAX_MATCHES } = {}) {
  const tokens = tokenize(`${doc.title || ''} ${doc.summary || ''}`);
  const hit = (k) => containsPhrase(tokens, k.tokens);

  const topicHits = compiled.topics.filter((t) => t.keywords.some(hit)).map((t) => t.id);

  const matches = [];
  for (const item of compiled.items) {
    const terms = new Set();
    let score = 0;
    for (const k of item.keywords) {
      if (hit(k) && !terms.has(k.term.toLowerCase())) {
        terms.add(k.term.toLowerCase());
        score += ITEM_KEYWORD_WEIGHT + (k.tokens.length - 1);
      }
    }
    for (const k of item.topicKeywords) {
      if (hit(k) && !terms.has(k.term.toLowerCase())) {
        terms.add(k.term.toLowerCase());
        score += TOPIC_KEYWORD_WEIGHT;
      }
    }
    if (score >= threshold) matches.push({ itemId: item.id, score, matchedTerms: [...terms].sort() });
  }
  matches.sort((a, b) => b.score - a.score || a.itemId.localeCompare(b.itemId));
  return { matches: matches.slice(0, max), topicHits };
}

const ACTION_RE = /\b(executive order|signs?|signed|enacts?|launch(es|ed)?|opens?|opened|appoints?|appointed|names|cuts ribbon|completes?|completed|delivers?|delivered|expands?|expanded|issues?|issued|votes?|passed|passes)\b/i;
const PROMISE_RE = /\b(will|plans?|propos(e|es|ed|al)|pledges?|vows?|calls? (on|for)|urges?|commits?|intends?|seeks?)\b/i;

/** Heuristic: is this document more likely a new promise or an action? */
export function suggestSection(title) {
  if (/\bexecutive order\b/i.test(title) || /\bsign(s|ed)?\b/i.test(title)) return 'action';
  if (PROMISE_RE.test(title)) return 'promise';
  if (ACTION_RE.test(title)) return 'action';
  return 'action';
}
