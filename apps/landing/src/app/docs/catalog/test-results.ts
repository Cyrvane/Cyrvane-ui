import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'test-results',
  name: 'Test Results',
  category: 'ai',
  descriptionKey: 'components.test-results.description',
  importStatement: `import { CyrTestResultsComponent } from '@cyrvane/ui';`,
  selector: 'cyr-test-results',
  usageHtml: `<cyr-test-results class="w-full max-w-lg" [suites]="testSuites" />`,
  api: [
    { name: 'suites', type: `readonly CyrTestSuite[]`, defaultValue: `[]`, descriptionKey: 'components.test-results.api.suites' },
    { name: 'open', type: `boolean`, defaultValue: `true`, descriptionKey: 'components.test-results.api.open' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.test-results.examples.basic.title',
      descriptionKey: 'components.test-results.examples.basic.description',
      usageHtml: `<cyr-test-results class="w-full max-w-lg" [suites]="testSuites" />`,
      usageTs: `readonly testSuites: CyrTestSuite[] = [
  {
    name: 'cart.spec.ts',
    tests: [
      { name: 'adds an item', status: 'passed', duration: '4 ms' },
      { name: 'applies the coupon', status: 'failed', duration: '9 ms', error: 'Expected 90 but received 100.\\n  at cart.spec.ts:28:5' },
      { name: 'ships abroad', status: 'skipped' },
    ],
  },
  {
    name: 'price.spec.ts',
    tests: [
      { name: 'rounds to cents', status: 'passed', duration: '2 ms' },
      { name: 'formats the currency', status: 'passed', duration: '3 ms' },
    ],
  },
];`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.test-results.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.test-results.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.test-results.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.test-results.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
