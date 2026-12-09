import { expect, test, type Page } from '@playwright/test';
import { COMPONENT_DOCS } from '../src/app/docs/component-catalog';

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
];

/** Opens an example in a fresh page and returns the errors it raised. */
async function visit(page: Page, slug: string, example: string): Promise<string[]> {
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
  return problems.map((problem) => `[${example}] ${problem}`);
}

for (const entry of pages) {
  test(entry.slug, async ({ context }) => {
    test.setTimeout(30_000 + entry.examples.length * 15_000);
    const problems: string[] = [];
    for (const example of entry.examples) {
      const page = await context.newPage();
      page.on('download', (download) => download.cancel());
      problems.push(...(await visit(page, entry.slug, example)));
      await page.close();
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
}
