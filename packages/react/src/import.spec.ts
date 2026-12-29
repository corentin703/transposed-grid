import { expect, it } from 'vitest';

// Server rendering imports the packages where there is no DOM.
it('can be imported without a DOM', async () => {
  expect(typeof document).toBe('undefined');
  expect(typeof (await import('./index.js')).useTransposedGrid).toBe('function');
  expect(typeof (await import('transposed-grid-core/dom')).observeViewport).toBe('function');
});
