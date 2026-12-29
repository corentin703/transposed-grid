import angular from '@analogjs/vite-plugin-angular';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Its own config: Angular's signal inputs need its compiler, applied to this package only.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [angular({ tsconfig: fileURLToPath(new URL('./tsconfig.spec.json', import.meta.url)) })],
  test: { name: 'angular', include: ['src/**/*.spec.ts'] },
});
