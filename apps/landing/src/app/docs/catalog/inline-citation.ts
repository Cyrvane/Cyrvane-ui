import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'inline-citation',
  name: 'Inline Citation',
  category: 'ai',
  descriptionKey: 'components.inline-citation.description',
  importStatement: `import { CyrInlineCitationComponent } from '@cyrvane/ui';`,
  selector: 'cyr-inline-citation',
  usageHtml: `<p class="m-0 max-w-md text-sm leading-relaxed">
  Signals update only the parts of the page that read them.
  <cyr-inline-citation [sources]="citations">Apps without zones skip the global change detection pass</cyr-inline-citation>,
  and
  <cyr-inline-citation [sources]="singleCitation">deferred blocks load their code on demand</cyr-inline-citation>.
</p>`,
  api: [
    { name: 'sources', type: `readonly CyrSource[]`, defaultValue: `[]`, descriptionKey: 'components.inline-citation.api.sources' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.inline-citation.examples.basic.title',
      descriptionKey: 'components.inline-citation.examples.basic.description',
      usageHtml: `<p class="m-0 max-w-md text-sm leading-relaxed">
  Signals update only the parts of the page that read them.
  <cyr-inline-citation [sources]="citations">Apps without zones skip the global change detection pass</cyr-inline-citation>,
  and
  <cyr-inline-citation [sources]="singleCitation">deferred blocks load their code on demand</cyr-inline-citation>.
</p>`,
      usageTs: `readonly citations: CyrSource[] = [
  { url: 'https://guide.example.com/zoneless', title: 'Change detection without zones', description: 'Without zones, only the components marked by a signal are checked.' },
  { url: 'https://blog.example.org/performance', title: 'Measuring update cost', description: 'Skipping the global pass cut the update time in half in our tests.' },
];
readonly singleCitation: CyrSource[] = [{ url: 'https://docs.example.org/defer', title: 'Deferred loading' }];`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.inline-citation.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.inline-citation.accessibility.tab' },
      { key: 'escape', descriptionKey: 'components.inline-citation.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
