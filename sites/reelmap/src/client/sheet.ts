/** Bottom sheet on phones, centred panel on wider screens. Built on <dialog>. */
import { h, nextId } from './dom';
import { icon } from './icons';

export interface Sheet {
  el: HTMLDialogElement;
  body: HTMLElement;
  close(): void;
  setTitle(text: string): void;
}

export function openSheet(title: string, build: (body: HTMLElement, sheet: Sheet) => void, opts: { size?: 'medium' | 'wide'; testid?: string; onClose?: () => void } = {}): Sheet {
  const titleId = nextId('sheet-title');
  const body = h('div', { class: 'sheet-body' });
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close' }, icon('close'));
  const el = h(
    'dialog',
    { class: ['sheet', opts.size && `sheet-${opts.size}`], 'aria-labelledby': titleId, 'data-testid': opts.testid ?? null },
    h('div', { class: 'sheet-head' }, h('h2', { id: titleId, class: 'sheet-title' }, title), closeBtn),
    body,
  );
  const sheet: Sheet = {
    el,
    body,
    close() {
      if (el.open) el.close();
    },
    setTitle() {},
  };
  closeBtn.addEventListener('click', () => sheet.close());
  // Clicking the backdrop (the dialog box itself, outside the content) closes it.
  el.addEventListener('click', (e) => {
    if (e.target === el) sheet.close();
  });
  el.addEventListener('close', () => {
    opts.onClose?.();
    el.remove();
  });
  const heading = el.querySelector('.sheet-title') as HTMLElement;
  sheet.setTitle = (text) => (heading.textContent = text);
  build(body, sheet);
  document.body.append(el);
  el.showModal();
  return sheet;
}

