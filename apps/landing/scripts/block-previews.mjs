// Takes a picture of every page of blocks, in the light and the dark scheme, for the cards of the
// blocks index. Each picture shows the first block of the page alone, as /blocks/view/:slug opens it.
// It needs the dev server running (pnpm dev); run it again after adding or changing a block:
//   pnpm --filter cyrvane-ui-landing blocks:previews
// E2E_BASE_URL points it to another server, as for the end-to-end tests.
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const landing = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(landing, 'public', 'images', 'blocks');
const baseUrl = process.env['E2E_BASE_URL'] ?? 'http://localhost:4201';

const { BLOCK_GROUPS, BLOCK_PAGES, BLOCKS } = await import(
  pathToFileURL(path.join(landing, 'src', 'app', 'docs', 'blocks', 'block-index.ts')).href
);

/** The window the block fills, small enough for a card to show it large, and the size of the picture. */
const VIEWPORT = { width: 960, height: 600 };
const SCALE = 1;
const SCHEMES = ['light', 'dark'];

const all = BLOCK_GROUPS.flatMap((group) => group.categories.flatMap((category) => category.blocks));
// Page slugs to picture, for example `pnpm blocks:previews data-table kanban`; none pictures every page.
const wanted = process.argv.slice(2);
const unknown = wanted.filter((slug) => !all.includes(slug));
if (unknown.length > 0) {
  console.error(`blocks: unknown ${unknown.join(', ')}`);
  process.exit(1);
}
const pages = wanted.length > 0 ? wanted : all;

// The folder stays, so a dev server that is running keeps serving it; only stale pictures go.
await mkdir(output, { recursive: true });
const expected = new Set(all.flatMap((slug) => SCHEMES.map((scheme) => `${slug}-${scheme}.jpg`)));
for (const file of await readdir(output)) {
  if (!expected.has(file)) {
    await rm(path.join(output, file), { force: true });
  }
}

const browser = await chromium.launch();
try {
  for (const scheme of SCHEMES) {
    const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE, reducedMotion: 'reduce' });
    await context.addInitScript((value) => localStorage.setItem('cyrvane-color-scheme', value), scheme);
    const page = await context.newPage();
    for (const slug of pages) {
      const block = BLOCK_PAGES[slug].variants[0].block;
      await page.goto(`${baseUrl}/blocks/view/${block}`, { waitUntil: 'load' });
      await page.locator(BLOCKS[block].selector).waitFor({ state: 'visible', timeout: 30_000 });
      // Only for the picture: no room kept for a scrollbar, and the block on a layer of its own, as
      // headless Chromium paints a translucent background in tiles of slightly different shades.
      await page.addStyleTag({ content: 'html { scrollbar-gutter: auto !important; overflow: hidden !important; } main > :not(h1) { will-change: transform; }' });
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
      // Fonts and the first paint of the block settle before the picture.
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(output, `${slug}-${scheme}.jpg`), type: 'jpeg', quality: 78 });
      console.log(`blocks: ${slug} (${scheme})`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(`blocks: ${pages.length * SCHEMES.length} previews -> ${path.relative(landing, output)}`);
