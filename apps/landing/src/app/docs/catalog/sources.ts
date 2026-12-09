import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'sources',
  name: 'Sources',
  category: 'ai',
  descriptionKey: 'components.sources.description',
  importStatement: `import { CyrSourcesComponent } from '@cyrvane/ui';`,
  selector: 'cyr-sources',
  usageHtml: `<cyr-sources class="w-full max-w-md" [sources]="answerSources" />`,
  api: [
    { name: 'sources', type: `readonly CyrSource[]`, defaultValue: `[]`, descriptionKey: 'components.sources.api.sources' },
    { name: 'open', type: `boolean`, defaultValue: `false`, descriptionKey: 'components.sources.api.open' },
  ],
  emitters: [
    { name: 'openChange', parameters: 'boolean', descriptionKey: 'components.sources.emitters.openChange' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.sources.examples.basic.title',
      descriptionKey: 'components.sources.examples.basic.description',
      usageHtml: `<cyr-sources class="w-full max-w-md" [sources]="answerSources" />`,
      usageTs: `readonly answerSources: CyrSource[] = [
  { url: 'https://docs.example.org/forms/validation', title: 'Validating forms' },
  { url: 'https://guide.example.com/a11y/errors', title: 'Accessible error messages' },
  { url: 'https://www.example.net/patterns' },
];`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.sources.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.sources.accessibility.tab' },
      { key: 'enter', descriptionKey: 'components.sources.accessibility.enter' },
      { key: 'space', descriptionKey: 'components.sources.accessibility.space' },
    ],
    buttonKeyboard: [],
  },
};
