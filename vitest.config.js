import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['packages/{core,element,react}/src/**/*.spec.{ts,tsx}'],
          exclude: ['**/*.perf.spec.ts'],
        },
      },
      'packages/angular',
      {
        // Timings mean nothing while other files compete for the processor: run last, alone.
        extends: true,
        test: {
          name: 'perf',
          include: ['packages/*/src/**/*.perf.spec.ts'],
          fileParallelism: false,
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
