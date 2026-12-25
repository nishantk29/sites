// Japanese and Chinese are written without spaces, so a big heading can break in the middle of a word. This puts an unseen
// place to break (a zero-width space) between phrases; site.css then breaks the large text only there.
const GAP = '\u200b';
const TAIL = /^(?:[\p{P}\p{S}\s]+|[ぁ-ゖー]+|[ァ-ヶ]?ー+|[的了吗呢吧着过们]|[个次部种天秒分点岁件张条]|[つ回本台枚秒分時日年歳版型用的中後前上下側])$/u; // belongs to what stands before it
const HEAD = /^(?:お|ご|この|その|どの|あの|ここ|そこ|どこ|もう|まだ|すぐ|さわ\p{L}*|すべ\p{L}*|やさし\p{L}*|あなた|ひとつ|ひとり|ほか|なく\p{L}*|いつ\p{L}*|だれ\p{L}*|できま\p{L}*|できれ\p{L}*|いくら|いちばん|まっすぐ|または)$/u; // hiragana that starts a phrase
const OPEN = /[\p{Ps}\p{Pi}]$/u;
// Korean particles follow the sound that a word ends in, and button names change with the phone: 설정을, but Wi-Fi를. The text has
// both, 을(를), and this picks the one that fits. Names in Latin letters go by how they are usually read aloud in Korean.
export function particle(word, both) {
  const w = word.replace(/[^\p{L}\p{N}]+$/u, ''), end = w.at(-1) || '', code = end.charCodeAt(0) - 0xac00;
  const last = code >= 0 && code < 11172 ? code % 28 : /[178]$|(l|le)$/i.test(w) ? 8 : /[036]$|[mn]$|ng$|(app|ap|ick|ack|ock|me)$/i.test(w) ? 1 : 0; // 0: a vowel, 8: ㄹ
  return { '을(를)': last ? '을' : '를', '은(는)': last ? '은' : '는', '이(가)': last ? '이' : '가', '(이)라고': last ? '이라고' : '라고', '(으)로': last && last !== 8 ? '으로' : '로' }[both] || '';
}
const cutters = {};
export function phrases(text, lang) {
  if (!globalThis.Intl?.Segmenter || text.length < 5) return text;
  const words = (cutters[lang] ||= new Intl.Segmenter(lang, { granularity: 'word' })).segment(text), out = [];
  let hold = false; // a prefix or an opening mark keeps the next word
  for (const { segment: w } of words) {
    const last = out.at(-1) || '', one = lang === 'ja' ? /[ァ-ヶー]$/u.test(last) && /^[ァ-ヶー]+$/u.test(w) : [...w].length < 2 && [...last].length < 4 && !/\p{P}\s*$/u.test(last); // a long katakana word, or single Chinese characters
    if (!out.length || !(hold || one || (TAIL.test(w) && !HEAD.test(w) && !OPEN.test(w)))) out.push(w); else out[out.length - 1] += w;
    hold = /^(?:[おご間手]|乗っ|-)$/.test(w) || OPEN.test(w) || /^\p{Nd}+$/u.test(w);
  }
  if (out.length > 1 && [...out.at(-1)].length < 3) out.push(out.splice(-2).join('')); // nothing tiny left for the last line
  return out.join(GAP).replace(/-(?=\p{L})/gu, '-\u2060'); // Wi-Fi stays in one piece
}
