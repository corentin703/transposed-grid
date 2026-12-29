import { expect, it } from 'vitest';

it('can be imported without a DOM', async () => {
  const module = await import('./index.js');

  expect(typeof module.defineCustomElements).toBe('function');
  expect(() => module.defineCustomElements()).not.toThrow();
});
