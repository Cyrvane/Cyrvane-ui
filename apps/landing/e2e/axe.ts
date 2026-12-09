import type { Page } from '@playwright/test';

/** The accessibility checker, a dev dependency of the landing; injected into the page under test. */
const AXE_SCRIPT = require.resolve('axe-core/axe.min.js');

/** WCAG 2.0 and 2.1, levels A and AA: what the docs must meet. */
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Runs the checker on the page (or on the elements of `include`) and returns one line per
 * violation: rule, impact and the first elements that break it. Frames are left out: each page
 * that a frame loads is checked on its own.
 */
export async function accessibilityViolations(page: Page, include?: string): Promise<string[]> {
  // Colors read mid-transition (a button just pressed) are not the ones that stay.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined))));
  await page.addScriptTag({ path: AXE_SCRIPT });
  return page.evaluate(
    async ({ include, tags }) => {
      interface AxeResult {
        violations: { id: string; impact: string | null; help: string; nodes: { target: string[] }[] }[];
      }
      interface Axe {
        run: (context: unknown, options: unknown) => Promise<AxeResult>;
        getRules: (tags: string[]) => { ruleId: string }[];
      }
      const axe = (window as unknown as { axe: Axe }).axe;
      // The stable rules only, as the checker runs by default: experimental ones stay off.
      const experimental = axe.getRules(['experimental']).map((rule) => [rule.ruleId, { enabled: false }]);
      const result = await axe.run(include ? { include: [include] } : document, {
        runOnly: { type: 'tag', values: tags },
        rules: Object.fromEntries(experimental),
        iframes: false,
      });
      return result.violations.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help} -> ${violation.nodes
            .slice(0, 5)
            .map((node) => node.target.join(' '))
            .join(', ')}`,
      );
    },
    { include, tags: WCAG_AA },
  );
}
