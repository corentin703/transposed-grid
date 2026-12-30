import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const grid = (page: Page) => page.getByRole('grid');
const cell = (page: Page, key: string, field: string) =>
  page.locator(`[data-data-field="${field}"] [data-primary-key="${key}"]`);

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(cell(page, 'P1', 'name')).toBeVisible();
  expect(errors).toEqual([]);
});

test('shows one column per item and one row per field', async ({ page }) => {
  await expect(cell(page, 'P1', 'name')).toHaveText('Pump 1');
  await expect(cell(page, 'P2', 'name')).toHaveText('Pump 2');
  await expect(grid(page)).toHaveAttribute('aria-colcount', '10001');
  // 201 fields and 10 group headers
  await expect(grid(page)).toHaveAttribute('aria-rowcount', '211');
});

test('scrolls to the last item and field, keeping headers and pinned rows', async ({ page }) => {
  await grid(page).evaluate((element) => element.scrollTo(element.scrollWidth, element.scrollHeight));

  await expect(cell(page, 'P10000', 'f199')).toBeInViewport();
  await expect(cell(page, 'P10000', 'name')).toBeInViewport();
  await expect(page.getByRole('rowheader', { name: 'Field 199', exact: true })).toBeInViewport();
});

test('collapses a group from its header', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Group 1' });
  await expect(cell(page, 'P1', 'f0')).toBeVisible();
  await toggle.click();

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(cell(page, 'P1', 'f0')).toHaveCount(0);
  await expect(grid(page)).toHaveAttribute('aria-rowcount', '191');
});

test('keeps at most 1000 cells in the document', async ({ page }) => {
  await grid(page).evaluate((element) => element.scrollTo(700_000, 3000));
  await expect(page.locator('[data-primary-key="P4670"]').first()).toBeAttached();

  expect(await page.getByRole('gridcell').count()).toBeLessThanOrEqual(1000);
});

test('switches demo from the tab bar', async ({ page }) => {
  const demos = page.getByRole('navigation', { name: 'Demos' });
  await expect(demos.getByRole('link', { name: 'Large volume' })).toHaveAttribute('aria-current', 'page');

  await demos.getByRole('link', { name: 'Rich cells' }).click();

  await expect(demos.getByRole('link', { name: 'Rich cells' })).toHaveAttribute('aria-current', 'page');
  await expect(grid(page)).toHaveAttribute('aria-colcount', '201');
});

test('renders images and other elements in cells', async ({ page }) => {
  await page.goto('/?demo=rich');

  await expect(cell(page, 'P1', 'photo').getByRole('img', { name: 'Drawing of Pump 1' })).toBeVisible();
  await expect(cell(page, 'P2', 'status').locator('.badge')).toHaveText('Standby');
  await expect(cell(page, 'P2', 'load').locator('meter')).toHaveAttribute('value', '17');
  await cell(page, 'P2', 'datasheet').getByRole('button', { name: 'DS-1001' }).click();
  await expect(page.getByRole('status')).toHaveText('Datasheet DS-1001 of Pump 2');
});

test('keeps a fixed group in view', async ({ page }) => {
  await page.goto('/?demo=pinned');
  await grid(page).evaluate((element) => element.scrollTo(0, element.scrollHeight));

  await expect(cell(page, 'P1', 'f29')).toBeInViewport();
  await expect(cell(page, 'P1', 'photo')).toBeInViewport();
});

