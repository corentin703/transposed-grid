// Builds the three examples into the site, so that the pages can show them live.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
for (const name of ['vanilla', 'react', 'angular']) {
  const output = fileURLToPath(new URL(`public/demos/${name}`, import.meta.url));
  execFileSync('npx', ['vite', 'build', `examples/${name}`, '--base', './', '--outDir', output, '--emptyOutDir'], {
    cwd: root,
    stdio: 'inherit',
  });
}
