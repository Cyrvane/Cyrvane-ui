import { expect, test, type Page } from '@playwright/test';
import { BLOCK_PAGES, BLOCKS } from '../src/app/docs/blocks/block-index';
import { BLOCK_PAGE_SLUGS, BLOCK_SLUGS } from '../src/app/docs/blocks/block-nav';
import { SHOW_BLOCKS } from '../src/app/docs/sections';
import { checkA11y } from './axe';

// The blocks pages exist only while SHOW_BLOCKS is true.
test.skip(!SHOW_BLOCKS, 'blocks are not public');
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
    for (const slug of BLOCK_PAGE_SLUGS) {
      await expect(page.locator(`article a[href="/blocks/${slug}"]`)).toBeVisible();
    }
    expect(await checkA11y(page, 'article', page.url())).toEqual([]);
    expect(problems).toEqual([]);
  });
}

// Each page shows its blocks: one, or one section per variant with its own preview, code and command.
for (const slug of BLOCK_PAGE_SLUGS) {
  const variants = BLOCK_PAGES[slug].variants;

  for (const scheme of SCHEMES) {
    test(`${slug} (${scheme})`, async ({ page }) => {
      test.setTimeout(60_000 * variants.length);
      const problems = await open(page, `/blocks/${slug}`, scheme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      for (const variant of variants) {
        const entry = BLOCKS[variant.block];
        const section = page.locator(variants.length > 1 ? `section#${variant.id}` : 'section#preview');
        const installId = variants.length > 1 ? `${variant.id}-install` : 'install';

        // The preview: the block renders inside the frame, which grows to its height.
        const frame = section.locator('iframe.frame');
        await expect(frame).toHaveAttribute('title', /.+/);
        const block = section.frameLocator('iframe.frame').locator(entry.selector);
        await expect(block).toBeVisible({ timeout: 20_000 });
        await expect.poll(async () => (await frame.boundingBox())?.height ?? 0).toBeGreaterThan(300);

        // The widths and the code, with one tab per file.
        await section.getByRole('button', { name: 'Mobile' }).click();
        await expect.poll(async () => Math.round((await frame.boundingBox())?.width ?? 0)).toBe(375);
        await section.getByRole('button', { name: 'Code' }).click();
        for (const file of entry.files) {
          await expect(section.getByRole('tab', { name: file })).toBeVisible();
        }
        await expect(section.locator(`#${installId} ~ app-code-block`)).toContainText(`npx @cyrvane/ui add ${variant.block}`);
      }

      // The table of contents links to every variant, or to the preview and the installation.
      const toc = page.locator('aside.toc');
      for (const id of variants.length > 1 ? variants.map((variant) => variant.id) : ['preview', 'install']) {
        await expect(toc.locator(`a[href$="#${id}"]`)).toBeAttached();
      }

      expect(await checkA11y(page, 'article', page.url())).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}

// Each block alone, as the preview frame and a new tab open it.
for (const slug of BLOCK_SLUGS) {
  const entry = BLOCKS[slug];

  for (const scheme of SCHEMES) {
    test(`${slug} alone (${scheme})`, async ({ page }) => {
      const problems = await open(page, `/blocks/view/${slug}`, scheme);
      await expect(page.locator(entry.selector)).toBeVisible({ timeout: 20_000 });
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      expect(await checkA11y(page, 'body', page.url())).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}
