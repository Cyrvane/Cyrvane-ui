import type { ComponentDoc } from './types';

export const DOC: ComponentDoc = {
  slug: 'context',
  name: 'Context',
  category: 'ai',
  descriptionKey: 'components.context.description',
  importStatement: `import { CyrContextComponent } from '@cyrvane/ui';`,
  selector: 'cyr-context',
  usageHtml: `<cyr-context [maxTokens]="200000" [usage]="contextUsage" cost="$0.12" />`,
  api: [
    { name: 'maxTokens', type: `number`, defaultValue: `—`, descriptionKey: 'components.context.api.maxTokens' },
    { name: 'usedTokens', type: `number | undefined`, defaultValue: `undefined`, descriptionKey: 'components.context.api.usedTokens' },
    { name: 'usage', type: `CyrContextUsage`, defaultValue: `{}`, descriptionKey: 'components.context.api.usage' },
    { name: 'cost', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.context.api.cost' },
    { name: 'locale', type: `string | undefined`, defaultValue: `undefined`, descriptionKey: 'components.context.api.locale' },
    { name: 'align', type: `'start' | 'center' | 'end'`, defaultValue: `'start'`, descriptionKey: 'components.context.api.align' },
  ],
  examples: [
    {
      id: 'basic',
      titleKey: 'components.context.examples.basic.title',
      descriptionKey: 'components.context.examples.basic.description',
      usageHtml: `<cyr-context [maxTokens]="200000" [usage]="contextUsage" cost="$0.12" />`,
      usageTs: `readonly contextUsage: CyrContextUsage = { input: 41200, output: 9800, reasoning: 6400, cached: 22000 };`,
      keyboard: [],
    },
  ],
  accessibility: {
    screenReaderKey: 'components.context.accessibility.screenReader',
    keyboard: [
      { key: 'tab', descriptionKey: 'components.context.accessibility.tab' },
      { key: 'escape', descriptionKey: 'components.context.accessibility.escape' },
    ],
    buttonKeyboard: [],
  },
};
