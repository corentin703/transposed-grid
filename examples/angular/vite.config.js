import angular from '@analogjs/vite-plugin-angular';
import { fileURLToPath, URL } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default {
  cacheDir: '../../node_modules/.vite/angular',
  plugins: [angular({ tsconfig: path('./tsconfig.json') })],
  // The built package, as an application installing it from npm would get it.
  resolve: { alias: { '@transposed-grid/angular': path('../../packages/angular/dist/fesm2022/transposed-grid-angular.mjs') } },
};
