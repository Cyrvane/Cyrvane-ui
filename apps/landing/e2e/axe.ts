import type { Page } from '@playwright/test';

/** WCAG 2.0 and 2.1, levels A and AA: the bar the docs promise. */
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

interface AxeNode {
  target: unknown[];
  html: string;
  failureSummary?: string;
}
interface AxeViolation {
  id: string;
  impact?: string | null;
  help: string;
  nodes: AxeNode[];
}

/** Loads the checker into the page once. */
async function inject(page: Page): Promise<void> {
  const loaded = await page.evaluate(() => 'axe' in window);
  if (!loaded) {
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  }
}

/**
 * Checks the elements matched by `selector` against WCAG A/AA and returns one readable line per
 * failing element: rule, impact, selector and what to fix.
 */
export async function checkA11y(page: Page, selector: string, label: string): Promise<string[]> {
  // Colors read mid-transition (a button just pressed) are not the ones that stay. Only running,
  // finite animations end: spinners loop forever and a paused carousel never moves, so they are not
  // waited for, and the wait stops after two seconds in any case.
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation.playState === 'running' &&
              Number.isFinite(Number(animation.effect?.getComputedTiming().endTime ?? Infinity)),
          )
          .map((animation) => animation.finished.catch(() => undefined)),
      ),
      new Promise((resolve) => setTimeout(resolve, 2_000)),
    ]),
  );
  await inject(page);
  const violations = await page.evaluate(
    async ({ selector, tags }) => {
      const axe = (window as unknown as { axe: { run: (...args: unknown[]) => Promise<{ violations: unknown[] }> } }).axe;
      const include = Array.from(document.querySelectorAll(selector));
      if (include.length === 0) return [];
      const result = await axe.run(include, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
      return result.violations;
    },
    { selector, tags },
  );
  return (violations as AxeViolation[]).flatMap((violation) =>
    violation.nodes.map((node) => {
      const target = node.target.map((part) => (Array.isArray(part) ? part.join(' >>> ') : String(part))).join(' ');
      const fix = (node.failureSummary ?? '').split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim();
      const html = node.html.replace(/\s+/g, ' ').slice(0, 160);
      return `[${label}] ${violation.id} (${violation.impact ?? 'n/a'}): ${fix || violation.help} | ${html} | ${target}`;
    }),
  );
}
