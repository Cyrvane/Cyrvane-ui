import { expect, test, type Locator, type Page } from '@playwright/test';
import { checkA11y } from './axe';

// The spreadsheet opens menus, popovers and an editor that the page audit never sees closed:
// each one is opened here and checked with AXE, in light and dark.

/** What AXE looks at: the example plus any open menu or popover (they live at the end of the body). */
const scope = (example: string) => `[id="${example}"] .preview cyr-spreadsheet, [role="menu"], [role="dialog"]`;

async function open(page: Page, example: string, scheme: 'light' | 'dark'): Promise<Locator> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((value) => localStorage.setItem('cyrvane-color-scheme', value), scheme);
  await page.goto('/components/spreadsheet');
  const sheet = page.locator(`[id="${example}"] .preview cyr-spreadsheet`).first();
  await sheet.scrollIntoViewIfNeeded();
  await expect(sheet.locator('[role="grid"]')).toBeVisible({ timeout: 15_000 });
  // The page is rendered on the server: typing only works once the example has hydrated.
  await expect(sheet.locator('[jsaction]')).toHaveCount(0, { timeout: 15_000 });
  await expect(sheet.locator('[role="gridcell"]').first()).toBeVisible();
  return sheet;
}

/** Moves to a cell through the address box, as a keyboard user would. */
async function goTo(sheet: Locator, address: string): Promise<void> {
  const box = sheet.getByRole('textbox', { name: 'Cell address' });
  // The box shows the selection a frame after it changes: wait for that frame so it does not
  // overwrite the address typed here.
  await sheet.page().evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await box.fill(address);
  await box.press('Enter');
  await expect(box).toHaveValue(address);
}

const states: { name: string; example: string; act: (sheet: Locator, page: Page) => Promise<void> }[] = [
  { name: 'number format menu', example: 'preview', act: (s) => s.getByRole('button', { name: /^Number format/ }).click() },
  { name: 'text color', example: 'preview', act: (s) => s.getByRole('button', { name: 'Text color' }).click() },
  { name: 'fill color', example: 'preview', act: (s) => s.getByRole('button', { name: 'Fill color' }).click() },
  { name: 'borders menu', example: 'preview', act: (s) => s.getByRole('button', { name: 'Borders' }).click() },
  { name: 'freeze menu', example: 'preview', act: (s) => s.getByRole('button', { name: 'Freeze' }).click() },
  { name: 'file menu', example: 'preview', act: (s) => s.getByRole('button', { name: 'File' }).click() },
  { name: 'sheet menu', example: 'preview', act: (s) => s.getByRole('button', { name: /^Options for/ }).click() },
  {
    name: 'cell menu',
    example: 'preview',
    act: async (s) => {
      await goTo(s, 'B3');
      await s.locator('[role="grid"]').press('Shift+F10');
    },
  },
  {
    name: 'editor',
    example: 'preview',
    act: async (s) => {
      await goTo(s, 'B3');
      await s.locator('[role="grid"]').press('F2');
    },
  },
  {
    name: 'formula editor',
    example: 'preview',
    act: async (s, page) => {
      await goTo(s, 'H2');
      await page.keyboard.type('=SUM(B2:B4');
    },
  },
  {
    name: 'filter',
    example: 'large',
    act: async (s) => {
      await s.locator('[data-filter-button]').first().click();
    },
  },
  {
    name: 'allowed values list',
    example: 'validation',
    act: async (s) => {
      await goTo(s, 'C2');
      await s.locator('[role="grid"]').press('Alt+ArrowDown');
    },
  },
  {
    name: 'rejected entry',
    example: 'validation',
    act: async (s, page) => {
      await goTo(s, 'D2');
      await page.keyboard.type('99');
      await page.keyboard.press('Enter');
    },
  },
];

test.describe('spreadsheet open states', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Accessibility is checked in Chromium');
  for (const state of states) {
    test(state.name, async ({ browser }) => {

      const problems: string[] = [];
      for (const scheme of ['light', 'dark'] as const) {
        const page = await browser.newPage();
        const sheet = await open(page, state.example, scheme);
        await state.act(sheet, page);
        await page.waitForTimeout(300);
        problems.push(...(await checkA11y(page, scope(state.example), `${state.name}/${scheme}`)));
        await page.close();
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }
});

test('spreadsheet edits, recalculates and undoes', async ({ page }) => {
  const sheet = await open(page, 'preview', 'light');
  const grid = sheet.locator('[role="grid"]');
  const formula = sheet.getByRole('textbox', { name: 'Formula' });

  await goTo(sheet, 'H2');
  await page.keyboard.type('20');
  await page.keyboard.press('Enter');
  await page.keyboard.type('=H2*3');
  await page.keyboard.press('Enter');
  await goTo(sheet, 'H3');
  await expect(formula).toHaveValue('=H2*3');
  await expect(grid.locator('[aria-rowindex="4"] [aria-colindex="8"]')).toHaveText('60');

  await goTo(sheet, 'H2');
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  await expect(grid.locator('[aria-rowindex="4"] [aria-colindex="8"]')).toHaveText('15');

  await grid.press('ControlOrMeta+z');
  await expect(grid.locator('[aria-rowindex="4"] [aria-colindex="8"]')).toHaveText('60');

  // Escape leaves the edit without a change and gives the focus back to the grid.
  await goTo(sheet, 'H3');
  await page.keyboard.press('F2');
  await page.keyboard.type('+1');
  await page.keyboard.press('Escape');
  await expect(grid).toBeFocused();
  await expect(formula).toHaveValue('=H2*3');
  await page.keyboard.press('ArrowDown');
  await expect(sheet.getByRole('textbox', { name: 'Cell address' })).toHaveValue('H4');
});
