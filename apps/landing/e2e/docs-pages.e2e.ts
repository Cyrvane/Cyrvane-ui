import { expect, test, type Page } from '@playwright/test';
import { COMPONENT_DOCS } from '../src/app/docs/component-catalog';
import { checkA11y } from './axe';

// Every docs page and example, read from the catalog so new components are covered.
const pages = COMPONENT_DOCS.map((doc) => {
  const examples = (doc.examples ?? []).map((example) => example.id);
  return { slug: doc.slug, examples: examples.length ? examples : ['preview'] };
});

// Noise that is not a bug of the components: dev tooling, and third-party pages inside iframes.
const ignored = [
  /favicon/,
  /status of 404/,
  /Angular DevTools/,
  /\[vite\]/i,
  /WebGL.*(GPU stall|performance)/i,
  // Firefox also reports errors from third-party iframes (the Map embed) as page errors; headless CI has no WebGL.
  /webglcontextcreationerror|Failed to initialize WebGL/,
  /NetworkError when attempting to fetch resource/,
  // The embed cancels its own requests when the Places example moves it to another city.
  /The operation was aborted/,
];

/** Brings the example into view, waits for its deferred demo and checks it in light and dark. */
async function audit(page: Page, example: string): Promise<string[]> {
  const preview = example === 'preview' ? '#preview .preview' : `[id="${example}"] .preview`;
  const target = page.locator(preview).first();
  if ((await target.count()) === 0) return [];
  await target.scrollIntoViewIfNeeded();
  await page
    .waitForFunction((selector) => !document.querySelector(`${selector} .demo > .cyr-skeleton-wave.min-h-40`), preview, { timeout: 10_000 })
    .catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
  const problems: string[] = [];
  for (const scheme of ['light', 'dark'] as const) {
    if (scheme === 'dark') {
      await useScheme(page, scheme);
      await target.scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(250);
    problems.push(...(await checkA11y(page, preview, `${example}/${scheme}`)));
  }
  return problems;
}

/** Switches the color scheme from the header menu, as a visitor would (it also rewrites the theme tokens). */
async function useScheme(page: Page, scheme: 'light' | 'dark'): Promise<void> {
  const trigger = page.locator('.config__trigger');
  await trigger.click();
  await page.locator('#theme-config .config__segment button').nth(scheme === 'dark' ? 1 : 0).click();
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
}

/** Opens an example in a fresh page and returns the errors it raised. */
async function visit(page: Page, slug: string, example: string, a11y: boolean): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (error) => {
    if (!ignored.some((pattern) => pattern.test(error.message))) problems.push(`pageerror: ${error.message.split('\n')[0]}`);
  });
  page.on('console', (message) => {
    const origin = message.location().url;
    const own = !origin || origin.startsWith('http://localhost');
    if (message.type() === 'error' && own && !ignored.some((pattern) => pattern.test(message.text()))) {
      problems.push(`console: ${message.text().split('\n')[0]}`);
    }
  });
  await page.goto(`/components/${slug}?example=${example}`, { waitUntil: 'load' });
  await expect(page.locator('article h1').first()).toBeVisible({ timeout: 15_000 });
  // Let lazy chunks, translations and demo files finish before the page closes.
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.waitForTimeout(300);
  const errors = problems.map((problem) => `[${example}] ${problem}`);
  return a11y ? [...errors, ...(await audit(page, example))] : errors;
}

for (const entry of pages) {
  test(entry.slug, async ({ context }, testInfo) => {
    test.setTimeout(30_000 + entry.examples.length * 20_000);
    // Accessibility is checked once, in Chromium; the other engines only look for runtime errors.
    const a11y = testInfo.project.name === 'chromium';
    const problems: string[] = [];
    for (const example of entry.examples) {
      const page = await context.newPage();
      // Without motion, colors are checked at rest rather than halfway through a transition.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      // Every example starts in light, whatever scheme the previous one left stored.
      await page.addInitScript(() => localStorage.setItem('cyrvane-color-scheme', 'light'));
      page.on('download', (download) => download.cancel());
      problems.push(...(await visit(page, entry.slug, example, a11y)));
      await page.close();
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
}
