// Technical words people meet on their phone or in a message, each explained in a few sentences (lang/words/<code>.json, fetched
// when somebody looks). tile: its picture. to: the answer that helps next. en: other ways people type it, in any language.
// alone: no answer shows how to do it, so when they ask what it is, nothing else is offered ("plugins" is not about a plug).
export const WORDS = {
  mfa: { tile: 'lock tick', to: 'password', en: '2 factor, two factor, multi factor, multifactor, 2 step, two step, 2sv, tfa' },
  otp: { tile: 'speech key', to: 'scam', en: 'one time code, one time pin, one time password, passcode' },
  passkey: { tile: 'finger key', to: 'finger', en: 'pass key, passkeys' },
  authapp: { tile: 'phone clock', to: 'password', en: 'authenticator, authentication app, authy' },
  captcha: { tile: 'robot cross', en: 'captcha, recaptcha, not a robot' },
  kyc: { tile: 'id tick', to: 'link', en: 'ekyc, e kyc, kyc' },
  phishing: { tile: 'mail hook', to: 'link', en: 'phishing, fishing message, smishing, vishing' },
  malware: { tile: 'phone mask', to: 'popups', en: 'malware, virus, spyware, trojan' },
  spam: { tile: 'junk', to: 'block', en: 'spam' },
  apk: { tile: 'file hook', to: 'sc_file', en: 'apk' },
  vpn: { tile: 'shield world', to: 'vpn', en: 'vpn' },
  browser: { tile: 'world look', to: 'history', en: 'browser' },
  cookies: { tile: 'laptop question', to: 'history', en: 'cookie, cookies' },
  cloud: { tile: 'cloud photo', to: 'photosave', en: 'cloud, icloud' },
  backup: { tile: 'phone files', to: 'newphone', en: 'backup, back up' },
  cache: { tile: 'apps bin', to: 'storage', en: 'cache' },
  esim: { tile: 'sim world', to: 'esim', en: 'esim, e sim' },
  qr: { tile: 'qr', to: 'qr', en: 'qr code, qr' },
  roaming: { tile: 'plane bars', to: 'roaming', en: 'roaming' },
  hotspot: { tile: 'hotspot', to: 'hotspot', en: 'hotspot, hot spot, tethering' },
  bluetooth: { tile: 'phone ear', to: 'ear', en: 'bluetooth, blue tooth' },
  nfc: { tile: 'card phone', to: 'upi_pay', en: 'nfc, contactless, tap to pay' },
  imei: { tile: 'phone badge', to: 'lost', en: 'imei' },
  connector: { tile: 'robot world', to: 'ai_private', alone: true, en: 'connector, connectors, plugin, plugins, plug ins, connected apps, chatgpt apps, claude connectors' },
  reset: { tile: 'phone bin', to: 'newphone', en: 'factory reset, hard reset' },
};
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}]/u;
// Which word a question names. file: the language's words. tidy: small letters, no marks (normalise in search.js).
// first: they ask only for the word, or ask what it means, so it comes before the answers that show how to do something.
// only: nothing else is in the question. A warning about a trick gives way to nothing less (answer() in app.js).
export function wordIn(text, file, tidy) {
  const q = ` ${tidy(text)} `, list = (s) => s.split(/[,،]/).map(tidy).filter(Boolean);
  // An ending may follow a long word. Without spaces between words it can stand anywhere.
  const at = (w) => (UNSPACED.test(w) ? q.indexOf(w) : [...q].length && (w.length > 4 ? q.indexOf(` ${w}`) : q.indexOf(` ${w} `)));
  let best = null;
  for (const [id, { en }] of Object.entries(WORDS)) for (const w of [file[id][0], ...list(file[id][1]), ...list(file[id][5] || ''), ...list(en)].map(tidy)) if (w && at(w) >= 0 && (!best || w.length > best.w.length)) best = { id, w };
  if (!best) return null;
  const asks = list(file.ask), left = asks.reduce((s, a) => s.replaceAll(a, ' '), q.replace(best.w, ' ')).trim();
  const only = [...left].length < 4;
  return { id: best.id, only, first: only || asks.some((a) => (UNSPACED.test(a) ? q.includes(a) : q.includes(` ${a} `))) };
}
