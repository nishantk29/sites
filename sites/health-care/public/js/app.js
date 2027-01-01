// The things to explore: payer buttons, Maya's situation, the starting age, the year-of-care slider and the word search. Every page reads fine without this.
const picker = (root, key, apply) => {
  const first = root?.querySelector(`button[${key}]`);
  if (!first) return;
  first.parentElement.hidden = false;
  root.addEventListener('click', (e) => {
    const button = e.target.closest(`button[${key}]`);
    if (!button) return;
    root.querySelectorAll(`button[${key}]`).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    apply(button.getAttribute(key));
  });
};
const example = document.querySelector('[data-example]');
picker(example, 'data-set', (v) => { example.dataset.scn = v; });
const time = document.querySelector('[data-time]');
if (time) {
  const ask = time.querySelector('[data-age]');
  ask.hidden = false;
  const show = (age) => {
    ask.querySelector('b').textContent = age;
    time.querySelectorAll('[data-min]').forEach((li) => {
      const from = age + Number(li.dataset.min);
      const to = li.dataset.max && age + Number(li.dataset.max);
      li.querySelector('[data-done]').textContent = `, done at ${from}${!to ? ' or later' : to === from ? '' : ` to ${to}`}`;
    });
  };
  time.querySelectorAll('[data-total]').forEach((t) => t.insertAdjacentHTML('beforeend', '<span data-done></span>'));
  ask.querySelector('input').addEventListener('input', (e) => show(Number(e.target.value)));
  show(18);
}

const year = document.querySelector('[data-year]');
if (year) {
  year.querySelector('[data-slider]').hidden = false;
  year.classList.add('live');
  const row = year.querySelector('[data-live]');
  const usd = (n) => `$${n.toLocaleString('en-US')}`;
  year.querySelector('input').addEventListener('input', (e) => {
    const care = Number(e.target.value);
    // the example plan in pages/paying.mjs
    const you = Math.round(Math.min(6000, Math.min(care, 1955) + Math.max(0, care - 1955) * 0.2));
    row.querySelector('[data-care]').textContent = usd(care);
    row.querySelector('[data-you]').textContent = usd(you);
    row.querySelector('[data-plan]').textContent = usd(care - you);
  });
}

// Keep the current page's name in the middle of the scrolling strip, with a neighbour showing on each side. Measured again once the
// letters have arrived, because they change how wide the names are.
const here = document.querySelector('.hc-sections [aria-current]');
if (here) {
  const strip = here.closest('ul'), centre = () => { strip.scrollLeft = here.parentElement.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2; };
  centre();
  document.fonts?.ready.then(centre);
}
const money = document.querySelector('[data-money]');
if (money) money.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-from]');
  if (!button) return;
  money.querySelectorAll('button[data-from]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  money.dataset.only = button.dataset.from;
});

// The X-ray on the front page. The still stays for reduced motion, for no WebGL, and where WebGL is drawn in software.
const plate = document.querySelector('[data-xray]');
if (plate && !matchMedia('(prefers-reduced-motion: reduce)').matches) import('/art/play.js').then(({ play }) => play(plate)).catch(() => {});

const find = document.querySelector('[data-find]');
if (find) {
  find.hidden = false;
  const count = document.querySelector('[data-count]');
  find.querySelector('input').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll('[data-term]').forEach((t) => { t.hidden = !t.textContent.toLowerCase().includes(q); if (!t.hidden) n++; });
    document.querySelectorAll('[data-group]').forEach((g) => { g.hidden = !g.querySelector('[data-term]:not([hidden])'); });
    // the results come right under the box, not under the links to each group
    document.querySelector('.hc-jump').hidden = !!q;
    // nor under the picture: with a keyboard up, what was typed for would be out of sight
    document.querySelector('.hc-top > .hc-art').style.display = q ? 'none' : '';
    count.textContent = q ? (n ? `${n} ${n === 1 ? 'term' : 'terms'}` : 'No term matches. Try a shorter word.') : '';
    if (q === 'heart') count.textContent = 'Finding: Arsenal. Chronic. No treatment advised.';
  });
}