for (const demo of ['rich', 'pinned', 'comparison']) {
  test(`has no accessibility violation in the ${demo} demo`, async ({ page }) => {
    await page.goto(`/?demo=${demo}`);
    await expect(cell(page, 'P1', 'name')).toBeVisible();

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test('sorts the items from a row header', async ({ page }) => {
  const header = page.getByRole('rowheader', { name: 'Name', exact: true });
  const first = page.locator('[data-data-field="name"] [aria-colindex="2"]');

  await header.getByRole('button').click();
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await header.getByRole('button').click();

  await expect(header).toHaveAttribute('aria-sort', 'descending');
  await expect(first).toHaveText('Pump 10000');
});

test('compares the items to a reference and can show only what differs', async ({ page }) => {
  await page.goto('/?demo=comparison');
  const power = cell(page, 'P2', 'power');
  await expect(cell(page, 'P1', 'power')).toHaveClass(/cell-reference/);
  await expect(power).toHaveClass(/cell-different/);
  await expect(cell(page, 'P2', 'name')).not.toHaveClass(/cell-different/);
  await expect(cell(page, 'P1', 'voltage')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Only differences' }).check();
  await expect(cell(page, 'P1', 'voltage')).toHaveCount(0);
  await expect(power).toBeVisible();
  await expect(cell(page, 'P1', 'name')).toBeVisible();

  await page.getByRole('combobox', { name: 'Reference' }).selectOption('P2');
  await expect(power).toHaveClass(/cell-reference/);
});

test('selects items and compares only those', async ({ page }) => {
  await page.goto('/?demo=comparison');
  const box = (name: string) => page.getByRole('checkbox', { name, exact: true });
  await box('Select P3').check();
  await cell(page, 'P5', 'power').click();
  await expect(box('Select P5')).toBeChecked();
  await expect(box('Select all')).toHaveJSProperty('indeterminate', true);

  await box('Selected only').check();
  await expect(page.getByRole('grid')).toHaveAttribute('aria-colcount', '3');
  // Its column leaves the filtered view, so there is no state left to read.
  await box('Select P3').click();
  await expect(page.getByRole('grid')).toHaveAttribute('aria-colcount', '2');
});

test('edits values, refuses a wrong one, then saves', async ({ page }) => {
  await page.goto('/?demo=editing');
  await cell(page, 'P1', 'power').click();
  const power = page.getByRole('spinbutton', { name: 'Power (kW) of P1' });
  await power.fill('-1');
  await expect(page.getByRole('alert')).toHaveText('Power must be positive');
  await power.press('Enter');
  await expect(power).toBeVisible();

  await power.fill('22');
  await power.press('Tab');
  const flow = page.getByRole('spinbutton', { name: 'Flow (m³/h) of P1' });
  await expect(flow).toBeFocused();
  await flow.fill('999');
  await flow.press('Escape');
  await expect(cell(page, 'P1', 'flow')).toHaveText('120');
  await expect(cell(page, 'P1', 'power')).toHaveClass(/cell-updated/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('1 item saved');
  await expect(cell(page, 'P1', 'power')).toHaveText('22');
  await expect(cell(page, 'P1', 'power')).not.toHaveClass(/cell-updated/);
});

test('works from the keyboard alone', async ({ page }) => {
  await page.goto('/?demo=editing');
  await cell(page, 'P1', 'name').waitFor();
  const focused = page.locator(':focus');
  const tabInto = async () => {
    for (let press = 0; press < 15; press++) {
      if ((await page.evaluate(() => document.activeElement?.getAttribute('role'))) === 'gridcell') return;
      await page.keyboard.press('Tab');
    }
  };
  await tabInto();
  await expect(focused).toHaveText('Pump 1');

  await page.keyboard.press('Control+End');
  // Last item, last field.
  await expect(focused).toHaveAttribute('data-primary-key', 'P30');
  await expect(focused).toHaveText('true');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const power = page.getByRole('spinbutton', { name: 'Power (kW) of P1' });
  await expect(power).toBeFocused();
  await power.fill('33');
  await page.keyboard.press('Enter');
  await expect(focused).toHaveText('33');

  // One tab stop: a single press leaves the grid, another comes back to the same cell.
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(focused).toHaveText('33');
});

test('resizes a column with the pointer and the keyboard', async ({ page }) => {
  const first = cell(page, 'P1', 'name');
  const width = async () => Math.round((await first.boundingBox())!.width);
  const before = await width();
  const box = (await first.boundingBox())!;

  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 58, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(width).toBe(before + 60);

  await first.focus();
  await page.keyboard.press('Alt+ArrowLeft');
  await expect.poll(width).toBe(before + 44);
});

test('keeps the header of the scrolled group in sight', async ({ page }) => {
  const scrollTo = (top: number) => grid(page).evaluate((element, value) => (element.scrollTop = value), top);
  const offset = async (name: string) => {
    const header = (await page.getByRole('button', { name }).boundingBox())!;
    return header.y - (await grid(page).boundingBox())!.y;
  };

  await scrollTo(400);
  await expect.poll(() => offset('Group 1')).toBeLessThan(100);
  const stuck = await offset('Group 1');
  await scrollTo(500);
  await expect.poll(() => offset('Group 1')).toBeCloseTo(stuck, 0);

  // Each group holds 20 fields: the second one takes over.
  await scrollTo(1100);
  await expect.poll(() => offset('Group 2')).toBeCloseTo(stuck, 0);
  await expect(page.getByRole('button', { name: 'Group 1' })).toHaveCount(0);
});

test('still applies a theme written for the 1.x', async ({ page, baseURL }) => {
  test.skip(!baseURL?.endsWith('4301'), 'Only the web component brings its own style.');
  // As in an application: in the page before the component inserts its own style sheet.
  await page.addInitScript(() => {
    document.addEventListener('readystatechange', () => {
      const style = document.createElement('style');
      style.textContent = `
        :root { --transposed-table-group-bg: rgb(1, 2, 3); --transposed-table-striped-bg: rgb(9, 9, 9);
                --transposed-grid-striped-background: rgb(4, 5, 6); }
        .cell_header { background: rgb(7, 8, 9); }`;
      document.head.prepend(style);
    }, { once: true });
  });
  await page.goto('/');
  const background = (selector: string) =>
    page.locator(selector).first().evaluate((element) => getComputedStyle(element).backgroundColor);

  await expect.poll(() => background('.group_header')).toBe('rgb(1, 2, 3)');
  // The new name wins over the old one.
  await expect.poll(() => background('.cell-striped')).toBe('rgb(4, 5, 6)');
  await expect.poll(() => background('.cell_header')).toBe('rgb(7, 8, 9)');
});

test('keeps the checkboxes in sight, on top and at the bottom', async ({ page }) => {
  await page.goto('/?demo=comparison');
  await page.getByRole('combobox', { name: 'Checkboxes' }).selectOption('both');
  const boxes = page.getByRole('checkbox', { name: 'Select P2', exact: true });
  await expect(boxes).toHaveCount(2);

  const offsets = async () => {
    const view = (await grid(page).boundingBox())!;
    const [top, bottom] = [(await boxes.first().boundingBox())!, (await boxes.last().boundingBox())!];
    return [Math.round(top.y - view.y), Math.round(view.y + view.height - bottom.y)];
  };
  // Something to scroll: the demo fits the page, so the grid is made shorter.
  await grid(page).evaluate((element) => ((element.style.height = '250px'), (element.style.flex = 'none')));
  const before = await offsets();
  await grid(page).evaluate((element) => (element.scrollTop = 150));
  await expect.poll(offsets).toEqual(before);
  await boxes.last().check();
  await expect(boxes.first()).toBeChecked();

  await page.getByRole('combobox', { name: 'Checkboxes' }).selectOption('bottom');
  await expect(boxes).toHaveCount(1);
});

test('keeps the keyboard in place while scrolling', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Group 1' });
  await toggle.focus();
  for (let press = 0; press < 4; press++) await page.keyboard.press('PageDown');

  await expect.poll(() => grid(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(1500);
  await expect(toggle).toBeFocused();
});

test('has a name for assistive technology', async ({ page }) => {
  await expect(page.getByRole('grid', { name: 'Pumps' })).toBeVisible();
});

test('has no accessibility violation', async ({ page }) => {
  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations).toEqual([]);
});
