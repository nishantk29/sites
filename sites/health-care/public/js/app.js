// The payer buttons on the money picture, and the search on the words page. Both pages read fine without this.
const money = document.querySelector('[data-money]');
if (money) money.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-from]');
  if (!button) return;
  money.querySelectorAll('button[data-from]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  money.dataset.only = button.dataset.from;
});

const find = document.querySelector('[data-find]');
if (find) {
  find.hidden = false;
  const count = document.querySelector('[data-count]');
  find.querySelector('input').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll('[data-term]').forEach((t) => { t.hidden = !t.textContent.toLowerCase().includes(q); if (!t.hidden) n++; });
    document.querySelectorAll('[data-group]').forEach((g) => { g.hidden = !g.querySelector('[data-term]:not([hidden])'); });
    count.textContent = q ? (n ? `${n} ${n === 1 ? 'term' : 'terms'}` : 'No term matches. Try a shorter word.') : '';
  });
}
