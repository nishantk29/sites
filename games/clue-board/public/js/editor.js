// Board editor: your own categories and final clues, saved in this browser. Starter categories can be switched in or out
// of the pool; yours can be edited, deleted, exported and imported as JSON.
import { h, field, drafts, screen } from './dom.js';
import { custom, off } from './store.js';
import { clean, validCategory, validFinal, LIMITS } from './content.js';
import { ROWS } from './engine.js';

export async function loadStarter() {
  try { const r = await fetch('/data/categories.json'); return await r.json(); } catch { return { categories: [], finals: [] }; }
}

// The pool a game is dealt from: starter + custom, minus anything switched off.
export function pool(starter, fresh = []) {
  const mine = custom.load(); const skip = off.load();
  const all = clean({ categories: [...starter.categories, ...fresh, ...mine.categories], finals: [...starter.finals, ...mine.finals] });
  const seen = new Set(); all.categories = all.categories.filter((c) => !seen.has(c.name) && seen.add(c.name));
  return { categories: all.categories.filter((c) => !skip.has(c.name)), finals: all.finals.filter((f) => !skip.has(`final:${f.category}`)) };
}

export function editorScreen(starter, { back, redraw, fresh = [] }) {
  const mine = custom.load(); const skip = off.load();
  const save = () => { custom.save(mine); redraw(); };
  const toggle = (key) => (e) => { e.target.checked ? skip.delete(key) : skip.add(key); off.save(skip); };
  const row = (name, key, sub, onDelete, onEdit) => h('li', { class: 'erow' },
    h('label', { class: 'echeck' }, h('input', { type: 'checkbox', checked: !skip.has(key), onchange: toggle(key) }), h('span', {}, name, sub ? h('small', {}, sub) : null)),
    onEdit ? h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: onEdit }, 'Edit') : null,
    onDelete ? h('button', { type: 'button', class: 'f-btn f-btn--danger', 'aria-label': `Delete ${name}`, onclick: onDelete }, 'Delete') : null);

  const form = (initial, kind) => {
    const isCat = kind === 'category';
    const ids = (n) => `ed-${kind}-${n}`;
    const name = field(ids('name'), { maxlength: LIMITS.name, 'aria-label': 'Name' });
    if (initial && !(ids('name') in drafts)) { name.value = initial.name ?? initial.category; drafts[ids('name')] = name.value; }
    const pairs = (isCat ? [...Array(ROWS).keys()] : [0]).map((i) => {
      const src = isCat ? initial?.clues?.[i] : initial;
      const q = field(ids(`q${i}`), { maxlength: LIMITS.q, 'aria-label': isCat ? `Question ${i + 1}` : 'Question' });
      const a = field(ids(`a${i}`), { maxlength: LIMITS.a, 'aria-label': isCat ? `Answer ${i + 1}` : 'Answer' });
      if (src && !(ids(`q${i}`) in drafts)) { q.value = src.q; a.value = src.a; drafts[ids(`q${i}`)] = q.value; drafts[ids(`a${i}`)] = a.value; }
      return h('div', { class: 'pair' }, h('label', { for: ids(`q${i}`) }, isCat ? `Question ${i + 1}${i === 0 ? ' (easiest)' : i === ROWS - 1 ? ' (hardest)' : ''}` : 'Question'), q, h('label', { for: ids(`a${i}`) }, 'Answer'), a);
    });
    const msg = h('p', { class: 'muted', role: 'status' }, '');
    return h('form', { class: 'eform', onsubmit: (e) => {
      e.preventDefault();
      const v = (id) => (drafts[id] ?? '').replace(/\s+/g, ' ').trim();
      const next = isCat ? { name: v(ids('name')), clues: pairs.map((_, i) => ({ q: v(ids(`q${i}`)), a: v(ids(`a${i}`)) })) }
        : { category: v(ids('name')), q: v(ids('q0')), a: v(ids('a0')) };
      if (!(isCat ? validCategory(next) : validFinal(next))) { msg.textContent = 'Fill in every box, then tap Save.'; return; }
      for (const k of Object.keys(drafts)) if (k.startsWith(`ed-${kind}-`)) delete drafts[k];
      const list = isCat ? mine.categories : mine.finals;
      const at = initial ? list.findIndex((x) => x === initial || (x.name ?? x.category) === (initial.name ?? initial.category)) : -1;
      if (at >= 0) list[at] = next; else list.push(next);
      editing = null; save();
    } }, h('label', { for: ids('name') }, isCat ? 'Category name' : 'Final category'), name, pairs, msg,
      h('div', { class: 'f-btn-row' }, h('button', { type: 'submit', class: 'f-btn f-btn--primary' }, 'Save'),
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { for (const k of Object.keys(drafts)) if (k.startsWith(`ed-${kind}-`)) delete drafts[k]; editing = null; redraw(); } }, 'Cancel')));
  };

  const io = h('textarea', { id: 'ed-json', rows: 6, 'aria-label': 'Questions to copy or paste', spellcheck: 'false' });
  if ('ed-json' in drafts) io.value = drafts['ed-json'];
  io.addEventListener('input', () => { drafts['ed-json'] = io.value; });
  const ioMsg = h('p', { class: 'muted', role: 'status' }, '');
  const el = screen([h('h2', { class: 'screen-title' }, 'Edit questions'),
    h('p', { class: 'lede' }, 'Tick the categories and tie-break questions you want in your games. Each round uses 6 categories, one for each ladder, and a tie at the end uses one tie-break question. What you add is saved in this browser only.'),
    h('h3', { class: 'sub' }, 'Categories'),
    h('ul', { class: 'elist' }, starter.categories.map((c) => row(c.name, c.name, 'Built in')), fresh.map((c) => row(c.name, c.name, 'Fresh')),
      mine.categories.map((c) => row(c.name, c.name, 'Yours', () => { mine.categories.splice(mine.categories.indexOf(c), 1); save(); }, () => { editing = { kind: 'category', c }; redraw(); }))),
    editing?.kind === 'category' ? form(editing.c, 'category') : h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { editing = { kind: 'category' }; redraw(); } }, 'Add a category')],
    [h('h3', { class: 'sub' }, 'Tie-break questions'),
    h('ul', { class: 'elist' }, starter.finals.map((f) => row(f.category, `final:${f.category}`, 'Built in')),
      mine.finals.map((f) => row(f.category, `final:${f.category}`, 'Yours', () => { mine.finals.splice(mine.finals.indexOf(f), 1); save(); }, () => { editing = { kind: 'final', c: f }; redraw(); }))),
    editing?.kind === 'final' ? form(editing.c, 'final') : h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => { editing = { kind: 'final' }; redraw(); } }, 'Add a tie-break question'),
    h('h3', { class: 'sub' }, 'Share or back up'),
    h('p', { class: 'muted' }, 'Tap ', h('strong', {}, 'Copy my questions'), ' to copy the questions you added as text you can save or send. To add someone else’s questions, paste their text in the box and tap ', h('strong', {}, 'Add pasted questions'), '.'),
    io, ioMsg,
    h('div', { class: 'f-btn-row' },
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: async () => { io.value = JSON.stringify(mine, null, 1); drafts['ed-json'] = io.value; try { await navigator.clipboard.writeText(io.value); ioMsg.textContent = 'Copied your clues.'; } catch { ioMsg.textContent = 'Couldn’t copy automatically. Select the text in the box and copy it.'; } } }, 'Copy my questions'),
      h('button', { type: 'button', class: 'f-btn f-btn--secondary', onclick: () => {
        try {
          const got = clean(JSON.parse(io.value));
          mine.categories.push(...got.categories.filter((c) => !mine.categories.some((x) => x.name === c.name)));
          mine.finals.push(...got.finals.filter((f) => !mine.finals.some((x) => x.category === f.category)));
          ioMsg.textContent = `Added ${got.categories.length} categories and ${got.finals.length} tie-break questions.`;
          custom.save(mine); redraw();
        } catch { ioMsg.textContent = 'Couldn’t read that text. Paste everything that Copy my questions gave you, with nothing added.'; }
      } }, 'Add pasted questions')),
    h('div', { class: 'spacer' }), h('button', { type: 'button', class: 'f-btn f-btn--primary', onclick: back }, 'Done')]);
  return el;
}
let editing = null;
