import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'scroll-top',
  name: 'Scroll Top',
  category: 'button',
  descriptionKey: 'components.scroll-top.description',
  importStatement: `import { CyrScrollTopComponent } from '@cyrvane/ui';`,
  selector: 'cyr-scroll-top',
  usageHtml: `<cyr-scroll-top />`,
  api: [
    { name: 'target', type: `'window' | 'parent'`, defaultValue: `'window'`, descriptionKey: 'components.scroll-top.api.target' },
    { name: 'threshold', type: `number`, defaultValue: `400`, descriptionKey: 'components.scroll-top.api.threshold' },
    { name: 'icon', type: `string`, defaultValue: `'chevron-up'`, descriptionKey: 'components.scroll-top.api.icon' },
    { name: 'behavior', type: `'smooth' | 'auto'`, defaultValue: `'smooth'`, descriptionKey: 'components.scroll-top.api.behavior' },
    { name: 'ariaLabel', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.scroll-top.api.ariaLabel' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.scroll-top.examples.basic.title',
      descriptionKey: 'components.scroll-top.examples.basic.description',
      usageHtml: `<div class="h-72 overflow-y-auto rounded-lg border p-4" tabindex="0" aria-label="Terms of service">
  <h3 class="mb-3 font-semibold">Terms of service</h3>
  @for (paragraph of paragraphs; track $index) {
    <p class="mb-4">{{ paragraph }}</p>
  }
  <cyr-scroll-top target="parent" threshold="100" />
</div>`,
      keyboard: [],
    },
    {
      id: 'custom',
      titleKey: 'components.scroll-top.examples.custom.title',
      descriptionKey: 'components.scroll-top.examples.custom.description',
      usageHtml: `<div class="h-72 overflow-y-auto rounded-lg border p-4" tabindex="0" aria-label="Terms of service">
  <h3 class="mb-3 font-semibold">Terms of service</h3>
  @for (paragraph of paragraphs; track $index) {
    <p class="mb-4">{{ paragraph }}</p>
  }
  <cyr-scroll-top target="parent" threshold="40" icon="chevrons-up" behavior="auto" ariaLabel="Back to the top of the terms" />
</div>`,
      keyboard: [],
    },
    {
      id: 'window',
      titleKey: 'components.scroll-top.examples.window.title',
      descriptionKey: 'components.scroll-top.examples.window.description',
      usageHtml: `<cyr-scroll-top />`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.scroll-top.accessibility.screenReader',
    snippet: `<cyr-scroll-top ariaLabel="Back to the top of the article" />`,
    keyboard: [
      { key: 'tab', descriptionKey: 'components.scroll-top.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.scroll-top.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.scroll-top.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
