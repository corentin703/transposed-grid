import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = [
  '',
  'getting-started/',
  ...['comparison', 'editing', 'large-volume', 'rich-cells', 'pinned-groups'].map((name) => `demos/${name}/`),
  ...['comparison', 'sorting-selection', 'editing', 'customization', 'accessibility', 'migration'].map(
    (name) => `guides/${name}/`,
  ),
  ...['element', 'react', 'angular', 'core'].map((name) => `reference/${name}/`),
];

test('every page opens without error and every internal link leads somewhere', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const links = new Set<string>();

  for (const path of pages) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    for (const href of await page.locator('a[href]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) {
      const url = new URL(href);
      // The archive is only added when the site is published.
      if (url.host === 'localhost:4304' && !url.pathname.includes('/archive/')) links.add(url.pathname);
    }
  }

  for (const link of links) expect((await request.get(link)).status(), link).toBe(200);
  expect(errors).toEqual([]);
});

for (const framework of ['JavaScript', 'React', 'Angular']) {
  test(`shows the live ${framework} demo next to its code`, async ({ page }) => {
    await page.goto('demos/comparison/');
    await page.getByRole('tab', { name: framework }).click();
    const demo = page.frameLocator(`iframe[title="Comparison (${framework})"]`);

    await expect(demo.getByRole('grid', { name: 'Pumps' })).toBeVisible();
    await expect(demo.getByRole('navigation')).toHaveCount(0);
    await page.getByText(`${framework} example code`).click();
    await expect(page.getByRole('tabpanel').locator('pre')).toBeVisible();
  });
}

test('has no accessibility violation', async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual([]);
  }
});
