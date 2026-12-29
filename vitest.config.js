import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { extends: true, test: { name: 'unit', include: ['packages/{core,element,react}/src/**/*.spec.{ts,tsx}'] } },
      'packages/angular',
    ],
  },
});
