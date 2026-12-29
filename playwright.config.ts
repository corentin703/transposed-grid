import { defineConfig, devices } from '@playwright/test';

const apps = { vanilla: 4301, react: 4302, angular: 4303 };
const browsers = { chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' };

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env['CI'],
  reporter: 'line',
  // One scenario, run against every example in every browser.
  projects: [
    ...Object.entries(apps).flatMap(([app, port]) =>
      Object.entries(browsers).map(([browser, device]) => ({
        name: `${app}-${browser}`,
        testMatch: 'grid.spec.ts',
        use: { ...devices[device], viewport: { width: 1280, height: 720 }, baseURL: `http://localhost:${port}` },
      })),
    ),
    {
      name: 'site',
      testMatch: 'site.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4304/transposed-grid/' },
    },
  ],
  webServer: [
    ...Object.entries(apps).map(([app, port]) => ({
      command: `npx vite build examples/${app} && npx vite preview examples/${app} --port ${port} --strictPort`,
      port,
      timeout: 120_000,
      reuseExistingServer: false,
    })),
    {
      command: 'npm run build:site && npx vite preview site --base /transposed-grid/ --port 4304 --strictPort',
      port: 4304,
      timeout: 180_000,
      reuseExistingServer: false,
    },
  ],
});
