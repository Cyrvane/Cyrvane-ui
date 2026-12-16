import { readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { BLOCK_PAGE_SLUGS } from '../src/app/docs/blocks/block-nav';
import { COMPONENT_INDEX } from '../src/app/docs/component-index';

/**
 * Every component and every page of blocks has its picture in light and dark mode, for the cards of
 * the indexes and the docs menu. A new one without them shows a broken image, so the check fails
 * and names the command that makes them. It reads files only, so it runs once, in one browser.
 */
const SCHEMES = ['light', 'dark'];
const images = path.join(__dirname, '..', 'public', 'images');

function missing(folder: string, slugs: readonly string[]): string[] {
  const files = new Set(readdirSync(path.join(images, folder)));
  return slugs.filter((slug) => SCHEMES.some((scheme) => !files.has(`${slug}-${scheme}.jpg`)));
}

test.describe('preview pictures', () => {
  test.beforeEach(({ browserName }) => test.skip(browserName !== 'chromium', 'files are the same in every browser'));

  test('every component has its pictures (pnpm components:previews <slug>)', () => {
    expect(missing('components', COMPONENT_INDEX.map((item) => item.slug))).toEqual([]);
  });

  test('every page of blocks has its pictures (pnpm blocks:previews <page>)', () => {
    expect(missing('blocks', BLOCK_PAGE_SLUGS)).toEqual([]);
  });
});
