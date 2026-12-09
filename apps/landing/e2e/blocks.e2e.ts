import { expect, test, type Page } from '@playwright/test';
import { BLOCKS } from '../src/app/docs/blocks/block-index';
import { BLOCK_SLUGS } from '../src/app/docs/blocks/block-nav';
import { SHOW_BLOCKS_AND_TEMPLATES } from '../src/app/docs/sections';
import { accessibilityViolations } from './axe';

// The blocks pages exist only while SHOW_BLOCKS_AND_TEMPLATES is true.
test.skip(!SHOW_BLOCKS_AND_TEMPLATES, 'blocks are not public');
// Under load the dev server sometimes fails a lazy chunk in WebKit; a second try tells it from a bug.
test.describe.configure({ retries: 1 });

const SCHEMES = ['light', 'dark'] as const;

/** Opens a page with the color scheme stored as the site stores it, and collects its errors. */
async function open(page: Page, url: string, scheme: (typeof SCHEMES)[number]): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message.split('\n')[0]}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/favicon|status of 404|\[vite\]/i.test(message.text())) {
      problems.push(`console: ${message.text().split('\n')[0]}`);
    }
  });
  await page.addInitScript((value) => localStorage.setItem('cyrvane-color-scheme', value), scheme);
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  return problems;
}

for (const scheme of SCHEMES) {
  test(`index (${scheme})`, async ({ page }) => {
    const problems = await open(page, '/blocks', scheme);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Blocks');
    for (const slug of BLOCK_SLUGS) {
      await expect(page.locator(`article a[href="/blocks/${slug}"]`)).toBeVisible();
    }
    expect(await accessibilityViolations(page, 'article')).toEqual([]);
    expect(problems).toEqual([]);
  });
}

for (const slug of BLOCK_SLUGS) {
  const entry = BLOCKS[slug];

  for (const scheme of SCHEMES) {
    test(`${slug} (${scheme})`, async ({ page }) => {
      test.setTimeout(60_000);
      const problems = await open(page, `/blocks/${slug}`, scheme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      // The preview: the block renders inside the frame, which grows to its height.
      const frame = page.locator('iframe.frame');
      await expect(frame).toHaveAttribute('title', /.+/);
      const block = page.frameLocator('iframe.frame').locator(entry.selector);
      await expect(block).toBeVisible({ timeout: 20_000 });
      await expect.poll(async () => (await frame.boundingBox())?.height ?? 0).toBeGreaterThan(300);

      // The widths and the code, with one tab per file.
      await page.getByRole('button', { name: 'Mobile' }).click();
      await expect.poll(async () => Math.round((await frame.boundingBox())?.width ?? 0)).toBe(375);
      await page.getByRole('button', { name: 'Code' }).click();
      for (const file of entry.files) {
        await expect(page.getByRole('tab', { name: file })).toBeVisible();
      }
      await expect(page.locator('#install ~ app-code-block')).toContainText(`npx @cyrvane/ui add ${slug}`);

      expect(await accessibilityViolations(page, 'article')).toEqual([]);
      expect(problems).toEqual([]);
    });

    test(`${slug} alone (${scheme})`, async ({ page }) => {
      const problems = await open(page, `/blocks/view/${slug}`, scheme);
      await expect(page.locator(entry.selector)).toBeVisible({ timeout: 20_000 });
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      expect(await accessibilityViolations(page)).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}
