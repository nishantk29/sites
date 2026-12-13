import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// The skip link was 42px tall: every interactive element is at least 44px (R-016).
describe('skip link', () => {
  it('is at least 44px tall', () => {
    const css = readFileSync(new URL('../../public/styles.css', import.meta.url), 'utf8');
    const rule = css.split('\n').find((l) => l.startsWith('.skip {'));
    expect(rule).toMatch(/min-height:\s*44px/);
  });
});
