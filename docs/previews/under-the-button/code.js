// A very small slice of JavaScript, read by hand. Nothing the reader types is
// ever executed by the browser, so it cannot loop, fetch or touch the page.
const NAMES = ['likes', 'heart', 'message'];

export function run(source, start) {
  const state = { ...start };
  const lines = source.split('\n');
  if (lines.length > 20) return { error: 'Keep it to 20 lines or fewer.', state: start };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").trim();
    if (!line || line.startsWith('//')) continue;
    const fail = (why) => ({ error: `Line ${i + 1}: ${why}`, state: start });
    const m = line.match(/^([A-Za-z]+)\s*=\s*(.*?);?$/);
    if (!m) return fail('start with a name and =, such as likes = 5');
    const [, name, expr] = m;
    if (!NAMES.includes(name)) return fail(`there is nothing called ${name}. Try likes, heart or message.`);
    const value = evaluate(expr, state);
    if (value.error) return fail(value.error);
    state[name] = value.value;
  }
  return { state };
}

// Text in quotes, numbers and names, joined by + - * (times binds first).
function evaluate(expr, state) {
  const token = /\s*(?:("[^"]{0,80}"|'[^']{0,80}')|(\d{1,9})|([A-Za-z]+)|([+*-]))/y;
  const tokens = [];
  const text = expr.trimEnd();
  while (token.lastIndex < text.length) {
    const at = token.lastIndex;
    const m = token.exec(text);
    if (!m) {
      const rest = text.slice(at).trim();
      return { error: /^["']/.test(rest) ? 'a quote mark is opened but never closed.' : `I can't read "${rest.slice(0, 12)}".` };
    }
    if (m[1]) tokens.push({ v: m[1].slice(1, -1) });
    else if (m[2]) tokens.push({ v: Number(m[2]) });
    else if (m[3]) {
      if (!NAMES.includes(m[3])) return { error: `${m[3]} is not a name here. Words of text need quote marks.` };
      tokens.push({ v: state[m[3]] });
    } else tokens.push({ op: m[4] });
  }
  if (tokens.length % 2 === 0) return { error: 'the line stops halfway through.' };
  if (tokens.some((t, i) => (i % 2 ? !t.op : t.op))) return { error: 'put +, - or * between two things.' };
  const terms = [tokens[0].v];
  const ops = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const next = tokens[i + 1].v;
    if (tokens[i].op === '*') {
      const last = terms.pop();
      if (typeof last !== 'number' || typeof next !== 'number') return { error: '* only works on numbers.' };
      terms.push(last * next);
    } else { ops.push(tokens[i].op); terms.push(next); }
  }
  let value = terms[0];
  for (let i = 0; i < ops.length; i++) {
    const next = terms[i + 1];
    if (ops[i] === '+') value = value + next;
    else if (typeof value === 'number' && typeof next === 'number') value -= next;
    else return { error: '- only works on numbers.' };
  }
  if (typeof value === 'string' && value.length > 80) value = value.slice(0, 80);
  return { value };
}

// The test a programmer would write: one tap adds exactly one like and fills the heart.
export function testTap(source) {
  const start = { likes: 128, heart: 'white', message: '' };
  const out = run(source, start);
  if (out.error) return { pass: false, why: out.error };
  if (out.state.likes !== 129) return { pass: false, why: `One tap should turn 128 likes into 129. Your code gave ${out.state.likes}.` };
  if (out.state.heart !== 'red') return { pass: false, why: `The heart should turn red. Your code left it ${out.state.heart || 'empty'}.` };
  return { pass: true, why: 'One tap added exactly one like and the heart turned red.' };
}
